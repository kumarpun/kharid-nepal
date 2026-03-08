import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET() {
  try {
    const cities = await query('SELECT * FROM cities_delivery ORDER BY name ASC');
    return NextResponse.json(cities);
  } catch (err) {
    console.error('Failed to fetch cities:', err);
    return NextResponse.json({ error: 'Failed to fetch cities' }, { status: 500 });
  }
}
