import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

// Public endpoint - returns non-sensitive settings
export async function GET() {
  try {
    const rows = await query('SELECT settingKey, value FROM settings WHERE settingKey IN (?, ?)', [
      'subscriptionEnabled',
      'codEnabled',
    ]);
    const settings = {};
    for (const row of rows) {
      settings[row.settingKey] = row.value;
    }
    return NextResponse.json(settings);
  } catch (error) {
    console.error('Public settings error:', error);
    return NextResponse.json({ error: 'Failed to fetch settings' }, { status: 500 });
  }
}
