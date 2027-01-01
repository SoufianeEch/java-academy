import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type Tone = "ok" | "warn" | "bad" | "info" | "neutral";

const TONES: Record<Tone, string> = {
  ok: "bg-success-soft text-success",
  warn: "bg-warning-soft text-warning",
  bad: "bg-danger-soft text-destructive",
  info: "bg-info-soft text-primary dark:text-ring",
  neutral: "bg-muted text-muted-foreground",
};

/** Small status pill. Color always comes with a text label, never color alone. */
export function StatusBadge({ tone = "neutral", children, className }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return (
    <Badge variant="secondary" className={cn("border-transparent font-medium", TONES[tone], className)}>
      {children}
    </Badge>
  );
}
