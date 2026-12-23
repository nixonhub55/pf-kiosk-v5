import { useEffect, useState } from "react";

import {
  Alert,
  Anchor,
  Button,
  Group,
  Select,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { IconFaceId } from "@tabler/icons-react";
import { zod4Resolver } from "mantine-form-zod-resolver";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";

import api from "@app/apiClient";

import { createOptions } from "@common/helpers";
import { LoginSchema } from "@common/validation";

import LoginFaceModal from "@features/Auth/components/LoginFaceModal";
import { useLogin } from "@features/Auth/hooks/useLogin";
import { useAuthStore } from "@features/Auth/store";
import type { LoginPayload } from "@features/Auth/types";

const LoginPage = () => {
  const { fetchAuthStatus, fetchDatabases, databases, setLoadingUser } =
    useAuthStore();
  const navigate = useNavigate();
  const { login, loginWithFace, loading } = useLogin();

  const form = useForm({
    initialValues: {
      username: "",
      password: "",
      databaseHash: "",
    },
    validate: zod4Resolver(LoginSchema),
  });

  const [captchaImage, setCaptchaImage] = useState("");
  const [captchaAnswer, setCaptchaAnswer] = useState("");
  const [captchaError, setCaptchaError] = useState("");
  const [captchaLoading, setCaptchaLoading] = useState(false);
  const [captchaRefresh, setCaptchaRefresh] = useState(0);
  const [faceModalOpen, setFaceModalOpen] = useState(false);
  const database = form.values.databaseHash;

  const handleFaceLogin = async (descriptor: number[]) => {
    try {
      const result: any = await loginWithFace({
        databaseHash: form.values.databaseHash,
        descriptor,
        captcha: captchaAnswer,
      });
      if (result.requires_mfa) {
        setFaceModalOpen(false);
        navigate("/login/mfa", {
          state: {
            username: result.username,
            databaseHash: form.values.databaseHash,
            refno: result.refno,
            emailAddress: result.emailAddress,
          },
        });
        return;
      }
      setFaceModalOpen(false);
      navigate("/user/dashboard");
      toast.success("Login Successful");
    } catch (error: any) {
      setFaceModalOpen(false);
      toast.error(
        error?.message ||
          "Face sign-in failed. Try again or use your password.",
      );
      if (captchaImage) {
        setCaptchaAnswer("");
        setCaptchaRefresh((version) => version + 1);
      }
      throw error;
    }
  };

  useEffect(() => {
    setCaptchaImage("");
    setCaptchaAnswer("");
    setCaptchaError("");
    if (!database) return;

    const abort = new AbortController();
    setCaptchaLoading(true);
    api
      .post<{ image?: string }>(
        "/api/auth/captcha",
        { database },
        { signal: abort.signal },
      )
      .then(({ data }) => setCaptchaImage(data.image ?? ""))
      .catch((error) => {
        if (!abort.signal.aborted) {
          setCaptchaError(
            error?.response?.data?.message ??
              "Could not load sign-in verification.",
          );
        }
      })
      .finally(() => {
        if (!abort.signal.aborted) setCaptchaLoading(false);
      });
    return () => abort.abort();
  }, [database, captchaRefresh]);

  const handleSubmit = async (values: LoginPayload) => {
    try {
      const result: any = await login({ ...values, captcha: captchaAnswer });

      if (result.requires_password_change) {
        navigate("/new-password", {
          state: {
            username: values.username,
            passwordStatus: result.passwordStatus ?? "new",
            databaseHash: values.databaseHash,
          },
        });
        setLoadingUser(false);
        return;
      }

      if (result.requires_mfa) {
        navigate("/login/mfa", {
          state: {
            username: values.username,
            databaseHash: values.databaseHash,
            refno: result.refno,
            emailAddress: result.emailAddress,
          },
        });
        setLoadingUser(false);
        return;
      }

      navigate("/user/dashboard");
      setLoadingUser(false);
      toast.success("Login Successful");

      // await fetchAuthStatus().then(() => {
      //     toast.success('Login Successful');
      // });
    } catch (error: any) {
      setLoadingUser(false);
      toast.error(error?.message || "Login Failed");
      setCaptchaRefresh((version) => version + 1);
    }
  };

  const databaseOptions = Array.isArray(databases?.data)
    ? createOptions(databases.data, "db_name", "db_description")
    : [];

  const openFaceLogin = () => {
    if (captchaLoading) {
      toast.error("Wait for sign-in verification to finish loading.");
      return;
    }
    if (captchaError) {
      toast.error(captchaError);
      return;
    }
    if (captchaImage && !captchaAnswer.trim()) {
      toast.error("Enter the verification code before using face recognition.");
      return;
    }
    setFaceModalOpen(true);
  };

  useEffect(() => {
    if (!Array.isArray(databases?.data)) {
      toast.error(
        "Failed to load databases. Please refresh the page or contact support.",
      );
      return;
    }

    if (
      databases.data.length === 1 &&
      form.values.databaseHash !== databases.data[0].db_name
    ) {
      form.setFieldValue("databaseHash", databases.data[0].db_name);
    }
  }, [databases.data]);

  useEffect(() => {
    fetchDatabases();
  }, [fetchDatabases]);

  return (
    <section>
      <Stack gap="sm" mb="lg">
        <Title order={3}>Login your account</Title>
        <Text c="dimmed" size="sm">
          Sign in with your employee account to view your payslips, attendance,
          leave balances, and other HR services.
        </Text>
      </Stack>

      <form onSubmit={form.onSubmit(handleSubmit)} className="space-y-5">
        <TextInput
          label="Username"
          placeholder="Enter username"
          size="md"
          styles={{
            label: { fontSize: 14, color: "gray" },
          }}
          {...form.getInputProps("username")}
        />
        <TextInput
          label="Password"
          type="password"
          placeholder="Enter password"
          size="md"
          styles={{
            label: { fontSize: 14, color: "gray" },
          }}
          {...form.getInputProps("password")}
        />
        <Select
          label="Database"
          placeholder="Select database"
          searchable
          data={databaseOptions}
          size="md"
          styles={{
            label: { fontSize: 14, color: "gray" },
          }}
          {...form.getInputProps("databaseHash")}
        />

        {captchaError && <Alert color="red">{captchaError}</Alert>}
        {captchaImage && (
          <Stack gap="xs">
            <img
              src={captchaImage}
              width={182}
              height={54}
              alt="Sign-in verification code"
            />
            <TextInput
              label="Verification code"
              required
              autoComplete="off"
              maxLength={6}
              value={captchaAnswer}
              onChange={(event) => setCaptchaAnswer(event.currentTarget.value)}
            />
          </Stack>
        )}
        {(captchaImage || captchaError) && (
          <Button
            size="compact-sm"
            variant="subtle"
            disabled={captchaLoading}
            onClick={() => setCaptchaRefresh((version) => version + 1)}
          >
            Reload verification code
          </Button>
        )}
        <Button
          color="blue"
          type="submit"
          loading={loading}
          disabled={captchaLoading || Boolean(captchaError)}
          size="md"
          fullWidth
        >
          Login
        </Button>
        {__ENABLE_FR__ && (
          <Button
            type="button"
            variant="light"
            leftSection={<IconFaceId size={18} />}
            fullWidth
            disabled={!database || loading}
            onClick={openFaceLogin}
          >
            Use face recognition
          </Button>
        )}

        <Group justify="center">
          <Anchor
            className="font-medium!"
            size="sm"
            onClick={() =>
              navigate("/forgot-password", {
                state: { databaseHash: form.values.databaseHash },
              })
            }
          >
            Forgot your password?
          </Anchor>
        </Group>
      </form>
      {__ENABLE_FR__ && (
        <LoginFaceModal
          opened={faceModalOpen}
          loading={loading}
          onAuthenticate={handleFaceLogin}
          onClose={() => setFaceModalOpen(false)}
        />
      )}
    </section>
  );
};

export default LoginPage;
