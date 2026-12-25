import Link from "next/link";
import type { ApiError } from "@/lib/api";

export function Loading({ label = "Loading..." }: { label?: string }) {
  return (
    <p role="status" className="panel text-muted">
      <span className="blink" aria-hidden="true">
        ▮{" "}
      </span>
      {label}
    </p>
  );
}

interface ErrorPanelProps {
  error: ApiError;
  onRetry?: () => void;
  title?: string;
}

export function ErrorPanel({ error, onRetry, title = "Something went wrong" }: ErrorPanelProps) {
  return (
    <div role="alert" className="panel space-y-3">
      <h2>{title}</h2>
      <p>{error.detail}</p>
      <div className="flex flex-wrap gap-3">
        {onRetry ? (
          <button type="button" className="btn" onClick={onRetry}>
            Try again
          </button>
        ) : null}
        <Link href="/worlds" className="btn btn-secondary">
          Back to the map
        </Link>
      </div>
    </div>
  );
}
