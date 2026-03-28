import { SetPasswordForm } from "@/components/auth/set-password-form";
import { PageContainer } from "@/components/layout/page-container";

export default function SetPasswordPage() {
  return (
    <PageContainer>
      <div className="mx-auto max-w-md rounded-xl border bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-semibold">Set your password</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Choose a password for your account. You will use it to sign in from now on.
        </p>
        <SetPasswordForm />
      </div>
    </PageContainer>
  );
}
