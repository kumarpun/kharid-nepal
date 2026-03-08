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
      `SELECT COUNT(*) as count FROM messages m
       JOIN conversations c ON m.conversationId = c.id
       WHERE m.senderId != ? AND m.isRead = 0
       AND (c.user1Id = ? OR c.user2Id = ?)`,
      [auth.user.id, auth.user.id, auth.user.id]
    );
    return NextResponse.json({ count: rows[0].count });
  } catch (err) {
    console.error('Unread count error:', err);
    return NextResponse.json({ count: 0 });
  }
}
