'use client';

import { useState, useEffect } from 'react';
import { authFetch } from '@/lib/auth-client';
import Link from 'next/link';

export default function AdminProductsPage() {
  const [products, setProducts] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProducts();
  }, [page]);

  async function fetchProducts() {
    setLoading(true);
    try {
      const res = await authFetch(`/api/admin/products?page=${page}&limit=20`);
      if (!res.ok) throw new Error('Failed');
      const data = await res.json();
      setProducts(data.products);
      setTotalPages(data.totalPages);
    } catch {
      console.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  }

  async function toggleApproval(id, current) {
    try {
      await authFetch(`/api/admin/products/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ isApproved: current ? 0 : 1 }),
      });
      fetchProducts();
    } catch {
      console.error('Failed to toggle approval');
    }
  }

  async function deleteProduct(id) {
    if (!confirm('Are you sure you want to delete this product?')) return;
    try {
      await authFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
      fetchProducts();
    } catch {
      console.error('Failed to delete product');
    }
  }

  const conditionLabels = {
    new: 'New',
    like_new: 'Like New',
    good: 'Good',
    fair: 'Fair',
    poor: 'Poor',
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-zinc-900">Products</h1>
        <Link
          href="/admin/products/new"
          className="px-4 py-2 bg-zinc-700 text-white rounded-lg hover:bg-zinc-600 text-sm"
        >
          Add Product
        </Link>
      </div>

      {loading ? (
        <p className="text-zinc-500">Loading...</p>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden md:block bg-white border border-zinc-200 rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-zinc-50 border-b border-zinc-200">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-zinc-600">Name</th>
                  <th className="text-left px-4 py-3 font-medium text-zinc-600">Price</th>
                  <th className="text-left px-4 py-3 font-medium text-zinc-600">Category</th>
                  <th className="text-left px-4 py-3 font-medium text-zinc-600">Condition</th>
                  <th className="text-left px-4 py-3 font-medium text-zinc-600">Seller</th>
                  <th className="text-left px-4 py-3 font-medium text-zinc-600">Status</th>
                  <th className="text-right px-4 py-3 font-medium text-zinc-600">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-zinc-50">
                    <td className="px-4 py-3 font-medium text-zinc-900">{p.name}</td>
                    <td className="px-4 py-3 text-zinc-600">Rs. {p.price}</td>
                    <td className="px-4 py-3 text-zinc-600">{p.category || '-'}</td>
                    <td className="px-4 py-3 text-zinc-600">{conditionLabels[p.condition_status] || p.condition_status}</td>
                    <td className="px-4 py-3 text-zinc-600">{p.sellerName || '-'}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                          p.isApproved
                            ? 'bg-green-100 text-green-700'
                            : 'bg-yellow-100 text-yellow-700'
                        }`}
                      >
                        {p.isApproved ? 'Approved' : 'Pending'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button
                        onClick={() => toggleApproval(p.id, p.isApproved)}
                        className={`text-xs px-2 py-1 rounded ${
                          p.isApproved
                            ? 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200'
                            : 'bg-green-100 text-green-700 hover:bg-green-200'
                        }`}
                      >
                        {p.isApproved ? 'Unapprove' : 'Approve'}
                      </button>
                      <Link
                        href={`/admin/products/${p.id}/edit`}
                        className="text-xs px-2 py-1 rounded bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
                      >
                        Edit
                      </Link>
                      <button
                        onClick={() => deleteProduct(p.id)}
                        className="text-xs px-2 py-1 rounded bg-red-100 text-red-700 hover:bg-red-200"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden space-y-3">
            {products.map((p) => (
              <div key={p.id} className="bg-white border border-zinc-200 rounded-lg p-4">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="font-medium text-zinc-900">{p.name}</h3>
                  <span
                    className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                      p.isApproved
                        ? 'bg-green-100 text-green-700'
                        : 'bg-yellow-100 text-yellow-700'
                    }`}
                  >
                    {p.isApproved ? 'Approved' : 'Pending'}
                  </span>
                </div>
                <p className="text-sm text-zinc-600">Rs. {p.price} | {p.category || 'No category'} | {conditionLabels[p.condition_status] || p.condition_status}</p>
                <p className="text-sm text-zinc-500 mt-1">Seller: {p.sellerName || '-'}</p>
                <div className="flex gap-2 mt-3">
                  <button
                    onClick={() => toggleApproval(p.id, p.isApproved)}
                    className={`text-xs px-3 py-1.5 rounded ${
                      p.isApproved
                        ? 'bg-yellow-100 text-yellow-700'
                        : 'bg-green-100 text-green-700'
                    }`}
                  >
                    {p.isApproved ? 'Unapprove' : 'Approve'}
                  </button>
                  <Link
                    href={`/admin/products/${p.id}/edit`}
                    className="text-xs px-3 py-1.5 rounded bg-zinc-100 text-zinc-700"
                  >
                    Edit
                  </Link>
                  <button
                    onClick={() => deleteProduct(p.id)}
                    className="text-xs px-3 py-1.5 rounded bg-red-100 text-red-700"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>

          {products.length === 0 && (
            <p className="text-center text-zinc-500 py-8">No products found</p>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-6">
              <button
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page === 1}
                className="px-3 py-1.5 text-sm border border-zinc-300 rounded-lg disabled:opacity-50 hover:bg-zinc-100"
              >
                Previous
              </button>
              <span className="text-sm text-zinc-600">
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page === totalPages}
                className="px-3 py-1.5 text-sm border border-zinc-300 rounded-lg disabled:opacity-50 hover:bg-zinc-100"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
