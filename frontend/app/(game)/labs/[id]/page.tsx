"use client";

import { useParams } from "next/navigation";
import { getLab } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { LabView } from "@/components/LabView";
import { ErrorPanel, Loading } from "@/components/StatusPanels";

export default function LabPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { data, error, loading, reload } = useApi(() => getLab(id), `lab:${id}`);

  if (error) {
    return (
      <ErrorPanel
        error={error}
        title={error.status === 404 ? "Lab not found" : "Could not load this lab"}
        onRetry={error.status === 0 ? reload : undefined}
      />
    );
  }
  if (!data || loading) return <Loading label="Booting the lab..." />;
  return <LabView key={data.id} lab={data} />;
}
