'use client';

import { useState, useEffect } from 'react';
import { authFetch } from '@/lib/auth-client';
import Link from 'next/link';

const statusColors = {
  pending: 'bg-yellow-100 text-yellow-700',
  confirmed: 'bg-blue-100 text-blue-700',
  shipped: 'bg-indigo-100 text-indigo-700',
  delivered: 'bg-green-100 text-green-700',
  received: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-700',
  returned: 'bg-orange-100 text-orange-700',
};

const allStatuses = ['pending', 'confirmed', 'shipped', 'delivered', 'received', 'cancelled', 'returned'];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    fetchOrders();
  }, [page, statusFilter]);

  async function fetchOrders() {
    setLoading(true);
    try {
      let url = `/api/admin/orders?page=${page}&limit=20`;
      if (statusFilter) url += `&status=${statusFilter}`;
      const res = await authFetch(url);
      if (!res.ok) throw new Error('Failed');
      const data = await res.json();
      setOrders(data.orders);
      setTotalPages(data.totalPages);
    } catch {
      console.error('Failed to load orders');
    } finally {
      setLoading(false);
    }
  }

  function formatDate(d) {
    return new Date(d).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric',
    });
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-zinc-900 mb-6">Orders</h1>

      {/* Status filter */}
      <div className="flex flex-wrap gap-2 mb-4">
        <button
          onClick={() => { setStatusFilter(''); setPage(1); }}
          className={`px-3 py-1.5 text-xs rounded-lg border ${
            !statusFilter ? 'bg-zinc-700 text-white border-zinc-700' : 'border-zinc-300 hover:bg-zinc-50'
          }`}
        >
          All
        </button>
        {allStatuses.map((s) => (
          <button
            key={s}
            onClick={() => { setStatusFilter(s); setPage(1); }}
            className={`px-3 py-1.5 text-xs rounded-lg border capitalize ${
              statusFilter === s ? 'bg-zinc-700 text-white border-zinc-700' : 'border-zinc-300 hover:bg-zinc-50'
            }`}
          >
            {s}
          </button>
        ))}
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
                  <th className="text-left px-4 py-3 font-medium text-zinc-600">Order #</th>
                  <th className="text-left px-4 py-3 font-medium text-zinc-600">Customer</th>
                  <th className="text-left px-4 py-3 font-medium text-zinc-600">Total</th>
                  <th className="text-left px-4 py-3 font-medium text-zinc-600">Status</th>
                  <th className="text-left px-4 py-3 font-medium text-zinc-600">Payment</th>
                  <th className="text-left px-4 py-3 font-medium text-zinc-600">Date</th>
                  <th className="text-right px-4 py-3 font-medium text-zinc-600">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-zinc-50">
                    <td className="px-4 py-3 font-medium text-zinc-900">#{o.id}</td>
                    <td className="px-4 py-3 text-zinc-600">{o.customerName || o.shippingName || '-'}</td>
                    <td className="px-4 py-3 text-zinc-600">Rs. {o.total}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium capitalize ${statusColors[o.status] || 'bg-zinc-100 text-zinc-700'}`}>
                        {o.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium capitalize ${
                        o.paymentStatus === 'confirmed' ? 'bg-green-100 text-green-700' :
                        o.paymentStatus === 'review' ? 'bg-yellow-100 text-yellow-700' :
                        'bg-zinc-100 text-zinc-600'
                      }`}>
                        {o.paymentStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-zinc-600">{formatDate(o.created_at)}</td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/orders/${o.id}`}
                        className="text-xs px-3 py-1 rounded bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden space-y-3">
            {orders.map((o) => (
              <Link
                key={o.id}
                href={`/admin/orders/${o.id}`}
                className="block bg-white border border-zinc-200 rounded-lg p-4"
              >
                <div className="flex items-start justify-between mb-2">
                  <span className="font-medium text-zinc-900">Order #{o.id}</span>
                  <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium capitalize ${statusColors[o.status] || 'bg-zinc-100 text-zinc-700'}`}>
                    {o.status}
                  </span>
                </div>
                <p className="text-sm text-zinc-600">{o.customerName || o.shippingName || '-'}</p>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-sm font-medium text-zinc-900">Rs. {o.total}</span>
                  <span className="text-xs text-zinc-500">{formatDate(o.created_at)}</span>
                </div>
              </Link>
            ))}
          </div>

          {orders.length === 0 && (
            <p className="text-center text-zinc-500 py-8">No orders found</p>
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
