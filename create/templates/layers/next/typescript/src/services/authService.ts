import { api } from "../config/api";

export const authService = {
  sendOtp: (email: string) =>
    api.post("/auth/send-signup-otp", { email }),

  signup: (
    name: string,
    email: string,
    password: string,
    otp: string,
    role = "user",
  ) => api.post("/auth/signup", { name, email, password, otp, role }),

  login: (email: string, password: string) =>
    api.post("/auth/login", { email, password }),

  googleLogin: (idToken: string) =>
    api.post("/auth/google", { idToken }),

  getMe: () => api.get("/auth/me"),

  updateMe: (data: FormData | Record<string, unknown>) =>
    api.put("/auth/me", data),

  logout: () => api.post("/auth/logout"),
};
