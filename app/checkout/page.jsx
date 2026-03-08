'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { getUser, authFetch } from '@/lib/auth-client';
import { clearCart } from '@/lib/cart';

export default function CheckoutPage() {
  const router = useRouter();
  const [items, setItems] = useState([]);
  const [cities, setCities] = useState([]);
  const [citySearch, setCitySearch] = useState('');
  const [showCityDropdown, setShowCityDropdown] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    shippingName: '',
    shippingPhone: '',
    shippingAddress: '',
    shippingCity: '',
    shippingState: '',
    shippingZip: '',
    paymentMethod: 'cod',
  });

  const [paymentScreenshot, setPaymentScreenshot] = useState('');
  const [paidAmount, setPaidAmount] = useState('');
  const [uploadingScreenshot, setUploadingScreenshot] = useState(false);
  const [deliveryCharge, setDeliveryCharge] = useState(0);
  const [codEnabled, setCodEnabled] = useState(true);

  useEffect(() => {
    const user = getUser();
    if (!user) {
      router.replace('/cart');
      return;
    }

    const stored = sessionStorage.getItem('kharid-nepal-checkout-items');
    if (!stored) {
      router.replace('/cart');
      return;
    }

    try {
      const parsed = JSON.parse(stored);
      if (!parsed.length) {
        router.replace('/cart');
        return;
      }
      setItems(parsed);
    } catch {
      router.replace('/cart');
    }
  }, [router]);

  useEffect(() => {
    fetch('/api/cities')
      .then((r) => r.json())
      .then(setCities)
      .catch(() => {});

    fetch('/api/settings')
      .then((r) => r.json())
      .then((data) => {
        const isCodEnabled = data.codEnabled !== 'false';
        setCodEnabled(isCodEnabled);
        if (!isCodEnabled) {
          setForm((prev) => ({ ...prev, paymentMethod: 'online' }));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (form.shippingCity) {
      const city = cities.find((c) => c.name === form.shippingCity);
      setDeliveryCharge(city ? parseFloat(city.deliveryCharge) : 0);
    } else {
      setDeliveryCharge(0);
    }
  }, [form.shippingCity, cities]);

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  );

  const total = subtotal + deliveryCharge;

  const filteredCities = useMemo(
    () =>
      cities.filter((c) =>
        c.name.toLowerCase().includes(citySearch.toLowerCase())
      ),
    [cities, citySearch]
  );

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleCitySelect = (city) => {
    setForm((prev) => ({ ...prev, shippingCity: city.name }));
    setCitySearch(city.name);
    setShowCityDropdown(false);
  };

  const handleScreenshotUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingScreenshot(true);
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
      setUploadingScreenshot(false);
    }
  };

  const getImageUrl = (item) => {
    if (item.image) return item.image;
    if (item.imageUrl) return item.imageUrl;
    if (!item.images) return '';
    try {
      const imgs = typeof item.images === 'string' ? JSON.parse(item.images) : item.images;
      return Array.isArray(imgs) && imgs.length > 0 ? imgs[0] : '';
    } catch {
      return '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.shippingPhone || !form.shippingAddress) {
      setError('Phone and address are required');
      return;
    }

    if (!form.shippingCity) {
      setError('Please select a city');
      return;
    }

    if (form.paymentMethod === 'online' && !paymentScreenshot) {
      setError('Please upload payment screenshot');
      return;
    }

    setLoading(true);

    try {
      const orderData = {
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          price: item.price,
        })),
        ...form,
        paymentScreenshot: paymentScreenshot || null,
        paidAmount: paidAmount ? parseFloat(paidAmount) : 0,
      };

      const res = await authFetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify(orderData),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to place order');
        return;
      }

      clearCart();
      sessionStorage.removeItem('kharid-nepal-checkout-items');
      if (data.ids && data.ids.length > 1) {
        router.push('/orders');
      } else if (data.ids && data.ids.length === 1) {
        router.push(`/orders/${data.ids[0]}`);
      } else {
        router.push(`/orders/${data.id}`);
      }
    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  if (!items.length) return null;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={() => router.back()}
          className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-600 hover:text-zinc-900 transition-colors"
          title="Go back"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <h1 className="text-2xl font-bold text-zinc-800">Checkout</h1>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Shipping & Payment Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Shipping Info */}
            <div className="border border-zinc-200 rounded-lg p-5">
              <h2 className="text-lg font-semibold text-zinc-800 mb-4">Shipping Information</h2>
              <div className="space-y-3">
                <div>
                  <label className="block text-sm text-zinc-600 mb-1">Full Name</label>
                  <input
                    type="text"
                    name="shippingName"
                    value={form.shippingName}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
                  />
                </div>
                <div>
                  <label className="block text-sm text-zinc-600 mb-1">Phone *</label>
                  <input
                    type="tel"
                    name="shippingPhone"
                    value={form.shippingPhone}
                    onChange={handleChange}
                    required
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
                  />
                </div>
                <div>
                  <label className="block text-sm text-zinc-600 mb-1">Address *</label>
                  <textarea
                    name="shippingAddress"
                    value={form.shippingAddress}
                    onChange={handleChange}
                    required
                    rows={2}
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
                  />
                </div>
                <div className="relative">
                  <label className="block text-sm text-zinc-600 mb-1">City *</label>
                  <input
                    type="text"
                    value={citySearch}
                    onChange={(e) => {
                      setCitySearch(e.target.value);
                      setShowCityDropdown(true);
                      if (!e.target.value) {
                        setForm((prev) => ({ ...prev, shippingCity: '' }));
                      }
                    }}
                    onFocus={() => setShowCityDropdown(true)}
                    placeholder="Search city..."
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
                  />
                  {showCityDropdown && filteredCities.length > 0 && (
                    <div className="absolute z-10 w-full mt-1 bg-white border border-zinc-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                      {filteredCities.map((city) => (
                        <button
                          key={city.id}
                          type="button"
                          onClick={() => handleCitySelect(city)}
                          className="w-full text-left px-3 py-2 text-sm hover:bg-zinc-50 flex justify-between"
                        >
                          <span>{city.name}</span>
                          <span className="text-zinc-500">Rs. {parseFloat(city.deliveryCharge).toLocaleString()}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm text-zinc-600 mb-1">State</label>
                    <input
                      type="text"
                      name="shippingState"
                      value={form.shippingState}
                      onChange={handleChange}
                      className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-zinc-600 mb-1">ZIP Code</label>
                    <input
                      type="text"
                      name="shippingZip"
                      value={form.shippingZip}
                      onChange={handleChange}
                      className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Payment Method */}
            <div className="border border-zinc-200 rounded-lg p-5">
              <h2 className="text-lg font-semibold text-zinc-800 mb-4">Payment Method</h2>
              <div className="space-y-3">
                {codEnabled && (
                  <label className="flex items-center gap-3 p-3 border border-zinc-200 rounded-lg cursor-pointer hover:bg-zinc-50">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="cod"
                      checked={form.paymentMethod === 'cod'}
                      onChange={handleChange}
                      className="accent-zinc-700"
                    />
                    <div>
                      <p className="text-sm font-medium text-zinc-800">Cash on Delivery</p>
                      <p className="text-xs text-zinc-500">Pay when you receive the product</p>
                    </div>
                  </label>
                )}
                <label className="flex items-center gap-3 p-3 border border-zinc-200 rounded-lg cursor-pointer hover:bg-zinc-50">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="online"
                    checked={form.paymentMethod === 'online'}
                    onChange={handleChange}
                    className="accent-zinc-700"
                  />
                  <div>
                    <p className="text-sm font-medium text-zinc-800">Online Payment</p>
                    <p className="text-xs text-zinc-500">Pay via bank transfer or mobile wallet</p>
                  </div>
                </label>

                {form.paymentMethod === 'online' && (
                  <div className="mt-3 space-y-3 pl-8">
                    <div>
                      <label className="block text-sm text-zinc-600 mb-1">Upload Payment Screenshot *</label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleScreenshotUpload}
                        disabled={uploadingScreenshot}
                        className="w-full text-sm text-zinc-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-sm file:bg-zinc-100 file:text-zinc-700 hover:file:bg-zinc-200"
                      />
                      {uploadingScreenshot && (
                        <p className="text-xs text-zinc-500 mt-1">Uploading...</p>
                      )}
                      {paymentScreenshot && (
                        <p className="text-xs text-green-600 mt-1">Screenshot uploaded</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-sm text-zinc-600 mb-1">Amount Paid</label>
                      <input
                        type="number"
                        value={paidAmount}
                        onChange={(e) => setPaidAmount(e.target.value)}
                        placeholder="Enter amount paid"
                        className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Order Summary Sidebar */}
          <div className="lg:col-span-1">
            <div className="border border-zinc-200 rounded-lg p-5 sticky top-4">
              <h2 className="text-lg font-semibold text-zinc-800 mb-4">Order Summary</h2>

              <div className="space-y-3 mb-4">
                {items.map((item, index) => (
                  <div key={index} className="flex gap-3">
                    {getImageUrl(item) ? (
                      <img
                        src={getImageUrl(item)}
                        alt={item.name}
                        className="w-12 h-12 object-cover rounded bg-zinc-100"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded bg-zinc-100 flex items-center justify-center text-zinc-400 text-[10px]">
                        No img
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-zinc-800 truncate">{item.name}</p>
                      <p className="text-xs text-zinc-500">Qty: {item.quantity}</p>
                    </div>
                    <p className="text-sm font-medium text-zinc-800">
                      Rs. {(item.price * item.quantity).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>

              <div className="border-t border-zinc-200 pt-3 space-y-2">
                <div className="flex justify-between text-sm text-zinc-600">
                  <span>Subtotal</span>
                  <span>Rs. {subtotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm text-zinc-600">
                  <span>Delivery Charge</span>
                  <span>
                    {form.shippingCity
                      ? `Rs. ${deliveryCharge.toLocaleString()}`
                      : 'Select city'}
                  </span>
                </div>
                <div className="flex justify-between text-base font-semibold text-zinc-800 pt-2 border-t border-zinc-200">
                  <span>Total</span>
                  <span>Rs. {total.toLocaleString()}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || uploadingScreenshot}
                className="w-full mt-4 py-3 bg-zinc-700 text-white rounded-lg hover:bg-zinc-600 font-medium disabled:opacity-50"
              >
                {loading ? 'Placing Order...' : 'Place Order'}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
