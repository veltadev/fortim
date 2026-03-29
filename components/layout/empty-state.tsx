import { cn } from "@/lib/utils";

export function EmptyState({
  title,
  className,
}: {
  title: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex min-h-[200px] flex-col items-center justify-center rounded-2xl border border-dashed border-border/80 bg-muted/30 px-6 py-12 text-center",
        className,
      )}
    >
      <p className="max-w-sm text-sm text-muted-foreground">{title}</p>
    </div>
  );
}
