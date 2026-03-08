import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="bg-zinc-900 text-zinc-400 mt-16">
      <div className="max-w-6xl mx-auto px-4 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div>
          <h3 className="text-lg font-bold text-white mb-3">Kharid Nepal</h3>
          <p className="text-sm leading-relaxed">
            Nepal&apos;s marketplace for buying and selling used products. Give your items a second life.
          </p>
        </div>
        <div>
          <h4 className="text-sm font-semibold text-white mb-3">Quick Links</h4>
          <div className="space-y-2">
            <Link href="/shop" className="block text-sm hover:text-white">Browse Products</Link>
            <Link href="/sell" className="block text-sm hover:text-white">Sell a Product</Link>
            <Link href="/orders" className="block text-sm hover:text-white">My Orders</Link>
            <Link href="/profile" className="block text-sm hover:text-white">My Profile</Link>
          </div>
        </div>
        <div>
          <h4 className="text-sm font-semibold text-white mb-3">Customer Service</h4>
          <div className="space-y-2">
            <p className="text-sm">Email: support@kharidnepal.com</p>
            <p className="text-sm">Phone: +977-9800000000</p>
            <p className="text-sm">Kathmandu, Nepal</p>
          </div>
        </div>
      </div>
      <div className="border-t border-zinc-800 text-center py-4 text-xs text-zinc-500">
        &copy; {new Date().getFullYear()} Kharid Nepal. All rights reserved.
      </div>
    </footer>
  );
}
