import { AlertCircle, Inbox, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import "./states.css";

/** Skeleton lines while data loads. */
export function LoadingBlock({ rows = 3 }: { rows?: number }) {
  return (
    <div className="state-loading" aria-busy="true" aria-label="Chargement">
      {Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="state-loading__line" />)}
    </div>
  );
}

/** A request failed: say what, offer a retry. */
export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="state-message state-message--error">
      <AlertCircle className="state-message__icon" aria-hidden />
      <p className="state-message__text">{message}</p>
      {onRetry ? <Button variant="outline" size="sm" onClick={onRetry}><RefreshCw data-icon="inline-start" /> Réessayer</Button> : null}
    </div>
  );
}

/** Nothing to show yet: name the situation and what would fill it. */
export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="state-message">
      <Inbox className="state-message__icon" aria-hidden />
      <p className="state-message__title">{title}</p>
      {hint ? <p className="state-message__text">{hint}</p> : null}
    </div>
  );
}
