import { axiosInstance } from "@/lib/axios";
import type { ApiResponse, AuthSessionResponse, User } from "@/types";

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  phone?: string;
  role?: "ATTENDEE" | "ORGANIZER";
  organizationName?: string;
}

export interface VerifyEmailPayload {
  email: string;
  otp: string;
}

export interface ResendOtpPayload {
  email: string;
}

export interface GoogleLoginPayload {
  idToken: string;
}

export interface UpdateProfilePayload {
  name: string;
  phone?: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  email: string;
  otp: string;
  newPassword: string;
}

export const authService = {
  async getMe(): Promise<ApiResponse<User>> {
    const { data } = await axiosInstance.get<ApiResponse<User>>("/auth/me");
    return data;
  },

  async login(payload: LoginPayload): Promise<ApiResponse<AuthSessionResponse>> {
    const { data } = await axiosInstance.post<ApiResponse<AuthSessionResponse>>(
      "/auth/login",
      payload,
      { skipAuth: true }
    );
    return data;
  },

  async register(payload: RegisterPayload): Promise<ApiResponse<null>> {
    const { data } = await axiosInstance.post<ApiResponse<null>>(
      "/auth/register",
      payload,
      { skipAuth: true }
    );
    return data;
  },

  async verifyEmail(
    payload: VerifyEmailPayload
  ): Promise<ApiResponse<AuthSessionResponse>> {
    const { data } = await axiosInstance.post<ApiResponse<AuthSessionResponse>>(
      "/auth/verify-email",
      payload,
      { skipAuth: true }
    );
    return data;
  },

  async resendOtp(payload: ResendOtpPayload): Promise<ApiResponse<null>> {
    const { data } = await axiosInstance.post<ApiResponse<null>>(
      "/auth/resend-otp",
      payload,
      { skipAuth: true }
    );
    return data;
  },

  async googleLogin(
    payload: GoogleLoginPayload
  ): Promise<ApiResponse<AuthSessionResponse>> {
    const { data } = await axiosInstance.post<ApiResponse<AuthSessionResponse>>(
      "/auth/google-login",
      payload,
      { skipAuth: true }
    );
    return data;
  },

  async logout(): Promise<ApiResponse<null>> {
    const { data } = await axiosInstance.post<ApiResponse<null>>(
      "/auth/logout",
      {},
      { skipAuth: true }
    );
    return data;
  },

  async updateProfile(
    payload: UpdateProfilePayload
  ): Promise<ApiResponse<User>> {
    const { data } = await axiosInstance.patch<ApiResponse<User>>(
      "/auth/profile",
      payload
    );
    return data;
  },

  async changePassword(
    payload: ChangePasswordPayload
  ): Promise<ApiResponse<null>> {
    const { data } = await axiosInstance.patch<ApiResponse<null>>(
      "/auth/change-password",
      payload
    );
    return data;
  },

  async forgotPassword(
    payload: ForgotPasswordPayload
  ): Promise<ApiResponse<null>> {
    const { data } = await axiosInstance.post<ApiResponse<null>>(
      "/auth/forgot-password",
      payload,
      { skipAuth: true }
    );
    return data;
  },

  async resetPassword(
    payload: ResetPasswordPayload
  ): Promise<ApiResponse<null>> {
    const { data } = await axiosInstance.post<ApiResponse<null>>(
      "/auth/reset-password",
      payload,
      { skipAuth: true }
    );
    return data;
  },
};
