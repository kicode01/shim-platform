"use client";

import React, { useEffect, useRef, useState } from "react";

export interface CryptoMeshLoaderProps {
  size?: number;
  theme?: "light" | "dark";
  variant?: "filled" | "bordered";
  className?: string;
  label?: string;
}

type Vec3 = [number, number, number];

// 10 vertices of an elongated pentagonal/geodesic polyhedron for a crisp cryptographic seal mesh
const BASE_NODES: Vec3[] = [
  [0, -1, 0],
  [0.86, -0.35, 0.36],
  [0.18, -0.35, 0.92],
  [-0.78, -0.35, 0.52],
  [-0.72, -0.35, -0.6],
  [0.46, -0.35, -0.82],
  [0.72, 0.42, -0.55],
  [0.76, 0.42, 0.5],
  [-0.25, 0.42, 0.88],
  [-0.86, 0.42, -0.28],
  [0, 1, 0],
];

const EDGES: [number, number][] = [
  [0, 1], [0, 2], [0, 3], [0, 4], [0, 5],
  [1, 2], [2, 3], [3, 4], [4, 5], [5, 1],
  [1, 6], [1, 7], [2, 7], [2, 8], [3, 8], [3, 9], [4, 9], [5, 6],
  [6, 7], [7, 8], [8, 9], [9, 6],
  [10, 6], [10, 7], [10, 8], [10, 9],
];

interface ProjectedNode {
  x: number;
  y: number;
  z: number;
  idx: number;
}

function projectNodes(angleY: number, angleX: number): ProjectedNode[] {
  const cosY = Math.cos(angleY);
  const sinY = Math.sin(angleY);
  const cosX = Math.cos(angleX);
  const sinX = Math.sin(angleX);

  return BASE_NODES.map(([nx, ny, nz], idx) => {
    const x1 = nx * cosY - nz * sinY;
    const z1 = nx * sinY + nz * cosY;
    const y2 = ny * cosX - z1 * sinX;
    const z2 = ny * sinX + z1 * cosX;
    const perspective = 2.9 / (2.9 - z2 * 0.55);
    return {
      x: 50 + x1 * 32 * perspective,
      y: 50 + y2 * 32 * perspective,
      z: z2,
      idx,
    };
  });
}

/**
 * Bespoke SHIM Cryptographic Node-Mesh Loader (inspired by UIPeak's Web Loader).
 * Projects a 3D geodesic node graph in Burnished Copper & Espresso with depth shading,
 * automatically pauses offscreen, and respects prefers-reduced-motion.
 */
export function CryptoMeshLoader({
  size = 44,
  theme = "light",
  variant = "filled",
  className = "",
  label,
}: CryptoMeshLoaderProps) {
  const containerRef = useRef<HTMLSpanElement>(null);
  const [angles, setAngles] = useState<{ y: number; x: number }>({ y: 0.4, x: 0.32 });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    let rafId: number | null = null;
    let visible = true;
    let last = performance.now();
    let y = 0.4;
    let x = 0.32;

    const el = containerRef.current;
    let observer: IntersectionObserver | null = null;
    if (el && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          visible = entries[0]?.isIntersecting ?? true;
        },
        { threshold: 0.05 }
      );
      observer.observe(el);
    }

    const tick = (now: number) => {
      const dt = Math.min(40, now - last) / 1000;
      last = now;
      if (visible) {
        y += dt * 0.85;
        x = 0.32 + Math.sin(y * 0.65) * 0.24;
        setAngles({ y, x });
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, []);

  const nodes = projectNodes(angles.y, angles.x);
  const sortedNodes = [...nodes].sort((a, b) => a.z - b.z);
  const isDark = theme === "dark";

  const edgeColor = isDark ? "rgba(248, 245, 241, 0.32)" : "rgba(28, 22, 19, 0.24)";
  const accentEdgeColor = isDark ? "rgba(201, 106, 59, 0.55)" : "rgba(181, 82, 40, 0.42)";

  return (
    <span
      ref={containerRef}
      role={label ? "status" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`inline-flex items-center justify-center shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        fill="none"
        className="overflow-visible"
      >
        {EDGES.map(([aIdx, bIdx], i) => {
          const a = nodes[aIdx];
          const b = nodes[bIdx];
          const avgZ = (a.z + b.z) * 0.5;
          const depthAlpha = Math.max(0.22, Math.min(1, 0.58 + avgZ * 0.38));
          const isCopperEdge = aIdx === 0 || bIdx === 0 || aIdx === 10 || bIdx === 10;
          return (
            <line
              key={i}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={isCopperEdge ? accentEdgeColor : edgeColor}
              strokeWidth={isCopperEdge ? 1.55 : 1.25}
              strokeOpacity={depthAlpha}
              strokeLinecap="round"
            />
          );
        })}

        {sortedNodes.map((node) => {
          const isPole = node.idx === 0 || node.idx === 10 || node.idx === 1 || node.idx === 7;
          const depthScale = 0.72 + (node.z + 1) * 0.24;
          const r = (isPole ? 3.5 : 2.6) * depthScale;
          const fill =
            variant === "bordered"
              ? isDark
                ? "#1C1613"
                : "#FFFFFF"
              : isPole
                ? isDark
                  ? "#D98254"
                  : "#B55228"
                : isDark
                  ? "#F4EFEA"
                  : "#1C1613";
          const stroke =
            isPole
              ? isDark
                ? "#E5986E"
                : "#96421F"
              : isDark
                ? "#FAF7F4"
                : "#1C1613";

          return (
            <circle
              key={node.idx}
              cx={node.x}
              cy={node.y}
              r={r}
              fill={fill}
              stroke={variant === "bordered" ? stroke : "none"}
              strokeWidth={variant === "bordered" ? 1.7 : 0}
              opacity={Math.max(0.42, Math.min(1, 0.68 + node.z * 0.32))}
            />
          );
        })}
      </svg>
    </span>
  );
}
