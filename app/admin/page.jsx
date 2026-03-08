'use client';

import { useState, useEffect } from 'react';
import { authFetch } from '@/lib/auth-client';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  async function fetchStats() {
    try {
      const res = await authFetch('/api/admin/stats');
      if (!res.ok) throw new Error('Failed to fetch stats');
      const data = await res.json();
      setStats(data);
    } catch {
      console.error('Failed to load stats');
    } finally {
      setLoading(false);
    }
  }

  const statCards = stats
    ? [
        { label: 'Total Products', value: stats.totalProducts, color: 'bg-blue-50 text-blue-700 border-blue-200' },
        { label: 'Total Orders', value: stats.totalOrders, color: 'bg-green-50 text-green-700 border-green-200' },
        { label: 'Pending Orders', value: stats.pendingOrders, color: 'bg-yellow-50 text-yellow-700 border-yellow-200' },
        { label: 'Pending Listings', value: stats.pendingListings, color: 'bg-orange-50 text-orange-700 border-orange-200' },
        { label: 'Total Users', value: stats.totalUsers, color: 'bg-purple-50 text-purple-700 border-purple-200' },
      ]
    : [];

  return (
    <div>
      <h1 className="text-2xl font-bold text-zinc-900 mb-6">Dashboard</h1>

      {loading ? (
        <p className="text-zinc-500">Loading stats...</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {statCards.map((card) => (
            <div
              key={card.label}
              className={`border rounded-lg p-5 ${card.color}`}
            >
              <p className="text-sm font-medium opacity-80">{card.label}</p>
              <p className="text-3xl font-bold mt-1">{card.value}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
