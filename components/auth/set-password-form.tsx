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

export function SetPasswordForm() {
  const [phase, setPhase] = useState<Phase>("checking");
  const [urlErrorDetail, setUrlErrorDetail] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let alive = true;

    // Capture auth params synchronously, then strip them from the URL so React Strict Mode cannot
    // run the same PKCE exchange or hash setSession twice.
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
        console.info("[access] detected redirect format:", format);
        if (capturedPkceCode) {
          console.info("[access] captured PKCE code, removed from query");
        }
        if (capturedImplicit) {
          console.info("[access] captured implicit tokens, cleared hash from URL");
        }
      }
    }

    const supabase = createClient();

    if (accessDebug) {
      const raw = process.env.NEXT_PUBLIC_SUPABASE_URL;
      try {
        console.info("[access] set-password browser client origin:", raw ? new URL(raw).origin : "(unset)");
      } catch {
        console.info("[access] set-password browser client origin: (invalid URL)");
      }
    }

    (async () => {
      await new Promise((r) => setTimeout(r, 0));

      const loadSession = async () => {
        const { data } = await supabase.auth.getSession();
        return data.session ?? null;
      };

      let session = await loadSession();
      if (accessDebug) {
        console.info("[access] getSession after bootstrap:", { userId: session?.user?.id ?? null });
      }

      if (!session) {
        await new Promise((r) => setTimeout(r, 250));
        session = await loadSession();
        if (accessDebug) {
          console.info("[access] getSession after short wait:", { userId: session?.user?.id ?? null });
        }
      }

      if (!session && capturedPkceCode) {
        if (accessDebug) {
          console.info("[access] calling exchangeCodeForSession (PKCE)");
        }
        const { data: exchanged, error: exchangeError } =
          await supabase.auth.exchangeCodeForSession(capturedPkceCode);
        if (accessDebug) {
          console.info(
            "[access] exchangeCodeForSession result",
            exchangeError
              ? { error: exchangeError.message, name: exchangeError.name }
              : { userId: exchanged.session?.user?.id ?? null },
          );
        }
        session = await loadSession();
        if (accessDebug) {
          console.info("[access] getSession after exchangeCodeForSession:", { userId: session?.user?.id ?? null });
        }
      }

      if (!session && capturedImplicit) {
        if (accessDebug) {
          console.info("[access] calling setSession (implicit hash tokens)");
        }
        const { data: setData, error: setError } = await supabase.auth.setSession({
          access_token: capturedImplicit.access_token,
          refresh_token: capturedImplicit.refresh_token,
        });
        if (accessDebug) {
          console.info(
            "[access] setSession result",
            setError
              ? { error: setError.message, name: setError.name }
              : { userId: setData.session?.user?.id ?? null },
          );
        }
        session = await loadSession();
        if (accessDebug) {
          console.info("[access] getSession after setSession:", { userId: session?.user?.id ?? null });
        }
      }

      if (!alive) {
        return;
      }

      if (session) {
        if (accessDebug) {
          console.info("[access] session ready for password form:", { userId: session.user.id });
        }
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
    const { data, error } = await supabase.auth.updateUser({ password: parsed.data.password });
    setSubmitting(false);

    const { data: post } = await supabase.auth.getSession();
    if (accessDebug) {
      console.info(
        "[access] updateUser result",
        error ? { error: error.message } : { ok: true, userId: data.user?.id },
      );
      console.info("[access] getSession after updateUser:", { userId: post.session?.user?.id ?? null });
    }

    if (error) {
      setSubmitError(error.message);
      return;
    }

    // Full navigation so RootLayout + SiteHeader re-run on the server with auth cookies.
    // Client router.push reuses cached layout RSC from the pre-session /auth/set-password load.
    if (typeof window !== "undefined") {
      window.location.assign("/dashboard");
    }
  }

  if (phase === "checking") {
    return (
      <p className="text-sm text-muted-foreground" role="status">
        {pt.setPassword.checking}
      </p>
    );
  }

  if (phase === "url_error") {
    return (
      <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm">
        <p className="font-medium text-destructive">{pt.setPassword.invalidLinkTitle}</p>
        {urlErrorDetail ? <p className="mt-2 text-muted-foreground">{urlErrorDetail}</p> : null}
        <p className="mt-3 text-muted-foreground">
          {pt.setPassword.invalidLinkHelp}{" "}
          <Link href="/login" className="font-medium text-primary underline underline-offset-4">
            {pt.setPassword.signInLink}
          </Link>{" "}
          {pt.setPassword.invalidLinkRest}
        </p>
      </div>
    );
  }

  if (phase === "invalid") {
    return (
      <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-4 text-sm">
        <p className="font-medium text-foreground">{pt.setPassword.noSessionTitle}</p>
        <p className="mt-2 text-muted-foreground">{pt.setPassword.noSessionBody}</p>
        <p className="mt-3">
          <Link href="/login" className="font-medium text-primary underline underline-offset-4">
            {pt.setPassword.goToSignIn}
          </Link>
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4">
      <div className="space-y-2">
        <Label htmlFor="password">{pt.setPassword.newPassword}</Label>
        <Input
          id="password"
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
        <Label htmlFor="confirmPassword">{pt.setPassword.confirmPassword}</Label>
        <Input
          id="confirmPassword"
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
        {submitting ? pt.setPassword.saving : pt.setPassword.submit}
      </Button>
    </form>
  );
}
