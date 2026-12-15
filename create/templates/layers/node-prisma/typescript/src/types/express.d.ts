import type { CloudUploadFile } from "../utils/cloudUpload.js";
import type { Attachment } from "@prisma/client";

export {};

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        _id?: string;
        email: string;
        name: string;
        phone: string | null;
        role: string;
        globalRole: string;
        isVerified: boolean;
        avatarId: string | null;
        avatar?: Attachment | null;
        tenantId?: string;
        membershipId?: string;
        createdAt: Date;
        updatedAt: Date;
        [key: string]: unknown;
      };
      file?: CloudUploadFile;
      tenantId?: string;
    }
  }
}
