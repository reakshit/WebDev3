import api from './api';

export const cartService = {
  async getCart() {
    const { data } = await api.get('/cart');
    return data;
  },
  async addToCart(payload) {
    const { data } = await api.post('/cart/items', payload);
    return data;
  },
  async updateCartItem(itemId, quantity) {
    const { data } = await api.patch(`/cart/items/${itemId}`, { quantity });
    return data;
  },
  async removeCartItem(itemId) {
    const { data } = await api.delete(`/cart/items/${itemId}`);
    return data;
  },
  async clearCart() {
    const { data } = await api.delete('/cart');
    return data;
  },
  async getWishlist() {
    const { data } = await api.get('/wishlist');
    return data;
  },
  async toggleWishlist(productId) {
    const { data } = await api.post(`/wishlist/toggle/${productId}`);
    return data;
  },
};
