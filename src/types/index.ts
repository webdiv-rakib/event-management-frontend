export type Role =
  | "SUPER_ADMIN"
  | "ADMIN"
  | "ORGANIZER"
  | "ATTENDEE"
  | "EVENT_STAFF"
  | "USER";

export type UserStatus =
  | "ACTIVE"
  | "BLOCKED"
  | "INACTIVE"
  | "SUSPENDED"
  | "DELETED";

export type AuthProvider = "CREDENTIAL" | "GOOGLE";

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: Role;
  status: UserStatus;
  authProvider: AuthProvider;
  emailVerified: boolean;
  needPasswordChange?: boolean;
  imageUrl?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthSessionResponse {
  user?: User;
  accessToken?: string;
  refreshToken?: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  statusCode?: number;
  message: string;
  data: T;
  meta?: PaginationMeta;
}

export function getDefaultRouteForRole(role: Role): string {
  switch (role) {
    case "SUPER_ADMIN":
    case "ADMIN":
      return "/admin";
    case "ORGANIZER":
      return "/organizer";
    case "EVENT_STAFF":
      return "/scanner";
    default:
      return "/dashboard";
  }
}
