import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { query } from '@/lib/db';

export async function GET(request) {
  const auth = requireAdmin(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const status = searchParams.get('status');
    const offset = (page - 1) * limit;

    let whereClause = '';
    const queryParams = [];

    if (status) {
      whereClause = 'WHERE o.status = ?';
      queryParams.push(status);
    }

    const orders = await query(
      `SELECT o.*, u.name as customerName, u.email as customerEmail
       FROM orders o
       LEFT JOIN users u ON o.userId = u.id
       ${whereClause}
       ORDER BY o.created_at DESC
       LIMIT ? OFFSET ?`,
      [...queryParams, limit, offset]
    );

    const [countResult] = await query(
      `SELECT COUNT(*) as total FROM orders o ${whereClause}`,
      queryParams
    );

    return NextResponse.json({
      orders,
      total: countResult.total,
      page,
      totalPages: Math.ceil(countResult.total / limit),
    });
  } catch (error) {
    console.error('Admin orders error:', error);
    return NextResponse.json({ error: 'Failed to fetch orders' }, { status: 500 });
  }
}
