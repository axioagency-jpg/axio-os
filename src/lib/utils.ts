import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function relativeTime(ts: number): string {
  const diff = Date.now() - ts;
  const s = Math.floor(diff / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(ts).toLocaleDateString();
}

export function formatMoney(n: number): string {
  if (n >= 1000) return `$${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}k`;
  return `$${n.toLocaleString()}`;
}

export function clampText(s: string, max: number): string {
  return s.length > max ? s.slice(0, max - 1) + "…" : s;
}

/** Accent token → concrete color values for glow/icon/border. */
export const ACCENTS: Record<
  string,
  { hex: string; rgb: string; text: string }
> = {
  axio: { hex: "#8b5cf6", rgb: "139,92,246", text: "text-axio-400" },
  violet: { hex: "#a855f7", rgb: "168,85,247", text: "text-axio-400" },
  cyan: { hex: "#22d3ee", rgb: "34,211,238", text: "text-cyan-glow" },
  emerald: { hex: "#34d399", rgb: "52,211,153", text: "text-emerald-glow" },
  amber: { hex: "#fbbf24", rgb: "251,191,36", text: "text-amber-glow" },
  rose: { hex: "#fb7185", rgb: "251,113,133", text: "text-rose-glow" },
  blue: { hex: "#60a5fa", rgb: "96,165,250", text: "text-blue-glow" },
};

export function accent(token: string) {
  return ACCENTS[token] || ACCENTS.axio;
}
