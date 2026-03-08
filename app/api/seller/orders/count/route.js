import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { query } from '@/lib/db';

export async function GET(request) {
  const auth = requireAuth(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const rows = await query(
      "SELECT COUNT(*) as count FROM order_items WHERE sellerId = ? AND status = 'pending'",
      [auth.user.id]
    );
    return NextResponse.json({ count: rows[0].count });
  } catch (err) {
    console.error('Seller orders count error:', err);
    return NextResponse.json({ count: 0 });
  }
}
