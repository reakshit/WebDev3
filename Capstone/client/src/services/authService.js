import api from './api';

export const authService = {
  async register(payload) {
    const { data } = await api.post('/auth/register', payload);
    return data;
  },
  async login(payload) {
    const { data } = await api.post('/auth/login', payload);
    return data;
  },
  async logout() {
    const { data } = await api.post('/auth/logout');
    return data;
  },
  async getMe() {
    const { data } = await api.get('/auth/me');
    return data;
  },
  async updateProfile(payload) {
    const { data } = await api.put('/auth/profile', payload);
    return data;
  },
  async changePassword(payload) {
    const { data } = await api.put('/auth/password', payload);
    return data;
  },
  async forgotPassword(email) {
    const { data } = await api.post('/auth/forgot-password', { email });
    return data;
  },
  async resetPassword(payload) {
    const { data } = await api.post('/auth/reset-password', payload);
    return data;
  },
  async getAddresses() {
    const { data } = await api.get('/addresses');
    return data;
  },
  async createAddress(payload) {
    const { data } = await api.post('/addresses', payload);
    return data;
  },
  async updateAddress(id, payload) {
    const { data } = await api.put(`/addresses/${id}`, payload);
    return data;
  },
  async setDefaultAddress(id) {
    const { data } = await api.patch(`/addresses/${id}/default`);
    return data;
  },
  async deleteAddress(id) {
    const { data } = await api.delete(`/addresses/${id}`);
    return data;
  },
};
