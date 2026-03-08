import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { query } from '@/lib/db';

export async function PUT(request, { params }) {
  const auth = requireAdmin(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { id } = await params;
    const body = await request.json();
    const { name, deliveryCharge } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'City name is required' }, { status: 400 });
    }

    await query(
      'UPDATE cities_delivery SET name = ?, deliveryCharge = ? WHERE id = ?',
      [name.trim(), deliveryCharge || 0, id]
    );

    return NextResponse.json({ message: 'City updated' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return NextResponse.json({ error: 'City already exists' }, { status: 409 });
    }
    console.error('Admin update city error:', error);
    return NextResponse.json({ error: 'Failed to update city' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const auth = requireAdmin(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { id } = await params;
    await query('DELETE FROM cities_delivery WHERE id = ?', [id]);
    return NextResponse.json({ message: 'City deleted' });
  } catch (error) {
    console.error('Admin delete city error:', error);
    return NextResponse.json({ error: 'Failed to delete city' }, { status: 500 });
  }
}
