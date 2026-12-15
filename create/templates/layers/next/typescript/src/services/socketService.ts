import { io, type Socket } from "socket.io-client";

let socket: Socket | null = null;

const getSocketUrl = () => {
  if (process.env.NEXT_PUBLIC_SOCKET_URL) {
    return process.env.NEXT_PUBLIC_SOCKET_URL;
  }
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001/api";
  return apiUrl.replace(/\/api\/?$/, "");
};

export const initializeSocket = (userId?: string, tenantId?: string) => {
  if (typeof window === "undefined") return null;

  const token = localStorage.getItem("token");
  if (!token && !userId) return null;

  if (socket?.connected) {
    return socket;
  }

  if (socket) {
    socket.disconnect();
  }

  socket = io(getSocketUrl(), {
    auth: {
      ...(token ? { token } : {}),
      ...(userId ? { userId } : {}),
      ...(tenantId ? { tenantId } : {}),
    },
    withCredentials: true,
    transports: ["websocket", "polling"],
  });

  return socket;
};

export const getSocket = (): Socket | null => socket;

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};
