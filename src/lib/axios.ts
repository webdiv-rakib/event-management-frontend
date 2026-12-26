import axios, {
  AxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from "axios";
import type { ApiResponse, AuthSessionResponse } from "@/types";

/** Real backend address. The server and Socket.IO use it directly. */
const BACKEND_API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

/** In the browser every request goes through the rewrite in next.config.ts. */
export const API_BASE_URL =
  typeof window === "undefined" ? BACKEND_API_URL : "/api/v1";

export const API_ORIGIN = BACKEND_API_URL.replace(/\/api\/v\d+\/?$/, "");

const ACCESS_TOKEN_KEY = "app_access_token";
const REFRESH_TOKEN_KEY = "app_refresh_token";

const AUTH_SKIP_REFRESH_PATHS = [
  "/auth/login",
  "/auth/register",
  "/auth/refresh-token",
  "/auth/logout",
  "/auth/google-login",
  "/auth/verify-email",
];

declare module "axios" {
  export interface AxiosRequestConfig {
    skipAuth?: boolean;
    _retried?: boolean;
  }
}

export const getAccessToken = (): string | null => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(ACCESS_TOKEN_KEY);
};

export const getRefreshToken = (): string | null => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(REFRESH_TOKEN_KEY);
};

export const setTokens = (accessToken: string, refreshToken?: string) => {
  if (typeof window === "undefined") return;
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  if (refreshToken) {
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  }
};

export const clearTokens = () => {
  if (typeof window === "undefined") return;
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
};

export interface ErrorSource {
  path: string;
  message: string;
}

export class ApiError extends Error {
  public readonly statusCode: number;
  public readonly errorSources?: ErrorSource[];
  /** `data` of the error response, when the API sends one (e.g. check-in). */
  public readonly data?: unknown;

  constructor(
    statusCode: number,
    message: string,
    errorSources?: ErrorSource[],
    data?: unknown
  ) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.errorSources = errorSources;
    this.data = data;
  }
}

interface ErrorResponsePayload {
  success?: boolean;
  statusCode?: number;
  message?: string;
  errorSources?: ErrorSource[];
  data?: unknown;
}

export function normalizeAxiosError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;

  if (axios.isAxiosError<ErrorResponsePayload>(error)) {
    const statusCode =
      error.response?.data?.statusCode || error.response?.status || 500;
    const message =
      error.response?.data?.message ||
      error.message ||
      "Something went wrong";
    return new ApiError(
      statusCode,
      message,
      error.response?.data?.errorSources,
      error.response?.data?.data
    );
  }

  if (error instanceof Error) {
    return new ApiError(500, error.message);
  }

  return new ApiError(500, "Something went wrong");
}

function shouldSkipRefresh(url?: string): boolean {
  if (!url) return true;
  return AUTH_SKIP_REFRESH_PATHS.some((path) => url.includes(path));
}

export const axiosInstance: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 20000,
  headers: {
    "Content-Type": "application/json",
  },
});

let refreshPromise: Promise<boolean> | null = null;

async function refreshSession(): Promise<boolean> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const refreshToken = getRefreshToken();
      const response = await axios.post<ApiResponse<AuthSessionResponse>>(
        `${API_BASE_URL}/auth/refresh-token`,
        refreshToken ? { refreshToken } : {},
        {
          withCredentials: true,
          timeout: 15000,
          headers: { "Content-Type": "application/json" },
        }
      );

      const data = response.data?.data;
      if (data?.accessToken) {
        setTokens(data.accessToken, data.refreshToken);
        return true;
      }

      if (response.data?.success) {
        return true;
      }

      clearTokens();
      return false;
    } catch {
      clearTokens();
      return false;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

axiosInstance.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const isFormData =
      typeof FormData !== "undefined" && config.data instanceof FormData;

    if (isFormData) {
      config.headers.delete("Content-Type");
    }

    if (!config.skipAuth) {
      const token = getAccessToken();
      if (token) {
        config.headers.set("Authorization", `Bearer ${token}`);
      }
    }

    return config;
  }
);

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ErrorResponsePayload>) => {
    const originalConfig = error.config;
    const status = error.response?.status;

    if (
      status === 401 &&
      originalConfig &&
      !originalConfig.skipAuth &&
      !originalConfig._retried &&
      !shouldSkipRefresh(originalConfig.url)
    ) {
      originalConfig._retried = true;
      const refreshed = await refreshSession();
      if (refreshed) {
        return axiosInstance(originalConfig);
      }
      clearTokens();
    }

    return Promise.reject(normalizeAxiosError(error));
  }
);
