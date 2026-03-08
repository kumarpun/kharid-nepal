'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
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

export default function SaleDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [sale, setSale] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    const user = getUser();
    if (!user) {
      router.replace('/login');
      return;
    }

    authFetch(`/api/seller/orders/${id}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.error) setSale(null);
        else setSale(data);
      })
      .catch(() => setSale(null))
      .finally(() => setLoading(false));
  }, [id, router]);

  async function handleStatusUpdate(newStatus) {
    setUpdating(true);
    try {
      const res = await authFetch(`/api/seller/orders/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        setSale((prev) => ({ ...prev, itemStatus: newStatus }));
      }
    } catch {
      // ignore
    } finally {
      setUpdating(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-zinc-300 border-t-zinc-700 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!sale) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <h1 className="text-xl font-bold text-zinc-900">Sale not found</h1>
        <Link href="/my-sales" className="text-zinc-600 hover:underline mt-2 inline-block">Back to My Sales</Link>
      </div>
    );
  }

  const images = parseImages(sale.productImages);

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <Link href="/my-sales" className="text-sm text-zinc-500 hover:text-zinc-700 mb-6 inline-block">
        &larr; Back to My Sales
      </Link>

      <div className="border border-zinc-200 rounded-lg p-6 bg-white">
        <div className="flex gap-4 mb-6">
          <div className="w-20 h-20 rounded-lg overflow-hidden bg-zinc-100 flex-shrink-0">
            {images.length > 0 ? (
              <img src={images[0]} alt={sale.productName} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-zinc-400 text-xs">No img</div>
            )}
          </div>
          <div>
            <h1 className="text-xl font-bold text-zinc-900">{sale.productName}</h1>
            <p className="text-lg font-bold text-zinc-800 mt-1">Rs. {(Number(sale.price) * sale.quantity).toLocaleString()}</p>
            <p className="text-sm text-zinc-500">Qty: {sale.quantity}</p>
          </div>
        </div>

        {/* Status */}
        <div className="mb-6">
          <h2 className="font-semibold text-zinc-800 mb-2">Delivery Status</h2>
          <div className="flex items-center gap-3">
            <span className={`text-sm px-3 py-1 rounded-full font-medium capitalize ${STATUS_COLORS[sale.itemStatus] || 'bg-zinc-100 text-zinc-700'}`}>
              {sale.itemStatus === 'received' ? 'Received by Buyer' : sale.itemStatus || 'pending'}
            </span>
            {sale.itemStatus === 'pending' && (
              <button
                onClick={() => handleStatusUpdate('shipped')}
                disabled={updating}
                className="text-sm px-4 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-500 disabled:opacity-50"
              >
                Mark as Shipped
              </button>
            )}
            {sale.itemStatus === 'shipped' && (
              <button
                onClick={() => handleStatusUpdate('delivered')}
                disabled={updating}
                className="text-sm px-4 py-1.5 bg-green-600 text-white rounded-lg hover:bg-green-500 disabled:opacity-50"
              >
                Mark as Delivered
              </button>
            )}
          </div>
        </div>

        {/* Buyer Contact */}
        <div className="mb-6 border border-zinc-200 rounded-lg p-4">
          <h2 className="font-semibold text-zinc-800 mb-3">Buyer Contact</h2>
          <div className="space-y-1 text-sm">
            <p className="text-zinc-600">Name: <span className="font-medium text-zinc-800">{sale.buyerName}</span></p>
            {sale.buyerPhone && (
              <p className="text-zinc-600">Phone: <a href={`tel:${sale.buyerPhone}`} className="font-medium text-zinc-800 hover:underline">{sale.buyerPhone}</a></p>
            )}
            {sale.buyerEmail && (
              <p className="text-zinc-600">Email: <a href={`mailto:${sale.buyerEmail}`} className="font-medium text-zinc-800 hover:underline">{sale.buyerEmail}</a></p>
            )}
          </div>
        </div>

        {/* Shipping Address */}
        <div className="mb-6 border border-zinc-200 rounded-lg p-4">
          <h2 className="font-semibold text-zinc-800 mb-3">Shipping Address</h2>
          <div className="space-y-1 text-sm text-zinc-600">
            {sale.shippingName && <p>Name: <span className="font-medium text-zinc-800">{sale.shippingName}</span></p>}
            <p>Phone: <a href={`tel:${sale.shippingPhone}`} className="font-medium text-zinc-800 hover:underline">{sale.shippingPhone}</a></p>
            <p>Address: <span className="font-medium text-zinc-800">{sale.shippingAddress}</span></p>
            {sale.shippingCity && <p>City: <span className="font-medium text-zinc-800">{sale.shippingCity}</span></p>}
            {sale.shippingState && <p>State: <span className="font-medium text-zinc-800">{sale.shippingState}</span></p>}
            {sale.shippingZip && <p>ZIP: <span className="font-medium text-zinc-800">{sale.shippingZip}</span></p>}
          </div>
        </div>

        {/* Order Info */}
        <div className="border border-zinc-200 rounded-lg p-4">
          <h2 className="font-semibold text-zinc-800 mb-3">Order Info</h2>
          <div className="space-y-1 text-sm text-zinc-600">
            <p>Order #: <span className="font-medium text-zinc-800">{sale.orderId}</span></p>
            <p>Order Status: <span className="font-medium text-zinc-800">{sale.orderStatus}</span></p>
            <p>Payment: <span className="font-medium text-zinc-800">{sale.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Online'}</span></p>
            <p>Payment Status: <span className="font-medium text-zinc-800">{sale.paymentStatus}</span></p>
            <p>Date: <span className="font-medium text-zinc-800">{new Date(sale.created_at).toLocaleString()}</span></p>
          </div>
        </div>
      </div>
    </div>
  );
}
