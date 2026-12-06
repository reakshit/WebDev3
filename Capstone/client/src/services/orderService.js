import api from './api';

export const orderService = {
  async createOrder(payload) {
    const { data } = await api.post('/orders', payload);
    return data;
  },
  async getMyOrders(status) {
    const params = status && status !== 'all' ? { status } : {};
    const { data } = await api.get('/orders', { params });
    return data;
  },
  async getOrderById(id) {
    const { data } = await api.get(`/orders/${id}`);
    return data;
  },
  async cancelOrder(id) {
    const { data } = await api.patch(`/orders/${id}/cancel`);
    return data;
  },
};
