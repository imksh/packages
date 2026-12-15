"use client";

import React, { useEffect, useState } from "react";
import { useAuthStore } from "../../../store/useAuthStore";
import { useUiStore } from "../../../store/useUiStore";
import ImageUploadField from "../../../components/common/ImageUploadField";
import { Input } from "../../../components/ui/Input";
import { toast } from "../../../utils/toast";
import { getInitials } from "../../../utils/getInitials";
export default function ProfilePage() {
  const { user, updateProfile, loading } = useAuthStore();
  const { setHeaderTitle, setBreadcrumbs } = useUiStore();
  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar?.url || "");
  useEffect(() => {
    setHeaderTitle("Profile");
    setBreadcrumbs([
      {
        label: "Account",
      },
      {
        label: "Profile",
      },
    ]);
    return () => setBreadcrumbs(null);
  }, [setHeaderTitle, setBreadcrumbs]);
  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setPhone(user.phone || "");
      setAvatarUrl(user.avatar?.url || "");
    }
  }, [user]);
  const handleSave = async (e) => {
    e.preventDefault();
    const ok = await updateProfile({
      name,
      phone,
    });
    if (ok) {
      toast.success("Profile updated");
    } else {
      toast.error("Failed to update profile");
    }
  };
  return (
    <div className="max-w-2xl mx-auto p-6 space-y-6">
      <div className="bg-base-200 border border-base-300 rounded-2xl p-6 space-y-6">
        <ImageUploadField
          label="Profile Photo"
          shape="circle"
          imageUrl={avatarUrl}
          initials={getInitials(user?.name || "U")}
          folder="avatars"
          onChangeImage={(url) => setAvatarUrl(url)}
        />

        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-base-content/75">
              Full Name
            </label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-base-content/75">
              Email
            </label>
            <Input value={user?.email || ""} disabled />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-base-content/75">
              Phone
            </label>
            <Input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 234 567 8900"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary rounded-xl"
          >
            {loading ? (
              <span className="loading loading-spinner loading-sm" />
            ) : (
              "Save Changes"
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
