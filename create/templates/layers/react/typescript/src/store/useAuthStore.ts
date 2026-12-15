import { create } from "zustand";
import { authService } from "../services/authService";
import { initializeSocket, disconnectSocket } from "../services/socketService";
import { useNotificationStore } from "./useNotificationStore";

export interface User {
  id?: string;
  _id?: string;
  name: string;
  email: string;
  phone?: string;
  role: string;
  orgRole?: string;
  avatar?: {
    id?: string;
    url?: string;
    key?: string;
    provider?: string;
  } | null;
  createdAt?: string;
  updatedAt?: string;
}

interface ApiErrorResponse {
  response?: {
    data?: {
      message?: string;
    };
  };
  message?: string;
}

const getErrorMessage = (err: unknown): string => {
  const apiErr = err as ApiErrorResponse;
  return (
    apiErr.response?.data?.message ||
    apiErr.message ||
    "An unexpected error occurred"
  );
};

const connectRealtime = (user?: User | null) => {
  const userId = user?.id || user?._id;
  if (!userId) return;
  initializeSocket(String(userId));
  useNotificationStore.getState().listenForSocketEvents();
};

export interface AuthState {
  user: User | null;
  loading: boolean;
  isCheckingAuth: boolean;
  error: string | null;
  sendOtp: (email: string) => Promise<boolean>;
  signup: (
    name: string,
    email: string,
    password: string,
    otp: string,
    role?: string,
  ) => Promise<boolean>;
  login: (email: string, password: string) => Promise<boolean>;
  googleLogin: (idToken: string) => Promise<boolean>;
  getMe: () => Promise<void>;
  updateProfile: (updates: Partial<User> | FormData) => Promise<boolean>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: false,
  isCheckingAuth: true,
  error: null,

  sendOtp: async (email: string) => {
    set({ loading: true, error: null });
    try {
      await authService.sendOtp(email);
      return true;
    } catch (err: unknown) {
      set({
        error: getErrorMessage(err),
        loading: false,
      });
      return false;
    } finally {
      set({ loading: false });
    }
  },

  signup: async (
    name: string,
    email: string,
    password: string,
    otp: string,
    role = "user",
  ) => {
    set({ loading: true, error: null });
    try {
      const { data } = await authService.signup(
        name,
        email,
        password,
        otp,
        role,
      );
      const token = data.data?.token || data.token;
      const user: User | null = data.data?.user || data.data || null;
      if (token) {
        localStorage.setItem("token", token);
      }
      set({ user, loading: false });
      connectRealtime(user);
      return true;
    } catch (err: unknown) {
      set({
        error: getErrorMessage(err),
        loading: false,
      });
      return false;
    } finally {
      set({ loading: false });
    }
  },

  login: async (email: string, password: string) => {
    set({ loading: true, error: null });
    try {
      const { data } = await authService.login(email, password);
      const token = data.data?.token || data.token;
      const user: User | null = data.data?.user || data.data || null;
      if (token) {
        localStorage.setItem("token", token);
      }
      set({ user, loading: false });
      connectRealtime(user);
      return true;
    } catch (err: unknown) {
      set({
        error: getErrorMessage(err),
        loading: false,
      });
      return false;
    } finally {
      set({ loading: false });
    }
  },

  googleLogin: async (idToken: string) => {
    set({ loading: true, error: null });
    try {
      const { data } = await authService.googleLogin(idToken);
      const token = data.data?.token || data.token;
      const user: User | null = data.data?.user || data.data || null;
      if (token) {
        localStorage.setItem("token", token);
      }
      set({ user, loading: false });
      connectRealtime(user);
      return true;
    } catch (err: unknown) {
      set({
        error: getErrorMessage(err),
        loading: false,
      });
      return false;
    } finally {
      set({ loading: false });
    }
  },

  getMe: async () => {
    set({ isCheckingAuth: true });
    try {
      const { data } = await authService.getMe();
      const user: User | null = data.data || null;
      set({ user, isCheckingAuth: false });
      connectRealtime(user);
    } catch {
      set({ isCheckingAuth: false });
    } finally {
      set({ isCheckingAuth: false });
    }
  },

  updateProfile: async (updates: Partial<User> | FormData) => {
    set({ loading: true, error: null });
    try {
      const { data } = await authService.updateMe(updates);
      set({ user: data.data, loading: false });
      return true;
    } catch (err: unknown) {
      set({
        error: getErrorMessage(err),
        loading: false,
      });
      return false;
    } finally {
      set({ loading: false });
    }
  },

  logout: async () => {
    try {
      await authService.logout();
    } catch (_) {
      // ignore errors — cookie may already be expired
    } finally {
      localStorage.removeItem("token");
      disconnectSocket();
      set({ loading: false });
    }
    set({
      user: null,
      error: null,
    });
  },
}));
