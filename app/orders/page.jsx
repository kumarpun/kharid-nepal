'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getUser, authFetch } from '@/lib/auth-client';

const statusColors = {
  pending: 'bg-amber-100 text-amber-800',
  confirmed: 'bg-blue-100 text-blue-800',
  shipped: 'bg-indigo-100 text-indigo-800',
  delivered: 'bg-green-100 text-green-800',
  received: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
  returned: 'bg-red-100 text-red-800',
};

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const user = getUser();
    if (!user) {
      router.replace('/login');
      return;
    }

    authFetch('/api/orders')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setOrders(data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [router]);

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="text-zinc-500">Loading orders...</p>
      </div>
    );
  }

  if (!orders.length) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-semibold text-zinc-800 mb-2">No orders yet</h2>
        <p className="text-zinc-500 mb-6">You haven&apos;t placed any orders.</p>
        <button
          onClick={() => router.push('/shop')}
          className="px-6 py-2 bg-zinc-700 text-white rounded-lg hover:bg-zinc-600 text-sm"
        >
          Start Shopping
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-zinc-800 mb-6">My Orders</h1>

      <div className="space-y-4">
        {orders.map((order) => (
          <button
            key={order.id}
            onClick={() => router.push(`/orders/${order.id}`)}
            className="w-full text-left border border-zinc-200 rounded-lg p-4 hover:border-zinc-300 transition-colors"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-3">
                <span className="font-semibold text-zinc-800">Order #{order.id}</span>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${
                    statusColors[order.status] || 'bg-zinc-100 text-zinc-800'
                  }`}
                >
                  {order.status}
                </span>
              </div>
              <span className="text-sm text-zinc-500">{formatDate(order.created_at)}</span>
            </div>
            {order.sellerNames && (
              <p className="text-xs text-zinc-500 mb-1">Seller: {order.sellerNames}</p>
            )}
            <div className="flex items-center justify-between text-sm text-zinc-600">
              <span>
                {order.itemCount} {order.itemCount === 1 ? 'item' : 'items'}
              </span>
              <span className="font-medium text-zinc-800">Rs. {parseFloat(order.total).toLocaleString()}</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
