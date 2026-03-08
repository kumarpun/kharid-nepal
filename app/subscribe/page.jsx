'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getUser, authFetch } from '@/lib/auth-client';

const PLANS = [
  {
    id: 'basic',
    name: 'Basic',
    price: 150,
    duration: '90 days',
    features: [
      'Chat with sellers',
      'Sell products',
      'Unlimited messages',
      'View seller contact info',
    ],
  },
  {
    id: 'premium',
    name: 'Premium',
    price: 500,
    duration: '1 year',
    features: [
      'Chat with sellers',
      'Sell products',
      'Unlimited messages',
      'View seller contact info',
      'Priority support',
      'Early access to new listings',
    ],
    popular: true,
  },
];

export default function SubscribePage() {
  const router = useRouter();
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState('basic');
  const [paymentScreenshot, setPaymentScreenshot] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const user = getUser();
    if (!user) {
      router.replace('/login');
      return;
    }

    authFetch('/api/subscription')
      .then((res) => res.json())
      .then((data) => {
        if (data.active) {
          setSubscription(data.subscription);
        } else if (data.pending) {
          setSubscription({ ...data.subscription, isPending: true });
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [router]);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('image', file);

      const res = await authFetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      setPaymentScreenshot(data.url);
    } catch (err) {
      setError(err.message || 'Failed to upload screenshot');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async () => {
    if (!selectedPlan) {
      setError('Please select a plan');
      return;
    }
    if (!paymentScreenshot) {
      setError('Please upload payment screenshot');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const plan = PLANS.find((p) => p.id === selectedPlan);
      const res = await authFetch('/api/subscription', {
        method: 'POST',
        body: JSON.stringify({
          plan: selectedPlan,
          paymentScreenshot,
          paidAmount: plan.price,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to subscribe');
        return;
      }

      setSuccess('Subscription request submitted! Admin will review and approve your payment shortly.');
      setSubscription({ ...data, isPending: true });
    } catch {
      setError('Something went wrong');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-zinc-300 border-t-zinc-700 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Active subscription
  if (subscription && !subscription.isPending) {
    return (
      <div className="max-w-lg mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-zinc-800 mb-6">My Subscription</h1>
        <div className="border border-zinc-200 rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-zinc-900 capitalize">{subscription.plan} Plan</h2>
            <span className="text-xs px-3 py-1 bg-green-100 text-green-800 rounded-full font-medium">Active</span>
          </div>
          <div className="space-y-2 text-sm text-zinc-600">
            <p>Started: <span className="font-medium text-zinc-800">{new Date(subscription.startDate).toLocaleDateString()}</span></p>
            <p>Expires: <span className="font-medium text-zinc-800">{new Date(subscription.endDate).toLocaleDateString()}</span></p>
            <p>Amount Paid: <span className="font-medium text-zinc-800">Rs. {Number(subscription.paidAmount).toLocaleString()}</span></p>
          </div>
          <p className="mt-4 text-sm text-zinc-500">You have full access to chat and selling features.</p>
        </div>
      </div>
    );
  }

  // Pending subscription
  if (subscription && subscription.isPending) {
    return (
      <div className="max-w-lg mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-zinc-800 mb-6">Subscription</h1>
        {success && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg text-sm">
            {success}
          </div>
        )}
        <div className="border border-zinc-200 rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-zinc-900 capitalize">{subscription.plan} Plan</h2>
            <span className="text-xs px-3 py-1 bg-amber-100 text-amber-800 rounded-full font-medium">Pending Approval</span>
          </div>
          <p className="text-sm text-zinc-600">Your payment is being reviewed by the admin. You will get access to chat and selling once approved.</p>
          <p className="text-sm text-zinc-500 mt-2">Amount: Rs. {Number(subscription.paidAmount).toLocaleString()}</p>
        </div>
      </div>
    );
  }

  // No subscription - show plans
  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="text-center mb-8">
        <h1 className="text-2xl font-bold text-zinc-800">Subscribe</h1>
        <p className="text-sm text-zinc-500 mt-2">Choose a plan to start chatting with sellers and selling products</p>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Plans */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        {PLANS.map((plan) => (
          <button
            key={plan.id}
            onClick={() => setSelectedPlan(plan.id)}
            className={`relative text-left border rounded-lg p-5 transition-all ${
              selectedPlan === plan.id
                ? 'border-zinc-700 ring-2 ring-zinc-700'
                : 'border-zinc-200 hover:border-zinc-400'
            }`}
          >
            {plan.popular && (
              <span className="absolute -top-2.5 left-4 bg-zinc-700 text-white text-xs px-2 py-0.5 rounded-full">
                Popular
              </span>
            )}
            <h3 className="text-lg font-bold text-zinc-900">{plan.name}</h3>
            <p className="text-2xl font-bold text-zinc-800 mt-1">
              Rs. {plan.price.toLocaleString()}
              <span className="text-sm font-normal text-zinc-500"> / {plan.duration}</span>
            </p>
            <ul className="mt-4 space-y-2">
              {plan.features.map((feature, i) => (
                <li key={i} className="flex items-center gap-2 text-sm text-zinc-600">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-green-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  {feature}
                </li>
              ))}
            </ul>
          </button>
        ))}
      </div>

      {/* Payment section */}
      {selectedPlan && (
        <div className="border border-zinc-200 rounded-lg p-5">
          <h2 className="text-lg font-semibold text-zinc-800 mb-4">Payment</h2>
          <p className="text-sm text-zinc-600 mb-3">
            Scan the QR code below to pay <span className="font-bold text-zinc-800">Rs. {PLANS.find((p) => p.id === selectedPlan)?.price.toLocaleString()}</span>, then upload the payment screenshot.
          </p>

          <div className="bg-zinc-50 rounded-lg p-4 mb-4 flex flex-col items-center">
            <p className="text-sm font-medium text-zinc-800 mb-3">Scan QR to Pay</p>
            <img src="/qqr.jpg" alt="Payment QR Code" className="w-52 h-52 object-contain rounded-lg border border-zinc-200" />
            <p className="text-xs text-zinc-500 mt-2">eSewa / Khalti / Bank Transfer</p>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-sm text-zinc-600 mb-1">Upload Payment Screenshot *</label>
              <input
                type="file"
                accept="image/*"
                onChange={handleUpload}
                disabled={uploading}
                className="w-full text-sm text-zinc-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-sm file:bg-zinc-100 file:text-zinc-700 hover:file:bg-zinc-200"
              />
              {uploading && <p className="text-xs text-zinc-500 mt-1">Uploading...</p>}
              {paymentScreenshot && <p className="text-xs text-green-600 mt-1">Screenshot uploaded</p>}
            </div>

            <button
              onClick={handleSubmit}
              disabled={submitting || uploading || !paymentScreenshot}
              className="w-full py-3 bg-zinc-700 text-white rounded-lg hover:bg-zinc-600 font-medium disabled:opacity-50 transition-colors"
            >
              {submitting ? 'Submitting...' : 'Submit Payment'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
