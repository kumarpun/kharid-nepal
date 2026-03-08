'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getUser, clearTokens, authFetch } from '@/lib/auth-client';
import { getCartCount } from '@/lib/cart';

export default function Navbar() {
  const [user, setUser] = useState(null);
  const [cartCount, setCartCount] = useState(0);
  const [salesCount, setSalesCount] = useState(0);
  const [chatCount, setChatCount] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [search, setSearch] = useState('');
  const userMenuRef = useRef(null);
  const router = useRouter();

  useEffect(() => {
    const update = () => {
      setUser(getUser());
      setCartCount(getCartCount());
    };
    update();
    window.addEventListener('auth-updated', update);
    window.addEventListener('cart-updated', update);
    return () => {
      window.removeEventListener('auth-updated', update);
      window.removeEventListener('cart-updated', update);
    };
  }, []);

  useEffect(() => {
    if (!user) {
      setSalesCount(0);
      return;
    }
    const fetchSalesCount = () => {
      authFetch('/api/seller/orders/count')
        .then((res) => res.json())
        .then((data) => setSalesCount(data.count || 0))
        .catch(() => setSalesCount(0));
    };
    fetchSalesCount();
    const interval = setInterval(fetchSalesCount, 30000);
    window.addEventListener('sales-updated', fetchSalesCount);
    return () => {
      clearInterval(interval);
      window.removeEventListener('sales-updated', fetchSalesCount);
    };
  }, [user]);

  useEffect(() => {
    if (!user) {
      setChatCount(0);
      return;
    }
    const fetchChatCount = () => {
      authFetch('/api/chat/unread')
        .then((res) => res.json())
        .then((data) => setChatCount(data.count || 0))
        .catch(() => setChatCount(0));
    };
    fetchChatCount();
    const interval = setInterval(fetchChatCount, 15000);
    window.addEventListener('chat-updated', fetchChatCount);
    return () => {
      clearInterval(interval);
      window.removeEventListener('chat-updated', fetchChatCount);
    };
  }, [user]);

  useEffect(() => {
    function handleClick(e) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (search.trim()) {
      router.push(`/shop?search=${encodeURIComponent(search.trim())}`);
      setSearch('');
      setMenuOpen(false);
    }
  };

  const handleLogout = () => {
    clearTokens();
    setUser(null);
    setUserMenuOpen(false);
    window.dispatchEvent(new Event('auth-updated'));
    router.push('/');
  };

  return (
    <nav className="sticky top-0 z-50 bg-white border-b border-zinc-200 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
        <Link href="/" className="text-xl font-bold text-zinc-800 whitespace-nowrap">
          Kharid Nepal
        </Link>

        {/* Desktop search */}
        <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-md">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products..."
            className="w-full px-4 py-2 border border-zinc-300 rounded-l-lg focus:outline-none focus:ring-2 focus:ring-zinc-400 text-sm"
          />
          <button type="submit" className="px-4 py-2 bg-zinc-700 text-white rounded-r-lg hover:bg-zinc-600 text-sm">
            Search
          </button>
        </form>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-4">
          <Link href="/shop" className="text-sm text-zinc-600 hover:text-zinc-900">Shop</Link>
          <Link href="/sell" className="text-sm text-zinc-600 hover:text-zinc-900">Sell</Link>
          <Link href="/cart" className="relative text-sm text-zinc-600 hover:text-zinc-900">
            Cart
            {cartCount > 0 && (
              <span className="absolute -top-2 -right-3 bg-red-500 text-white text-xs w-5 h-5 flex items-center justify-center rounded-full">
                {cartCount}
              </span>
            )}
          </Link>

          {user && (
            <Link href="/chat" className="relative text-sm text-zinc-600 hover:text-zinc-900">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
              {chatCount > 0 && (
                <span className="absolute -top-2 -right-3 bg-zinc-700 text-white text-xs w-5 h-5 flex items-center justify-center rounded-full">
                  {chatCount}
                </span>
              )}
            </Link>
          )}

          {user && (
            <Link href="/my-sales" className="relative text-sm text-zinc-600 hover:text-zinc-900">
              My Sales
              {salesCount > 0 && (
                <span className="absolute -top-2 -right-4 bg-orange-500 text-white text-xs w-5 h-5 flex items-center justify-center rounded-full">
                  {salesCount}
                </span>
              )}
            </Link>
          )}

          {user ? (
            <div className="relative" ref={userMenuRef}>
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-1 text-sm text-zinc-700 hover:text-zinc-900"
              >
                <span className="w-8 h-8 bg-zinc-200 rounded-full flex items-center justify-center text-xs font-medium">
                  {user.name?.[0]?.toUpperCase() || 'U'}
                </span>
              </button>
              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white border border-zinc-200 rounded-lg shadow-lg py-1 z-50">
                  <p className="px-4 py-2 text-sm font-medium text-zinc-800 border-b border-zinc-100">{user.name}</p>
                  <Link href="/orders" className="block px-4 py-2 text-sm text-zinc-600 hover:bg-zinc-50" onClick={() => setUserMenuOpen(false)}>My Orders</Link>
                  <Link href="/my-listings" className="block px-4 py-2 text-sm text-zinc-600 hover:bg-zinc-50" onClick={() => setUserMenuOpen(false)}>My Listings</Link>
                  <Link href="/profile" className="block px-4 py-2 text-sm text-zinc-600 hover:bg-zinc-50" onClick={() => setUserMenuOpen(false)}>Profile</Link>
                  {user.role === 'admin' && (
                    <Link href="/admin" className="block px-4 py-2 text-sm text-zinc-600 hover:bg-zinc-50" onClick={() => setUserMenuOpen(false)}>Admin Panel</Link>
                  )}
                  <button onClick={handleLogout} className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-zinc-50">Logout</button>
                </div>
              )}
            </div>
          ) : (
            <Link href="/login" className="px-4 py-2 bg-zinc-700 text-white rounded-lg text-sm hover:bg-zinc-600">Login</Link>
          )}
        </div>

        {/* Mobile hamburger */}
        <button onClick={() => setMenuOpen(!menuOpen)} className="md:hidden text-zinc-700">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            {menuOpen ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden border-t border-zinc-200 px-4 py-3 space-y-3 bg-white">
          <form onSubmit={handleSearch} className="flex">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products..."
              className="w-full px-4 py-2 border border-zinc-300 rounded-l-lg focus:outline-none text-sm"
            />
            <button type="submit" className="px-4 py-2 bg-zinc-700 text-white rounded-r-lg text-sm">Search</button>
          </form>
          <Link href="/shop" className="block text-sm text-zinc-600" onClick={() => setMenuOpen(false)}>Shop</Link>
          <Link href="/sell" className="block text-sm text-zinc-600" onClick={() => setMenuOpen(false)}>Sell</Link>
          <Link href="/cart" className="block text-sm text-zinc-600" onClick={() => setMenuOpen(false)}>Cart ({cartCount})</Link>
          <Link href="/orders" className="block text-sm text-zinc-600" onClick={() => setMenuOpen(false)}>My Orders</Link>
          {user ? (
            <>
              <Link href="/chat" className="block text-sm text-zinc-600" onClick={() => setMenuOpen(false)}>
                Messages {chatCount > 0 && <span className="inline-flex items-center justify-center w-5 h-5 bg-zinc-700 text-white text-xs rounded-full ml-1">{chatCount}</span>}
              </Link>
              <Link href="/my-sales" className="block text-sm text-zinc-600" onClick={() => setMenuOpen(false)}>
                My Sales {salesCount > 0 && <span className="inline-flex items-center justify-center w-5 h-5 bg-orange-500 text-white text-xs rounded-full ml-1">{salesCount}</span>}
              </Link>
              <Link href="/my-listings" className="block text-sm text-zinc-600" onClick={() => setMenuOpen(false)}>My Listings</Link>
              <Link href="/profile" className="block text-sm text-zinc-600" onClick={() => setMenuOpen(false)}>Profile</Link>
              {user.role === 'admin' && (
                <Link href="/admin" className="block text-sm text-zinc-600" onClick={() => setMenuOpen(false)}>Admin Panel</Link>
              )}
              <button onClick={handleLogout} className="text-sm text-red-600">Logout</button>
            </>
          ) : (
            <Link href="/login" className="block text-sm text-zinc-700 font-medium" onClick={() => setMenuOpen(false)}>Login / Sign Up</Link>
          )}
        </div>
      )}
    </nav>
  );
}
