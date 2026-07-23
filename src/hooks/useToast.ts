import { create } from 'zustand';

export interface Toast {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
  timestamp: number;
  read: boolean;
}

interface ToastStore {
  toasts: Toast[];
  notifications: Toast[];
  addToast: (type: Toast['type'], message: string) => void;
  removeToast: (id: string) => void;
  markRead: (id: string) => void;
  markAllRead: () => void;
  deleteNotification: (id: string) => void;
  deleteSelected: (ids: string[]) => void;
  deleteAll: () => void;
  unreadCount: () => number;
}

export const useToastStore = create<ToastStore>((set, get) => ({
  toasts: [],
  notifications: [],

  addToast: (type, message) => {
    const id = crypto.randomUUID();
    const toast: Toast = { id, type, message, timestamp: Date.now(), read: false };
    set((s) => ({
      toasts: [...s.toasts, toast],
      notifications: [toast, ...s.notifications],
    }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 4000);
  },

  removeToast: (id) => {
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
  },

  markRead: (id) => {
    set((s) => ({
      notifications: s.notifications.map((n) => n.id === id ? { ...n, read: true } : n),
    }));
  },

  markAllRead: () => {
    set((s) => ({
      notifications: s.notifications.map((n) => ({ ...n, read: true })),
    }));
  },

  deleteNotification: (id) => {
    set((s) => ({
      notifications: s.notifications.filter((n) => n.id !== id),
    }));
  },

  deleteSelected: (ids) => {
    set((s) => ({
      notifications: s.notifications.filter((n) => !ids.includes(n.id)),
    }));
  },

  deleteAll: () => {
    set({ notifications: [] });
  },

  unreadCount: () => {
    return get().notifications.filter((n) => !n.read).length;
  },
}));
