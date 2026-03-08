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
      `SELECT o.*, COUNT(oi.id) as itemCount
       FROM orders o
       LEFT JOIN order_items oi ON oi.orderId = o.id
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

    // Calculate subtotal from items
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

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

    const total = subtotal + deliveryCharge;

    // Determine payment status
    let paymentStatus = 'unpaid';
    if (paymentMethod === 'online' && paymentScreenshot) {
      paymentStatus = 'review';
    }

    // Create order
    const [orderResult] = await conn.execute(
      `INSERT INTO orders (userId, status, total, shippingName, shippingPhone, shippingAddress,
        shippingCity, shippingState, shippingZip, paymentMethod, paymentScreenshot, paidAmount,
        paymentStatus, deliveryCharge)
       VALUES (?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        auth.user.id, total, shippingName || '', shippingPhone, shippingAddress,
        shippingCity || '', shippingState || '', shippingZip || '',
        paymentMethod || 'cod', paymentScreenshot || null,
        paidAmount || 0, paymentStatus, deliveryCharge,
      ]
    );

    const orderId = orderResult.insertId;

    // Create order items and decrement stock
    for (const item of items) {
      // Get sellerId from product
      const [prodRows] = await conn.execute(
        'SELECT sellerId FROM products WHERE id = ?',
        [String(item.productId)]
      );
      const sellerId = prodRows.length ? prodRows[0].sellerId : null;

      await conn.execute(
        'INSERT INTO order_items (orderId, productId, sellerId, quantity, price) VALUES (?, ?, ?, ?, ?)',
        [String(orderId), String(item.productId), sellerId ? String(sellerId) : null, String(item.quantity), String(item.price)]
      );
      await conn.execute(
        'UPDATE products SET stock = stock - ? WHERE id = ?',
        [String(item.quantity), String(item.productId)]
      );
    }

    await conn.commit();

    const [created] = await conn.execute('SELECT * FROM orders WHERE id = ?', [orderId]);

    return NextResponse.json(created[0], { status: 201 });
  } catch (err) {
    await conn.rollback();
    console.error('Failed to create order:', err);
    return NextResponse.json({ error: 'Failed to create order' }, { status: 500 });
  } finally {
    conn.release();
  }
}
