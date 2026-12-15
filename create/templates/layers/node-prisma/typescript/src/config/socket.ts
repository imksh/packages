import { Server as SocketIOServer } from "socket.io";
import type { Server as HttpServer } from "http";
import type { JwtPayload } from "jsonwebtoken";
import { verifyToken } from "../utils/jwt.js";
import logger from "../utils/logger.js";

let io: SocketIOServer;

const userSocketMap: { [key: string]: Set<string> } = {};

const extractCookieToken = (cookieHeader?: string): string | undefined => {
  if (!cookieHeader) return undefined;
  const match = cookieHeader
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith("token="));
  return match ? decodeURIComponent(match.slice("token=".length)) : undefined;
};

const initializeSocket = (server: HttpServer) => {
  const allowedOrigins = [
    process.env.CLIENT_URL,
    "http://localhost:3000",
    "http://localhost:5173",
  ].filter(Boolean) as string[];

  io = new SocketIOServer(server, {
    cors: {
      origin: allowedOrigins,
      credentials: true,
    },
  });

  // Authenticate socket connections via JWT token (handshake.auth.token or cookie) or fallback userId
  io.use((socket, next) => {
    const authToken =
      (socket.handshake.auth?.token as string | undefined) ||
      extractCookieToken(socket.handshake.headers?.cookie);

    if (authToken) {
      const decoded = verifyToken(authToken) as
        | (JwtPayload & { id?: string; _id?: string })
        | null;
      const decodedUserId = decoded?.id || decoded?._id;
      if (decodedUserId) {
        socket.data.userId = String(decodedUserId);
      }
    }

    if (!socket.data.userId && socket.handshake.auth?.userId) {
      socket.data.userId = String(socket.handshake.auth.userId);
    }

    if (!socket.data.userId) {
      logger.warn("Unauthenticated socket connection rejected");
      return next(new Error("Unauthorized"));
    }

    if (socket.handshake.auth?.tenantId) {
      socket.data.tenantId = String(socket.handshake.auth.tenantId);
    }

    return next();
  });

  io.on("connection", (socket) => {
    const userId = socket.data.userId as string;
    const tenantId = socket.data.tenantId as string | undefined;

    logger.info(`Socket connected: ${socket.id} (User: ${userId})`);

    if (!userSocketMap[userId]) {
      userSocketMap[userId] = new Set<string>();
    }
    userSocketMap[userId].add(socket.id);

    socket.join(`user:${userId}`);
    if (tenantId) {
      socket.join(`tenant:${tenantId}`);
    }

    socket.on("join:tenant", (nextTenantId: string) => {
      if (nextTenantId) {
        socket.join(`tenant:${nextTenantId}`);
      }
    });

    socket.on("disconnect", (reason) => {
      userSocketMap[userId]?.delete(socket.id);
      if (userSocketMap[userId]?.size === 0) {
        delete userSocketMap[userId];
      }
      logger.info(`Socket disconnected: ${socket.id} (Reason: ${reason})`);
    });
  });

  return io;
};

export const getIO = () => {
  if (!io) {
    throw new Error("Socket.IO has not been initialized yet");
  }
  return io;
};

export const emitToUser = (userId: string, event: string, payload: unknown) => {
  if (!io || !userId) return;
  io.to(`user:${userId}`).emit(event, payload);
};

export const emitToTenant = (
  tenantId: string,
  event: string,
  payload: unknown,
) => {
  if (!io || !tenantId) return;
  io.to(`tenant:${tenantId}`).emit(event, payload);
};

const getReceiverSocketIds = (userId: string) =>
  userSocketMap[userId] ? Array.from(userSocketMap[userId]) : [];

export { io, getReceiverSocketIds, userSocketMap };

export default initializeSocket;
