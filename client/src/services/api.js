import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Handle 401 - token expired or invalid
    if (error.response?.status === 401) {
      const isAuthEndpoint = error.config?.url?.includes('/auth/');

      if (!isAuthEndpoint) {
        localStorage.removeItem('token');
        delete api.defaults.headers.common['Authorization'];

        // Redirect to login if not already there
        if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
          window.location.href = '/login';
        }
      }
    }

    // Handle network errors
    if (!error.response) {
      error.message = 'Network error. Please check your connection.';
    }

    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (data) => api.post('/auth/register', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
  updateSponsorProfile: (data) => api.put('/auth/profile/sponsor', data),
  updateInfluencerProfile: (data) => api.put('/auth/profile/influencer', data),
  changePassword: (currentPassword, newPassword) => api.put('/auth/password', { currentPassword, newPassword }),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, password) => api.post('/auth/reset-password', { token, password }),
  verifyEmail: (token) => api.post('/auth/verify-email', { token }),
  resendVerification: () => api.post('/auth/resend-verification'),
  logout: () => api.post('/auth/logout'),
  deleteAccount: (password) => api.delete('/auth/account', { data: { password } }),
};

// Campaign API
export const campaignAPI = {
  getAll: (params) => api.get('/campaigns', { params }),
  getById: (id) => api.get(`/campaigns/${id}`),
  create: (data) => api.post('/campaigns', data),
  update: (id, data) => api.put(`/campaigns/${id}`, data),
  delete: (id) => api.delete(`/campaigns/${id}`),
  apply: (id, data) => api.post(`/campaigns/${id}/apply`, data),
  updateApplication: (id, applicationId, data) => api.put(`/campaigns/${id}/applications/${applicationId}`, data),
  matchInfluencer: (id, data) => api.post(`/campaigns/${id}/match`, data),
  getMyCampaigns: (params) => api.get('/campaigns/my/campaigns', { params }),
  getMyMatches: (params) => api.get('/campaigns/my/matches', { params }),
  getStats: () => api.get('/campaigns/stats'),
  discover: (params) => api.get('/campaigns/discover', { params }),
};

// User API
export const userAPI = {
  getProfile: (id) => api.get(`/users/profile/${id}`),
  search: (params) => api.get('/users/search', { params }),
  getSuggestedMatches: (params) => api.get('/users/matches/suggested', { params }),
  getMyMatches: (params) => api.get('/users/matches', { params }),
  getTopInfluencers: (params) => api.get('/users/top-influencers', { params }),
  getTopSponsors: (params) => api.get('/users/top-sponsors', { params }),
  follow: (id) => api.post(`/users/${id}/follow`),
  report: (id, data) => api.post(`/users/${id}/report`, data),
  block: (id) => api.post(`/users/${id}/block`),
  uploadAvatar: (file) => {
    const formData = new FormData();
    formData.append('avatar', file);
    return api.post('/users/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

// Message API
export const messageAPI = {
  getConversations: (params) => api.get('/messages/conversations', { params }),
  getConversation: (id) => api.get(`/messages/conversations/${id}`),
  createConversation: (data) => api.post('/messages/conversations', data),
  getMessages: (conversationId, params) => api.get(`/messages/${conversationId}`, { params }),
  sendMessage: (data) => api.post('/messages', data),
  markAsRead: (conversationId) => api.put(`/messages/conversations/${conversationId}/read`),
  deleteMessage: (id, forEveryone) => api.delete(`/messages/${id}`, { params: { forEveryone } }),
  editMessage: (id, content) => api.put(`/messages/${id}`, { content }),
  addReaction: (id, emoji) => api.post(`/messages/${id}/reactions`, { emoji }),
  getUnreadCount: () => api.get('/messages/unread/count'),
  typing: (conversationId, isTyping) => api.post(`/messages/conversations/${conversationId}/typing`, { isTyping }),
  pinMessage: (id, pin) => api.put(`/messages/${id}/pin`, { pin }),
  archiveConversation: (id, archive) => api.put(`/messages/conversations/${id}/archive`, { archive }),
};

export default api;