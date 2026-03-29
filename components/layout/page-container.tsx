import { PropsWithChildren } from "react";
import { cn } from "@/lib/utils";

export function PageContainer({
  children,
  className,
}: PropsWithChildren<{ className?: string }>) {
  return (
    <div
      className={cn(
        "mx-auto w-full max-w-6xl px-4 py-8 md:px-6 md:py-10",
        className,
      )}
    >
      <div className="space-y-8">{children}</div>
    </div>
  );
}
