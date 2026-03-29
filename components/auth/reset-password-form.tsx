"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { pt } from "@/lib/i18n/pt";
import { setPasswordFormSchema } from "@/lib/validations/set-password";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Phase = "checking" | "ready" | "invalid" | "url_error";

const accessDebug = typeof process !== "undefined" && process.env.NEXT_PUBLIC_ACCESS_DEBUG === "true";

function readAuthUrlError(): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  const search = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const desc = search.get("error_description") ?? hash.get("error_description");
  const code = search.get("error") ?? hash.get("error");
  const raw = desc || code;
  if (!raw) {
    return null;
  }
  try {
    return decodeURIComponent(raw.replace(/\+/g, " "));
  } catch {
    return raw;
  }
}

export function ResetPasswordForm() {
  const [phase, setPhase] = useState<Phase>("checking");
  const [urlErrorDetail, setUrlErrorDetail] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let alive = true;

    let capturedPkceCode: string | null = null;
    let capturedImplicit: { access_token: string; refresh_token: string } | null = null;

    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      capturedPkceCode = url.searchParams.get("code");

      const hashParams = new URLSearchParams(url.hash.replace(/^#/, ""));
      const accessToken = hashParams.get("access_token");
      const refreshToken = hashParams.get("refresh_token");
      if (accessToken && refreshToken) {
        capturedImplicit = { access_token: accessToken, refresh_token: refreshToken };
      }

      const clean = new URL(window.location.href);
      let stripped = false;
      if (capturedPkceCode) {
        clean.searchParams.delete("code");
        stripped = true;
      }
      if (capturedImplicit) {
        clean.hash = "";
        stripped = true;
      }
      if (stripped) {
        window.history.replaceState(
          window.history.state,
          "",
          `${clean.pathname}${clean.search}${clean.hash}`,
        );
      }

      if (accessDebug) {
        const format = capturedPkceCode
          ? "pkce (?code=)"
          : capturedImplicit
            ? "implicit (hash: access_token + refresh_token)"
            : "none (no code or hash tokens in URL)";
        console.info("[access] reset-password redirect format:", format);
      }
    }

    const supabase = createClient();

    (async () => {
      await new Promise((r) => setTimeout(r, 0));

      const loadSession = async () => {
        const { data } = await supabase.auth.getSession();
        return data.session ?? null;
      };

      let session = await loadSession();
      if (accessDebug) {
        console.info("[access] reset-password getSession after bootstrap:", { userId: session?.user?.id ?? null });
      }

      if (!session) {
        await new Promise((r) => setTimeout(r, 250));
        session = await loadSession();
      }

      if (!session && capturedPkceCode) {
        if (accessDebug) {
          console.info("[access] reset-password exchangeCodeForSession (PKCE)");
        }
        await supabase.auth.exchangeCodeForSession(capturedPkceCode);
        session = await loadSession();
      }

      if (!session && capturedImplicit) {
        if (accessDebug) {
          console.info("[access] reset-password setSession (implicit hash)");
        }
        await supabase.auth.setSession({
          access_token: capturedImplicit.access_token,
          refresh_token: capturedImplicit.refresh_token,
        });
        session = await loadSession();
      }

      if (!alive) {
        return;
      }

      if (session) {
        setPhase("ready");
        return;
      }

      const urlErr = readAuthUrlError();
      if (urlErr) {
        setUrlErrorDetail(urlErr);
        setPhase("url_error");
        return;
      }

      let unlocked = false;
      const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
        if (!alive || unlocked) {
          return;
        }
        if (nextSession && (event === "INITIAL_SESSION" || event === "SIGNED_IN")) {
          unlocked = true;
          setPhase("ready");
        }
      });

      await new Promise((r) => setTimeout(r, 2000));
      listener.subscription.unsubscribe();

      if (!alive) {
        return;
      }

      if (!unlocked) {
        const final = await loadSession();
        if (final) {
          setPhase("ready");
        } else {
          setPhase("invalid");
        }
      }
    })();

    return () => {
      alive = false;
    };
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    setFieldErrors({});

    const parsed = setPasswordFormSchema.safeParse({ password, confirmPassword });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (typeof key === "string" && !next[key]) {
          next[key] = issue.message;
        }
      }
      setFieldErrors(next);
      return;
    }

    setSubmitting(true);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
    setSubmitting(false);

    if (error) {
      setSubmitError(error.message);
      return;
    }

    await supabase.auth.signOut();
    const msg = encodeURIComponent(pt.login.passwordUpdatedMessage);
    if (typeof window !== "undefined") {
      window.location.assign(`/login?message=${msg}`);
    }
  }

  if (phase === "checking") {
    return (
      <p className="text-sm text-muted-foreground" role="status">
        {pt.resetPassword.checking}
      </p>
    );
  }

  if (phase === "url_error") {
    return (
      <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm">
        <p className="font-medium text-destructive">{pt.resetPassword.invalidLinkTitle}</p>
        {urlErrorDetail ? <p className="mt-2 text-muted-foreground">{urlErrorDetail}</p> : null}
        <p className="mt-3 text-muted-foreground">
          {pt.resetPassword.invalidLinkHelp}{" "}
          <Link href="/auth/forgot-password" className="font-medium text-primary underline underline-offset-4">
            {pt.resetPassword.forgotPasswordLink}
          </Link>
          {" · "}
          <Link href="/login" className="font-medium text-primary underline underline-offset-4">
            {pt.resetPassword.signInLink}
          </Link>
        </p>
      </div>
    );
  }

  if (phase === "invalid") {
    return (
      <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-4 text-sm">
        <p className="font-medium text-foreground">{pt.resetPassword.noSessionTitle}</p>
        <p className="mt-2 text-muted-foreground">{pt.resetPassword.noSessionBody}</p>
        <p className="mt-3">
          <Link href="/auth/forgot-password" className="font-medium text-primary underline underline-offset-4">
            {pt.resetPassword.forgotPasswordLink}
          </Link>
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4">
      <div className="space-y-2">
        <Label htmlFor="reset-password">{pt.resetPassword.newPassword}</Label>
        <Input
          id="reset-password"
          name="password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={8}
        />
        {fieldErrors.password ? <p className="text-xs text-destructive">{fieldErrors.password}</p> : null}
      </div>
      <div className="space-y-2">
        <Label htmlFor="reset-confirm">{pt.resetPassword.confirmPassword}</Label>
        <Input
          id="reset-confirm"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
          minLength={8}
        />
        {fieldErrors.confirmPassword ? (
          <p className="text-xs text-destructive">{fieldErrors.confirmPassword}</p>
        ) : null}
      </div>
      {submitError ? <p className="text-xs text-destructive">{submitError}</p> : null}
      <Button type="submit" className="w-full" disabled={submitting}>
        {submitting ? pt.resetPassword.saving : pt.resetPassword.submit}
      </Button>
    </form>
  );
}
