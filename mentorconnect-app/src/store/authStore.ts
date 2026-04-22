import { create } from 'zustand';
import api from '../services/api';

// Simple localStorage-based storage for MVP (works on web + native via react-native AsyncStorage later)
const storage = {
  get(key: string): string | null {
    try { return localStorage.getItem(key); } catch { return null; }
  },
  set(key: string, value: string): void {
    try { localStorage.setItem(key, value); } catch {}
  },
  remove(key: string): void {
    try { localStorage.removeItem(key); } catch {}
  },
};

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'USER' | 'MENTOR' | 'ADMIN';
  avatarUrl: string | null;
  isVerified: boolean;
}

interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;

  login: (email: string, password: string) => Promise<void>;
  register: (data: { email: string; password: string; firstName: string; lastName: string; role?: string }) => Promise<void>;
  logout: () => void;
  refreshSession: () => Promise<void>;
  loadStoredAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  refreshToken: null,
  isLoading: true,
  isAuthenticated: false,

  login: async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    const { accessToken, refreshToken, user } = res.data;
    storage.set('token', accessToken);
    storage.set('refreshToken', refreshToken);
    set({ user, token: accessToken, refreshToken, isAuthenticated: true });
  },

  register: async (data) => {
    const res = await api.post('/auth/register', data);
    const { accessToken, refreshToken, user } = res.data;
    storage.set('token', accessToken);
    storage.set('refreshToken', refreshToken);
    set({ user, token: accessToken, refreshToken, isAuthenticated: true });
  },

  logout: async () => {
    try {
      const rt = get().refreshToken;
      if (rt) await api.post('/auth/logout', { refreshToken: rt });
    } catch {}
    storage.remove('token');
    storage.remove('refreshToken');
    set({ user: null, token: null, refreshToken: null, isAuthenticated: false });
  },

  refreshSession: async () => {
    const rt = get().refreshToken;
    if (!rt) throw new Error('No refresh token');
    const res = await api.post('/auth/refresh', { refreshToken: rt });
    const { accessToken, refreshToken: newRt, user } = res.data;
    storage.set('token', accessToken);
    storage.set('refreshToken', newRt);
    set({ user, token: accessToken, refreshToken: newRt });
  },

  loadStoredAuth: async () => {
    try {
      const token = storage.get('token');
      const refreshToken = storage.get('refreshToken');
      if (token) {
        const res = await api.get('/users/me', {
          headers: { Authorization: `Bearer ${token}` },
        });
        set({ user: res.data, token, refreshToken, isAuthenticated: true, isLoading: false });
      } else {
        set({ isLoading: false });
      }
    } catch {
      try {
        const refreshToken = storage.get('refreshToken');
        if (refreshToken) {
          const res = await api.post('/auth/refresh', { refreshToken });
          const { accessToken, refreshToken: newRt, user } = res.data;
          storage.set('token', accessToken);
          storage.set('refreshToken', newRt);
          set({ user, token: accessToken, refreshToken: newRt, isAuthenticated: true, isLoading: false });
        } else {
          set({ isLoading: false });
        }
      } catch {
        storage.remove('token');
        storage.remove('refreshToken');
        set({ isLoading: false });
      }
    }
  },
}));
