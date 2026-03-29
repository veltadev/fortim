import { pt } from "@/lib/i18n/pt";

export default function Loading() {
  return (
    <div className="flex min-h-[45vh] items-center justify-center px-4">
      <p className="text-sm text-muted-foreground">{pt.common.loading}</p>
    </div>
  );
}
