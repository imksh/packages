import mongoose, { Document } from "mongoose";
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
    },
    avatar: {
      key: {
        type: String,
      },
      url: {
        type: String,
      },
      provider: {
        type: String,
        enum: ["UPLOADTHING", "CLOUDINARY"],
      },
    },
    password: {
      type: String,
      required: [true, "Password is required"],
    },
    role: {
      type: String,
      enum: ["user", "admin", "other"],
      default: "user",
    },
    expoPushTokens: [
      {
        type: String,
      },
    ],
  },
  {
    timestamps: true,
  },
);
const User = mongoose.model("User", userSchema);
export default User;
