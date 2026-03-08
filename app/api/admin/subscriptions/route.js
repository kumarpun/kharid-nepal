import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { query } from '@/lib/db';

// GET - list all subscriptions (admin)
export async function GET(request) {
  const auth = requireAdmin(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const subscriptions = await query(
      `SELECT s.*, u.name as userName, u.email as userEmail, u.phone as userPhone
       FROM subscriptions s
       LEFT JOIN users u ON s.userId = u.id
       ORDER BY s.created_at DESC`
    );
    return NextResponse.json(subscriptions);
  } catch (err) {
    console.error('Admin subscriptions error:', err);
    return NextResponse.json({ error: 'Failed to fetch subscriptions' }, { status: 500 });
  }
}
