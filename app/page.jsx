'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

export default function Home() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [prodRes, catRes] = await Promise.all([
          fetch('/api/products?limit=8&approved=1'),
          fetch('/api/categories'),
        ]);
        const prodData = await prodRes.json();
        const catData = await catRes.json();
        setProducts(prodData.products || []);
        setCategories(catData || []);
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <div className="animate-fadeIn">
      {/* Hero Section */}
      <section className="bg-zinc-100 text-zinc-900">
        <div className="max-w-6xl mx-auto px-4 py-20 md:py-32 text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Buy & Sell Used Products</h1>
          <p className="text-zinc-500 text-lg mb-8 max-w-xl mx-auto">
            Nepal&apos;s trusted marketplace for second-hand goods. Find great deals or sell your pre-owned items.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/shop" className="px-8 py-3 bg-zinc-700 text-white font-medium rounded-lg hover:bg-zinc-600 transition-colors">
              Browse Products
            </Link>
            <Link href="/sell" className="px-8 py-3 border border-zinc-400 text-zinc-700 font-medium rounded-lg hover:bg-zinc-200 transition-colors">
              Sell Your Item
            </Link>
          </div>
        </div>
      </section>

      {/* Categories */}
      {categories.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 py-12">
          <h2 className="text-2xl font-bold text-zinc-800 mb-6">Browse Categories</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/shop?category=${encodeURIComponent(cat.name)}`}
                className="p-4 bg-zinc-50 border border-zinc-200 rounded-lg text-center text-sm font-medium text-zinc-700 hover:bg-zinc-100 hover:border-zinc-300 transition-colors"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Recent Products */}
      <section className="max-w-6xl mx-auto px-4 py-12">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-zinc-800">Recent Listings</h2>
          <Link href="/shop" className="text-sm text-zinc-500 hover:text-zinc-800">View All →</Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-zinc-100 rounded-lg h-64 animate-pulse" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <p className="text-zinc-500 text-center py-12">No products listed yet. Be the first to sell!</p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {products.map((product) => {
              const images = typeof product.images === 'string' ? JSON.parse(product.images) : (product.images || []);
              return (
                <Link key={product.id} href={`/products/${product.id}`} className="group flex">
                  <div className="flex flex-col w-full bg-white border border-zinc-200 rounded-lg overflow-hidden hover:shadow-md transition-shadow">
                    <div className="aspect-square bg-zinc-100 relative overflow-hidden">
                      {images[0] ? (
                        <img src={images[0]} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-zinc-400 text-sm">No Image</div>
                      )}
                      {product.condition_status && (
                        <span className="absolute top-2 left-2 bg-zinc-800/80 text-white text-xs px-2 py-0.5 rounded">
                          {product.condition_status.replace('_', ' ')}
                        </span>
                      )}
                    </div>
                    <div className="p-3 flex-1 flex flex-col">
                      <h3 className="text-sm font-medium text-zinc-800 line-clamp-2">{product.name}</h3>
                      <p className="text-sm font-bold text-zinc-900 mt-1">Rs. {Number(product.price).toLocaleString()}</p>
                      {product.location && <p className="text-xs text-zinc-400 mt-auto pt-1">{product.location}</p>}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* How it works */}
      <section className="bg-zinc-50 py-16">
        <div className="max-w-6xl mx-auto px-4">
          <h2 className="text-2xl font-bold text-zinc-800 mb-8 text-center">How It Works</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { title: 'List Your Item', desc: 'Take photos, set a price, and list your used product in minutes.' },
              { title: 'Connect with Buyers', desc: 'Buyers browse and order your product through our secure platform.' },
              { title: 'Get Paid', desc: 'Complete the sale and receive payment. Simple and hassle-free.' },
            ].map((step, i) => (
              <div key={i} className="text-center">
                <div className="w-12 h-12 bg-zinc-700 text-white rounded-full flex items-center justify-center mx-auto mb-4 text-lg font-bold">
                  {i + 1}
                </div>
                <h3 className="font-semibold text-zinc-800 mb-2">{step.title}</h3>
                <p className="text-sm text-zinc-500">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
