import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { query } from '@/lib/db';

export async function GET(request) {
  const auth = requireAdmin(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const [products] = await query('SELECT COUNT(*) as count FROM products');
    const [orders] = await query('SELECT COUNT(*) as count FROM orders');
    const [pending] = await query("SELECT COUNT(*) as count FROM orders WHERE status = 'pending'");
    const [users] = await query('SELECT COUNT(*) as count FROM users');
    const [pendingListings] = await query('SELECT COUNT(*) as count FROM products WHERE isApproved = 0');

    return NextResponse.json({
      totalProducts: products.count,
      totalOrders: orders.count,
      pendingOrders: pending.count,
      totalUsers: users.count,
      pendingListings: pendingListings.count,
    });
  } catch (error) {
    console.error('Stats error:', error);
    return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 });
  }
}
