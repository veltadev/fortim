import Link from "next/link";
import { submitAccessRequestAction } from "@/lib/access-request/actions";
import { PageContainer } from "@/components/layout/page-container";
import { SurfaceCard } from "@/components/layout/surface-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { pt } from "@/lib/i18n/pt";

export default async function RequestAccessPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string; duplicate?: string; error?: string }>;
}) {
  const params = await searchParams;

  return (
    <PageContainer>
      <SurfaceCard className="mx-auto max-w-md">
        <h1 className="text-2xl font-semibold tracking-tight">{pt.requestAccessPage.title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{pt.requestAccessPage.subtitle}</p>

        {params.success ? (
          <p className="mt-4 rounded-lg border border-emerald-200/80 bg-emerald-50/80 p-3 text-sm text-emerald-900">
            {pt.requestAccessPage.success}
          </p>
        ) : null}

        {params.duplicate ? (
          <p className="mt-4 rounded-lg border border-amber-200/80 bg-amber-50/80 p-3 text-sm text-amber-900">
            {pt.requestAccessPage.duplicate}
          </p>
        ) : null}

        {params.error ? <p className="mt-4 text-xs text-destructive">{params.error}</p> : null}

        {!params.success ? (
          <form action={submitAccessRequestAction} className="mt-6 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="fullName">{pt.requestAccessPage.fullName}</Label>
              <Input id="fullName" name="fullName" autoComplete="name" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">{pt.requestAccessPage.email}</Label>
              <Input id="email" name="email" type="email" autoComplete="email" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="message">{pt.requestAccessPage.messageOptional}</Label>
              <Textarea id="message" name="message" rows={4} placeholder={pt.requestAccessPage.messagePlaceholder} />
            </div>
            <Button type="submit" className="w-full">
              {pt.requestAccessPage.submit}
            </Button>
          </form>
        ) : null}

        <p className="mt-6 text-center text-sm text-muted-foreground">
          {pt.requestAccessPage.alreadyHaveAccount}{" "}
          <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">
            {pt.requestAccessPage.signIn}
          </Link>
        </p>
      </SurfaceCard>
    </PageContainer>
  );
}
