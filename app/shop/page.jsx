'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';

const CONDITIONS = [
  { value: 'new', label: 'New' },
  { value: 'like_new', label: 'Like New' },
  { value: 'good', label: 'Good' },
  { value: 'fair', label: 'Fair' },
  { value: 'poor', label: 'Poor' },
];

const CONDITION_COLORS = {
  new: 'bg-green-100 text-green-800',
  like_new: 'bg-blue-100 text-blue-800',
  good: 'bg-yellow-100 text-yellow-800',
  fair: 'bg-orange-100 text-orange-800',
  poor: 'bg-red-100 text-red-800',
};

function parseImages(images) {
  if (!images) return [];
  return typeof images === 'string' ? JSON.parse(images) : images;
}

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center py-20"><div className="w-8 h-8 border-2 border-zinc-300 border-t-zinc-700 rounded-full animate-spin"></div></div>}>
      <ShopContent />
    </Suspense>
  );
}

function ShopContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [selectedCategories, setSelectedCategories] = useState([]);
  const [selectedConditions, setSelectedConditions] = useState([]);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [page, setPage] = useState(1);

  const search = searchParams.get('search') || '';

  useEffect(() => {
    fetch('/api/categories')
      .then((res) => res.json())
      .then((data) => setCategories(Array.isArray(data) ? data : []))
      .catch(() => setCategories([]));
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (selectedCategories.length > 0) params.set('category', selectedCategories.join(','));
      if (selectedConditions.length > 0) params.set('condition', selectedConditions.join(','));
      if (minPrice) params.set('minPrice', minPrice);
      if (maxPrice) params.set('maxPrice', maxPrice);
      if (locationFilter) params.set('location', locationFilter);
      params.set('page', page.toString());
      params.set('limit', '12');
      params.set('approved', '1');

      const res = await fetch(`/api/products?${params.toString()}`);
      const data = await res.json();
      setProducts(data.products || []);
      setTotal(data.total || 0);
      setTotalPages(data.totalPages || 1);
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [search, selectedCategories, selectedConditions, minPrice, maxPrice, locationFilter, page]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  function toggleCategory(cat) {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
    setPage(1);
  }

  function toggleCondition(cond) {
    setSelectedConditions((prev) =>
      prev.includes(cond) ? prev.filter((c) => c !== cond) : [...prev, cond]
    );
    setPage(1);
  }

  function clearFilters() {
    setSelectedCategories([]);
    setSelectedConditions([]);
    setMinPrice('');
    setMaxPrice('');
    setLocationFilter('');
    setPage(1);
  }

  const filtersContent = (
    <div className="space-y-6">
      <div>
        <h3 className="font-semibold text-zinc-800 mb-3">Categories</h3>
        <div className="space-y-2">
          {categories.map((cat) => (
            <label key={cat.id} className="flex items-center gap-2 cursor-pointer text-sm text-zinc-700">
              <input
                type="checkbox"
                checked={selectedCategories.includes(cat.name)}
                onChange={() => toggleCategory(cat.name)}
                className="rounded border-zinc-300 text-zinc-700 focus:ring-zinc-400"
              />
              {cat.name}
            </label>
          ))}
        </div>
      </div>

      <div>
        <h3 className="font-semibold text-zinc-800 mb-3">Condition</h3>
        <div className="space-y-2">
          {CONDITIONS.map((cond) => (
            <label key={cond.value} className="flex items-center gap-2 cursor-pointer text-sm text-zinc-700">
              <input
                type="checkbox"
                checked={selectedConditions.includes(cond.value)}
                onChange={() => toggleCondition(cond.value)}
                className="rounded border-zinc-300 text-zinc-700 focus:ring-zinc-400"
              />
              {cond.label}
            </label>
          ))}
        </div>
      </div>

      <div>
        <h3 className="font-semibold text-zinc-800 mb-3">Price Range</h3>
        <div className="flex gap-2">
          <input
            type="number"
            placeholder="Min"
            value={minPrice}
            onChange={(e) => { setMinPrice(e.target.value); setPage(1); }}
            className="w-full border border-zinc-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
          />
          <input
            type="number"
            placeholder="Max"
            value={maxPrice}
            onChange={(e) => { setMaxPrice(e.target.value); setPage(1); }}
            className="w-full border border-zinc-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
          />
        </div>
      </div>

      <div>
        <h3 className="font-semibold text-zinc-800 mb-3">Location</h3>
        <input
          type="text"
          placeholder="e.g. Kathmandu"
          value={locationFilter}
          onChange={(e) => { setLocationFilter(e.target.value); setPage(1); }}
          className="w-full border border-zinc-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
        />
      </div>

      <button
        onClick={clearFilters}
        className="w-full text-sm text-zinc-500 hover:text-zinc-700 underline"
      >
        Clear all filters
      </button>
    </div>
  );

  const pageNumbers = [];
  for (let i = 1; i <= totalPages; i++) {
    pageNumbers.push(i);
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold text-zinc-900">
            {search ? `Results for "${search}"` : 'Shop'}
          </h1>
          {search && (
            <button
              onClick={() => router.push('/shop')}
              className="text-zinc-400 hover:text-zinc-700 p-1"
              title="Clear search"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
        <p className="text-sm text-zinc-500">{total} products found</p>
      </div>

      {/* Mobile filter toggle */}
      <div className="lg:hidden mb-4">
        <button
          onClick={() => setFiltersOpen(!filtersOpen)}
          className="w-full border border-zinc-300 rounded-lg px-4 py-2 text-sm text-zinc-700 flex items-center justify-between"
        >
          <span>Filters</span>
          <span>{filtersOpen ? '▲' : '▼'}</span>
        </button>
        {filtersOpen && (
          <div className="mt-3 border border-zinc-200 rounded-lg p-4 bg-white">
            {filtersContent}
          </div>
        )}
      </div>

      <div className="flex gap-8">
        {/* Desktop sidebar */}
        <aside className="hidden lg:block w-60 flex-shrink-0">
          <div className="border border-zinc-200 rounded-lg p-4 sticky top-4">
            {filtersContent}
          </div>
        </aside>

        {/* Product grid */}
        <main className="flex-1">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="w-8 h-8 border-2 border-zinc-300 border-t-zinc-700 rounded-full animate-spin"></div>
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-20 text-zinc-500">
              <p className="text-lg">No products found</p>
              <p className="text-sm mt-1">Try adjusting your filters</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                {products.map((product) => {
                  const images = parseImages(product.images);
                  const condLabel = CONDITIONS.find((c) => c.value === product.condition_status);
                  return (
                    <Link
                      key={product.id}
                      href={`/products/${product.id}`}
                      className="border border-zinc-200 rounded-lg overflow-hidden hover:shadow-md transition-shadow bg-white"
                    >
                      <div className="aspect-square bg-zinc-100 relative">
                        {images.length > 0 ? (
                          <img
                            src={images[0]}
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-zinc-400 text-sm">
                            No image
                          </div>
                        )}
                        {condLabel && (
                          <span className={`absolute top-2 left-2 text-xs px-2 py-0.5 rounded-full font-medium ${CONDITION_COLORS[product.condition_status] || 'bg-zinc-100 text-zinc-700'}`}>
                            {condLabel.label}
                          </span>
                        )}
                      </div>
                      <div className="p-3">
                        <h3 className="font-medium text-zinc-900 text-sm line-clamp-2">{product.name}</h3>
                        <p className="text-zinc-900 font-bold mt-1">Rs. {Number(product.price).toLocaleString()}</p>
                        {product.location && (
                          <p className="text-xs text-zinc-500 mt-1">{product.location}</p>
                        )}
                        {product.sellerName && (
                          <p className="text-xs text-zinc-400 mt-0.5">by {product.sellerName}</p>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-8">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="px-3 py-1.5 text-sm border border-zinc-300 rounded-lg disabled:opacity-40 hover:bg-zinc-50"
                  >
                    Prev
                  </button>
                  {pageNumbers.map((num) => (
                    <button
                      key={num}
                      onClick={() => setPage(num)}
                      className={`px-3 py-1.5 text-sm rounded-lg ${num === page ? 'bg-zinc-700 text-white' : 'border border-zinc-300 hover:bg-zinc-50'}`}
                    >
                      {num}
                    </button>
                  ))}
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="px-3 py-1.5 text-sm border border-zinc-300 rounded-lg disabled:opacity-40 hover:bg-zinc-50"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
