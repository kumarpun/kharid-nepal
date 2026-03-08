'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import { authFetch } from '@/lib/auth-client';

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

export default function AdminOrderDetailPage({ params }) {
  const { id } = use(params);
  const router = useRouter();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [showCancelForm, setShowCancelForm] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchOrder();
  }, []);

  async function fetchOrder() {
    try {
      const res = await authFetch(`/api/admin/orders/${id}`);
      if (!res.ok) throw new Error('Failed');
      const data = await res.json();
      setOrder(data);
    } catch {
      setError('Failed to load order');
    } finally {
      setLoading(false);
    }
  }

  async function updateStatus(status) {
    setUpdating(true);
    setError('');
    setSuccess('');

    try {
      const res = await authFetch(`/api/admin/orders/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error('Failed');
      setSuccess('Status updated');
      fetchOrder();
    } catch {
      setError('Failed to update status');
    } finally {
      setUpdating(false);
    }
  }

  async function updatePaymentStatus(paymentStatus) {
    setUpdating(true);
    setError('');
    setSuccess('');

    try {
      const res = await authFetch(`/api/admin/orders/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ paymentStatus }),
      });
      if (!res.ok) throw new Error('Failed');
      setSuccess('Payment status updated');
      fetchOrder();
    } catch {
      setError('Failed to update payment status');
    } finally {
      setUpdating(false);
    }
  }

  async function handleCancel() {
    if (!cancelReason.trim()) return;
    setUpdating(true);
    setError('');

    try {
      const res = await authFetch(`/api/admin/orders/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: 'cancelled', cancelReason: cancelReason.trim() }),
      });
      if (!res.ok) throw new Error('Failed');
      setShowCancelForm(false);
      setCancelReason('');
      setSuccess('Order cancelled');
      fetchOrder();
    } catch {
      setError('Failed to cancel order');
    } finally {
      setUpdating(false);
    }
  }

  async function deleteOrder() {
    if (!confirm('Delete this order? Stock will be restored.')) return;

    try {
      await authFetch(`/api/admin/orders/${id}`, { method: 'DELETE' });
      router.push('/admin/orders');
    } catch {
      setError('Failed to delete order');
    }
  }

  function formatDate(d) {
    return new Date(d).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  }

  if (loading) {
    return <p className="text-zinc-500">Loading order...</p>;
  }

  if (!order) {
    return <p className="text-zinc-500">Order not found</p>;
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-zinc-900">Order #{order.id}</h1>
        <button
          onClick={() => router.push('/admin/orders')}
          className="text-sm text-zinc-600 hover:text-zinc-900"
        >
          Back to Orders
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 border border-red-200 rounded-lg text-sm">{error}</div>
      )}
      {success && (
        <div className="mb-4 p-3 bg-green-50 text-green-700 border border-green-200 rounded-lg text-sm">{success}</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Order info */}
        <div className="bg-white border border-zinc-200 rounded-lg p-5">
          <h2 className="font-semibold text-zinc-900 mb-3">Order Details</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-zinc-500">Status</span>
              <span className={`px-2 py-0.5 rounded text-xs font-medium capitalize ${statusColors[order.status] || 'bg-zinc-100'}`}>
                {order.status}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Total</span>
              <span className="font-medium">Rs. {order.total}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Delivery Charge</span>
              <span>Rs. {order.deliveryCharge}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Payment Method</span>
              <span className="uppercase">{order.paymentMethod}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Payment Status</span>
              <span className={`px-2 py-0.5 rounded text-xs font-medium capitalize ${
                order.paymentStatus === 'confirmed' ? 'bg-green-100 text-green-700' :
                order.paymentStatus === 'review' ? 'bg-yellow-100 text-yellow-700' :
                'bg-zinc-100 text-zinc-600'
              }`}>
                {order.paymentStatus}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Paid Amount</span>
              <span>Rs. {order.paidAmount}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Date</span>
              <span>{formatDate(order.created_at)}</span>
            </div>
            {order.cancelReason && (
              <div className="pt-2 border-t border-zinc-100">
                <span className="text-zinc-500">Cancel Reason:</span>
                <p className="text-red-600 mt-1">{order.cancelReason}</p>
              </div>
            )}
          </div>

          {order.paymentScreenshot && (
            <div className="mt-4">
              <p className="text-sm text-zinc-500 mb-1">Payment Screenshot</p>
              <img src={order.paymentScreenshot} alt="Payment proof" className="max-w-full h-auto rounded border border-zinc-200" />
            </div>
          )}
        </div>

        {/* Shipping info */}
        <div className="bg-white border border-zinc-200 rounded-lg p-5">
          <h2 className="font-semibold text-zinc-900 mb-3">Shipping Info</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-zinc-500">Customer</span>
              <span>{order.customerName || '-'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Email</span>
              <span>{order.customerEmail || '-'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Name</span>
              <span>{order.shippingName || '-'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Phone</span>
              <span>{order.shippingPhone || '-'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Address</span>
              <span className="text-right max-w-[200px]">{order.shippingAddress || '-'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">City</span>
              <span>{order.shippingCity || '-'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">State</span>
              <span>{order.shippingState || '-'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">ZIP</span>
              <span>{order.shippingZip || '-'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Items */}
      <div className="mt-6 bg-white border border-zinc-200 rounded-lg p-5">
        <h2 className="font-semibold text-zinc-900 mb-3">Items</h2>
        <div className="space-y-3">
          {(order.items || []).map((item) => {
            let imgs = item.productImages;
            if (typeof imgs === 'string') {
              try { imgs = JSON.parse(imgs); } catch { imgs = []; }
            }
            return (
              <div key={item.id} className="flex items-center gap-4 p-3 border border-zinc-100 rounded-lg">
                {imgs && imgs.length > 0 && (
                  <img src={imgs[0]} alt="" className="w-14 h-14 object-cover rounded" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-zinc-900 truncate">{item.productName || `Product #${item.productId}`}</p>
                  <p className="text-xs text-zinc-500">Qty: {item.quantity} x Rs. {item.price}</p>
                </div>
                <p className="text-sm font-medium text-zinc-900">Rs. {(item.quantity * item.price).toFixed(2)}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Actions */}
      <div className="mt-6 bg-white border border-zinc-200 rounded-lg p-5">
        <h2 className="font-semibold text-zinc-900 mb-3">Actions</h2>

        <div className="space-y-4">
          {/* Status update */}
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Update Status</label>
            <div className="flex gap-2">
              <select
                defaultValue={order.status}
                id="status-select"
                className="flex-1 px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-500"
              >
                {allStatuses.map((s) => (
                  <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                ))}
              </select>
              <button
                onClick={() => {
                  const val = document.getElementById('status-select').value;
                  updateStatus(val);
                }}
                disabled={updating}
                className="px-4 py-2 bg-zinc-700 text-white rounded-lg hover:bg-zinc-600 disabled:opacity-50 text-sm"
              >
                Update
              </button>
            </div>
          </div>

          {/* Payment status */}
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Payment Status</label>
            <div className="flex gap-2">
              {['unpaid', 'review', 'confirmed'].map((ps) => (
                <button
                  key={ps}
                  onClick={() => updatePaymentStatus(ps)}
                  disabled={updating || order.paymentStatus === ps}
                  className={`px-3 py-1.5 text-xs rounded-lg border capitalize ${
                    order.paymentStatus === ps
                      ? 'bg-zinc-700 text-white border-zinc-700'
                      : 'border-zinc-300 hover:bg-zinc-50'
                  } disabled:opacity-50`}
                >
                  {ps}
                </button>
              ))}
            </div>
          </div>

          {/* Cancel */}
          {order.status !== 'cancelled' && (
            <div>
              {showCancelForm ? (
                <div className="space-y-2">
                  <textarea
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder="Reason for cancellation..."
                    rows={2}
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-500"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={handleCancel}
                      disabled={updating || !cancelReason.trim()}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-500 disabled:opacity-50 text-sm"
                    >
                      Confirm Cancel
                    </button>
                    <button
                      onClick={() => { setShowCancelForm(false); setCancelReason(''); }}
                      className="px-4 py-2 border border-zinc-300 rounded-lg hover:bg-zinc-50 text-sm"
                    >
                      Nevermind
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setShowCancelForm(true)}
                  className="px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 text-sm"
                >
                  Cancel Order
                </button>
              )}
            </div>
          )}

          {/* Delete */}
          <div className="pt-3 border-t border-zinc-100">
            <button
              onClick={deleteOrder}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-500 text-sm"
            >
              Delete Order
            </button>
            <p className="text-xs text-zinc-500 mt-1">This will permanently delete the order and restore product stock.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
