import api from './api';

export const adminService = {
  async getDashboardStats() {
    const { data } = await api.get('/admin/stats');
    return data;
  },
  async getAllOrders(params = {}) {
    const { data } = await api.get('/admin/orders', { params });
    return data;
  },
  async updateOrderStatus(orderId, payload) {
    const { data } = await api.patch(`/admin/orders/${orderId}/status`, payload);
    return data;
  },
  async getAllUsers() {
    const { data } = await api.get('/admin/users');
    return data;
  },
  async toggleUserStatus(userId) {
    const { data } = await api.patch(`/admin/users/${userId}/toggle-active`);
    return data;
  },
  async createProduct(payload) {
    const { data } = await api.post('/products', payload);
    return data;
  },
  async updateProduct(id, payload) {
    const { data } = await api.put(`/products/${id}`, payload);
    return data;
  },
  async deleteProduct(id) {
    const { data } = await api.delete(`/products/${id}`);
    return data;
  },
  async createCategory(payload) {
    const { data } = await api.post('/categories', payload);
    return data;
  },
  async updateCategory(id, payload) {
    const { data } = await api.put(`/categories/${id}`, payload);
    return data;
  },
  async deleteCategory(id) {
    const { data } = await api.delete(`/categories/${id}`);
    return data;
  },
};
