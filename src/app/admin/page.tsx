"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Search, Shield, Users } from "lucide-react";
import { toast } from "sonner";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { User, UserStatus } from "@/types";

function AdminContent() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadUsers = useCallback(async (queryText = "") => {
    setLoading(true);
    try {
      const res = await apiRequest<User[]>("/users", {
        params: {
          limit: 50,
          ...(queryText.trim() ? { search: queryText.trim() } : {}),
        },
      });
      setUsers(res.data);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to load users"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest<User[]>("/users", { params: { limit: 50 } })
      .then((res) => {
        if (active) setUsers(res.data);
      })
      .catch((error) => {
        if (active) {
          toast.error(
            error instanceof Error ? error.message : "Failed to load users"
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleToggleStatus = async (target: User) => {
    const nextStatus: UserStatus =
      target.status === "ACTIVE" ? "BLOCKED" : "ACTIVE";
    setUpdatingId(target.id);
    try {
      await apiRequest(`/users/${target.id}/status`, {
        method: "PATCH",
        body: { status: nextStatus },
      });
      toast.success(`${target.name} marked ${nextStatus}`);
      await loadUsers(search);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update status"
      );
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600">
            <Shield className="h-4 w-4" />
            Admin Console
          </span>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
            User Management
          </h1>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void loadUsers(search);
          }}
          className="flex items-center gap-2"
        >
          <div className="relative">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or email..."
              className="rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-9 text-xs outline-none focus:border-indigo-500"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800"
          >
            Search
          </button>
        </form>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-3 text-xs font-bold text-slate-600">
          <Users className="h-4 w-4 text-indigo-600" />
          <span>Users ({users.length})</span>
        </div>

        {loading ? (
          <div className="flex min-h-[200px] items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
          </div>
        ) : users.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">
            No users found.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {users.map((u) => {
              const isSelf = u.id === currentUser?.id;
              return (
                <div
                  key={u.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900">{u.name}</p>
                    <p className="text-xs text-slate-500">
                      {u.email} &bull; Joined {formatDate(u.createdAt)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                      {u.role}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        u.status === "ACTIVE"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {u.status}
                    </span>
                    {!isSelf && u.role !== "SUPER_ADMIN" && (
                      <button
                        type="button"
                        disabled={updatingId === u.id}
                        onClick={() => void handleToggleStatus(u)}
                        className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                      >
                        {updatingId === u.id
                          ? "Updating..."
                          : u.status === "ACTIVE"
                            ? "Block"
                            : "Activate"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default function AdminPage() {
  return (
    <ProtectedRoute allowedRoles={["SUPER_ADMIN", "ADMIN"]}>
      <AdminContent />
    </ProtectedRoute>
  );
}
