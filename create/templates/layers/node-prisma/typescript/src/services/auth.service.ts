import { OAuth2Client } from "google-auth-library";
import bcrypt from "bcrypt";
import { prisma } from "../config/prisma.js";
import { sendOtpEmail } from "../utils/emailOtp.js";
import {
  uploadSingleToCloud,
  deleteFromCloud,
  type CloudUploadFile,
} from "../utils/cloudUpload.js";
import logger from "../utils/logger.js";
import { ApiError } from "../utils/ApiError.js";

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID || "");

export interface SignupDTO {
  name: string;
  email: string;
  phone?: string;
  password: string;
  otp?: string;
}

export interface LoginDTO {
  email: string;
  password: string;
}

export interface VerifyOtpDTO {
  email: string;
  otp: string;
}

export interface UpdateProfileDTO {
  name?: string;
  phone?: string;
  file?: CloudUploadFile;
}

export const signup = async ({
  name,
  email,
  phone,
  password,
  otp,
}: SignupDTO) => {
  const normalizedEmail = email.toLowerCase();

  const existingUser = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });
  if (existingUser) {
    throw new ApiError(409, "User already exists");
  }

  let existingOtpId: string | null = null;
  if (otp) {
    const existingOtp = await prisma.otp.findUnique({
      where: { email: normalizedEmail },
    });
    if (!existingOtp) {
      throw new ApiError(400, "OTP match failed");
    }
    const isMatched = await bcrypt.compare(otp, existingOtp.otp);
    if (!isMatched) {
      throw new ApiError(400, "OTP match failed");
    }
    existingOtpId = existingOtp.id;
  }

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  const newUser = await prisma.user.create({
    data: {
      name,
      email: normalizedEmail,
      phone,
      password: hashedPassword,
      isVerified: Boolean(otp),
    },
    include: { avatar: true },
  });

  if (existingOtpId) {
    await prisma.otp.delete({ where: { id: existingOtpId } }).catch(() => {});
  }

  return newUser;
};

export const login = async ({ email, password }: LoginDTO) => {
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
    include: { avatar: true },
  });
  if (!user || !user.password) {
    throw new ApiError(401, "Invalid Credentials");
  }

  const isValid = await bcrypt.compare(password, user.password);
  if (!isValid) {
    throw new ApiError(401, "Invalid Credentials");
  }

  return user;
};

export const generateSignupOtp = async (email: string) => {
  const normalizedEmail = email.toLowerCase();
  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });
  if (user) {
    throw new ApiError(409, "User already exists");
  }

  await prisma.otp.deleteMany({ where: { email: normalizedEmail } });

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const hashedOtp = await bcrypt.hash(otp, 10);

  await prisma.otp.create({
    data: {
      email: normalizedEmail,
      otp: hashedOtp,
    },
  });

  await sendOtpEmail(normalizedEmail, otp);
  return true;
};

export const generateOtp = async (email: string) => {
  const normalizedEmail = email.toLowerCase();
  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  await prisma.otp.deleteMany({ where: { email: normalizedEmail } });

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const hashedOtp = await bcrypt.hash(otp, 10);

  await prisma.otp.create({
    data: {
      email: normalizedEmail,
      otp: hashedOtp,
    },
  });

  await sendOtpEmail(normalizedEmail, otp);
  return true;
};

export const verifyOtp = async ({ email, otp }: VerifyOtpDTO) => {
  const normalizedEmail = email.toLowerCase();
  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const existingOtp = await prisma.otp.findUnique({
    where: { email: normalizedEmail },
  });
  if (!existingOtp) {
    throw new ApiError(400, "OTP match failed");
  }

  const isMatched = await bcrypt.compare(otp, existingOtp.otp);
  if (!isMatched) {
    throw new ApiError(400, "OTP match failed");
  }

  await prisma.otp.delete({ where: { id: existingOtp.id } }).catch(() => {});

  return user;
};

