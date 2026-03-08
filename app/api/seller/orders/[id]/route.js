import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { query } from '@/lib/db';

export async function GET(request, { params }) {
  const auth = requireAuth(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { id } = await params;

    const rows = await query(
      `SELECT oi.id as itemId, oi.orderId, oi.productId, oi.quantity, oi.price, oi.status as itemStatus,
              p.name as productName, p.images as productImages,
              o.status as orderStatus, o.shippingName, o.shippingPhone,
              o.shippingAddress, o.shippingCity, o.shippingState, o.shippingZip,
              o.paymentMethod, o.paymentStatus, o.created_at, o.total, o.deliveryCharge,
              u.name as buyerName, u.phone as buyerPhone, u.email as buyerEmail
       FROM order_items oi
       JOIN orders o ON oi.orderId = o.id
       JOIN products p ON oi.productId = p.id
       JOIN users u ON o.userId = u.id
       WHERE oi.id = ? AND oi.sellerId = ?`,
      [id, auth.user.id]
    );

    if (!rows.length) {
      return NextResponse.json({ error: 'Sale not found' }, { status: 404 });
    }

    return NextResponse.json(rows[0]);
  } catch (err) {
    console.error('Seller order detail error:', err);
    return NextResponse.json({ error: 'Failed to fetch sale detail' }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  const auth = requireAuth(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { id } = await params;
    const { status } = await request.json();

    if (!['pending', 'shipped', 'delivered'].includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }

    // Verify ownership
    const rows = await query(
      'SELECT * FROM order_items WHERE id = ? AND sellerId = ?',
      [id, auth.user.id]
    );

    if (!rows.length) {
      return NextResponse.json({ error: 'Sale not found' }, { status: 404 });
    }

    await query('UPDATE order_items SET status = ? WHERE id = ?', [status, id]);

    // Sync order-level status based on all items in the order
    const orderId = rows[0].orderId;
    const allItems = await query('SELECT status FROM order_items WHERE orderId = ?', [orderId]);

    const allDelivered = allItems.every((i) => i.status === 'delivered');
    const allShippedOrDelivered = allItems.every((i) => i.status === 'shipped' || i.status === 'delivered');
    const anyShipped = allItems.some((i) => i.status === 'shipped' || i.status === 'delivered');

    // Get current order status
    const orderRows = await query('SELECT status FROM orders WHERE id = ?', [orderId]);
    const currentOrderStatus = orderRows[0]?.status;

    // Only auto-update if order is in pending/confirmed/shipped state (don't override cancelled/returned)
    if (['pending', 'confirmed', 'shipped'].includes(currentOrderStatus)) {
      if (allDelivered) {
        await query("UPDATE orders SET status = 'delivered' WHERE id = ?", [orderId]);
      } else if (allShippedOrDelivered) {
        await query("UPDATE orders SET status = 'shipped' WHERE id = ?", [orderId]);
      } else if (anyShipped) {
        await query("UPDATE orders SET status = 'confirmed' WHERE id = ?", [orderId]);
      }
    }

    return NextResponse.json({ message: 'Status updated' });
  } catch (err) {
    console.error('Seller order update error:', err);
    return NextResponse.json({ error: 'Failed to update status' }, { status: 500 });
  }
}
