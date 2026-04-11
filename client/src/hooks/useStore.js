import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const useStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isLoading: false,

      setUser: (user) => set({ user }),
      setToken: (token) => {
        localStorage.setItem('token', token);
        set({ token });
      },

      login: async (username, password) => {
        const res = await api.post('/auth/login', { username, password });
        set({ user: res.data.user, token: res.data.token });
        localStorage.setItem('token', res.data.token);
        return res.data;
      },

      register: async (data) => {
        const res = await api.post('/auth/register', data);
        set({ user: res.data.user, token: res.data.token });
        localStorage.setItem('token', res.data.token);
        return res.data;
      },

      logout: () => {
        localStorage.removeItem('token');
        set({ user: null, token: null });
      },

      refreshUser: async () => {
        try {
          const res = await api.get('/auth/me');
          set({ user: res.data });
        } catch (err) {
          if (err.response?.status === 401 || err.response?.status === 403) {
            get().logout();
          }
        }
      },

      updateUserCurrency: (gems, crystals) => {
        set(state => ({
          user: state.user ? { ...state.user, gems, crystals } : null
        }));
      },
    }),
    {
      name: 'ichica-gacha-storage',
      partialize: (state) => ({ token: state.token }),
    }
  )
);

export { api };
