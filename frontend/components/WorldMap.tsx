"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import type { World, WorldConcept } from "@/lib/types";

const STARS: Record<WorldConcept["difficulty"], number> = { beginner: 1, intermediate: 2, advanced: 3 };

/** Map zoom levels; the CSS variable --s scales node, label and row sizes together. */
export const ZOOMS = [1, 1.25, 1.5] as const;
export const ZOOM_KEY = "arcade-map-zoom";
export const COLLAPSED_KEY = "arcade-map-collapsed";

function readZoom(): number {
  try {
    const stored = Number(window.localStorage.getItem(ZOOM_KEY));
    return (ZOOMS as readonly number[]).includes(stored) ? stored : ZOOMS[0];
  } catch {
    return ZOOMS[0];
  }
}

function readCollapsed(): string[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(COLLAPSED_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

function store(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Private mode or blocked storage: the map still works, it just forgets.
  }
}

/** Horizontal position (percent) of the i-th node: a gentle S-curve down the page. */
export function nodeX(index: number): number {
  return Math.round((50 + 30 * Math.sin(index * 1.1 + 0.3)) * 10) / 10;
}

type Row =
  | { kind: "concept"; concept: WorldConcept }
  | { kind: "boss"; unlocked: boolean; worldId: string };

const pixel = { width: 26, height: 26, viewBox: "0 0 9 9", fill: "currentColor", "aria-hidden": true, focusable: false, shapeRendering: "crispEdges" } as const;

const LockIcon = (
  <svg {...pixel}>
    <path d="M3 1h3v1H3zM2 2h1v2H2zM6 2h1v2H6zM1 4h7v4H1zM4 5h1v2H4z" fillRule="evenodd" />
  </svg>
);
const CrownIcon = (
  <svg {...pixel}>
    <path d="M1 2h1v1H1zM4 1h1v1H4zM7 2h1v1H7zM1 3h2v1H1zM3 3h3v1H3zM6 3h2v1H6zM1 4h7v3H1zM1 7h7v1H1z" />
  </svg>
);

function Stars({ difficulty }: { difficulty: WorldConcept["difficulty"] }) {
  const count = STARS[difficulty];
  return (
    <span aria-hidden="true" className="level-stars">
      {"★".repeat(count)}
      <span className="level-stars-off">{"★".repeat(3 - count)}</span>
    </span>
  );
}

function Connector({ from, to, reached }: { from: number; to: number; reached: boolean }) {
  return (
    <svg
      className="level-link"
      data-reached={reached ? "true" : "false"}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <path d={`M ${from} 0 C ${from} 55, ${to} 45, ${to} 100`} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function ConceptNode({
  worldId,
  concept,
  current,
  side,
}: {
  worldId: string;
  concept: WorldConcept;
  current: boolean;
  side: "left" | "right";
}) {
  const descId = `${worldId}-${concept.id}-desc`;
  const label = (
    <span className="level-label" data-side={side}>
      <span className="level-title">{concept.title}</span>
      <Stars difficulty={concept.difficulty} />
    </span>
  );

  if (concept.state === "locked") {
    return (
      <div className="level-node-wrap" data-state="locked">
        <span className="level-node" aria-hidden="true">
          {LockIcon}
        </span>
        {label}
        <span className="sr-only"> (locked: finish earlier concepts first)</span>
      </div>
    );
  }

  const completed = concept.state === "completed";
  return (
    <>
      <Link
        href={`/concepts/${encodeURIComponent(concept.id)}`}
        className="level-node-wrap"
        data-state={concept.state}
        data-current={current ? "true" : undefined}
        aria-describedby={descId}
        aria-current={current ? "step" : undefined}
      >
        {current ? (
          <span className="level-start" aria-hidden="true">
            START
          </span>
        ) : null}
        <span className="level-node" aria-hidden="true">
          {completed ? "✔" : "▶"}
        </span>
        {label}
      </Link>
      {/* Outside the link so it describes the level without changing the link's name. */}
      <span id={descId} className="sr-only">
        {completed ? "completed" : "available"}, {concept.difficulty}
      </span>
    </>
  );
}

function BossNode({ unlocked, worldId, side }: { unlocked: boolean; worldId: string; side: "left" | "right" }) {
  const label = (
    <span className="level-label" data-side={side}>
      <span className="level-title">{unlocked ? "Fight the boss" : "Boss locked"}</span>
      {unlocked ? null : <span className="level-hint">Complete every level to unlock</span>}
    </span>
  );
  if (unlocked) {
    return (
      <Link href={`/worlds/${encodeURIComponent(worldId)}/boss`} className="level-node-wrap" data-state="boss">
        <span className="level-node level-node-boss" aria-hidden="true">
          {CrownIcon}
        </span>
        {label}
      </Link>
    );
  }
  return (
    <button type="button" className="level-node-wrap" data-state="boss-locked" disabled>
      <span className="level-node level-node-boss" aria-hidden="true">
        {LockIcon}
      </span>
      {label}
    </button>
  );
}

function LevelPath({ world, id, collapsed }: { world: World; id: string; collapsed: boolean }) {
  const rows: Row[] = [
    ...world.concepts.map((concept) => ({ kind: "concept" as const, concept })),
    { kind: "boss" as const, unlocked: world.boss_unlocked, worldId: world.id },
  ];
  const currentId = world.concepts.find((c) => c.state === "available")?.id;

  return (
    <ol id={id} className="level-path" hidden={collapsed}>
      {rows.map((row, index) => {
        const x = nodeX(index);
        const side = x < 50 ? "right" : "left";
        const reached =
          row.kind === "concept" ? row.concept.state !== "locked" : row.unlocked;
        return (
          <li key={row.kind === "concept" ? row.concept.id : "boss"} className="level-row">
            {index > 0 ? <Connector from={nodeX(index - 1)} to={x} reached={reached} /> : null}
            <div className="level-pos" style={{ left: `${x}%` }}>
              {row.kind === "concept" ? (
                <ConceptNode
                  worldId={world.id}
                  concept={row.concept}
                  current={row.concept.id === currentId}
                  side={side}
                />
              ) : (
                <BossNode unlocked={row.unlocked} worldId={row.worldId} side={side} />
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function WorldBanner({
  world,
  live,
  collapsed,
  pathId,
  onToggle,
}: {
  world: World;
  live: boolean;
  collapsed: boolean;
  pathId: string;
  onToggle: () => void;
}) {
  const headingId = `world-${world.id}`;
  const percent = world.authored_concepts
    ? Math.round((world.completed_concepts / world.authored_concepts) * 100)
    : 0;
  return (
    <>
      <div className="world-bar">
        <div className="world-bar-title">
          <p className="world-banner-kicker" aria-hidden="true">
            WORLD {world.order}
          </p>
          <h2 id={headingId}>{world.title}</h2>
        </div>
        {live ? (
          <button
            type="button"
            className="world-toggle"
            aria-expanded={!collapsed}
            aria-controls={pathId}
            onClick={onToggle}
          >
            <span aria-hidden="true">{collapsed ? "▸ " : "▾ "}</span>
            {collapsed ? "Expand" : "Collapse"}{" "}
            <span className="sr-only">{world.title} levels</span>
          </button>
        ) : null}
      </div>
      <div className="world-info">
        <p className={live ? "world-status world-status-live" : "world-status"}>
          <span aria-hidden="true">{live ? "● " : "🔒 "}</span>
          {live ? "LIVE" : "LOCKED – coming soon"}
        </p>
        {live ? (
          <>
            <div
              className="world-progress"
              role="progressbar"
              aria-label={`${world.title} progress`}
              aria-valuemin={0}
              aria-valuemax={world.authored_concepts}
              aria-valuenow={world.completed_concepts}
            >
              <span style={{ width: `${percent}%` }} />
            </div>
            <p className="text-sm text-muted">
              {world.completed_concepts} of {world.authored_concepts} available concepts completed (
              {world.total_concepts} planned in total)
            </p>
          </>
        ) : (
          <p className="text-sm text-muted">
            {world.total_concepts} concepts planned. This world unlocks in a future release.
          </p>
        )}
      </div>
    </>
  );
}

export function WorldMap({ worlds }: { worlds: World[] }) {
  const sorted = [...worlds].sort((a, b) => a.order - b.order);
  const liveIds = sorted.filter((w) => w.status === "live").map((w) => w.id);
  const container = useRef<HTMLDivElement>(null);
  const hasProgress = worlds.some((w) => w.completed_concepts > 0);
  const [scale, setScale] = useState<number>(() => (typeof window === "undefined" ? ZOOMS[0] : readZoom()));
  const [collapsed, setCollapsed] = useState<string[]>(() =>
    typeof window === "undefined" ? [] : readCollapsed(),
  );

  const zoomIndex = (ZOOMS as readonly number[]).indexOf(scale);
  const changeZoom = (step: number) => {
    const next = ZOOMS[Math.min(ZOOMS.length - 1, Math.max(0, zoomIndex + step))];
    setScale(next);
    store(ZOOM_KEY, String(next));
  };

  const updateCollapsed = useCallback((next: string[]) => {
    setCollapsed(next);
    store(COLLAPSED_KEY, JSON.stringify(next));
  }, []);

  const toggleWorld = (id: string) =>
    updateCollapsed(collapsed.includes(id) ? collapsed.filter((c) => c !== id) : [...collapsed, id]);

  const allCollapsed = liveIds.length > 0 && liveIds.every((id) => collapsed.includes(id));
  const noneCollapsed = liveIds.every((id) => !collapsed.includes(id));

  // Returning players land on their next level instead of the top of the map.
  useEffect(() => {
    if (!hasProgress) return;
    const target = container.current?.querySelector('[data-current="true"]');
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    target?.scrollIntoView?.({ block: "center", behavior: reduce ? "auto" : "smooth" });
  }, [hasProgress]);

  return (
    <div
      ref={container}
      className="world-map space-y-8"
      style={{ "--s": scale } as CSSProperties}
      data-zoom={scale}
    >
      <div className="map-controls" role="group" aria-label="Map controls">
        {liveIds.length > 0 ? (
          <>
            <button
              type="button"
              className="btn btn-secondary btn-small"
              disabled={allCollapsed}
              onClick={() => updateCollapsed(Array.from(new Set([...collapsed, ...liveIds])))}
            >
              Collapse all
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-small"
              disabled={noneCollapsed}
              onClick={() => updateCollapsed(collapsed.filter((id) => !liveIds.includes(id)))}
            >
              Expand all
            </button>
          </>
        ) : null}
        <span className="map-zoom" role="group" aria-label="Map size">
          <button
            type="button"
            className="btn btn-secondary btn-small"
            aria-label="Shrink map"
            disabled={zoomIndex <= 0}
            onClick={() => changeZoom(-1)}
          >
            −
          </button>
          <output aria-live="polite">{Math.round(scale * 100)}%</output>
          <button
            type="button"
            className="btn btn-secondary btn-small"
            aria-label="Enlarge map"
            disabled={zoomIndex >= ZOOMS.length - 1}
            onClick={() => changeZoom(1)}
          >
            +
          </button>
        </span>
      </div>
      {sorted.map((world) => {
        const live = world.status === "live";
        const isCollapsed = live && collapsed.includes(world.id);
        const pathId = `path-${world.id}`;
        return (
          <section
            key={world.id}
            aria-labelledby={`world-${world.id}`}
            data-testid={`world-${world.id}`}
            data-status={world.status}
            data-collapsed={isCollapsed ? "true" : "false"}
            className={live ? "world-section" : "world-section world-section-locked"}
          >
            <WorldBanner
              world={world}
              live={live}
              collapsed={isCollapsed}
              pathId={pathId}
              onToggle={() => toggleWorld(world.id)}
            />
            {live ? (
              <LevelPath world={world} id={pathId} collapsed={isCollapsed} />
            ) : (
              <details className="world-preview">
                <summary>Preview the {world.total_concepts} planned concepts</summary>
                <ul className="columns-1 gap-6 text-sm text-muted sm:columns-2">
                  {world.concept_names.map((name) => (
                    <li key={name} className="break-inside-avoid">
                      {name}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </section>
        );
      })}
    </div>
  );
}
