import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { query } from '@/lib/db';

export async function GET(request) {
  const auth = requireAdmin(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const cities = await query('SELECT * FROM cities_delivery ORDER BY name ASC');
    return NextResponse.json(cities);
  } catch (error) {
    console.error('Admin cities error:', error);
    return NextResponse.json({ error: 'Failed to fetch cities' }, { status: 500 });
  }
}

export async function POST(request) {
  const auth = requireAdmin(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const { name, deliveryCharge } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'City name is required' }, { status: 400 });
    }

    const result = await query(
      'INSERT INTO cities_delivery (name, deliveryCharge) VALUES (?, ?)',
      [name.trim(), deliveryCharge || 0]
    );

    return NextResponse.json({ id: result.insertId, name: name.trim(), deliveryCharge: deliveryCharge || 0 }, { status: 201 });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return NextResponse.json({ error: 'City already exists' }, { status: 409 });
    }
    console.error('Admin create city error:', error);
    return NextResponse.json({ error: 'Failed to create city' }, { status: 500 });
  }
}
