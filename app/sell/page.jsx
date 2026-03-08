'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { getUser, authFetch } from '@/lib/auth-client';

const CONDITIONS = [
  { value: 'new', label: 'New' },
  { value: 'like_new', label: 'Like New' },
  { value: 'good', label: 'Good' },
  { value: 'fair', label: 'Fair' },
  { value: 'poor', label: 'Poor' },
];

export default function SellPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center py-20"><div className="w-8 h-8 border-2 border-zinc-300 border-t-zinc-700 rounded-full animate-spin"></div></div>}>
      <SellContent />
    </Suspense>
  );
}

function SellContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get('edit');

  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [subscriptionChecked, setSubscriptionChecked] = useState(false);
  const [hasSubscription, setHasSubscription] = useState(false);
  const [categories, setCategories] = useState([]);
  const [loadingProduct, setLoadingProduct] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('');
  const [conditionStatus, setConditionStatus] = useState('good');
  const [location, setLocation] = useState('');
  const [images, setImages] = useState([]);

  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const currentUser = getUser();
    if (!currentUser) {
      router.push('/login');
      return;
    }
    setUser(currentUser);
    setAuthChecked(true);

    // Check if subscription is required, then check user's subscription
    fetch('/api/settings')
      .then((res) => res.json())
      .then((settings) => {
        if (settings.subscriptionEnabled === 'false') {
          setHasSubscription(true);
          setSubscriptionChecked(true);
        } else {
          authFetch('/api/subscription')
            .then((res) => res.json())
            .then((data) => {
              if (data.active) setHasSubscription(true);
            })
            .catch(() => {})
            .finally(() => setSubscriptionChecked(true));
        }
      })
      .catch(() => {
        setHasSubscription(true);
        setSubscriptionChecked(true);
      });
  }, [router]);

  useEffect(() => {
    fetch('/api/categories')
      .then((res) => res.json())
      .then((data) => setCategories(Array.isArray(data) ? data : []))
      .catch(() => setCategories([]));
  }, []);

  // Load existing product data when editing
  useEffect(() => {
    if (!editId || !authChecked) return;

    setLoadingProduct(true);
    authFetch(`/api/products/${editId}`)
      .then((res) => res.json())
      .then((data) => {
        if (data && data.id) {
          setName(data.name || '');
          setDescription(data.description || '');
          setPrice(data.price ? String(Number(data.price)) : '');
          setCategory(data.category || '');
          setConditionStatus(data.condition_status || 'good');
          setLocation(data.location || '');
          const imgs = typeof data.images === 'string' ? JSON.parse(data.images) : (data.images || []);
          setImages(imgs);
        }
      })
      .catch(() => setError('Failed to load product data'))
      .finally(() => setLoadingProduct(false));
  }, [editId, authChecked]);

  async function handleImageUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (images.length >= 4) {
      setError('Maximum 4 images allowed');
      return;
    }

    setUploading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('image', file);

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to upload image');
        return;
      }

      setImages((prev) => [...prev, data.url]);
    } catch {
      setError('Failed to upload image');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  function removeImage(index) {
    setImages((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    if (!name.trim() || !price) {
      setError('Name and price are required');
      setSubmitting(false);
      return;
    }

    const body = {
      name: name.trim(),
      description: description.trim(),
      price: parseFloat(price),
      category,
      condition_status: conditionStatus,
      location: location.trim(),
      images,
    };

    try {
      const url = editId ? `/api/products/${editId}` : '/api/products';
      const method = editId ? 'PUT' : 'POST';

      const res = await authFetch(url, {
        method,
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || `Failed to ${editId ? 'update' : 'create'} listing`);
        return;
      }

      setSuccess(true);
    } catch {
      setError(`Failed to ${editId ? 'update' : 'create'} listing`);
    } finally {
      setSubmitting(false);
    }
  }

  if (!authChecked || !subscriptionChecked || loadingProduct) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-zinc-300 border-t-zinc-700 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!hasSubscription && !editId) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="border border-zinc-200 rounded-lg p-8">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mx-auto text-zinc-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
          <h1 className="text-xl font-bold text-zinc-900 mb-2">Subscription Required</h1>
          <p className="text-sm text-zinc-600 mb-6">You need an active subscription to sell products on Kharid Nepal.</p>
          <button
            onClick={() => router.push('/subscribe')}
            className="bg-zinc-700 text-white px-6 py-2.5 rounded-lg hover:bg-zinc-600 font-medium transition-colors"
          >
            Subscribe Now
          </button>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="border border-zinc-200 rounded-lg p-8">
          <div className="text-4xl mb-4">&#10003;</div>
          <h1 className="text-xl font-bold text-zinc-900 mb-2">
            {editId ? 'Listing Updated!' : 'Listing Created!'}
          </h1>
          <p className="text-zinc-600">
            {editId
              ? 'Your listing has been updated successfully.'
              : 'Your listing is pending approval. An admin will review it shortly.'}
          </p>
          <div className="flex gap-3 justify-center mt-6">
            {!editId && (
              <button
                onClick={() => {
                  setSuccess(false);
                  setName('');
                  setDescription('');
                  setPrice('');
                  setCategory('');
                  setConditionStatus('good');
                  setLocation('');
                  setImages([]);
                }}
                className="bg-zinc-700 text-white px-4 py-2 rounded-lg hover:bg-zinc-600"
              >
                Create Another
              </button>
            )}
            <button
              onClick={() => router.push('/my-listings')}
              className="border border-zinc-300 text-zinc-700 px-4 py-2 rounded-lg hover:bg-zinc-50"
            >
              View My Listings
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-zinc-900 mb-6">
        {editId ? 'Edit Listing' : 'Sell a Product'}
      </h1>

      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg border border-red-200">
            {error}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1">Product Name *</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full border border-zinc-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-zinc-400"
            placeholder="What are you selling?"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1">Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            className="w-full border border-zinc-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-zinc-400"
            placeholder="Describe your product, its features, and any defects..."
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Price (Rs.) *</label>
            <input
              type="number"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full border border-zinc-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-zinc-400"
              placeholder="0"
              min="0"
              step="1"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full border border-zinc-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-zinc-400"
            >
              <option value="">Select category</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.name}>{cat.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Condition</label>
            <select
              value={conditionStatus}
              onChange={(e) => setConditionStatus(e.target.value)}
              className="w-full border border-zinc-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-zinc-400"
            >
              {CONDITIONS.map((cond) => (
                <option key={cond.value} value={cond.value}>{cond.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Location</label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full border border-zinc-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-zinc-400"
              placeholder="e.g. Kathmandu"
            />
          </div>
        </div>

        {/* Images */}
        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1">
            Images ({images.length}/4)
          </label>
          <div className="flex flex-wrap gap-3 mb-3">
            {images.map((url, i) => (
              <div key={i} className="relative w-24 h-24 rounded-lg overflow-hidden border border-zinc-200">
                <img src={url} alt={`Upload ${i + 1}`} className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => removeImage(i)}
                  className="absolute top-1 right-1 bg-black/60 text-white w-5 h-5 rounded-full text-xs flex items-center justify-center hover:bg-black/80"
                >
                  &times;
                </button>
              </div>
            ))}
          </div>
          {images.length < 4 && (
            <label className="inline-flex items-center gap-2 cursor-pointer border border-zinc-300 rounded-lg px-4 py-2 text-sm text-zinc-700 hover:bg-zinc-50">
              {uploading ? (
                <>
                  <div className="w-4 h-4 border-2 border-zinc-300 border-t-zinc-700 rounded-full animate-spin"></div>
                  Uploading...
                </>
              ) : (
                <>
                  <span>+</span> Upload Image
                </>
              )}
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
                disabled={uploading}
              />
            </label>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-zinc-700 text-white py-3 rounded-lg hover:bg-zinc-600 font-medium disabled:opacity-50 transition-colors"
        >
          {submitting
            ? (editId ? 'Updating Listing...' : 'Creating Listing...')
            : (editId ? 'Update Listing' : 'Create Listing')}
        </button>
      </form>
    </div>
  );
}
