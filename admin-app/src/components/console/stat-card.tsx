import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/** A number, its label and (optionally) what it compares to. No decoration. */
export function StatCard({ label, value, hint, tone, icon: Icon, className }: {
  icon?: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  tone?: "ok" | "warn" | "bad";
  className?: string;
}) {
  return (
    <Card size="sm" className={className}>
      <CardContent className="space-y-0.5">
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground"><span>{label}</span>{Icon ? <Icon className="size-3.5 shrink-0" aria-hidden /> : null}</div>
        <div className={cn("tabular font-heading text-2xl tracking-tight", tone === "bad" && "text-destructive", tone === "warn" && "text-warning", tone === "ok" && "text-success")}>
          {value}
        </div>
        {hint ? <div className="text-xs text-muted-foreground">{hint}</div> : null}
      </CardContent>
    </Card>
  );
}
