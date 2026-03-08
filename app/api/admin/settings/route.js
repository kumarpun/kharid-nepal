import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { query } from '@/lib/db';

export async function GET(request) {
  const auth = requireAdmin(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const rows = await query('SELECT settingKey, value FROM settings');
    const settings = {};
    for (const row of rows) {
      settings[row.settingKey] = row.value;
    }
    return NextResponse.json(settings);
  } catch (error) {
    console.error('Admin settings error:', error);
    return NextResponse.json({ error: 'Failed to fetch settings' }, { status: 500 });
  }
}

export async function PUT(request) {
  const auth = requireAdmin(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await request.json();

    for (const [key, value] of Object.entries(body)) {
      await query(
        `INSERT INTO settings (settingKey, value) VALUES (?, ?)
         ON DUPLICATE KEY UPDATE value = ?`,
        [key, String(value), String(value)]
      );
    }

    return NextResponse.json({ message: 'Settings updated' });
  } catch (error) {
    console.error('Admin update settings error:', error);
    return NextResponse.json({ error: 'Failed to update settings' }, { status: 500 });
  }
}
