'use client';

import { useState, useEffect } from 'react';
import { authFetch } from '@/lib/auth-client';

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState({
    deliveryCharge: '',
    codEnabled: 'true',
    subscriptionEnabled: 'true',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    fetchSettings();
  }, []);

  async function fetchSettings() {
    try {
      const res = await authFetch('/api/admin/settings');
      if (!res.ok) throw new Error('Failed');
      const data = await res.json();
      setSettings({
        deliveryCharge: data.deliveryCharge || '',
        codEnabled: data.codEnabled ?? 'true',
        subscriptionEnabled: data.subscriptionEnabled ?? 'true',
      });
    } catch {
      setMessage({ type: 'error', text: 'Failed to load settings' });
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const res = await authFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(settings),
      });

      if (!res.ok) throw new Error('Failed');
      setMessage({ type: 'success', text: 'Settings saved successfully' });
    } catch {
      setMessage({ type: 'error', text: 'Failed to save settings' });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="text-zinc-500">Loading settings...</p>;
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-zinc-900 mb-6">Settings</h1>

      {message && (
        <div
          className={`mb-4 p-3 rounded-lg text-sm ${
            message.type === 'success'
              ? 'bg-green-50 text-green-700 border border-green-200'
              : 'bg-red-50 text-red-700 border border-red-200'
          }`}
        >
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white border border-zinc-200 rounded-lg p-6 space-y-5 max-w-lg">
        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1">
            Default Delivery Charge (Rs.)
          </label>
          <input
            type="number"
            step="0.01"
            value={settings.deliveryCharge}
            onChange={(e) => setSettings({ ...settings, deliveryCharge: e.target.value })}
            placeholder="e.g. 100"
            className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-500"
          />
          <p className="text-xs text-zinc-500 mt-1">Used when a city-specific delivery charge is not set.</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-2">
            Cash on Delivery
          </label>
          <button
            type="button"
            onClick={() =>
              setSettings({
                ...settings,
                codEnabled: settings.codEnabled === 'true' ? 'false' : 'true',
              })
            }
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              settings.codEnabled === 'true' ? 'bg-green-500' : 'bg-zinc-300'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                settings.codEnabled === 'true' ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
          <span className="ml-3 text-sm text-zinc-600">
            {settings.codEnabled === 'true' ? 'Enabled' : 'Disabled'}
          </span>
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-2">
            Subscription Requirement
          </label>
          <div className="flex items-center">
            <button
              type="button"
              onClick={() =>
                setSettings({
                  ...settings,
                  subscriptionEnabled: settings.subscriptionEnabled === 'true' ? 'false' : 'true',
                })
              }
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                settings.subscriptionEnabled === 'true' ? 'bg-green-500' : 'bg-zinc-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  settings.subscriptionEnabled === 'true' ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
            <span className="ml-3 text-sm text-zinc-600">
              {settings.subscriptionEnabled === 'true' ? 'Enabled' : 'Disabled'}
            </span>
          </div>
          <p className="text-xs text-zinc-500 mt-1">When disabled, users can chat and sell without a subscription.</p>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2 bg-zinc-700 text-white rounded-lg hover:bg-zinc-600 disabled:opacity-50 text-sm"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
