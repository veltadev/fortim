import { SetPasswordForm } from "@/components/auth/set-password-form";
import { PageContainer } from "@/components/layout/page-container";
import { SurfaceCard } from "@/components/layout/surface-card";
import { pt } from "@/lib/i18n/pt";

export default function SetPasswordPage() {
  return (
    <PageContainer>
      <SurfaceCard className="mx-auto max-w-md">
        <h1 className="text-2xl font-semibold tracking-tight">{pt.setPassword.pageTitle}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{pt.setPassword.pageSubtitle}</p>
        <SetPasswordForm />
      </SurfaceCard>
    </PageContainer>
  );
}
