import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** Rounded surface for sections (aligned with design brief: rounded-2xl, border, subtle shadow). */
export function SurfaceCard({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-border/80 bg-card p-4 shadow-sm md:p-6",
        className,
      )}
      {...props}
    />
  );
}
