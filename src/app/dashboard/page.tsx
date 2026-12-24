"use client";

import { useState } from "react";
import { KeyRound, Loader2, Save, User as UserIcon } from "lucide-react";
import { toast } from "sonner";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { Badge } from "@/components/ui/Badge";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/api";
import { formatDate } from "@/lib/format";

function DashboardContent() {
  const { user, refreshProfile } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await apiRequest("/auth/profile", {
        method: "PATCH",
        body: {
          name: name.trim(),
          ...(phone.trim() ? { phone: phone.trim() } : {}),
        },
      });
      await refreshProfile();
      toast.success("Profile updated");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update profile"
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPassword(true);
    try {
      await apiRequest("/auth/change-password", {
        method: "PATCH",
        body: { currentPassword, newPassword },
      });
      setCurrentPassword("");
      setNewPassword("");
      toast.success("Password updated");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update password"
      );
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="es-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-(--es-rose-soft) text-(--es-primary)">
              <UserIcon className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-(--es-ink)">
                {user?.name}
              </h1>
              <p className="text-sm text-(--es-muted)">{user?.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            {user?.role && <Badge variant="info">{user.role}</Badge>}
            {user?.status && (
              <Badge variant={user.status === "ACTIVE" ? "success" : "warning"}>
                {user.status}
              </Badge>
            )}
            <span className="text-(--es-muted)">
              Joined {formatDate(user?.createdAt)}
            </span>
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <form onSubmit={handleUpdateProfile} className="es-card space-y-4 p-6">
          <h2 className="flex items-center gap-2 text-base font-bold text-(--es-ink)">
            <Save className="h-4 w-4 text-(--es-primary)" />
            Profile Details
          </h2>

          <div>
            <label
              htmlFor="profile-name"
              className="mb-1.5 block text-xs font-semibold text-(--es-label)"
            >
              Full Name
            </label>
            <input
              id="profile-name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="es-input"
            />
          </div>

          <div>
            <label
              htmlFor="profile-phone"
              className="mb-1.5 block text-xs font-semibold text-(--es-label)"
            >
              Phone
            </label>
            <input
              id="profile-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Optional phone number"
              className="es-input"
            />
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="es-btn es-btn-primary es-btn-sm"
          >
            {savingProfile && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Save Profile
          </button>
        </form>

        <form onSubmit={handleChangePassword} className="es-card space-y-4 p-6">
          <h2 className="flex items-center gap-2 text-base font-bold text-(--es-ink)">
            <KeyRound className="h-4 w-4 text-(--es-primary)" />
            Change Password
          </h2>

          <div>
            <label
              htmlFor="current-password"
              className="mb-1.5 block text-xs font-semibold text-(--es-label)"
            >
              Current Password
            </label>
            <input
              id="current-password"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="es-input"
            />
          </div>

          <div>
            <label
              htmlFor="new-password"
              className="mb-1.5 block text-xs font-semibold text-(--es-label)"
            >
              New Password
            </label>
            <input
              id="new-password"
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Min 8 chars, upper, lower, number, symbol"
              className="es-input"
            />
          </div>

          <button
            type="submit"
            disabled={savingPassword}
            className="es-btn es-btn-sm"
          >
            {savingPassword && (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            )}
            Update Password
          </button>
        </form>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <ProtectedRoute>
      <DashboardContent />
    </ProtectedRoute>
  );
}
