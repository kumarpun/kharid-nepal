'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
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

export default function ChatPage() {
  const { id } = useParams();
  const router = useRouter();
  const [messages, setMessages] = useState([]);
  const [otherUser, setOtherUser] = useState(null);
  const [product, setProduct] = useState(null);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const chatContainerRef = useRef(null);
  const shouldScrollRef = useRef(true);
  const currentUser = getUser();

  const scrollToBottom = () => {
    if (shouldScrollRef.current && chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
      shouldScrollRef.current = false;
    }
  };

  const fetchMessages = () => {
    authFetch(`/api/chat/${id}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.error) return;
        setMessages(data.messages || []);
        setOtherUser(data.otherUser);
        setProduct(data.product);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!currentUser) {
      router.replace('/login');
      return;
    }

    fetchMessages();
    const interval = setInterval(fetchMessages, 5000);
    return () => clearInterval(interval);
  }, [id, router]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || sending) return;

    setSending(true);
    try {
      const res = await authFetch(`/api/chat/${id}`, {
        method: 'POST',
        body: JSON.stringify({ message: newMessage.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        shouldScrollRef.current = true;
        setMessages((prev) => [...prev, data]);
        setNewMessage('');
        window.dispatchEvent(new Event('chat-updated'));
      }
    } catch {
      // ignore
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-zinc-300 border-t-zinc-700 rounded-full animate-spin"></div>
      </div>
    );
  }

  const productImages = product ? parseImages(product.images) : [];

  return (
    <div className="max-w-2xl mx-auto px-4 py-4 flex flex-col" style={{ height: 'calc(100vh - 120px)' }}>
      {/* Header */}
      <div className="flex items-center gap-3 pb-4 border-b border-zinc-200">
        <Link href="/chat" className="text-zinc-500 hover:text-zinc-700">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </Link>
        <div className="w-10 h-10 rounded-full bg-zinc-200 flex items-center justify-center text-zinc-600 font-medium text-sm">
          {otherUser?.name?.[0]?.toUpperCase() || '?'}
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="font-semibold text-zinc-900 text-sm">{otherUser?.name || 'Unknown'}</h2>
          {otherUser?.phone && (
            <p className="text-xs text-zinc-500">{otherUser.phone}</p>
          )}
        </div>
      </div>

      {/* Product context */}
      {product && (
        <Link href={`/products/${product.id}`} className="flex items-center gap-3 p-3 bg-zinc-50 rounded-lg mt-3 hover:bg-zinc-100 transition-colors">
          {productImages.length > 0 ? (
            <img src={productImages[0]} alt={product.name} className="w-10 h-10 rounded object-cover" />
          ) : (
            <div className="w-10 h-10 rounded bg-zinc-200 flex items-center justify-center text-zinc-400 text-xs">No img</div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-zinc-800 truncate">{product.name}</p>
            <p className="text-xs text-zinc-500">Rs. {Number(product.price).toLocaleString()}</p>
          </div>
        </Link>
      )}

      {/* Messages */}
      <div ref={chatContainerRef} className="flex-1 overflow-y-auto py-4">
        <div className="flex flex-col justify-end min-h-full space-y-3">
          {messages.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-sm text-zinc-400">No messages yet. Say hello!</p>
            </div>
          ) : (
            messages.map((msg) => {
              const isMe = String(msg.senderId) === String(currentUser?.id);
              return (
                <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[75%] px-4 py-2 rounded-2xl ${isMe ? 'bg-zinc-700 text-white rounded-br-md' : 'bg-zinc-100 text-zinc-800 rounded-bl-md'}`}>
                    <p className="text-sm whitespace-pre-wrap break-words">{msg.message}</p>
                    <p className={`text-[10px] mt-1 ${isMe ? 'text-zinc-300' : 'text-zinc-400'}`}>
                      {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              );
            })
          )}
          <div />
        </div>
      </div>

      {/* Input */}
      <form onSubmit={handleSend} className="flex gap-2 pt-3 border-t border-zinc-200">
        <input
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder="Type a message..."
          className="flex-1 px-4 py-2.5 border border-zinc-300 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
        />
        <button
          type="submit"
          disabled={!newMessage.trim() || sending}
          className="px-5 py-2.5 bg-zinc-700 text-white rounded-full text-sm hover:bg-zinc-600 disabled:opacity-50 transition-colors"
        >
          Send
        </button>
      </form>
    </div>
  );
}
