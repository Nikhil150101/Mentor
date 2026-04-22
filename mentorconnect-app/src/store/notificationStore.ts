import { create } from 'zustand';

interface Notification {
  id: string;
  title: string;
  body: string;
  type: string;
  isRead: boolean;
  createdAt: string;
  data?: any;
}

interface NotificationState {
  unreadCount: number;
  notifications: Notification[];
  addNotification: (n: Notification) => void;
  setNotifications: (list: Notification[]) => void;
  resetUnread: () => void;
  incrementUnread: () => void;
  setUnreadCount: (count: number) => void;
}

export const useNotificationStore = create<NotificationState>((set) => ({
  unreadCount: 0,
  notifications: [],

  addNotification: (n) =>
    set((state) => ({
      notifications: [n, ...state.notifications],
      unreadCount: state.unreadCount + 1,
    })),

  setNotifications: (list) =>
    set({
      notifications: list,
      unreadCount: list.filter((n) => !n.isRead).length,
    }),

  resetUnread: () => set({ unreadCount: 0 }),

  incrementUnread: () => set((state) => ({ unreadCount: state.unreadCount + 1 })),

  setUnreadCount: (count) => set({ unreadCount: count }),
}));
