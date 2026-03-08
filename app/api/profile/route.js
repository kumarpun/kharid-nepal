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
      'SELECT id, name, email, phone, address, city, state, zip, role, created_at FROM users WHERE id = ?',
      [auth.user.id]
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    return NextResponse.json(rows[0]);
  } catch (error) {
    console.error('Profile fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch profile' }, { status: 500 });
  }
}

export async function PUT(request) {
  const auth = requireAuth(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const { name, phone, address, city, state, zip } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    }

    await query(
      'UPDATE users SET name = ?, phone = ?, address = ?, city = ?, state = ?, zip = ? WHERE id = ?',
      [name.trim(), phone || null, address || null, city || null, state || null, zip || null, auth.user.id]
    );

    const rows = await query(
      'SELECT id, name, email, phone, address, city, state, zip, role, created_at FROM users WHERE id = ?',
      [auth.user.id]
    );

    return NextResponse.json(rows[0]);
  } catch (error) {
    console.error('Profile update error:', error);
    return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 });
  }
}
