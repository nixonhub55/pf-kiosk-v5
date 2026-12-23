import { useState } from "react";

import axios from "axios";
import { omit } from "lodash";

import { faceLoginService, loginService } from "@features/Auth/services";
import { useAuthStore } from "@features/Auth/store";
import type { LoginPayload } from "@features/Auth/types";

interface ResultResponseInterface {
  loginStatus?: string;
  lockedOut?: boolean;
  database?: string;
  requires_mfa?: boolean;
  requires_password_change?: boolean;
  passwordStatus?: string;
  refno?: string;
  emailAddress?: string;
}
interface AuthResult extends ResultResponseInterface {
  databaseHash?: string;
  databaseName?: string;
  username: string;
}

export const useLogin = () => {
  const { setAuth } = useAuthStore();
  const [loading, setLoading] = useState(false);

  const login = async (payload: LoginPayload) => {
    // Button-level spinner only while authenticating. The full-page
    // loader appears after success, when AuthGate gates on the fetched
    // user info (setAuth resets authChecked, then fetchAuthStatus runs).
    setLoading(true);
    try {
      const result: AuthResult = await loginService(payload);

      if (result.loginStatus?.includes("Invalid") || result.lockedOut) {
        throw {
          message: result.loginStatus ?? "Login failed",
          lockedOut: result.lockedOut,
        };
      }

      // Password must be changed before login completes (new user / expired).
      // Don't persist an auth user yet; LoginPage routes to /new-password.
      if (result.requires_password_change) {
        return result;
      }

      // OTP verification pending: don't persist a (username-less) auth
      // user yet; LoginPage routes to /login/mfa. Auth is only set
      // after OTP verification completes via /goto_Dashboard.
      if (result.requires_mfa) {
        return result;
      }

      setAuth({
        user: {
          ...omit(result, ["database"]), // remove database key - followed semantic naming
          databaseHash: payload.databaseHash,
          databaseName: result.database,
        },
      });

      return result;
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        throw error.response?.data;
      }
      throw error;
    } finally {
      setLoading(false);
      // Note: callers still clear loadingUser after navigating. On
      // success AuthGate's user-info gate (user && !authChecked) owns
      // the full-page loader until fetchAuthStatus completes, so the
      // login page never flashes back before the dashboard.
    }
  };

  const loginWithFace = async (payload: {
    databaseHash: string;
    descriptor: number[];
    captcha?: string;
  }) => {
    setLoading(true);
    try {
      const result: AuthResult = await faceLoginService(payload);
      if (result.requires_mfa) return result;

      setAuth({
        user: {
          ...omit(result, ["database"]),
          databaseHash: payload.databaseHash,
          databaseName: result.database,
        },
      });
      return result;
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) throw error.response?.data;
      throw error;
    } finally {
      setLoading(false);
    }
  };

  return {
    login,
    loginWithFace,
    loading,
  };
};
