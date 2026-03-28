import Link from "next/link";
import { submitAccessRequestAction } from "@/lib/access-request/actions";
import { PageContainer } from "@/components/layout/page-container";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default async function RequestAccessPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string; duplicate?: string; error?: string }>;
}) {
  const params = await searchParams;

  return (
    <PageContainer>
      <div className="mx-auto max-w-md rounded-xl border bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-semibold">Request access</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Request an invitation to the family booking app. An admin will review and email you a link if approved.
        </p>

        {params.success ? (
          <p className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
            Thanks — your request was submitted. Watch your inbox for an invite after an admin approves it.
          </p>
        ) : null}

        {params.duplicate ? (
          <p className="mt-4 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            This email already has a request on file. If you were approved, check your email for the invite or try signing
            in.
          </p>
        ) : null}

        {params.error ? <p className="mt-4 text-sm text-rose-600">{params.error}</p> : null}

        {!params.success ? (
          <form action={submitAccessRequestAction} className="mt-6 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="fullName">Full name</Label>
              <Input id="fullName" name="fullName" autoComplete="name" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" autoComplete="email" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="message">Message (optional)</Label>
              <Textarea id="message" name="message" rows={4} placeholder="Anything admins should know" />
            </div>
            <Button type="submit" className="w-full">
              Submit request
            </Button>
          </form>
        ) : null}

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </PageContainer>
  );
}
