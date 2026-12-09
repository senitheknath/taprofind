import { useState, type ReactNode } from "react";

export interface BarChartDatum {
  label: string;
  primary: number;
  secondary?: number;
  tooltipTitle?: string;
}

interface RoundedBarChartProps {
  data: readonly BarChartDatum[];
  primaryLabel: string;
  secondaryLabel?: string;
  height?: number;
  ariaLabel?: string;
}

/**
 * Reference-style Rounded Bar Chart (pure SVG, zero heavy chart deps):
 * Pill-capped stacked/grouped bars, thin subtle horizontal gridlines,
 * brand-600/brand-400 primary series, soft mint secondary series, white hover tooltip.
 */
export function RoundedBarChart({
  data,
  primaryLabel,
  secondaryLabel,
  height = 220,
  ariaLabel = "Bar chart",
}: RoundedBarChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const totals = data.map((d) => d.primary + (d.secondary ?? 0));
  const rawMax = Math.max(1, ...totals);
  const niceStep =
    rawMax <= 4 ? 1 : rawMax <= 12 ? 3 : Math.ceil(rawMax / 4 / 5) * 5;
  const maxVal = niceStep * 4;
  const gridTicks = [0, 1, 2, 3, 4].map((i) => i * niceStep);

  const viewWidth = 640;
  const padLeft = 36;
  const padRight = 14;
  const padTop = 14;
  const padBottom = 28;
  const plotW = viewWidth - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const stepX = data.length > 0 ? plotW / data.length : plotW;
  const barW = Math.min(18, Math.max(8, stepX * 0.42));

  const hovered = hoveredIndex !== null ? data[hoveredIndex] : null;

  return (
    <div className="relative w-full">
      <svg
        role="img"
        aria-label={ariaLabel}
        viewBox={`0 0 ${viewWidth} ${height}`}
        className="h-auto w-full overflow-visible"
      >
        {/* Subtle horizontal gridlines & Y-axis labels */}
        {gridTicks.map((tick) => {
          const y = padTop + plotH - (tick / maxVal) * plotH;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                x2={viewWidth - padRight}
                y1={y}
                y2={y}
                stroke="var(--chart-grid)"
                strokeWidth={1}
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                fill="var(--text-muted)"
                fontSize={11}
              >
                {tick}
              </text>
            </g>
          );
        })}

        {/* Rounded pill bars */}
        {data.map((d, idx) => {
          const cx = padLeft + stepX * idx + stepX / 2;
          const x = cx - barW / 2;
          const pH = (d.primary / maxVal) * plotH;
          const sVal = d.secondary ?? 0;
          const sH = (sVal / maxVal) * plotH;
          const pY = padTop + plotH - pH;
          const gap = d.primary > 0 && sVal > 0 ? 3 : 0;
          const sY = pY - sH - gap;
          const isHovered = hoveredIndex === idx;

          return (
            <g
              key={`${d.label}-${idx}`}
              onMouseEnter={() => setHoveredIndex(idx)}
              onMouseLeave={() => setHoveredIndex(null)}
              className="cursor-pointer"
            >
              {/* Invisible generous hit column (no background block flash on hover) */}
              <rect
                x={padLeft + stepX * idx}
                y={padTop}
                width={stepX}
                height={plotH}
                fill="transparent"
              />

              {/* Primary series (Taprofind brand blue) */}
              {d.primary > 0 && (
                <rect
                  x={x}
                  y={pY}
                  width={barW}
                  height={Math.max(4, pH)}
                  rx={barW / 2}
                  fill={
                    isHovered
                      ? "var(--chart-primary)"
                      : "var(--chart-primary-soft)"
                  }
                  className="transition-all duration-150"
                />
              )}

              {/* Secondary series (soft mint) */}
              {sVal > 0 && (
                <rect
                  x={x}
                  y={Math.max(padTop, sY)}
                  width={barW}
                  height={Math.max(4, sH)}
                  rx={barW / 2}
                  fill="var(--chart-secondary)"
                  opacity={isHovered ? 1 : 0.88}
                  className="transition-all duration-150"
                />
              )}

              {/* X-axis label */}
              <text
                x={cx}
                y={height - 6}
                textAnchor="middle"
                fill={isHovered ? "var(--text-heading)" : "var(--text-muted)"}
                fontSize={11}
                fontWeight={isHovered ? 600 : 400}
              >
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Floating white card tooltip */}
      {hovered && hoveredIndex !== null && (
        <div
          role="tooltip"
          style={{
            left: `${Math.min(82, Math.max(18, ((hoveredIndex + 0.5) / Math.max(1, data.length)) * 100))}%`,
          }}
          className="pointer-events-none absolute top-1 z-20 -translate-x-1/2 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs shadow-[var(--shadow-popover)]"
        >
          <div className="font-semibold text-[var(--text-heading)]">
            {hovered.tooltipTitle ?? hovered.label}
          </div>
          <div className="mt-1 flex items-center gap-2 text-[var(--text-muted)]">
            <span className="size-2 rounded-full bg-[var(--chart-primary)]" />
            <span>{primaryLabel}:</span>
            <span className="font-semibold tabular-nums text-[var(--text-heading)]">
              {hovered.primary}
            </span>
          </div>
          {secondaryLabel && hovered.secondary !== undefined && (
            <div className="mt-0.5 flex items-center gap-2 text-[var(--text-muted)]">
              <span className="size-2 rounded-full bg-[var(--chart-secondary)]" />
              <span>{secondaryLabel}:</span>
              <span className="font-semibold tabular-nums text-[var(--text-heading)]">
                {hovered.secondary}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export interface GaugeSegment {
  label: string;
  value: number;
  colorVar: string;
  meta?: string;
  complete?: boolean;
}

interface SemiCircleGaugeProps {
  percent: number;
  subtitle: string;
  segments: readonly GaugeSegment[];
  footer?: ReactNode;
}

/**
 * Reference-style 3-Segment Semicircle Gauge ("Your Performance"):
 * Soft rounded arc segments (brand-500, brand-200, soft mint/amber),
 * big center percentage + muted subtitle, and clean checklist legend below.
 */
export function SemiCircleGauge({
  percent,
  subtitle,
  segments,
  footer,
}: SemiCircleGaugeProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const r = 74;
  const cx = 100;
  const cy = 96;
  const circumference = Math.PI * r; // semicircle arc length
  const totalVal = Math.max(
    1,
    segments.reduce((sum, seg) => sum + Math.max(0, seg.value), 0),
  );
  const gapPx = 8;

  const activeSegments = segments.filter((s) => s.value > 0);
  const totalGap = Math.max(0, activeSegments.length - 1) * gapPx;
  const usableArc = Math.max(10, circumference - totalGap);

  let offsetCursor = 0;

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-full max-w-[240px]">
        <svg viewBox="0 0 200 112" className="h-auto w-full overflow-visible">
          {/* Background track */}
          <path
            d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
            fill="none"
            stroke="var(--chart-track)"
            strokeWidth={18}
            strokeLinecap="round"
          />

          {/* 3 soft colored segments */}
          {activeSegments.map((seg) => {
            const segLen = (seg.value / totalVal) * usableArc;
            const dashOffset = -offsetCursor;
            offsetCursor += segLen + gapPx;
            return (
              <path
                key={seg.label}
                d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
                fill="none"
                stroke={`var(${seg.colorVar})`}
                strokeWidth={18}
                strokeLinecap="round"
                strokeDasharray={`${Math.max(4, segLen)} ${circumference * 2}`}
                strokeDashoffset={dashOffset}
                className="transition-all duration-300"
              />
            );
          })}
        </svg>

        <div className="pointer-events-none absolute inset-x-0 bottom-2 text-center">
          <div className="text-[32px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-[var(--text-heading)]">
            {clamped}%
          </div>
          <div className="mt-1 text-xs font-medium text-[var(--text-muted)]">
            {subtitle}
          </div>
        </div>
      </div>

      {/* Checklist Legend */}
      <ul className="mt-4 w-full space-y-2.5">
        {segments.map((seg) => (
          <li
            key={seg.label}
            className="flex items-center justify-between gap-2 text-xs"
          >
            <span className="flex min-w-0 items-center gap-2 text-[var(--text-body)]">
              <span
                aria-hidden
                style={{ backgroundColor: `var(${seg.colorVar})` }}
                className="size-2 shrink-0 rounded-full"
              />
              <span className="truncate font-medium">{seg.label}</span>
            </span>
            <span className="shrink-0 font-medium tabular-nums text-[var(--text-muted)]">
              {seg.meta ?? seg.value}
            </span>
          </li>
        ))}
      </ul>

      {footer && <div className="mt-4 w-full">{footer}</div>}
    </div>
  );
}
