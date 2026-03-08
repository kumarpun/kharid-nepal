import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { requireAuth } from '@/lib/auth';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const category = searchParams.get('category') || '';
    const condition = searchParams.get('condition') || '';
    const minPrice = searchParams.get('minPrice') || '';
    const maxPrice = searchParams.get('maxPrice') || '';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '12');
    const approved = searchParams.get('approved');
    const sellerId = searchParams.get('sellerId') || '';

    const offset = (page - 1) * limit;
    const conditions = [];
    const params = [];

    if (search) {
      conditions.push('(LOWER(p.name) LIKE LOWER(?) OR LOWER(p.description) LIKE LOWER(?))');
      params.push(`%${search}%`, `%${search}%`);
    }

    if (category) {
      const cats = category.split(',');
      conditions.push(`p.category IN (${cats.map(() => '?').join(',')})`);
      params.push(...cats);
    }

    if (condition) {
      const conds = condition.split(',');
      conditions.push(`p.condition_status IN (${conds.map(() => '?').join(',')})`);
      params.push(...conds);
    }

    if (minPrice) {
      conditions.push('p.price >= ?');
      params.push(parseFloat(minPrice));
    }

    if (maxPrice) {
      conditions.push('p.price <= ?');
      params.push(parseFloat(maxPrice));
    }

    const location = searchParams.get('location') || '';
    if (location) {
      conditions.push('LOWER(p.location) LIKE LOWER(?)');
      params.push(`%${location}%`);
    }

    if (sellerId) {
      conditions.push('p.sellerId = ?');
      params.push(parseInt(sellerId));
    }

    if (approved !== null && approved !== undefined && approved !== '') {
      conditions.push('p.isApproved = ?');
      params.push(parseInt(approved));
    } else if (!sellerId) {
      conditions.push('p.isApproved = 1');
    }

    conditions.push('p.isActive = 1');

    const whereClause = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';

    const countParams = [...params];
    const countRows = await query(
      `SELECT COUNT(*) as total FROM products p ${whereClause}`,
      countParams
    );
    const total = countRows[0].total;

    params.push(limit, offset);
    const products = await query(
      `SELECT p.* FROM products p ${whereClause} ORDER BY p.created_at DESC LIMIT ? OFFSET ?`,
      params
    );

    return NextResponse.json({
      products,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error('Products GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch products' }, { status: 500 });
  }
}

export async function POST(request) {
  const auth = requireAuth(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    // Check if subscription is required
    const subSetting = await query("SELECT value FROM settings WHERE settingKey = 'subscriptionEnabled'");
    const subscriptionRequired = !subSetting.length || subSetting[0].value !== 'false';

    if (subscriptionRequired) {
      const subs = await query(
        "SELECT * FROM subscriptions WHERE userId = ? AND status = 'active' AND endDate > NOW() LIMIT 1",
        [auth.user.id]
      );
      if (!subs.length) {
        return NextResponse.json({ error: 'subscription_required', message: 'Active subscription required to sell products' }, { status: 403 });
      }
    }

    const body = await request.json();
    const { name, description, price, images, category, condition_status, stock, location } = body;

    if (!name || !price) {
      return NextResponse.json({ error: 'Name and price are required' }, { status: 400 });
    }

    const result = await query(
      `INSERT INTO products (name, description, price, images, category, condition_status, sellerId, sellerName, stock, location, isActive, isApproved)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0)`,
      [
        name,
        description || '',
        parseFloat(price),
        JSON.stringify(images || []),
        category || '',
        condition_status || 'good',
        auth.user.id,
        auth.user.name || auth.user.email,
        parseInt(stock) || 1,
        location || '',
      ]
    );

    return NextResponse.json({ id: result.insertId, message: 'Product created, pending approval' }, { status: 201 });
  } catch (error) {
    console.error('Products POST error:', error);
    return NextResponse.json({ error: 'Failed to create product' }, { status: 500 });
  }
}
