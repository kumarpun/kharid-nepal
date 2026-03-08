'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getUser, authFetch } from '@/lib/auth-client';

const STATUS_COLORS = {
  pending: 'bg-yellow-100 text-yellow-800',
  shipped: 'bg-blue-100 text-blue-800',
  delivered: 'bg-green-100 text-green-800',
  received: 'bg-emerald-100 text-emerald-800',
};

function parseImages(images) {
  if (!images) return [];
  try {
    return typeof images === 'string' ? JSON.parse(images) : images;
  } catch {
    return [];
  }
}

export default function MySalesPage() {
  const router = useRouter();
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const user = getUser();
    if (!user) {
      router.replace('/login');
      return;
    }

    authFetch('/api/seller/orders')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setSales(data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [router]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-zinc-300 border-t-zinc-700 rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-zinc-800 mb-6">My Sales</h1>

      {sales.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-zinc-500">No sales yet.</p>
          <p className="text-sm text-zinc-400 mt-1">When someone purchases your products, they will appear here.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {sales.map((sale) => {
            const images = parseImages(sale.productImages);
            return (
              <Link
                key={sale.itemId}
                href={`/my-sales/${sale.itemId}`}
                className="flex gap-4 p-4 border border-zinc-200 rounded-lg hover:shadow-md transition-shadow bg-white"
              >
                <div className="w-16 h-16 rounded-lg overflow-hidden bg-zinc-100 flex-shrink-0">
                  {images.length > 0 ? (
                    <img src={images[0]} alt={sale.productName} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-zinc-400 text-xs">No img</div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-zinc-900 truncate">{sale.productName}</h3>
                  <p className="text-sm text-zinc-500">
                    Buyer: {sale.buyerName} &middot; Qty: {sale.quantity}
                  </p>
                  <p className="text-sm text-zinc-500">
                    {new Date(sale.created_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <p className="font-bold text-zinc-900">Rs. {(Number(sale.price) * sale.quantity).toLocaleString()}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[sale.itemStatus] || 'bg-zinc-100 text-zinc-700'}`}>
                    {sale.itemStatus || 'pending'}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
