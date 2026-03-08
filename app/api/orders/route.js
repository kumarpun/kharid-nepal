import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { query, getConnection } from '@/lib/db';

export async function GET(request) {
  const auth = requireAuth(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const orders = await query(
      `SELECT o.*, COUNT(oi.id) as itemCount,
       GROUP_CONCAT(DISTINCT p.sellerName SEPARATOR ', ') as sellerNames
       FROM orders o
       LEFT JOIN order_items oi ON oi.orderId = o.id
       LEFT JOIN products p ON p.id = oi.productId
       WHERE o.userId = ?
       GROUP BY o.id
       ORDER BY o.created_at DESC`,
      [auth.user.id]
    );
    return NextResponse.json(orders);
  } catch (err) {
    console.error('Failed to fetch orders:', err);
    return NextResponse.json({ error: 'Failed to fetch orders' }, { status: 500 });
  }
}

export async function POST(request) {
  const auth = requireAuth(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const conn = await getConnection();

  try {
    const body = await request.json();
    const {
      items,
      shippingName,
      shippingPhone,
      shippingAddress,
      shippingCity,
      shippingState,
      shippingZip,
      paymentMethod,
      paymentScreenshot,
      paidAmount,
    } = body;

    if (!items || !items.length) {
      return NextResponse.json({ error: 'No items provided' }, { status: 400 });
    }

    if (!shippingPhone || !shippingAddress) {
      return NextResponse.json({ error: 'Phone and address are required' }, { status: 400 });
    }

    await conn.beginTransaction();

    // Validate stock for each item
    for (const item of items) {
      const [product] = await conn.execute(
        'SELECT id, stock, price, name FROM products WHERE id = ?',
        [item.productId]
      );
      if (!product.length) {
        await conn.rollback();
        return NextResponse.json({ error: `Product not found: ${item.productId}` }, { status: 400 });
      }
      if (product[0].stock < item.quantity) {
        await conn.rollback();
        return NextResponse.json(
          { error: `Insufficient stock for "${product[0].name}". Available: ${product[0].stock}` },
          { status: 400 }
        );
      }
    }

    // Get delivery charge for city
    let deliveryCharge = 0;
    if (shippingCity) {
      const [cities] = await conn.execute(
        'SELECT deliveryCharge FROM cities_delivery WHERE name = ?',
        [shippingCity]
      );
      if (cities.length) {
        deliveryCharge = parseFloat(cities[0].deliveryCharge);
      }
    }

    // Determine payment status
    let paymentStatus = 'unpaid';
    if (paymentMethod === 'online' && paymentScreenshot) {
      paymentStatus = 'review';
    }

    // Group items by seller
    const sellerGroups = {};
    for (const item of items) {
      const [prodRows] = await conn.execute(
        'SELECT sellerId FROM products WHERE id = ?',
        [String(item.productId)]
      );
      const sellerId = prodRows.length ? (prodRows[0].sellerId || 'none') : 'none';
      if (!sellerGroups[sellerId]) sellerGroups[sellerId] = [];
      sellerGroups[sellerId].push(item);
    }

    const sellerKeys = Object.keys(sellerGroups);
    const createdOrderIds = [];

    // Split delivery charge equally among seller orders
    const perOrderDelivery = sellerKeys.length > 0 ? Math.round((deliveryCharge / sellerKeys.length) * 100) / 100 : 0;

    // Create one order per seller
    for (let i = 0; i < sellerKeys.length; i++) {
      const sellerKey = sellerKeys[i];
      const sellerItems = sellerGroups[sellerKey];

      const subtotal = sellerItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
      // Last order gets any rounding remainder
      const orderDelivery = i === sellerKeys.length - 1
        ? Math.round((deliveryCharge - perOrderDelivery * (sellerKeys.length - 1)) * 100) / 100
        : perOrderDelivery;
      const total = subtotal + orderDelivery;

      const [orderResult] = await conn.execute(
        `INSERT INTO orders (userId, status, total, shippingName, shippingPhone, shippingAddress,
          shippingCity, shippingState, shippingZip, paymentMethod, paymentScreenshot, paidAmount,
          paymentStatus, deliveryCharge)
         VALUES (?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          auth.user.id, total, shippingName || '', shippingPhone, shippingAddress,
          shippingCity || '', shippingState || '', shippingZip || '',
          paymentMethod || 'cod', paymentScreenshot || null,
          0, paymentStatus, orderDelivery,
        ]
      );

      const orderId = orderResult.insertId;
      createdOrderIds.push(orderId);

      for (const item of sellerItems) {
        const sellerId = sellerKey === 'none' ? null : sellerKey;
        await conn.execute(
          'INSERT INTO order_items (orderId, productId, sellerId, quantity, price) VALUES (?, ?, ?, ?, ?)',
          [String(orderId), String(item.productId), sellerId ? String(sellerId) : null, String(item.quantity), String(item.price)]
        );
        await conn.execute(
          'UPDATE products SET stock = stock - ? WHERE id = ?',
          [String(item.quantity), String(item.productId)]
        );
      }
    }

    // If online payment with paidAmount, distribute to first order
    if (paidAmount && createdOrderIds.length > 0) {
      await conn.execute(
        'UPDATE orders SET paidAmount = ? WHERE id = ?',
        [String(paidAmount), String(createdOrderIds[0])]
      );
    }

    await conn.commit();

    // Return all created orders
    const [created] = await conn.execute(
      `SELECT * FROM orders WHERE id IN (${createdOrderIds.map(() => '?').join(',')}) ORDER BY id ASC`,
      createdOrderIds.map(String)
    );

    return NextResponse.json(
      { orders: created, ids: createdOrderIds },
      { status: 201 }
    );
  } catch (err) {
    await conn.rollback();
    console.error('Failed to create order:', err);
    return NextResponse.json({ error: 'Failed to create order' }, { status: 500 });
  } finally {
    conn.release();
  }
}
