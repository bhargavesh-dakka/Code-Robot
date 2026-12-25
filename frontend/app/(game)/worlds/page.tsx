"use client";

import { getWorlds } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { ErrorPanel, Loading } from "@/components/StatusPanels";
import { WorldMap } from "@/components/WorldMap";

export default function WorldsPage() {
  const { data, error, loading, reload } = useApi(getWorlds, "worlds");

  return (
    <div className="space-y-5">
      <h1>World map</h1>
      {error ? (
        <ErrorPanel error={error} onRetry={reload} title="Could not load the map" />
      ) : !data || loading ? (
        <Loading label="Loading worlds..." />
      ) : (
        <WorldMap worlds={data} />
      )}
    </div>
  );
}
