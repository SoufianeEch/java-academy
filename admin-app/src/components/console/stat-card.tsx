import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/** A number, its label and (optionally) what it compares to. No decoration. */
export function StatCard({ label, value, hint, tone, className }: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  tone?: "ok" | "warn" | "bad";
  className?: string;
}) {
  return (
    <Card size="sm" className={className}>
      <CardContent className="space-y-0.5">
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className={cn("tabular font-heading text-2xl tracking-tight", tone === "bad" && "text-destructive", tone === "warn" && "text-warning", tone === "ok" && "text-success")}>
          {value}
        </div>
        {hint ? <div className="text-xs text-muted-foreground">{hint}</div> : null}
      </CardContent>
    </Card>
  );
}
