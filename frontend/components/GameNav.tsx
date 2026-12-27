"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

type Item = {
  href: string;
  label: string;
  icon: ReactNode;
  isActive: (path: string) => boolean;
};

const px = { width: 18, height: 18, viewBox: "0 0 9 9", fill: "currentColor", "aria-hidden": true, focusable: false } as const;

// 9x9 pixel-art icons, drawn as rectangles so they stay crisp at any size.
const MapIcon = (
  <svg {...px} shapeRendering="crispEdges">
    <path d="M1 1h7v1H1zM1 4h7v1H1zM1 7h7v1H1zM1 1h1v7H1zM4 1h1v7H4zM7 1h1v7H7z" />
  </svg>
);
const ProfileIcon = (
  <svg {...px} shapeRendering="crispEdges">
    <path d="M3 1h3v3H3zM1 5h7v1H1zM1 6h2v2H1zM6 6h2v2H6zM3 6h3v1H3z" />
  </svg>
);
const HomeIcon = (
  <svg {...px} shapeRendering="crispEdges">
    <path d="M4 0h1v1H4zM3 1h3v1H3zM2 2h5v1H2zM1 3h7v1H1zM2 4h5v4H2zM4 5h1v3H4z" />
  </svg>
);

export const NAV_ITEMS: Item[] = [
  {
    href: "/worlds",
    label: "World map",
    icon: MapIcon,
    isActive: (p) => /^\/(worlds|concepts|labs|placement)(\/|$)/.test(p),
  },
  { href: "/profile", label: "Profile", icon: ProfileIcon, isActive: (p) => p.startsWith("/profile") },
  { href: "/", label: "Title screen", icon: HomeIcon, isActive: (p) => p === "/" },
];

export function GameNav() {
  const pathname = usePathname() ?? "";
  return (
    <nav aria-label="Game" className="game-nav">
      {NAV_ITEMS.map((item) => {
        const active = item.isActive(pathname);
        return (
          <Link
            key={item.href}
            href={item.href}
            className="nav-tab"
            data-active={active ? "true" : "false"}
            aria-current={active ? "page" : undefined}
          >
            {item.icon}
            <span>{item.label}</span>
            {active && (
              <span aria-hidden="true" className="nav-tab-marker">
                ◀
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
