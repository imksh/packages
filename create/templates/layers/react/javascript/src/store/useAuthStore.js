import { create } from "zustand";
import { authService } from "../services/authService";
import { initializeSocket, disconnectSocket } from "../services/socketService";
import { useNotificationStore } from "./useNotificationStore";
const getErrorMessage = (err) => {
  const apiErr = err;
  return (
    apiErr.response?.data?.message ||
    apiErr.message ||
    "An unexpected error occurred"
  );
};
const connectRealtime = (user) => {
  const userId = user?.id || user?._id;
  if (!userId) return;
  initializeSocket(String(userId));
  useNotificationStore.getState().listenForSocketEvents();
};
export const useAuthStore = create((set) => ({
  user: null,
  loading: false,
  isCheckingAuth: true,
  error: null,
  sendOtp: async (email) => {
    set({
      loading: true,
      error: null,
    });
    try {
      await authService.sendOtp(email);
      return true;
    } catch (err) {
      set({
        error: getErrorMessage(err),
        loading: false,
      });
      return false;
    } finally {
      set({
        loading: false,
      });
    }
  },
  signup: async (name, email, password, otp, role = "user") => {
    set({
      loading: true,
      error: null,
    });
    try {
      const { data } = await authService.signup(
        name,
        email,
        password,
        otp,
        role,
      );
      const token = data.data?.token || data.token;
      const user = data.data?.user || data.data || null;
      if (token) {
        localStorage.setItem("token", token);
      }
      set({
        user,
        loading: false,
      });
      connectRealtime(user);
      return true;
    } catch (err) {
      set({
        error: getErrorMessage(err),
        loading: false,
      });
      return false;
    } finally {
      set({
        loading: false,
      });
    }
  },
  login: async (email, password) => {
    set({
      loading: true,
      error: null,
    });
    try {
      const { data } = await authService.login(email, password);
      const token = data.data?.token || data.token;
      const user = data.data?.user || data.data || null;
      if (token) {
        localStorage.setItem("token", token);
      }
      set({
        user,
        loading: false,
      });
      connectRealtime(user);
      return true;
    } catch (err) {
      set({
        error: getErrorMessage(err),
        loading: false,
      });
      return false;
    } finally {
      set({
        loading: false,
      });
    }
  },
  googleLogin: async (idToken) => {
    set({
      loading: true,
      error: null,
    });
    try {
      const { data } = await authService.googleLogin(idToken);
      const token = data.data?.token || data.token;
      const user = data.data?.user || data.data || null;
      if (token) {
        localStorage.setItem("token", token);
      }
      set({
        user,
        loading: false,
      });
      connectRealtime(user);
      return true;
    } catch (err) {
      set({
        error: getErrorMessage(err),
        loading: false,
      });
      return false;
    } finally {
      set({
        loading: false,
      });
    }
  },
  getMe: async () => {
    set({
      isCheckingAuth: true,
    });
    try {
      const { data } = await authService.getMe();
      const user = data.data || null;
      set({
        user,
        isCheckingAuth: false,
      });
      connectRealtime(user);
    } catch {
      set({
        isCheckingAuth: false,
      });
    } finally {
      set({
        isCheckingAuth: false,
      });
    }
  },
  updateProfile: async (updates) => {
    set({
      loading: true,
      error: null,
    });
    try {
      const { data } = await authService.updateMe(updates);
      set({
        user: data.data,
        loading: false,
      });
      return true;
    } catch (err) {
      set({
        error: getErrorMessage(err),
        loading: false,
      });
      return false;
    } finally {
      set({
        loading: false,
      });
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
      set({
        loading: false,
      });
    }
    set({
      user: null,
      error: null,
    });
  },
}));
