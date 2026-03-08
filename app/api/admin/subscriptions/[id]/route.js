import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { query } from '@/lib/db';

// PUT - approve/reject subscription (admin)
export async function PUT(request, { params }) {
  const auth = requireAdmin(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { id } = await params;
    const { action } = await request.json();

    const rows = await query('SELECT * FROM subscriptions WHERE id = ?', [id]);
    if (!rows.length) {
      return NextResponse.json({ error: 'Subscription not found' }, { status: 404 });
    }

    const sub = rows[0];

    if (action === 'approve') {
      if (sub.status !== 'pending') {
        return NextResponse.json({ error: 'Only pending subscriptions can be approved' }, { status: 400 });
      }

      // Set duration based on plan: basic = 90 days, premium = 365 days
      const days = sub.plan === 'premium' ? 365 : 90;

      await query(
        "UPDATE subscriptions SET status = 'active', startDate = NOW(), endDate = DATE_ADD(NOW(), INTERVAL ? DAY) WHERE id = ?",
        [days, id]
      );

      const updated = await query('SELECT * FROM subscriptions WHERE id = ?', [id]);
      return NextResponse.json(updated[0]);
    }

    if (action === 'reject') {
      await query("UPDATE subscriptions SET status = 'expired' WHERE id = ?", [id]);
      const updated = await query('SELECT * FROM subscriptions WHERE id = ?', [id]);
      return NextResponse.json(updated[0]);
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (err) {
    console.error('Admin subscription update error:', err);
    return NextResponse.json({ error: 'Failed to update subscription' }, { status: 500 });
  }
}
