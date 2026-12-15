import type { CloudUploadFile } from "../utils/cloudUpload.js";

export {};

declare global {
  namespace Express {
    interface Request {
      user?: Record<string, unknown> & { _id?: unknown; id?: unknown; toObject?: () => Record<string, unknown> };
      file?: CloudUploadFile;
    }
  }
}
