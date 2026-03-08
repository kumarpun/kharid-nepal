'use client';

import { useState, useEffect, use } from 'react';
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

const itemStatusColors = {
  pending: 'bg-amber-100 text-amber-800',
  shipped: 'bg-blue-100 text-blue-800',
  delivered: 'bg-green-100 text-green-800',
  received: 'bg-emerald-100 text-emerald-800',
};

const statusSteps = ['pending', 'confirmed', 'shipped', 'delivered', 'received'];

export default function OrderDetailPage({ params }) {
  const { id } = use(params);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [showReturnForm, setShowReturnForm] = useState(false);
  const [returnReason, setReturnReason] = useState('');
  const [returnImage, setReturnImage] = useState('');
  const [uploadingReturn, setUploadingReturn] = useState(false);
  const router = useRouter();

  const fetchOrder = () => {
    authFetch(`/api/orders/${id}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.error) {
          setError(data.error);
        } else {
          setOrder(data);
        }
      })
      .catch(() => setError('Failed to load order'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const user = getUser();
    if (!user) {
      router.replace('/login');
      return;
    }
    fetchOrder();
  }, [id]);

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getImageUrl = (images) => {
    if (!images) return '/placeholder.png';
    try {
      const imgs = typeof images === 'string' ? JSON.parse(images) : images;
      return Array.isArray(imgs) && imgs.length > 0 ? imgs[0] : '/placeholder.png';
    } catch {
      return '/placeholder.png';
    }
  };

  const handleCancel = async () => {
    if (!confirm('Are you sure you want to cancel this order?')) return;
    setActionLoading(true);
    setError('');

    try {
      const res = await authFetch(`/api/orders/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ action: 'cancel' }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to cancel order');
      } else {
        setOrder((prev) => ({ ...prev, ...data }));
      }
    } catch {
      setError('Something went wrong');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReceived = async () => {
    setActionLoading(true);
    setError('');

    try {
      const res = await authFetch(`/api/orders/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ action: 'received' }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to update order');
      } else {
        setOrder((prev) => ({ ...prev, ...data }));
      }
    } catch {
      setError('Something went wrong');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReturnImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingReturn(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await authFetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      setReturnImage(data.url);
    } catch (err) {
      setError(err.message || 'Failed to upload image');
    } finally {
      setUploadingReturn(false);
    }
  };

  const handleReturn = async (e) => {
    e.preventDefault();
    if (!returnReason) {
      setError('Return reason is required');
      return;
    }

    setActionLoading(true);
    setError('');

    try {
      const res = await authFetch(`/api/orders/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          action: 'return',
          returnReason,
          returnImage: returnImage || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to submit return request');
      } else {
        setOrder((prev) => ({ ...prev, ...data }));
        setShowReturnForm(false);
      }
    } catch {
      setError('Something went wrong');
    } finally {
      setActionLoading(false);
    }
  };

  const getStepIndex = (status) => {
    if (status === 'cancelled' || status === 'returned') return -1;
    return statusSteps.indexOf(status);
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="text-zinc-500">Loading order...</p>
      </div>
    );
  }

  if (error && !order) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="text-red-600">{error}</p>
        <button
          onClick={() => router.push('/orders')}
          className="mt-4 px-4 py-2 bg-zinc-700 text-white rounded-lg hover:bg-zinc-600 text-sm"
        >
          Back to Orders
        </button>
      </div>
    );
  }

  if (!order) return null;

  const currentStep = getStepIndex(order.status);

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <button
        onClick={() => router.push('/orders')}
        className="text-sm text-zinc-500 hover:text-zinc-700 mb-4 flex items-center gap-1"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Back to Orders
      </button>

      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-zinc-800">Order #{order.id}</h1>
        <span
          className={`text-sm px-3 py-1 rounded-full font-medium capitalize ${
            statusColors[order.status] || 'bg-zinc-100 text-zinc-800'
          }`}
        >
          {order.status}
        </span>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Status Timeline */}
      {order.status !== 'cancelled' && order.status !== 'returned' && (
        <div className="border border-zinc-200 rounded-lg p-5 mb-6">
          <h2 className="text-sm font-semibold text-zinc-800 mb-4">Order Progress</h2>
          <div className="flex items-center justify-between">
            {statusSteps.map((step, index) => (
              <div key={step} className="flex items-center flex-1">
                <div className="flex flex-col items-center">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium ${
                      index <= currentStep
                        ? 'bg-zinc-700 text-white'
                        : 'bg-zinc-200 text-zinc-500'
                    }`}
                  >
                    {index <= currentStep ? (
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    ) : (
                      index + 1
                    )}
                  </div>
                  <span className="text-xs text-zinc-500 mt-1 capitalize">{step}</span>
                </div>
                {index < statusSteps.length - 1 && (
                  <div
                    className={`flex-1 h-0.5 mx-2 ${
                      index < currentStep ? 'bg-zinc-700' : 'bg-zinc-200'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Cancelled / Returned notice */}
      {order.status === 'cancelled' && (
        <div className="border border-red-200 rounded-lg p-4 mb-6 bg-red-50">
          <p className="text-sm font-medium text-red-800">This order has been cancelled.</p>
          {order.cancelReason && (
            <p className="text-sm text-red-700 mt-1">Reason: {order.cancelReason}</p>
          )}
        </div>
      )}

      {order.status === 'returned' && (
        <div className="border border-red-200 rounded-lg p-4 mb-6 bg-red-50">
          <p className="text-sm font-medium text-red-800">Return request submitted.</p>
          {order.returnReason && (
            <p className="text-sm text-red-700 mt-1">Reason: {order.returnReason}</p>
          )}
        </div>
      )}

      {/* Order Details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div className="border border-zinc-200 rounded-lg p-5">
          <h2 className="text-sm font-semibold text-zinc-800 mb-3">Shipping Details</h2>
          <div className="space-y-1 text-sm text-zinc-600">
            {order.shippingName && <p>{order.shippingName}</p>}
            <p>{order.shippingPhone}</p>
            <p>{order.shippingAddress}</p>
            <p>
              {[order.shippingCity, order.shippingState, order.shippingZip].filter(Boolean).join(', ')}
            </p>
          </div>
        </div>

        <div className="border border-zinc-200 rounded-lg p-5">
          <h2 className="text-sm font-semibold text-zinc-800 mb-3">Payment Details</h2>
          <div className="space-y-1 text-sm text-zinc-600">
            <p>
              Method:{' '}
              <span className="font-medium text-zinc-800 uppercase">{order.paymentMethod}</span>
            </p>
            <p>
              Status:{' '}
              <span
                className={`font-medium capitalize ${
                  order.paymentStatus === 'confirmed'
                    ? 'text-green-700'
                    : order.paymentStatus === 'review'
                    ? 'text-amber-700'
                    : 'text-zinc-800'
                }`}
              >
                {order.paymentStatus}
              </span>
            </p>
            {order.paidAmount > 0 && <p>Paid: Rs. {parseFloat(order.paidAmount).toLocaleString()}</p>}
            <p>Order Date: {formatDate(order.created_at)}</p>
          </div>
        </div>
      </div>

      {/* Items */}
      <div className="border border-zinc-200 rounded-lg p-5 mb-6">
        <h2 className="text-sm font-semibold text-zinc-800 mb-4">Order Items</h2>
        <div className="space-y-3">
          {order.items?.map((item) => (
            <div key={item.id} className="flex gap-3">
              <img
                src={getImageUrl(item.productImages)}
                alt={item.productName || 'Product'}
                className="w-16 h-16 object-cover rounded bg-zinc-100"
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-zinc-800 truncate">
                  {item.productName || `Product #${item.productId}`}
                </p>
                <p className="text-xs text-zinc-500">Qty: {item.quantity}</p>
                <p className="text-sm text-zinc-600">Rs. {parseFloat(item.price).toLocaleString()}</p>
                {item.status && (
                  <span className={`inline-block mt-1 text-xs px-2 py-0.5 rounded-full font-medium capitalize ${itemStatusColors[item.status] || 'bg-zinc-100 text-zinc-700'}`}>
                    {item.status === 'pending' ? 'Awaiting Shipment' : item.status === 'shipped' ? 'Shipped by Seller' : item.status === 'received' ? 'Received' : 'Delivered'}
                  </span>
                )}
              </div>
              <p className="text-sm font-medium text-zinc-800">
                Rs. {(parseFloat(item.price) * item.quantity).toLocaleString()}
              </p>
            </div>
          ))}
        </div>

        <div className="border-t border-zinc-200 mt-4 pt-3 space-y-1">
          <div className="flex justify-between text-sm text-zinc-600">
            <span>Subtotal</span>
            <span>
              Rs.{' '}
              {(parseFloat(order.total) - parseFloat(order.deliveryCharge || 0)).toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between text-sm text-zinc-600">
            <span>Delivery Charge</span>
            <span>Rs. {parseFloat(order.deliveryCharge || 0).toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-base font-semibold text-zinc-800 pt-1">
            <span>Total</span>
            <span>Rs. {parseFloat(order.total).toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="space-y-4">
        {order.status === 'pending' && (
          <button
            onClick={handleCancel}
            disabled={actionLoading}
            className="w-full py-2.5 border border-red-300 text-red-600 rounded-lg hover:bg-red-50 text-sm font-medium disabled:opacity-50"
          >
            {actionLoading ? 'Cancelling...' : 'Cancel Order'}
          </button>
        )}

        {order.status === 'delivered' && (
          <button
            onClick={handleReceived}
            disabled={actionLoading}
            className="w-full py-2.5 bg-zinc-700 text-white rounded-lg hover:bg-zinc-600 text-sm font-medium disabled:opacity-50"
          >
            {actionLoading ? 'Updating...' : 'Mark as Received'}
          </button>
        )}

        {(order.status === 'delivered' || order.status === 'received') && !showReturnForm && (
          <button
            onClick={() => setShowReturnForm(true)}
            className="w-full py-2.5 border border-zinc-300 text-zinc-700 rounded-lg hover:bg-zinc-50 text-sm font-medium"
          >
            Request Return
          </button>
        )}

        {showReturnForm && (
          <form
            onSubmit={handleReturn}
            className="border border-zinc-200 rounded-lg p-5 space-y-3"
          >
            <h3 className="text-sm font-semibold text-zinc-800">Return Request</h3>
            <div>
              <label className="block text-sm text-zinc-600 mb-1">Reason for Return *</label>
              <textarea
                value={returnReason}
                onChange={(e) => setReturnReason(e.target.value)}
                required
                rows={3}
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
                placeholder="Describe why you want to return this order..."
              />
            </div>
            <div>
              <label className="block text-sm text-zinc-600 mb-1">Upload Image (optional)</label>
              <input
                type="file"
                accept="image/*"
                onChange={handleReturnImageUpload}
                disabled={uploadingReturn}
                className="w-full text-sm text-zinc-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-sm file:bg-zinc-100 file:text-zinc-700 hover:file:bg-zinc-200"
              />
              {uploadingReturn && <p className="text-xs text-zinc-500 mt-1">Uploading...</p>}
              {returnImage && <p className="text-xs text-green-600 mt-1">Image uploaded</p>}
            </div>
            <div className="flex gap-3">
              <button
                type="submit"
                disabled={actionLoading || uploadingReturn}
                className="flex-1 py-2 bg-zinc-700 text-white rounded-lg hover:bg-zinc-600 text-sm font-medium disabled:opacity-50"
              >
                {actionLoading ? 'Submitting...' : 'Submit Return Request'}
              </button>
              <button
                type="button"
                onClick={() => setShowReturnForm(false)}
                className="px-4 py-2 border border-zinc-300 text-zinc-600 rounded-lg hover:bg-zinc-50 text-sm"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
