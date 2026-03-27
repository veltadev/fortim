import Link from "next/link";
import { PageContainer } from "@/components/layout/page-container";
import { buttonVariants } from "@/lib/ui/button-variants";

export default function HomePage() {
  return (
    <PageContainer>
      <section className="rounded-2xl border bg-white p-8 shadow-sm">
        <h1 className="text-3xl font-semibold">Welcome to Fortim</h1>
        <p className="mt-4 max-w-2xl text-muted-foreground">
          Fortim helps family members coordinate stays at the shared vacation home with one
          clear calendar, simple booking, and admin controls for blackout dates and rules.
        </p>
        <div className="mt-6">
          <Link href="/login" className={buttonVariants()}>
            Sign in
          </Link>
        </div>
      </section>
    </PageContainer>
  );
}
