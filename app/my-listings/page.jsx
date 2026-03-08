'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getUser, authFetch } from '@/lib/auth-client';

function parseImages(images) {
  if (!images) return [];
  return typeof images === 'string' ? JSON.parse(images) : images;
}

export default function MyListingsPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    const currentUser = getUser();
    if (!currentUser) {
      router.push('/login');
      return;
    }
    setUser(currentUser);
    setAuthChecked(true);
  }, [router]);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    authFetch(`/api/products?sellerId=${user.id}&limit=100`)
      .then((res) => res.json())
      .then((data) => setProducts(data.products || []))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [user]);

  async function handleDelete(productId) {
    if (!confirm('Are you sure you want to delete this listing?')) return;
    setDeletingId(productId);
    try {
      const res = await authFetch(`/api/products/${productId}`, { method: 'DELETE' });
      if (res.ok) {
        setProducts((prev) => prev.filter((p) => p.id !== productId));
      }
    } catch {
      // silent
    } finally {
      setDeletingId(null);
    }
  }

  if (!authChecked) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-zinc-300 border-t-zinc-700 rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-zinc-900">My Listings</h1>
        <Link
          href="/sell"
          className="bg-zinc-700 text-white px-4 py-2 rounded-lg hover:bg-zinc-600 text-sm font-medium"
        >
          + New Listing
        </Link>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-2 border-zinc-300 border-t-zinc-700 rounded-full animate-spin"></div>
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-20 border border-zinc-200 rounded-lg">
          <p className="text-zinc-500 text-lg">No listings yet</p>
          <Link href="/sell" className="text-zinc-600 hover:underline mt-2 inline-block text-sm">
            Create your first listing
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {products.map((product) => {
            const images = parseImages(product.images);
            return (
              <div
                key={product.id}
                className="border border-zinc-200 rounded-lg p-4 flex gap-4 bg-white"
              >
                <div className="w-24 h-24 flex-shrink-0 bg-zinc-100 rounded-lg overflow-hidden">
                  {images.length > 0 ? (
                    <img src={images[0]} alt={product.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-zinc-400 text-xs">
                      No image
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link
                        href={`/products/${product.id}`}
                        className="font-medium text-zinc-900 hover:underline line-clamp-1"
                      >
                        {product.name}
                      </Link>
                      <p className="text-zinc-900 font-bold text-sm mt-0.5">
                        Rs. {Number(product.price).toLocaleString()}
                      </p>
                    </div>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0 ${
                        product.isApproved
                          ? 'bg-green-100 text-green-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}
                    >
                      {product.isApproved ? 'Approved' : 'Pending'}
                    </span>
                  </div>

                  {product.location && (
                    <p className="text-xs text-zinc-500 mt-1">{product.location}</p>
                  )}

                  <div className="flex gap-2 mt-3">
                    <Link
                      href={`/sell?edit=${product.id}`}
                      className="text-xs border border-zinc-300 text-zinc-700 px-3 py-1 rounded-lg hover:bg-zinc-50"
                    >
                      Edit
                    </Link>
                    <button
                      onClick={() => handleDelete(product.id)}
                      disabled={deletingId === product.id}
                      className="text-xs border border-red-200 text-red-600 px-3 py-1 rounded-lg hover:bg-red-50 disabled:opacity-50"
                    >
                      {deletingId === product.id ? 'Deleting...' : 'Delete'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
