"use client";

import { STUDIO_WELCOME_KEY } from "@/components/admin/AdminProviders";
import { api, SESSION_ENDED_EVENT, tokenStore } from "@/lib/api/client";
import type { CmsUser } from "@/lib/api/types";
import { Alert, App, Button, Input, Modal, Space, Typography } from "antd";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

type AuthState = {
  user: CmsUser | null;
  /** True until the stored token has been checked. */
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CmsUser | null>(null);
  const [loading, setLoading] = useState(true);
  /** Why the sign-in ended while the Studio was open; null while it is fine. */
  const [ended, setEnded] = useState<string | null>(null);

  useEffect(() => {
    const onEnded = (e: Event) => setEnded((e as CustomEvent<string | undefined>).detail || "Your sign-in has ended.");
    window.addEventListener(SESSION_ENDED_EVENT, onEnded);
    return () => window.removeEventListener(SESSION_ENDED_EVENT, onEnded);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const restore = tokenStore.get()
      ? api.get<CmsUser>("/auth/me").catch(() => null)
      : Promise.resolve(null);
    restore.then((me) => {
      if (cancelled) return;
      setUser(me);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  /** Signs in; `resume` is a sign-in again over an open screen (no welcome, same user kept). */
  const signIn = useCallback(async (email: string, password: string, resume: boolean) => {
    const { token, user: me } = await api.post<{ token: string; user: CmsUser }>(
      "/auth/login",
      { email, password },
      false,
    );
    tokenStore.set(token);
    if (!resume) {
      try {
        sessionStorage.setItem(STUDIO_WELCOME_KEY, "1");
      } catch {
        /* private mode */
      }
    }
    setEnded(null);
    setUser((prev) => (resume && prev && JSON.stringify(prev) === JSON.stringify(me) ? prev : me));
  }, []);

  const login = useCallback((email: string, password: string) => signIn(email, password, false), [signIn]);
  const resume = useCallback((email: string, password: string) => signIn(email, password, true), [signIn]);

  const logout = useCallback(() => {
    tokenStore.clear();
    setEnded(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
      {user && ended && <SignInAgain user={user} reason={ended} onSignIn={resume} onSignOut={logout} />}
    </AuthContext.Provider>
  );
}

/**
 * Shown over the open screen when the sign-in ends mid-work (it expired, or the
 * password was changed). Signing in again keeps every unsaved change on screen.
 */
function SignInAgain({
  user,
  reason,
  onSignIn,
  onSignOut,
}: {
  user: CmsUser;
  reason: string;
  onSignIn: (email: string, password: string) => Promise<void>;
  onSignOut: () => void;
}) {
  const { message } = App.useApp();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!password) return setError("Enter your password.");
    setBusy(true);
    setError(null);
    try {
      await onSignIn(user.email, password);
      message.success("Signed in again. Your changes are still here, save them now.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not sign in");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      title="Sign in again"
      closable={false}
      mask={{ closable: false }}
      keyboard={false}
      footer={
        <Space>
          <Button onClick={onSignOut} disabled={busy}>
            Sign out
          </Button>
          <Button className="studio-save" type="primary" loading={busy} onClick={submit}>
            Sign in
          </Button>
        </Space>
      }
    >
      <Space vertical size={12} style={{ width: "100%" }}>
        <Typography.Text>
          {reason} Your unsaved changes are still on this screen: sign in to keep working, then save them.
        </Typography.Text>
        <Input value={user.email} disabled aria-label="Email" />
        <Input.Password
          autoFocus
          placeholder="Password"
          aria-label="Password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onPressEnter={submit}
        />
        {error && <Alert type="error" showIcon title={error} />}
      </Space>
    </Modal>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
