"use client";

import { useState } from "react";
import type { IntradayPoint } from "@/types/treasury";

export function IntradayPositionChart({ data }: { data: IntradayPoint[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const width = 720;
  const height = 250;
  const pad = { top: 18, right: 20, bottom: 32, left: 48 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const allValues = data.flatMap((d) =>
    [d.expected, d.actual, d.forecast, d.bandLow, d.bandHigh].filter(
      (v): v is number => typeof v === "number" && Number.isFinite(v),
    ),
  );
  if (data.length === 0 || allValues.length === 0) {
    return (
      <div className="flex h-60 items-center justify-center rounded-lg border border-dashed border-sky-200 bg-sky-50/40 text-xs text-slate-500">
        Loading intraday liquidity curve…
      </div>
    );
  }
  const minVal = Math.floor(Math.min(...allValues) - 1);
  const maxVal = Math.ceil(Math.max(...allValues) + 1);

  const xFor = (i: number) =>
    pad.left + (i / Math.max(data.length - 1, 1)) * innerW;
  const yFor = (v: number) =>
    pad.top + ((maxVal - v) / Math.max(maxVal - minVal, 1)) * innerH;

  const buildPath = (pts: Array<{ x: number; y: number }>) =>
    pts.map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");

  const expectedPts = data.map((d, i) => ({ x: xFor(i), y: yFor(d.expected) }));
  const actualPts = data
    .map((d, i) => (d.actual !== null ? { x: xFor(i), y: yFor(d.actual) } : null))
    .filter((p): p is { x: number; y: number } => p !== null);
  const forecastPts = data
    .map((d, i) => (d.forecast !== null ? { x: xFor(i), y: yFor(d.forecast) } : null))
    .filter((p): p is { x: number; y: number } => p !== null);

  const bandPts = data
    .map((d, i) =>
      d.bandHigh !== null && d.bandLow !== null
        ? { x: xFor(i), yHigh: yFor(d.bandHigh), yLow: yFor(d.bandLow) }
        : null,
    )
    .filter((p): p is { x: number; yHigh: number; yLow: number } => p !== null);

  const bandPolygon =
    bandPts.length > 1
      ? [
          ...bandPts.map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.yHigh.toFixed(1)}`),
          ...[...bandPts].reverse().map((p) => `L ${p.x.toFixed(1)} ${p.yLow.toFixed(1)}`),
          "Z",
        ].join(" ")
      : "";

  const actualArea =
    actualPts.length > 1
      ? `${buildPath(actualPts)} L ${actualPts[actualPts.length - 1]!.x.toFixed(1)} ${(pad.top + innerH).toFixed(1)} L ${actualPts[0]!.x.toFixed(1)} ${(pad.top + innerH).toFixed(1)} Z`
      : "";

  const ticks = [minVal, (minVal + maxVal) / 2, maxVal];
  const hovered = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div className="relative">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 bg-slate-400" />
            Expected (INR M)
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
            <span className="h-0.5 w-4 bg-sky-500" />
            Actual Position
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 border-t-2 border-dashed border-pink-500" />
            Forecast &amp; Confidence Band
          </span>
        </div>
        {hovered && (
          <div className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[11px] tabular-nums text-slate-700">
            {hovered.time} UTC • Exp {hovered.expected.toFixed(2)}M
            {hovered.actual !== null ? ` • Act ${hovered.actual.toFixed(2)}M` : ""}
            {hovered.forecast !== null ? ` • Fcst ${hovered.forecast.toFixed(2)}M` : ""}
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-60 w-full overflow-visible"
        role="img"
        aria-label="Intraday cash position expected versus actual and forecast"
      >
        <defs>
          <linearGradient id="actualFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#f472b6" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {ticks.map((tick) => {
          const y = yFor(tick);
          return (
            <g key={tick}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={y}
                y2={y}
                stroke="#E2E8F0"
                strokeDasharray="3 3"
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 font-mono text-[10px]"
              >
                {tick.toFixed(0)}M
              </text>
            </g>
          );
        })}

        {bandPolygon && <path d={bandPolygon} fill="#38bdf8" fillOpacity="0.12" />}
        {actualArea && <path d={actualArea} fill="url(#actualFill)" />}

        <path
          d={buildPath(expectedPts)}
          fill="none"
          stroke="#94A3B8"
          strokeWidth="1.75"
        />
        {actualPts.length > 0 && (
          <path
            d={buildPath(actualPts)}
            fill="none"
            stroke="#0ea5e9"
            strokeWidth="2.5"
          />
        )}
        {forecastPts.length > 0 && (
          <path
            d={buildPath(forecastPts)}
            fill="none"
            stroke="#ec4899"
            strokeWidth="2"
            strokeDasharray="5 4"
          />
        )}

        {data.map((d, i) => {
          const x = xFor(i);
          return (
            <g key={d.time}>
              <text
                x={x}
                y={height - 8}
                textAnchor="middle"
                className="fill-slate-400 font-mono text-[10px]"
              >
                {d.time}
              </text>
              <rect
                x={x - 24}
                y={pad.top}
                width={48}
                height={innerH}
                fill="transparent"
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
              {hoveredIdx === i && (
                <line
                  x1={x}
                  x2={x}
                  y1={pad.top}
                  y2={pad.top + innerH}
                  stroke="#CBD5E1"
                  strokeWidth="1"
                />
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
