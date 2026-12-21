import {
  API_BASE_URL,
  API_ORIGIN,
  ApiError,
  axiosInstance,
  clearTokens,
  getAccessToken,
  getRefreshToken,
  normalizeAxiosError,
  setTokens,
} from "@/lib/axios";
import type { ApiResponse } from "@/types";

export {
  API_BASE_URL,
  API_ORIGIN,
  ApiError,
  axiosInstance,
  clearTokens,
  getAccessToken,
  getRefreshToken,
  normalizeAxiosError,
  setTokens,
};

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  params?: Record<string, string | number | boolean | undefined | null>;
  auth?: boolean;
  _retried?: boolean;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<ApiResponse<T>> {
  const { method = "GET", body, params, auth = true, _retried = false } = options;

  const cleanParams = params
    ? Object.fromEntries(
        Object.entries(params).filter(
          ([, value]) => value !== undefined && value !== null && value !== ""
        )
      )
    : undefined;

  const response = await axiosInstance.request<ApiResponse<T>>({
    url: path,
    method,
    data: body,
    params: cleanParams,
    skipAuth: !auth,
    _retried,
  });

  if (response.data && response.data.success === false) {
    throw new ApiError(
      response.data.statusCode || response.status,
      response.data.message || "Something went wrong"
    );
  }

  return response.data;
}
