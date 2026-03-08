import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { query } from '@/lib/db';

export async function GET(request) {
  const auth = requireAuth(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const sales = await query(
      `SELECT oi.id as itemId, oi.orderId, oi.productId, oi.quantity, oi.price, oi.status as itemStatus,
              p.name as productName, p.images as productImages,
              o.id as orderId, o.status as orderStatus, o.shippingName, o.shippingPhone,
              o.shippingAddress, o.shippingCity, o.shippingState, o.shippingZip,
              o.paymentMethod, o.paymentStatus, o.created_at,
              u.name as buyerName, u.phone as buyerPhone, u.email as buyerEmail
       FROM order_items oi
       JOIN orders o ON oi.orderId = o.id
       JOIN products p ON oi.productId = p.id
       JOIN users u ON o.userId = u.id
       WHERE oi.sellerId = ?
       ORDER BY o.created_at DESC`,
      [auth.user.id]
    );

    return NextResponse.json(sales);
  } catch (err) {
    console.error('Seller orders GET error:', err);
    return NextResponse.json({ error: 'Failed to fetch sales' }, { status: 500 });
  }
}
