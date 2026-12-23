import axios from "axios";

import api from "@app/apiClient";

import { logError } from "@common/helpers";

import type {
  AuthStatusInterface,
  AuthUserInterface,
  DatabaseItemInterface,
  LicenseSummaryInterface,
  LoginPayload,
} from "@features/Auth/types";

import { logActivity } from "@shared/services";
import { LogStatus } from "@shared/types";

// Forgot-password flow (mirrors Blade changePass steps): request an
// OTP by email, verify it, then reset the password. Server session
// carries the flow state between steps.
export const requestForgotOtpService = async (payload: {
  database: string;
  email: string;
}): Promise<{
  success: boolean;
  refno?: string;
  attemptsRemaining?: number;
  maxAttempts?: number;
}> => {
  const response = await api.post("/api/auth/forgot-password/email", payload);

  return response.data;
};

export const verifyForgotOtpService = async (payload: { otp: string }) => {
  const response = await api.post(
    "/api/auth/forgot-password/verify-otp",
    payload,
  );

  return response.data;
};

export const resetForgotPasswordService = async (payload: {
  newPassword: string;
  confirmPassword: string;
}) => {
  const response = await api.post("/api/auth/forgot-password/reset", payload);

  return response.data;
};

export const loginService = async (
  payload: LoginPayload,
): Promise<AuthUserInterface> => {
  const response = await api.post("/api/auth/login", {
    username: payload.username,
    password: payload.password,
    database: payload.databaseHash,
    captcha: payload.captcha,
  });

  return response.data;
};

export const faceLoginService = async (payload: {
  databaseHash: string;
  descriptor: number[];
  captcha?: string;
}): Promise<AuthUserInterface> => {
  const response = await api.post("/api/auth/face-login", {
    database: payload.databaseHash,
    descriptor: payload.descriptor,
    captcha: payload.captcha,
  });

  return response.data;
};

export const logoutService = async () => {
  try {
    await api.post("/api/auth/logout", {}, { timeout: 10000 });
  } catch (error) {
    if (!axios.isAxiosError(error) || error.response?.status !== 403)
      throw error;

    await api.get("/api/auth/databases", { timeout: 10000 });
    await api.post("/api/auth/logout", {}, { timeout: 10000 });
  }
};

export interface NewPasswordPayload {
  nPass: string;
  cPass: string;
}

export interface NewPasswordResult {
  num: number;
  msg: string;
}

// Reuses the legacy /new_pass endpoint (Traffic::validate_new_password),
// which runs sp_portal_new_password_validation in update mode. The
// account and database come from the pending password-change server
// session set at login; identity/database are never sent by the client.
export const validateNewPasswordService = async (
  payload: NewPasswordPayload,
): Promise<NewPasswordResult> => {
  const response = await api.post("/new_pass", payload);

  return response.data;
};

export interface VerifyMfaPayload {
  otp: string;
}

export interface VerifyMfaResult {
  otpResult: {
    num: number;
    msg: string;
  };
}

// Reuses the legacy /verifyMFA endpoint (sp_portal_mfa mode 2). The
// challenge is bound to the pending-MFA server session; only the OTP is sent.
export const verifyMfaService = async (
  payload: VerifyMfaPayload,
): Promise<VerifyMfaResult> => {
  const response = await api.post("/verifyMFA", payload);

  return response.data;
};

export interface ResendMfaResult {
  success: boolean;
  refno?: string;
  emailAddress?: string;
  username?: string;
  message?: string;
}

// Reuses the legacy /send_mfa endpoint (regenerate + email a new OTP).
// Bound to the pending-MFA server session; no identity fields are sent.
export const resendMfaService = async (): Promise<ResendMfaResult> => {
  const response = await api.post("/send_mfa", {});

  return response.data;
};

// Completes the authenticated login after a successful OTP verify
// (legacy /goto_Dashboard; returns the user JSON for API requests).
// The server derives the identity from the session and requires the
// just-verified MFA gate; no identity fields are sent.
export const gotoDashboardService = async (): Promise<AuthUserInterface> => {
  const response = await api.post("/goto_Dashboard", {});

  return response.data;
};

export const getAuthStatusService = async (): Promise<AuthStatusInterface> => {
  // GET /api/get-auth.php is a web route (server session). Identity is
  // derived server-side from the authenticated session; the client
  // sends no username/database.
  const response = await api.get("/api/get-auth.php");
  return response.data;
};

// Regular signed-in password change. Identity comes from the server
// session; on success the server invalidates the session and the
// caller logs the user out.
export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
  newPassword2: string;
}

export const changePasswordService = async (payload: ChangePasswordPayload) => {
  const response = await api.post("/api/profile/change-password", payload);

  return response.data;
};

export const getDatabasesService = async (): Promise<
  DatabaseItemInterface[]
> => {
  const response = await api.get("/api/auth/databases");
  const payload = response.data;
  const rows = Array.isArray(payload) ? payload : payload?.data;

  if (!Array.isArray(rows)) {
    throw new Error(
      "The database list response did not contain a database array.",
    );
  }

  return rows
    .filter(
      (item): item is Record<string, unknown> =>
        item !== null && typeof item === "object",
    )
    .map((item) => ({
      db_name: String(item.db_name ?? item.dbName ?? item.database ?? ""),
      db_description: String(
        item.db_description ??
          item.dbDescription ??
          item.description ??
          item.db_name ??
          "",
      ),
    }))
    .filter((item) => item.db_name !== "");
};

export const getLicenseSummaryService =
  async (): Promise<LicenseSummaryInterface> => {
    // No client-supplied database: tenant comes from the server session (#27).
    const response = await api.post("/api/company-details/get-license.php", {});
    return response.data;
  };
