'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getCart, updateCartQuantity, removeFromCart } from '@/lib/cart';
import { getUser } from '@/lib/auth-client';
import LoginModal from '@/app/components/LoginModal';

export default function CartPage() {
  const [cart, setCart] = useState([]);
  const [selectedItems, setSelectedItems] = useState(new Set());
  const [showLogin, setShowLogin] = useState(false);
  const [defaultDelivery, setDefaultDelivery] = useState(null);
  const router = useRouter();

  useEffect(() => {
    const currentCart = getCart().reverse();
    setCart(currentCart);
    setSelectedItems(new Set(currentCart.length > 0 ? [0] : []));
    const handleCartUpdate = () => {
      const updated = getCart().reverse();
      setCart(updated);
      setSelectedItems((prev) => {
        const next = new Set();
        updated.forEach((_, i) => { if (prev.has(i)) next.add(i); });
        return next;
      });
    };
    window.addEventListener('cart-updated', handleCartUpdate);
    return () => window.removeEventListener('cart-updated', handleCartUpdate);
  }, []);

  useEffect(() => {
    fetch('/api/cities')
      .then((r) => r.json())
      .then((cities) => {
        if (Array.isArray(cities) && cities.length > 0) {
          const charges = cities.map((c) => parseFloat(c.deliveryCharge));
          const min = Math.min(...charges);
          const max = Math.max(...charges);
          setDefaultDelivery({ min, max });
        }
      })
      .catch(() => {});
  }, []);

  const handleQuantityChange = (item, delta) => {
    const newQty = item.quantity + delta;
    if (newQty < 1) return;
    if (newQty > item.stock) return;
    updateCartQuantity(item.productId, item.size, item.color, newQty);
  };

  const handleRemove = (item) => {
    removeFromCart(item.productId, item.size, item.color);
  };

  const toggleItem = (index) => {
    setSelectedItems((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const toggleAll = () => {
    if (selectedItems.size === cart.length) {
      setSelectedItems(new Set());
    } else {
      setSelectedItems(new Set(cart.map((_, i) => i)));
    }
  };

  const selectedCart = cart.filter((_, i) => selectedItems.has(i));
  const subtotal = selectedCart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const handleCheckout = () => {
    if (selectedCart.length === 0) return;
    const user = getUser();
    if (!user) {
      setShowLogin(true);
      return;
    }
    sessionStorage.setItem('kharid-nepal-checkout-items', JSON.stringify(selectedCart));
    router.push('/checkout');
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

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <div className="text-6xl mb-4 text-zinc-300">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-20 w-20 mx-auto text-zinc-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z" />
          </svg>
        </div>
        <h2 className="text-xl font-semibold text-zinc-800 mb-2">Your cart is empty</h2>
        <p className="text-zinc-500 mb-6">Looks like you haven&apos;t added anything to your cart yet.</p>
        <Link
          href="/shop"
          className="inline-block px-6 py-2 bg-zinc-700 text-white rounded-lg hover:bg-zinc-600 text-sm"
        >
          Browse Products
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-zinc-800 mb-6">Shopping Cart</h1>

      {cart.length > 1 && (
        <label className="flex items-center gap-2 mb-4 cursor-pointer text-sm text-zinc-600">
          <input
            type="checkbox"
            checked={selectedItems.size === cart.length}
            onChange={toggleAll}
            className="rounded border-zinc-300 text-zinc-700 focus:ring-zinc-400 w-4 h-4"
          />
          Select All ({selectedItems.size}/{cart.length})
        </label>
      )}

      <div className="flex flex-col lg:flex-row gap-6 lg:items-start">
        {/* Products - Left */}
        <div className="flex-1">
          <div className="space-y-4">
            {cart.map((item, index) => (
              <div
                key={`${item.productId}-${item.size}-${item.color}-${index}`}
                className={`flex gap-4 p-4 border rounded-lg ${selectedItems.has(index) ? 'border-zinc-300 bg-white' : 'border-zinc-200 bg-zinc-50 opacity-60'}`}
              >
                <div className="flex items-start pt-1">
                  <input
                    type="checkbox"
                    checked={selectedItems.has(index)}
                    onChange={() => toggleItem(index)}
                    className="rounded border-zinc-300 text-zinc-700 focus:ring-zinc-400 w-4 h-4"
                  />
                </div>
                {getImageUrl(item) ? (
                  <img
                    src={getImageUrl(item)}
                    alt={item.name}
                    className="w-20 h-20 object-cover rounded-lg bg-zinc-100"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-lg bg-zinc-100 flex items-center justify-center text-zinc-400 text-xs">
                    No image
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-zinc-800 truncate">{item.name}</h3>
                  {(item.size || item.color) && (
                    <p className="text-xs text-zinc-500 mt-0.5">
                      {item.size && `Size: ${item.size}`}
                      {item.size && item.color && ' | '}
                      {item.color && `Color: ${item.color}`}
                    </p>
                  )}
                  <p className="text-sm text-zinc-600 mt-1">Rs. {item.price.toLocaleString()}</p>

                  <div className="flex items-center justify-between mt-2">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleQuantityChange(item, -1)}
                        className="w-7 h-7 flex items-center justify-center border border-zinc-300 rounded text-zinc-600 hover:bg-zinc-100 text-sm"
                      >
                        -
                      </button>
                      <span className="text-sm w-8 text-center">{item.quantity}</span>
                      <button
                        onClick={() => handleQuantityChange(item, 1)}
                        className="w-7 h-7 flex items-center justify-center border border-zinc-300 rounded text-zinc-600 hover:bg-zinc-100 text-sm"
                      >
                        +
                      </button>
                    </div>
                    <button
                      onClick={() => handleRemove(item)}
                      className="text-sm text-red-500 hover:text-red-600"
                    >
                      Remove
                    </button>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-zinc-800">
                    Rs. {(item.price * item.quantity).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Subtotal - Right */}
        <div className="lg:w-80 flex-shrink-0">
          <div className="border border-zinc-200 rounded-lg p-4 sticky top-4">
            <h2 className="text-lg font-semibold text-zinc-800 mb-3">Order Summary</h2>
            <div className="flex justify-between text-sm text-zinc-600 mb-2">
              <span>Selected Items</span>
              <span>{selectedCart.length}</span>
            </div>
            <div className="flex justify-between text-lg font-semibold text-zinc-800 pt-2 border-t border-zinc-200">
              <span>Subtotal</span>
              <span>Rs. {subtotal.toLocaleString()}</span>
            </div>
            {defaultDelivery && (
              <div className="flex justify-between text-sm text-zinc-600 mt-2">
                <span>Delivery Charge</span>
                <span>Rs. {defaultDelivery.min.toLocaleString()} - Rs. {defaultDelivery.max.toLocaleString()}</span>
              </div>
            )}
            <p className="text-xs text-amber-600 font-medium mt-2 bg-amber-50 px-2 py-1 rounded">* Delivery charge varies based on city</p>

            <button
              onClick={handleCheckout}
              disabled={selectedCart.length === 0}
              className="w-full mt-4 py-3 bg-zinc-700 text-white rounded-lg hover:bg-zinc-600 font-medium disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {selectedCart.length === 0
                ? 'Select items to checkout'
                : `Proceed to Checkout (${selectedCart.length} item${selectedCart.length > 1 ? 's' : ''})`}
            </button>
          </div>
        </div>
      </div>

      {showLogin && (
        <LoginModal
          onClose={() => setShowLogin(false)}
          onSuccess={() => {
            sessionStorage.setItem('kharid-nepal-checkout-items', JSON.stringify(selectedCart));
            router.push('/checkout');
          }}
        />
      )}
    </div>
  );
}
