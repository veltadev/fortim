import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { PageContainer } from "@/components/layout/page-container";
import { SurfaceCard } from "@/components/layout/surface-card";
import { pt } from "@/lib/i18n/pt";

export default function ResetPasswordPage() {
  return (
    <PageContainer>
      <SurfaceCard className="mx-auto max-w-md">
        <h1 className="text-2xl font-semibold tracking-tight">{pt.resetPassword.pageTitle}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{pt.resetPassword.pageSubtitle}</p>
        <ResetPasswordForm />
      </SurfaceCard>
    </PageContainer>
  );
}
