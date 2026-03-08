import { getUser } from './auth-client';

function getCartKey() {
  const user = getUser();
  return user ? `kharid-nepal-cart-${user.id}` : 'kharid-nepal-cart-guest';
}

export function getCart() {
  if (typeof window === 'undefined') return [];
  try {
    return JSON.parse(localStorage.getItem(getCartKey()) || '[]');
  } catch {
    return [];
  }
}

export function saveCart(cart) {
  localStorage.setItem(getCartKey(), JSON.stringify(cart));
  window.dispatchEvent(new Event('cart-updated'));
}

export function addToCart(item) {
  const cart = getCart();
  const existing = cart.find(
    (c) => c.productId === item.productId && c.size === item.size && c.color === item.color
  );
  if (existing) {
    existing.quantity = Math.min(existing.quantity + item.quantity, item.stock);
  } else {
    cart.push(item);
  }
  saveCart(cart);
}

export function updateCartQuantity(productId, size, color, quantity) {
  const cart = getCart();
  const item = cart.find(
    (c) => c.productId === productId && c.size === size && c.color === color
  );
  if (item) {
    item.quantity = quantity;
  }
  saveCart(cart);
}

export function removeFromCart(productId, size, color) {
  const cart = getCart().filter(
    (c) => !(c.productId === productId && c.size === size && c.color === color)
  );
  saveCart(cart);
}

export function clearCart() {
  localStorage.removeItem(getCartKey());
  window.dispatchEvent(new Event('cart-updated'));
}

export function getCartCount() {
  return getCart().reduce((sum, item) => sum + item.quantity, 0);
}

export function mergeGuestCart() {
  const guestCart = JSON.parse(localStorage.getItem('kharid-nepal-cart-guest') || '[]');
  if (guestCart.length === 0) return;

  const userCart = getCart();
  for (const guestItem of guestCart) {
    const existing = userCart.find(
      (c) => c.productId === guestItem.productId && c.size === guestItem.size && c.color === guestItem.color
    );
    if (existing) {
      existing.quantity = Math.min(existing.quantity + guestItem.quantity, guestItem.stock);
    } else {
      userCart.push(guestItem);
    }
  }
  saveCart(userCart);
  localStorage.removeItem('kharid-nepal-cart-guest');
}
