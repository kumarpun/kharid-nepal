import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { query, getConnection } from '@/lib/db';

export async function GET(request, { params }) {
  const auth = requireAuth(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await params;

  try {
    const orders = await query('SELECT * FROM orders WHERE id = ?', [id]);
    if (!orders.length) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    const order = orders[0];

    // Only owner or admin can view
    if (order.userId !== auth.user.id && auth.user.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const items = await query(
      `SELECT oi.*, p.name as productName, p.images as productImages
       FROM order_items oi
       LEFT JOIN products p ON p.id = oi.productId
       WHERE oi.orderId = ?`,
      [id]
    );

    return NextResponse.json({ ...order, items });
  } catch (err) {
    console.error('Failed to fetch order:', err);
    return NextResponse.json({ error: 'Failed to fetch order' }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  const auth = requireAuth(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await params;

  try {
    const orders = await query('SELECT * FROM orders WHERE id = ?', [id]);
    if (!orders.length) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    const order = orders[0];

    if (order.userId !== auth.user.id && auth.user.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { action, cancelReason, returnReason, returnImage } = body;

    if (action === 'cancel') {
      if (order.status !== 'pending') {
        return NextResponse.json({ error: 'Only pending orders can be cancelled' }, { status: 400 });
      }

      const conn = await getConnection();
      try {
        await conn.beginTransaction();

        await conn.execute(
          'UPDATE orders SET status = ?, cancelReason = ? WHERE id = ?',
          ['cancelled', cancelReason || null, id]
        );

        // Restore stock
        const [items] = await conn.execute('SELECT productId, quantity FROM order_items WHERE orderId = ?', [id]);
        for (const item of items) {
          await conn.execute('UPDATE products SET stock = stock + ? WHERE id = ?', [item.quantity, item.productId]);
        }

        await conn.commit();
        conn.release();
      } catch (err) {
        await conn.rollback();
        conn.release();
        throw err;
      }

      const updated = await query('SELECT * FROM orders WHERE id = ?', [id]);
      return NextResponse.json(updated[0]);
    }

    if (action === 'received') {
      if (order.status !== 'delivered') {
        return NextResponse.json({ error: 'Only delivered orders can be marked as received' }, { status: 400 });
      }

      await query('UPDATE orders SET status = ? WHERE id = ?', ['received', id]);
      await query("UPDATE order_items SET status = 'received' WHERE orderId = ?", [id]);
      const updated = await query('SELECT * FROM orders WHERE id = ?', [id]);
      return NextResponse.json(updated[0]);
    }

    if (action === 'return') {
      if (order.status !== 'delivered' && order.status !== 'received') {
        return NextResponse.json({ error: 'Only delivered or received orders can be returned' }, { status: 400 });
      }

      if (!returnReason) {
        return NextResponse.json({ error: 'Return reason is required' }, { status: 400 });
      }

      await query(
        'UPDATE orders SET status = ?, returnReason = ?, returnImage = ? WHERE id = ?',
        ['returned', returnReason, returnImage || null, id]
      );

      const updated = await query('SELECT * FROM orders WHERE id = ?', [id]);
      return NextResponse.json(updated[0]);
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (err) {
    console.error('Failed to update order:', err);
    return NextResponse.json({ error: 'Failed to update order' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const auth = requireAuth(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  if (auth.user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;
  const conn = await getConnection();

  try {
    await conn.beginTransaction();

    const [orders] = await conn.execute('SELECT * FROM orders WHERE id = ?', [id]);
    if (!orders.length) {
      await conn.rollback();
      conn.release();
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // Restore stock
    const [items] = await conn.execute('SELECT productId, quantity FROM order_items WHERE orderId = ?', [id]);
    for (const item of items) {
      await conn.execute('UPDATE products SET stock = stock + ? WHERE id = ?', [item.quantity, item.productId]);
    }

    await conn.execute('DELETE FROM order_items WHERE orderId = ?', [id]);
    await conn.execute('DELETE FROM orders WHERE id = ?', [id]);

    await conn.commit();
    conn.release();

    return NextResponse.json({ message: 'Order deleted' });
  } catch (err) {
    await conn.rollback();
    conn.release();
    console.error('Failed to delete order:', err);
    return NextResponse.json({ error: 'Failed to delete order' }, { status: 500 });
  }
}
