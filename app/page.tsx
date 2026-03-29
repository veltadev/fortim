import Link from "next/link";
import { PageContainer } from "@/components/layout/page-container";
import { SurfaceCard } from "@/components/layout/surface-card";
import { buttonVariants } from "@/lib/ui/button-variants";
import { pt } from "@/lib/i18n/pt";

export default function HomePage() {
  return (
    <PageContainer>
      <SurfaceCard className="max-w-2xl">
        <h1 className="text-2xl font-semibold tracking-tight">{pt.home.title}</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{pt.home.subtitle}</p>
        <div className="mt-8">
          <Link href="/login" className={buttonVariants()}>
            {pt.home.signIn}
          </Link>
        </div>
      </SurfaceCard>
    </PageContainer>
  );
}
