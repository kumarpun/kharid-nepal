'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getUser, authFetch } from '@/lib/auth-client';

const STATUS_COLORS = {
  pending: 'bg-amber-100 text-amber-800',
  active: 'bg-green-100 text-green-800',
  expired: 'bg-red-100 text-red-800',
};

export default function AdminSubscriptionsPage() {
  const router = useRouter();
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);

  useEffect(() => {
    const user = getUser();
    if (!user || user.role !== 'admin') {
      router.replace('/');
      return;
    }

    fetchSubscriptions();
  }, [router]);

  const fetchSubscriptions = () => {
    authFetch('/api/admin/subscriptions')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setSubscriptions(data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  const handleAction = async (id, action) => {
    setActionLoading(id);
    try {
      const res = await authFetch(`/api/admin/subscriptions/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ action }),
      });
      if (res.ok) {
        fetchSubscriptions();
      }
    } catch {
      // ignore
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-zinc-300 border-t-zinc-700 rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-zinc-800 mb-6">Subscriptions</h1>

      {subscriptions.length === 0 ? (
        <p className="text-zinc-500">No subscriptions yet.</p>
      ) : (
        <div className="space-y-3">
          {subscriptions.map((sub) => (
            <div key={sub.id} className="border border-zinc-200 rounded-lg p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-medium text-zinc-900">{sub.userName || 'Unknown'}</h3>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${STATUS_COLORS[sub.status] || 'bg-zinc-100 text-zinc-700'}`}>
                      {sub.status}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-700 font-medium capitalize">
                      {sub.plan}
                    </span>
                  </div>
                  <p className="text-sm text-zinc-500">{sub.userEmail} {sub.userPhone ? `| ${sub.userPhone}` : ''}</p>
                  <p className="text-sm text-zinc-600 mt-1">Amount: Rs. {Number(sub.paidAmount).toLocaleString()}</p>
                  <p className="text-xs text-zinc-400 mt-1">
                    Requested: {new Date(sub.created_at).toLocaleString()}
                    {sub.startDate && ` | Active: ${new Date(sub.startDate).toLocaleDateString()} - ${new Date(sub.endDate).toLocaleDateString()}`}
                  </p>
                  {sub.paymentScreenshot && (
                    <a href={sub.paymentScreenshot} target="_blank" rel="noopener noreferrer" className="inline-block mt-2 text-sm text-zinc-700 hover:underline">
                      View Payment Screenshot
                    </a>
                  )}
                </div>
                {sub.status === 'pending' && (
                  <div className="flex gap-2 flex-shrink-0">
                    <button
                      onClick={() => handleAction(sub.id, 'approve')}
                      disabled={actionLoading === sub.id}
                      className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-sm hover:bg-green-500 disabled:opacity-50"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => handleAction(sub.id, 'reject')}
                      disabled={actionLoading === sub.id}
                      className="px-3 py-1.5 bg-red-600 text-white rounded-lg text-sm hover:bg-red-500 disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