export const resetPassword = async (
  user: { id: string },
  newPassword: string,
) => {
  const hashedPassword = await bcrypt.hash(newPassword, 10);
  await prisma.user.update({
    where: { id: user.id },
    data: { password: hashedPassword },
  });
  return true;
};

export const changePassword = async (
  userId: string,
  oldPassword: string,
  newPassword: string,
) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new ApiError(404, "User not found");
  }
  if (user.password) {
    const isMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isMatch) {
      throw new ApiError(401, "Current password is incorrect");
    }
  }
  const hashedPassword = await bcrypt.hash(newPassword, 10);
  await prisma.user.update({
    where: { id: userId },
    data: { password: hashedPassword },
  });
  return true;
};

export const updateProfile = async (
  userId: string,
  { name, phone, file }: UpdateProfileDTO,
) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { avatar: true },
  });
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const updateData: {
    name?: string;
    phone?: string;
    avatarId?: string;
  } = {};
  if (name) updateData.name = name;
  if (phone) updateData.phone = phone;

  if (file) {
    const uploadResult = await uploadSingleToCloud(file, {
      folder: "avatars",
    });

    if (user.avatar) {
      if (user.avatar.key && !user.avatar.key.startsWith("google:")) {
        await deleteFromCloud(user.avatar.key, {
          provider: user.avatar.provider,
        }).catch((err) => logger.error("Old avatar delete error", err));
      }
      await prisma.attachment
        .update({
          where: { id: user.avatar.id },
          data: { deletedAt: new Date() },
        })
        .catch(() => {});
    }

    const attachment = await prisma.attachment.create({
      data: {
        key: uploadResult.key,
        url: uploadResult.url,
        name: "avatar",
        type: "IMAGE",
        provider: uploadResult.provider,
      },
    });

    updateData.avatarId = attachment.id;
  }

  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: updateData,
    include: { avatar: true },
  });

  return updatedUser;
};

export const savePushToken = async (userId: string, token: string) => {
  const existing = await prisma.pushSubscription.findUnique({
    where: { token },
  });
  if (existing) {
    if (existing.userId !== userId) {
      return prisma.pushSubscription.update({
        where: { token },
        data: { userId },
      });
    }
    return existing;
  }
  return prisma.pushSubscription.create({
    data: {
      type: "EXPO",
      token,
      userId,
    },
  });
};

export const googleLogin = async (idToken: string) => {
  if (!process.env.GOOGLE_CLIENT_ID) {
    throw new ApiError(500, "GOOGLE_CLIENT_ID is not configured on the server");
  }

  const ticket = await googleClient.verifyIdToken({
    idToken,
    audience: process.env.GOOGLE_CLIENT_ID,
  });
  const payload = ticket.getPayload();
  if (!payload) {
    throw new ApiError(401, "Invalid Google Token");
  }

  const { email, name, picture, sub } = payload;
  if (!email) {
    throw new ApiError(400, "Email not found in Google Token");
  }

  const normalizedEmail = email.toLowerCase();

  let user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    include: { avatar: true },
  });

  if (!user) {
    let avatarId: string | undefined;
    if (picture) {
      const avatar = await prisma.attachment.create({
        data: {
          key: `google:${sub || normalizedEmail}`,
          url: picture,
          name: "google-avatar",
          type: "IMAGE",
          provider: "CLOUDINARY",
        },
      });
      avatarId = avatar.id;
    }

    user = await prisma.user.create({
      data: {
        name: name || "User",
        email: normalizedEmail,
        password: "",
        isVerified: true,
        ...(avatarId ? { avatarId } : {}),
      },
      include: { avatar: true },
    });
  } else if (!user.avatar && picture) {
    const avatar = await prisma.attachment.create({
      data: {
        key: `google:${sub || normalizedEmail}`,
        url: picture,
        name: "google-avatar",
        type: "IMAGE",
        provider: "CLOUDINARY",
      },
    });
    user = await prisma.user.update({
      where: { id: user.id },
      data: { avatarId: avatar.id, isVerified: true },
      include: { avatar: true },
    });
  }

  return user;
};
