import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { query } from '@/lib/db';

// GET - get messages for a conversation
export async function GET(request, { params }) {
  const auth = requireAuth(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { id } = await params;

    // Verify user is part of conversation
    const convos = await query(
      'SELECT * FROM conversations WHERE id = ? AND (user1Id = ? OR user2Id = ?)',
      [id, auth.user.id, auth.user.id]
    );

    if (!convos.length) {
      return NextResponse.json({ error: 'Conversation not found' }, { status: 404 });
    }

    const conversation = convos[0];

    // Get messages
    const messages = await query(
      `SELECT m.*, u.name as senderName
       FROM messages m
       LEFT JOIN users u ON m.senderId = u.id
       WHERE m.conversationId = ?
       ORDER BY m.created_at ASC`,
      [id]
    );

    // Mark unread messages as read
    await query(
      'UPDATE messages SET isRead = 1 WHERE conversationId = ? AND senderId != ? AND isRead = 0',
      [id, auth.user.id]
    );

    // Get other user info
    const otherUserId = conversation.user1Id === auth.user.id ? conversation.user2Id : conversation.user1Id;
    const otherUsers = await query('SELECT id, name, phone FROM users WHERE id = ?', [otherUserId]);

    // Get product info if applicable
    let product = null;
    if (conversation.productId) {
      const products = await query('SELECT id, name, images, price FROM products WHERE id = ?', [conversation.productId]);
      if (products.length) product = products[0];
    }

    return NextResponse.json({
      conversation,
      messages,
      otherUser: otherUsers[0] || null,
      product,
    });
  } catch (err) {
    console.error('Chat messages error:', err);
    return NextResponse.json({ error: 'Failed to fetch messages' }, { status: 500 });
  }
}

// POST - send a message
export async function POST(request, { params }) {
  const auth = requireAuth(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { id } = await params;

    // Check if subscription is required
    const subSetting = await query("SELECT value FROM settings WHERE settingKey = 'subscriptionEnabled'");
    const subscriptionRequired = !subSetting.length || subSetting[0].value !== 'false';

    if (subscriptionRequired) {
      const subs = await query(
        "SELECT * FROM subscriptions WHERE userId = ? AND status = 'active' AND endDate > NOW() LIMIT 1",
        [auth.user.id]
      );
      if (!subs.length) {
        return NextResponse.json({ error: 'subscription_required', message: 'Active subscription required to send messages' }, { status: 403 });
      }
    }
    const { message } = await request.json();

    if (!message || !message.trim()) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    // Verify user is part of conversation
    const convos = await query(
      'SELECT * FROM conversations WHERE id = ? AND (user1Id = ? OR user2Id = ?)',
      [id, auth.user.id, auth.user.id]
    );

    if (!convos.length) {
      return NextResponse.json({ error: 'Conversation not found' }, { status: 404 });
    }

    // Insert message
    const result = await query(
      'INSERT INTO messages (conversationId, senderId, message) VALUES (?, ?, ?)',
      [id, auth.user.id, message.trim()]
    );

    // Update conversation lastMessage
    await query(
      'UPDATE conversations SET lastMessage = ?, lastMessageAt = NOW() WHERE id = ?',
      [message.trim().substring(0, 200), id]
    );

    const created = await query(
      `SELECT m.*, u.name as senderName FROM messages m LEFT JOIN users u ON m.senderId = u.id WHERE m.id = ?`,
      [result.insertId]
    );

    return NextResponse.json(created[0], { status: 201 });
  } catch (err) {
    console.error('Chat send error:', err);
    return NextResponse.json({ error: 'Failed to send message' }, { status: 500 });
  }
}
