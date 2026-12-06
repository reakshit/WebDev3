import api from './api';

export const productService = {
  async getCategories() {
    const { data } = await api.get('/categories');
    return data;
  },
  async getProducts(params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const { data } = await api.get('/products', { params: cleanParams });
    return data;
  },
  async getProductById(id) {
    const { data } = await api.get(`/products/${id}`);
    return data;
  },
  async submitReview(productId, payload) {
    const { data } = await api.post(`/products/${productId}/reviews`, payload);
    return data;
  },
  async deleteReview(productId, reviewId) {
    const { data } = await api.delete(`/products/${productId}/reviews/${reviewId}`);
    return data;
  },
};
