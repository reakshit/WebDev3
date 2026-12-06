import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from './AuthContext';
import { cartService } from '../services/cartService';

const CartContext = createContext(null);

const EMPTY_CART = {
  items: [],
  itemCount: 0,
  totals: {
    subtotal: 0,
    shippingFee: 0,
    tax: 0,
    grandTotal: 0,
    freeShippingThreshold: 1999,
  },
};

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [cart, setCart] = useState(EMPTY_CART);
  const [wishlist, setWishlist] = useState([]);
  const [cartLoading, setCartLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const fetchCartAndWishlist = useCallback(async () => {
    if (!isAuthenticated) {
      setCart(EMPTY_CART);
      setWishlist([]);
      return;
    }

    setCartLoading(true);
    try {
      const [cartData, wishlistData] = await Promise.all([
        cartService.getCart(),
        cartService.getWishlist(),
      ]);
      setCart(cartData.cart || EMPTY_CART);
      setWishlist(wishlistData.products || []);
    } catch {
      setCart(EMPTY_CART);
      setWishlist([]);
    } finally {
      setCartLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchCartAndWishlist();
  }, [fetchCartAndWishlist]);

  const addToCart = async (
    { productId, quantity = 1, selectedSize = '', selectedColor = '' },
    { openCartDrawer = true } = {}
  ) => {
    if (!isAuthenticated) {
      toast.error('Please sign in to save items to your cart.');
      return false;
    }

    const data = await cartService.addToCart({
      productId,
      quantity,
      selectedSize,
      selectedColor,
    });
    setCart(data.cart);
    toast.success('Added to your bag');
    if (openCartDrawer) {
      setDrawerOpen(true);
    }
    return true;
  };

  const updateQuantity = async (itemId, quantity) => {
    const data = await cartService.updateCartItem(itemId, quantity);
    setCart(data.cart);
  };

  const removeItem = async (itemId) => {
    const data = await cartService.removeCartItem(itemId);
    setCart(data.cart);
    toast.success('Item removed from bag');
  };

  const clearCart = async () => {
    const data = await cartService.clearCart();
    setCart(data.cart);
  };

  const toggleWishlist = async (productId) => {
    if (!isAuthenticated) {
      toast.error('Please sign in to save products to your wishlist.');
      return false;
    }

    const data = await cartService.toggleWishlist(productId);
    setWishlist(data.products || []);
    toast.success(data.added ? 'Saved to wishlist' : 'Removed from wishlist');
    return true;
  };

  const isInWishlist = (productId) =>
    wishlist.some((item) => (item._id || item) === productId);

  return (
    <CartContext.Provider
      value={{
        cart,
        wishlist,
        cartLoading,
        drawerOpen,
        openDrawer: () => setDrawerOpen(true),
        closeDrawer: () => setDrawerOpen(false),
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
        toggleWishlist,
        isInWishlist,
        refreshCart: fetchCartAndWishlist,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used inside a CartProvider');
  }
  return context;
}
