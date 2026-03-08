import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { query, getConnection } from '@/lib/db';

export async function GET(request, { params }) {
  const auth = requireAdmin(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { id } = await params;

    const [order] = await query(
      `SELECT o.*, u.name as customerName, u.email as customerEmail, u.phone as customerPhone
       FROM orders o
       LEFT JOIN users u ON o.userId = u.id
       WHERE o.id = ?`,
      [id]
    );

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    const items = await query(
      `SELECT oi.*, p.name as productName, p.images as productImages
       FROM order_items oi
       LEFT JOIN products p ON oi.productId = p.id
       WHERE oi.orderId = ?`,
      [id]
    );

    return NextResponse.json({ ...order, items });
  } catch (error) {
    console.error('Admin order detail error:', error);
    return NextResponse.json({ error: 'Failed to fetch order' }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  const auth = requireAdmin(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { id } = await params;
    const body = await request.json();
    const { status, paymentStatus, cancelReason } = body;

    const fields = [];
    const values = [];

    if (status !== undefined) { fields.push('status = ?'); values.push(status); }
    if (paymentStatus !== undefined) { fields.push('paymentStatus = ?'); values.push(paymentStatus); }
    if (cancelReason !== undefined) { fields.push('cancelReason = ?'); values.push(cancelReason); }

    if (fields.length === 0) {
      return NextResponse.json({ error: 'No fields to update' }, { status: 400 });
    }

    values.push(id);
    await query(`UPDATE orders SET ${fields.join(', ')} WHERE id = ?`, values);

    return NextResponse.json({ message: 'Order updated' });
  } catch (error) {
    console.error('Admin update order error:', error);
    return NextResponse.json({ error: 'Failed to update order' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const auth = requireAdmin(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const conn = await getConnection();

  try {
    const { id } = await params;
    await conn.beginTransaction();

    const [items] = await conn.execute('SELECT * FROM order_items WHERE orderId = ?', [id]);

    for (const item of items) {
      await conn.execute(
        'UPDATE products SET stock = stock + ? WHERE id = ?',
        [item.quantity, item.productId]
      );
    }

    await conn.execute('DELETE FROM order_items WHERE orderId = ?', [id]);
    await conn.execute('DELETE FROM orders WHERE id = ?', [id]);

    await conn.commit();
    return NextResponse.json({ message: 'Order deleted and stock restored' });
  } catch (error) {
    await conn.rollback();
    console.error('Admin delete order error:', error);
    return NextResponse.json({ error: 'Failed to delete order' }, { status: 500 });
  } finally {
    conn.release();
  }
}
