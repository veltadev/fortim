import Link from "next/link";
import { signInWithEmailPassword } from "@/lib/auth/actions";
import { PageContainer } from "@/components/layout/page-container";
import { SurfaceCard } from "@/components/layout/surface-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { pt } from "@/lib/i18n/pt";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string }>;
}) {
  const params = await searchParams;

  return (
    <PageContainer>
      <SurfaceCard className="mx-auto max-w-md">
        <h1 className="text-2xl font-semibold tracking-tight">{pt.login.title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{pt.login.subtitle}</p>
        {params.message ? (
          <p className="mt-4 text-sm text-emerald-700">{params.message}</p>
        ) : null}
        {params.error ? <p className="mt-4 text-xs text-destructive">{params.error}</p> : null}

        <form action={signInWithEmailPassword} className="mt-6 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">{pt.login.email}</Label>
            <Input id="email" name="email" type="email" required autoComplete="email" />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="password">{pt.login.password}</Label>
              <Link
                href="/auth/forgot-password"
                className="text-xs font-medium text-primary underline-offset-4 hover:underline"
              >
                {pt.login.forgotPassword}
              </Link>
            </div>
            <Input id="password" name="password" type="password" required autoComplete="current-password" />
          </div>
          <Button type="submit" className="w-full">
            {pt.login.submit}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          {pt.login.needAccount}{" "}
          <Link href="/request-access" className="font-medium text-primary underline-offset-4 hover:underline">
            {pt.login.requestAccess}
          </Link>
        </p>
      </SurfaceCard>
    </PageContainer>
  );
}
