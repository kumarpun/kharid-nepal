'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getUser, authFetch } from '@/lib/auth-client';

function parseImages(images) {
  if (!images) return [];
  try {
    return typeof images === 'string' ? JSON.parse(images) : images;
  } catch {
    return [];
  }
}

export default function ChatListPage() {
  const router = useRouter();
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const currentUser = getUser();

  useEffect(() => {
    if (!currentUser) {
      router.replace('/login');
      return;
    }

    const fetchConversations = () => {
      authFetch('/api/chat')
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data)) setConversations(data);
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    };

    fetchConversations();
    const interval = setInterval(fetchConversations, 10000);
    return () => clearInterval(interval);
  }, [router]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-zinc-300 border-t-zinc-700 rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-zinc-800 mb-6">Messages</h1>

      {conversations.length === 0 ? (
        <div className="text-center py-12">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mx-auto text-zinc-300 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
          <p className="text-zinc-500">No conversations yet.</p>
          <p className="text-sm text-zinc-400 mt-1">Start chatting by visiting a product and clicking "Chat with Seller".</p>
        </div>
      ) : (
        <div className="space-y-2">
          {conversations.map((conv) => {
            const images = parseImages(conv.productImages);
            return (
              <Link
                key={conv.id}
                href={`/chat/${conv.id}`}
                className="flex gap-3 p-4 border border-zinc-200 rounded-lg hover:bg-zinc-50 transition-colors"
              >
                <div className="w-12 h-12 rounded-full bg-zinc-200 flex items-center justify-center text-zinc-600 font-medium text-sm flex-shrink-0">
                  {conv.otherUserName?.[0]?.toUpperCase() || '?'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h3 className="font-medium text-zinc-900 text-sm">{conv.otherUserName || 'Unknown'}</h3>
                    <span className="text-xs text-zinc-400">
                      {conv.lastMessageAt ? new Date(conv.lastMessageAt).toLocaleDateString() : ''}
                    </span>
                  </div>
                  {conv.productName && (
                    <p className="text-xs text-zinc-500 mt-0.5">Re: {conv.productName}</p>
                  )}
                  <p className="text-sm text-zinc-500 truncate mt-0.5">
                    {conv.lastMessage || 'No messages yet'}
                  </p>
                </div>
                {conv.unreadCount > 0 && (
                  <div className="flex items-center">
                    <span className="w-5 h-5 bg-zinc-700 text-white text-xs rounded-full flex items-center justify-center">
                      {conv.unreadCount}
                    </span>
                  </div>
                )}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
