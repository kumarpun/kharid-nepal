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
    const offset = (page - 1) * limit;

    const products = await query(
      'SELECT * FROM products ORDER BY created_at DESC LIMIT ? OFFSET ?',
      [limit, offset]
    );

    const [countResult] = await query('SELECT COUNT(*) as total FROM products');

    return NextResponse.json({
      products,
      total: countResult.total,
      page,
      totalPages: Math.ceil(countResult.total / limit),
    });
  } catch (error) {
    console.error('Admin products error:', error);
    return NextResponse.json({ error: 'Failed to fetch products' }, { status: 500 });
  }
}

export async function POST(request) {
  const auth = requireAdmin(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const { name, description, price, category, condition_status, location, images, stock } = body;

    if (!name || !price) {
      return NextResponse.json({ error: 'Name and price are required' }, { status: 400 });
    }

    const result = await query(
      `INSERT INTO products (name, description, price, category, condition_status, location, images, stock, sellerId, sellerName, isApproved)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        name,
        description || null,
        price,
        category || null,
        condition_status || 'good',
        location || null,
        JSON.stringify(images || []),
        stock || 1,
        auth.user.id,
        auth.user.name || 'Admin',
      ]
    );

    return NextResponse.json({ id: result.insertId, message: 'Product created' }, { status: 201 });
  } catch (error) {
    console.error('Admin create product error:', error);
    return NextResponse.json({ error: 'Failed to create product' }, { status: 500 });
  }
}
