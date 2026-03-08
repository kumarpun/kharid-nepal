'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import ImageLightbox from '@/app/components/ImageLightbox';
import { addToCart } from '@/lib/cart';
import { getUser, authFetch } from '@/lib/auth-client';

const CONDITIONS = {
  new: 'New',
  like_new: 'Like New',
  good: 'Good',
  fair: 'Fair',
  poor: 'Poor',
};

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

export default function ProductDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [chatLoading, setChatLoading] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [selectedImage, setSelectedImage] = useState(0);
  const [addedToCart, setAddedToCart] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);

  useEffect(() => {
    const user = getUser();
    if (user) {
      // Check if subscription is required and if user is subscribed
      fetch('/api/settings')
        .then((r) => r.json())
        .then((settings) => {
          if (settings.subscriptionEnabled === 'false') {
            setIsSubscribed(true);
          } else {
            authFetch('/api/subscription')
              .then((r) => r.json())
              .then((data) => { if (data.active) setIsSubscribed(true); })
              .catch(() => {});
          }
        })
        .catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    fetch(`/api/products/${id}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.error) {
          setProduct(null);
        } else {
          setProduct(data);
          if (data.category) {
            fetch(`/api/products?category=${encodeURIComponent(data.category)}&limit=5&approved=1`)
              .then((res) => res.json())
              .then((relData) => {
                const filtered = (relData.products || []).filter((p) => p.id !== data.id).slice(0, 4);
                setRelated(filtered);
              })
              .catch(() => setRelated([]));
          }
        }
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [id]);

  function handleAddToCart() {
    if (!product) return;
    addToCart({
      productId: product.id,
      name: product.name,
      price: product.price,
      image: parseImages(product.images)[0] || '',
      quantity: 1,
      stock: product.stock || 1,
      size: '',
      color: '',
    });
    setAddedToCart(true);
    setTimeout(() => setAddedToCart(false), 2000);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-zinc-300 border-t-zinc-700 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <h1 className="text-xl font-bold text-zinc-900">Product not found</h1>
        <Link href="/shop" className="text-zinc-600 hover:underline mt-2 inline-block">
          Back to shop
        </Link>
      </div>
    );
  }

  const images = parseImages(product.images);
  const conditionLabel = CONDITIONS[product.condition_status] || product.condition_status;
  const conditionColor = CONDITION_COLORS[product.condition_status] || 'bg-zinc-100 text-zinc-700';

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <Link href="/shop" className="text-sm text-zinc-500 hover:text-zinc-700 mb-6 inline-block">
        &larr; Back to shop
      </Link>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Image gallery */}
        <div>
          <div
            className="aspect-square bg-zinc-100 rounded-lg overflow-hidden cursor-pointer"
            onClick={() => {
              if (images.length > 0) {
                setLightboxIndex(selectedImage);
                setLightboxOpen(true);
              }
            }}
          >
            {images.length > 0 ? (
              <img
                src={images[selectedImage]}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-zinc-400">
                No image available
              </div>
            )}
          </div>

          {images.length > 1 && (
            <div className="flex gap-2 mt-3">
              {images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedImage(i)}
                  className={`w-16 h-16 rounded-lg overflow-hidden border-2 ${i === selectedImage ? 'border-zinc-700' : 'border-zinc-200'}`}
                >
                  <img src={img} alt={`Thumbnail ${i + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product info */}
        <div>
          <span className={`inline-block text-xs px-2 py-0.5 rounded-full font-medium ${conditionColor}`}>
            {conditionLabel}
          </span>

          <h1 className="text-2xl font-bold text-zinc-900 mt-2">{product.name}</h1>
          <p className="text-2xl font-bold text-zinc-900 mt-2">Rs. {Number(product.price).toLocaleString()}</p>

          {product.location && (
            <p className="text-sm text-zinc-500 mt-2">Location: {product.location}</p>
          )}

          {product.sellerName && (
            <p className="text-sm text-zinc-500 mt-1">Seller: {product.sellerName}</p>
          )}

          {product.created_at && (
            <p className="text-sm text-zinc-400 mt-1">
              Listed: {new Date(product.created_at).toLocaleDateString()}
            </p>
          )}

          <div className="mt-6">
            <h2 className="font-semibold text-zinc-800 mb-2">Description</h2>
            <p className="text-zinc-600 text-sm whitespace-pre-wrap">{product.description || 'No description provided.'}</p>
          </div>

          <div className="mt-6 flex gap-3">
            <button
              onClick={handleAddToCart}
              className="flex-1 bg-zinc-700 text-white py-3 rounded-lg hover:bg-zinc-600 font-medium transition-colors"
            >
              {addedToCart ? 'Added!' : 'Add to Cart'}
            </button>
          </div>

          {/* Contact Seller */}
          <div className="mt-8 border border-zinc-200 rounded-lg p-4">
            <h3 className="font-semibold text-zinc-800 mb-2">Contact Seller</h3>
            <p className="text-sm text-zinc-600">
              Seller: <span className="font-medium">{product.sellerName || 'Unknown'}</span>
            </p>
            {product.sellerPhone && (isSubscribed || (getUser() && String(product.sellerId) === String(getUser().id))) && (
              <p className="text-sm text-zinc-600 mt-1">
                Phone: <a href={`tel:${product.sellerPhone}`} className="font-medium text-zinc-800 hover:underline">{product.sellerPhone}</a>
              </p>
            )}
            {product.sellerPhone && !isSubscribed && getUser() && String(product.sellerId) !== String(getUser().id) && (
              <p className="text-xs text-zinc-400 mt-1">Subscribe to view seller phone number</p>
            )}
            {getUser() && product.sellerId && String(product.sellerId) !== String(getUser().id) && (
              <button
                onClick={async () => {
                  setChatLoading(true);
                  try {
                    const res = await authFetch('/api/chat', {
                      method: 'POST',
                      body: JSON.stringify({ sellerId: product.sellerId, productId: product.id }),
                    });
                    const data = await res.json();
                    if (res.ok && data.id) {
                      router.push(`/chat/${data.id}`);
                    } else if (data.error === 'subscription_required') {
                      router.push('/subscribe');
                    }
                  } catch {
                    // ignore
                  } finally {
                    setChatLoading(false);
                  }
                }}
                disabled={chatLoading}
                className="mt-3 w-full py-2.5 border border-zinc-300 text-zinc-700 rounded-lg hover:bg-zinc-50 text-sm font-medium disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                {chatLoading ? 'Opening chat...' : 'Chat with Seller'}
              </button>
            )}
            {!getUser() && (
              <p className="text-sm text-zinc-500 mt-2">
                <Link href="/login" className="text-zinc-700 font-medium hover:underline">Log in</Link> to chat with this seller.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Related products */}
      {related.length > 0 && (
        <div className="mt-12">
          <h2 className="text-xl font-bold text-zinc-900 mb-4">Related Products</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {related.map((rp) => {
              const rpImages = parseImages(rp.images);
              return (
                <Link
                  key={rp.id}
                  href={`/products/${rp.id}`}
                  className="border border-zinc-200 rounded-lg overflow-hidden hover:shadow-md transition-shadow bg-white"
                >
                  <div className="aspect-square bg-zinc-100">
                    {rpImages.length > 0 ? (
                      <img src={rpImages[0]} alt={rp.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-zinc-400 text-sm">
                        No image
                      </div>
                    )}
                  </div>
                  <div className="p-3">
                    <h3 className="font-medium text-zinc-900 text-sm line-clamp-2">{rp.name}</h3>
                    <p className="text-zinc-900 font-bold mt-1 text-sm">Rs. {Number(rp.price).toLocaleString()}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Lightbox */}
      {lightboxOpen && images.length > 0 && (
        <ImageLightbox
          images={images}
          initialIndex={lightboxIndex}
          onClose={() => setLightboxOpen(false)}
        />
      )}
    </div>
  );
}
