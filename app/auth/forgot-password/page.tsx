import Link from "next/link";
import { requestPasswordResetAction } from "@/lib/auth/actions";
import { PageContainer } from "@/components/layout/page-container";
import { SurfaceCard } from "@/components/layout/surface-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { pt } from "@/lib/i18n/pt";

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ sent?: string; error?: string }>;
}) {
  const params = await searchParams;

  return (
    <PageContainer>
      <SurfaceCard className="mx-auto max-w-md">
        <h1 className="text-2xl font-semibold tracking-tight">{pt.forgotPassword.title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{pt.forgotPassword.subtitle}</p>

        {params.sent ? (
          <p className="mt-4 rounded-lg border border-emerald-200/80 bg-emerald-50/80 p-3 text-sm text-emerald-900">
            {pt.forgotPassword.success}
          </p>
        ) : null}

        {params.error ? <p className="mt-4 text-xs text-destructive">{params.error}</p> : null}

        {!params.sent ? (
          <form action={requestPasswordResetAction} className="mt-6 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">{pt.login.email}</Label>
              <Input id="email" name="email" type="email" required autoComplete="email" />
            </div>
            <Button type="submit" className="w-full">
              {pt.forgotPassword.submit}
            </Button>
          </form>
        ) : null}

        <p className="mt-6 text-center text-sm text-muted-foreground">
          <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">
            {pt.forgotPassword.backToLogin}
          </Link>
        </p>
      </SurfaceCard>
    </PageContainer>
  );
}
