import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { query } from '@/lib/db';

// GET - list conversations for current user
export async function GET(request) {
  const auth = requireAuth(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const conversations = await query(
      `SELECT c.*,
              CASE WHEN c.user1Id = ? THEN c.user2Id ELSE c.user1Id END as otherUserId,
              CASE WHEN c.user1Id = ? THEN u2.name ELSE u1.name END as otherUserName,
              p.name as productName, p.images as productImages,
              (SELECT COUNT(*) FROM messages m WHERE m.conversationId = c.id AND m.senderId != ? AND m.isRead = 0) as unreadCount
       FROM conversations c
       LEFT JOIN users u1 ON c.user1Id = u1.id
       LEFT JOIN users u2 ON c.user2Id = u2.id
       LEFT JOIN products p ON c.productId = p.id
       WHERE c.user1Id = ? OR c.user2Id = ?
       ORDER BY c.lastMessageAt DESC`,
      [auth.user.id, auth.user.id, auth.user.id, auth.user.id, auth.user.id]
    );
    return NextResponse.json(conversations);
  } catch (err) {
    console.error('Chat list error:', err);
    return NextResponse.json({ error: 'Failed to fetch conversations' }, { status: 500 });
  }
}

// POST - start or get existing conversation
export async function POST(request) {
  const auth = requireAuth(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { sellerId, productId } = await request.json();

    if (!sellerId) {
      return NextResponse.json({ error: 'Seller ID is required' }, { status: 400 });
    }

    if (String(sellerId) === String(auth.user.id)) {
      return NextResponse.json({ error: 'Cannot chat with yourself' }, { status: 400 });
    }

    // Check if subscription is required
    const subSetting = await query("SELECT value FROM settings WHERE settingKey = 'subscriptionEnabled'");
    const subscriptionRequired = !subSetting.length || subSetting[0].value !== 'false';

    if (subscriptionRequired) {
      const subs = await query(
        "SELECT * FROM subscriptions WHERE userId = ? AND status = 'active' AND endDate > NOW() LIMIT 1",
        [auth.user.id]
      );
      if (!subs.length) {
        return NextResponse.json({ error: 'subscription_required', message: 'Active subscription required to chat' }, { status: 403 });
      }
    }

    // Check if conversation already exists between these users for this product
    let conversations;
    if (productId) {
      conversations = await query(
        `SELECT * FROM conversations
         WHERE ((user1Id = ? AND user2Id = ?) OR (user1Id = ? AND user2Id = ?))
         AND productId = ?`,
        [auth.user.id, sellerId, sellerId, auth.user.id, productId]
      );
    } else {
      conversations = await query(
        `SELECT * FROM conversations
         WHERE ((user1Id = ? AND user2Id = ?) OR (user1Id = ? AND user2Id = ?))
         AND productId IS NULL`,
        [auth.user.id, sellerId, sellerId, auth.user.id]
      );
    }

    if (conversations.length > 0) {
      return NextResponse.json(conversations[0]);
    }

    // Create new conversation
    const result = await query(
      'INSERT INTO conversations (user1Id, user2Id, productId) VALUES (?, ?, ?)',
      [auth.user.id, sellerId, productId || null]
    );

    const created = await query('SELECT * FROM conversations WHERE id = ?', [result.insertId]);
    return NextResponse.json(created[0], { status: 201 });
  } catch (err) {
    console.error('Chat create error:', err);
    return NextResponse.json({ error: 'Failed to create conversation' }, { status: 500 });
  }
}
