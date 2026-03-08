import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { query } from '@/lib/db';

// GET - check current user's subscription status
export async function GET(request) {
  const auth = requireAuth(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const rows = await query(
      "SELECT * FROM subscriptions WHERE userId = ? AND status = 'active' AND endDate > NOW() ORDER BY endDate DESC LIMIT 1",
      [auth.user.id]
    );

    if (rows.length > 0) {
      return NextResponse.json({ active: true, subscription: rows[0] });
    }

    // Check if there's a pending subscription
    const pending = await query(
      "SELECT * FROM subscriptions WHERE userId = ? AND status = 'pending' ORDER BY created_at DESC LIMIT 1",
      [auth.user.id]
    );

    if (pending.length > 0) {
      return NextResponse.json({ active: false, pending: true, subscription: pending[0] });
    }

    return NextResponse.json({ active: false, pending: false });
  } catch (err) {
    console.error('Subscription check error:', err);
    return NextResponse.json({ error: 'Failed to check subscription' }, { status: 500 });
  }
}

// POST - create a new subscription request
export async function POST(request) {
  const auth = requireAuth(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { plan, paymentScreenshot, paidAmount } = await request.json();

    if (!plan || !['basic', 'premium'].includes(plan)) {
      return NextResponse.json({ error: 'Invalid plan' }, { status: 400 });
    }

    if (!paymentScreenshot) {
      return NextResponse.json({ error: 'Payment screenshot is required' }, { status: 400 });
    }

    // Check if user already has an active subscription
    const existing = await query(
      "SELECT * FROM subscriptions WHERE userId = ? AND status = 'active' AND endDate > NOW()",
      [auth.user.id]
    );

    if (existing.length > 0) {
      return NextResponse.json({ error: 'You already have an active subscription' }, { status: 400 });
    }

    // Check if there's already a pending request
    const pending = await query(
      "SELECT * FROM subscriptions WHERE userId = ? AND status = 'pending'",
      [auth.user.id]
    );

    if (pending.length > 0) {
      return NextResponse.json({ error: 'You already have a pending subscription request' }, { status: 400 });
    }

    const result = await query(
      'INSERT INTO subscriptions (userId, plan, status, paymentScreenshot, paidAmount) VALUES (?, ?, ?, ?, ?)',
      [auth.user.id, plan, 'pending', paymentScreenshot, paidAmount || 0]
    );

    const created = await query('SELECT * FROM subscriptions WHERE id = ?', [result.insertId]);
    return NextResponse.json(created[0], { status: 201 });
  } catch (err) {
    console.error('Subscription create error:', err);
    return NextResponse.json({ error: 'Failed to create subscription' }, { status: 500 });
  }
}
