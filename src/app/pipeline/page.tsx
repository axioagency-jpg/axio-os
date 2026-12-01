"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Radar,
  Mail,
  ArrowUpRight,
  Building2,
  Tag,
  CircleDollarSign,
  Users2,
  Database,
  Plus,
  Search,
  Globe,
  Phone,
  MapPin,
  Loader2,
  Check,
  X,
  Instagram,
  Facebook,
  LayoutTemplate,
} from "lucide-react";
import { getJSON, postJSON } from "@/lib/client";
import { accent, relativeTime, formatMoney, cn } from "@/lib/utils";
import type { MemoryEntry } from "@/lib/types";

// ── Pipeline stages (CRM kanban) ────────────────────────────────
type StageId = "new" | "contacted" | "qualified" | "proposal" | "won" | "lost";

const STAGES: { id: StageId; label: string; accent: string; hint: string }[] = [
  { id: "new", label: "New", accent: "blue", hint: "fresh signal" },
  { id: "contacted", label: "Contacted", accent: "cyan", hint: "reached out" },
  { id: "qualified", label: "Qualified", accent: "axio", hint: "good fit" },
  { id: "proposal", label: "Proposal", accent: "amber", hint: "offer sent" },
  { id: "won", label: "Won", accent: "emerald", hint: "closed deal" },
  { id: "lost", label: "Lost", accent: "rose", hint: "no-go" },
];

interface MemoryResp {
  memory: MemoryEntry[];
}

interface Lead {
  id: string;
  title: string;
  body: string;
  tags: string[];
  stage: StageId;
  value: number; // 0 = unknown
  createdAt: number;
}

// Derive a stage from an entry's tags; default to "new".
function stageFromTags(tags: string[]): StageId {
  const lower = tags.map((t) => t.toLowerCase());
  for (const s of STAGES) {
    if (lower.some((t) => t === s.id || t === s.label.toLowerCase())) return s.id;
  }
  if (lower.some((t) => t.includes("won") || t.includes("client") || t.includes("closed"))) return "won";
  if (lower.some((t) => t.includes("proposal") || t.includes("offer"))) return "proposal";
  if (lower.some((t) => t.includes("qualified") || t.includes("warm"))) return "qualified";
  if (lower.some((t) => t.includes("contacted") || t.includes("reached"))) return "contacted";
  if (lower.some((t) => t.includes("lost") || t.includes("dead"))) return "lost";
  return "new";
}

// Pull an estimated deal value from a $-prefixed or numeric tag.
function valueFromTags(tags: string[]): number {
  for (const t of tags) {
    const m = t.match(/\$?\s*([\d,.]+)\s*(k|m)?/i);
    if (m && /\$|k|m|\d{3,}/i.test(t)) {
      let n = parseFloat(m[1].replace(/,/g, ""));
      if (!isFinite(n)) continue;
      const unit = (m[2] || "").toLowerCase();
      if (unit === "k") n *= 1000;
      if (unit === "m") n *= 1_000_000;
      if (n >= 100) return Math.round(n);
    }
  }
  return 0;
}

export default function PipelinePage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [showFinder, setShowFinder] = useState(false);

  const load = useCallback(() => {
    getJSON<MemoryResp>("/api/memory")
      .then((d) => {
        const clients = (d.memory ?? []).filter((m) => m.kind === "client");
        setLeads(
          clients.map((m) => ({
            id: m.id,
            title: m.title,
            body: m.body,
            tags: m.tags ?? [],
            stage: stageFromTags(m.tags ?? []),
            value: valueFromTags(m.tags ?? []),
            createdAt: m.createdAt,
          })),
        );
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 12000);
    return () => clearInterval(t);
  }, [load]);

  const byStage = useMemo(() => {
    const map: Record<StageId, Lead[]> = {
      new: [],
      contacted: [],
      qualified: [],
      proposal: [],
      won: [],
      lost: [],
    };
    for (const l of leads) map[l.stage].push(l);
    return map;
  }, [leads]);

  const total = leads.length;
  const estValue = useMemo(
    () => leads.filter((l) => l.stage !== "lost").reduce((s, l) => s + l.value, 0),
    [leads],
  );
  const wonCount = byStage.won.length;
  const openCount = total - wonCount - byStage.lost.length;

  return (
    <div className="mx-auto max-w-[1400px] px-7 py-7">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="label-mono">Revenue · CRM</div>
          <h1 className="mt-1 text-[28px] font-semibold tracking-tight gradient-text">
            Lead Pipeline
          </h1>
          <p className="mt-1 max-w-2xl text-[13.5px] text-ink-soft">
            Find local businesses with no website, build them a landing page, then DM or call. Every prospect lives here, backed by AXIO memory.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setShowFinder((v) => !v)}
            className="flex items-center gap-2 rounded-xl border border-emerald-glow/35 bg-emerald-glow/10 px-4 py-2.5 text-[13px] font-medium text-emerald-glow transition hover:bg-emerald-glow/15"
          >
            <Radar size={15} />
            Find leads
            <span className="rounded bg-emerald-glow/15 px-1 py-px font-mono text-[9px] uppercase tracking-wider">free</span>
          </button>
          <Link
            href="/agents?focus=email"
            className="flex items-center gap-2 rounded-xl border border-[var(--glass-border)] bg-white/[0.03] px-4 py-2.5 text-[13px] font-medium text-ink-soft transition hover:text-ink"
          >
            <Mail size={15} className="text-rose-glow" />
            Draft outreach
            <ArrowUpRight size={14} className="opacity-50" />
          </Link>
        </div>
      </div>

      {/* Stat bar */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="glass-card edge-light mt-6 flex flex-wrap items-center gap-x-8 gap-y-4 p-4"
      >
        <Stat icon={<Users2 size={14} />} accentToken="axio" label="Total Leads" value={String(total)} sub={`${openCount} open`} />
        <Stat icon={<CircleDollarSign size={14} />} accentToken="emerald" label="Est. Pipeline Value" value={estValue > 0 ? formatMoney(estValue) : "—"} sub="open + proposal · soon" />
        <Stat icon={<Building2 size={14} />} accentToken="amber" label="Won" value={String(wonCount)} sub="closed clients" />

        {/* Mini stage distribution */}
        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          {STAGES.map((s) => {
            const c = accent(s.accent);
            const n = byStage[s.id].length;
            return (
              <span
                key={s.id}
                className="flex items-center gap-1.5 rounded-md px-2 py-1 text-[10.5px] font-medium"
                style={{ background: `rgba(${c.rgb},0.1)`, color: c.hex }}
              >
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: c.hex }} />
                {s.label}
                <span className="font-mono opacity-80">{n}</span>
              </span>
            );
          })}
        </div>
      </motion.div>

      {/* Honesty note */}
      <div className="mt-3 flex items-center gap-2 text-[11.5px] text-ink-faint">
        <Database size={13} className="text-axio-400" />
        <span>
          Lead discovery is{" "}
          <span className="rounded bg-emerald-glow/10 px-1 py-px font-mono text-[9.5px] uppercase tracking-wider text-emerald-glow">
            free
          </span>{" "}
          via OpenStreetMap (no API key). AXIO memory is the source of truth; stages are inferred from each lead&apos;s tags.
        </span>
      </div>

      {showFinder && <LeadFinder onClose={() => setShowFinder(false)} onAdded={load} />}

      {/* Empty state (no leads at all) */}
      {loaded && total === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="glass-card edge-light mt-6 flex flex-col items-center justify-center gap-4 px-6 py-16 text-center"
        >
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-emerald-glow/10 text-emerald-glow glow-purple">
            <Radar size={24} />
          </span>
          <div>
            <div className="text-[16px] font-semibold text-ink">Your pipeline is empty</div>
            <p className="mx-auto mt-1.5 max-w-[420px] text-[13px] text-ink-soft">
              Point the Lead Gen agent at an ICP and AXIO will start filling these columns. Saved leads land in memory as{" "}
              <span className="font-mono text-axio-300">client</span> entries.
            </p>
          </div>
          <div className="mt-1 flex flex-wrap items-center justify-center gap-2.5">
            <Link
              href="/agents?focus=lead-gen"
              className="flex items-center gap-2 rounded-xl border border-emerald-glow/35 bg-emerald-glow/10 px-4 py-2.5 text-[13px] font-medium text-emerald-glow transition hover:bg-emerald-glow/15"
            >
              <Radar size={15} /> Find leads <ArrowUpRight size={14} className="opacity-70" />
            </Link>
            <Link
              href="/agents?focus=email"
              className="flex items-center gap-2 rounded-xl border border-[var(--glass-border)] bg-white/[0.03] px-4 py-2.5 text-[13px] font-medium text-ink-soft transition hover:text-ink"
            >
              <Mail size={15} className="text-rose-glow" /> Draft outreach
            </Link>
          </div>
        </motion.div>
      ) : (
        /* Kanban board (horizontally scrollable) */
        <div className="no-scrollbar mt-6 -mx-1 flex gap-4 overflow-x-auto px-1 pb-2">
          {STAGES.map((s, ci) => {
            const c = accent(s.accent);
            const cards = byStage[s.id];
            const colValue = cards.reduce((sum, l) => sum + l.value, 0);
            return (
              <div key={s.id} className="flex w-[300px] shrink-0 flex-col">
                {/* Column header */}
                <div className="flex items-center justify-between px-1.5">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full" style={{ background: c.hex, boxShadow: `0 0 10px -1px ${c.hex}` }} />
                    <span className="text-[13px] font-semibold text-ink">{s.label}</span>
                    <span
                      className="rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold"
                      style={{ background: `rgba(${c.rgb},0.14)`, color: c.hex }}
                    >
                      {cards.length}
                    </span>
                  </div>
                  {colValue > 0 && (
                    <span className="font-mono text-[10.5px] text-ink-faint">{formatMoney(colValue)}</span>
                  )}
                </div>
                <div className="label-mono mt-1 px-1.5 !text-[9px]">{s.hint}</div>

                {/* Top accent rail */}
                <div
                  className="mt-2 h-0.5 w-full rounded-full"
                  style={{ background: `linear-gradient(90deg, ${c.hex}, transparent)` }}
                />

                {/* Cards */}
                <div className="mt-3 flex flex-1 flex-col gap-2.5">
                  {cards.length === 0 ? (
                    <div
                      className="flex min-h-[120px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-3 py-6 text-center"
                      style={{ borderColor: `rgba(${c.rgb},0.25)`, background: `rgba(${c.rgb},0.03)` }}
                    >
                      <span className="grid h-8 w-8 place-items-center rounded-lg" style={{ background: `rgba(${c.rgb},0.1)`, color: c.hex }}>
                        <Plus size={15} />
                      </span>
                      <span className="text-[11.5px] text-ink-faint">No leads here yet</span>
                    </div>
                  ) : (
                    cards.map((lead, i) => (
                      <LeadCard key={lead.id} lead={lead} accentToken={s.accent} delay={ci * 0.03 + i * 0.04} />
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Stat block in the top bar ───────────────────────────────────
function Stat({
  icon,
  label,
  value,
  sub,
  accentToken,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
  accentToken: string;
}) {
  const a = accent(accentToken);
  return (
    <div className="flex items-center gap-3">
      <span className="grid h-9 w-9 place-items-center rounded-xl" style={{ background: `rgba(${a.rgb},0.12)`, color: a.hex }}>
        {icon}
      </span>
      <div>
        <div className="label-mono !text-[9px]">{label}</div>
        <div className="mt-0.5 text-[19px] font-semibold leading-none tracking-tight text-ink">{value}</div>
        {sub && <div className="mt-1 text-[10.5px] text-ink-faint">{sub}</div>}
      </div>
    </div>
  );
}

// ── Single lead card ────────────────────────────────────────────
function LeadCard({
  lead,
  accentToken,
  delay,
}: {
  lead: Lead;
  accentToken: string;
  delay: number;
}) {
  const a = accent(accentToken);
  // Hide tags already consumed as stage / value signals; show the rest.
  const stageWords = STAGES.flatMap((s) => [s.id, s.label.toLowerCase()]);
  const visibleTags = lead.tags
    .filter((t) => !stageWords.includes(t.toLowerCase()))
    .filter((t) => !/^\$?\s*[\d,.]+\s*(k|m)?$/i.test(t.trim()))
    .slice(0, 4);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="glass-card group relative overflow-hidden p-3.5"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg" style={{ background: `rgba(${a.rgb},0.12)`, color: a.hex }}>
            <Building2 size={13} />
          </span>
          <h3 className="truncate text-[13.5px] font-semibold tracking-tight text-ink">{lead.title}</h3>
        </div>
        {lead.value > 0 && (
          <span
            className="shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[10.5px] font-semibold"
            style={{ background: "rgba(52,211,153,0.12)", color: accent("emerald").hex }}
          >
            {formatMoney(lead.value)}
          </span>
        )}
      </div>

      {lead.body && <p className="mt-2 line-clamp-2 text-[12px] text-ink-soft">{lead.body}</p>}

      {visibleTags.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {visibleTags.map((t) => (
            <span
              key={t}
              className="flex items-center gap-1 rounded-md bg-white/[0.05] px-1.5 py-0.5 text-[10px] text-ink-soft"
            >
              <Tag size={9} className="text-ink-faint" />
              {t}
            </span>
          ))}
        </div>
      )}

      <div className="mt-3 flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-[10.5px]" style={{ color: a.hex }}>
          <span className="status-dot" style={{ background: a.hex }} />
          {relativeTime(lead.createdAt)}
        </span>
        <Link
          href="/agents?focus=email"
          className="flex items-center gap-0.5 text-[11px] text-ink-faint transition hover:text-rose-glow"
        >
          outreach <ArrowUpRight size={12} />
        </Link>
      </div>

      <div
        className={cn(
          "pointer-events-none absolute -right-8 -top-8 h-20 w-20 rounded-full opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-30",
        )}
        style={{ background: a.hex }}
      />
    </motion.div>
  );
}

// ── Free lead finder (OpenStreetMap, no API key) ────────────────
interface LeadResult {
  name: string;
  category: string;
  address: string;
  website?: string;
  hasWebsite: boolean;
  phone?: string;
  instagram?: string;
  facebook?: string;
  score: number;
  mapUrl: string;
}

// One-click lookup to find a business's Instagram / phone for DMing
// (OSM often lacks contact info for businesses that have no website).
function findContactHref(name: string, city: string): string {
  return `https://www.google.com/search?q=${encodeURIComponent(`"${name}" ${city} instagram OR facebook phone`)}`;
}

// Deep-link a lead into the Website agent with a ready-to-run build prompt.
function buildPageHref(l: LeadResult, city: string): string {
  const task = `Build a high-converting one-page landing site for "${l.name}", a local ${l.category} in ${city || "their area"}.${
    l.phone ? ` Phone: ${l.phone}.` : ""
  }${l.address ? ` Address: ${l.address}.` : ""} They currently have NO website. Include a hero with their name and what they do, services, social proof placeholders, a click-to-call button, a contact section, and strong local SEO. Make it fast, mobile-first, and ready to demo when I DM them.`;
  return `/agents?focus=website&task=${encodeURIComponent(task)}`;
}

function LeadFinder({ onClose, onAdded }: { onClose: () => void; onAdded: () => void }) {
  const [niche, setNiche] = useState("");
  const [city, setCity] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<LeadResult[]>([]);
  const [added, setAdded] = useState<Set<string>>(new Set());
  const [noWebsite, setNoWebsite] = useState(true);

  async function search() {
    if (!niche.trim() || !city.trim() || loading) return;
    setLoading(true);
    setError(null);
    setResults([]);
    setAdded(new Set());
    try {
      const d = await getJSON<{ leads: LeadResult[]; scanned: number }>(
        `/api/leads?query=${encodeURIComponent(niche)}&location=${encodeURIComponent(city)}&limit=30&noWebsite=${noWebsite}`,
      );
      setResults(d.leads);
      if (!d.leads.length)
        setError(
          noWebsite
            ? `Scanned ${d.scanned} ${niche} but none without a website. Try a different niche or turn off the filter.`
            : "No businesses found. Try a broader niche or a bigger city.",
        );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function add(lead: LeadResult) {
    if (added.has(lead.name)) return;
    const body = [lead.address, lead.phone, lead.instagram, lead.facebook].filter(Boolean).join(" · ");
    const tags = [lead.category, "new", city.split(",")[0].trim()];
    if (!lead.hasWebsite) tags.push("needs-site");
    if (lead.phone) tags.push("has-phone");
    if (lead.instagram || lead.facebook) tags.push("has-social");
    await postJSON("/api/memory", { kind: "client", title: lead.name, body: body || lead.category, tags }).catch(() => {});
    setAdded((s) => new Set(s).add(lead.name));
    onAdded();
  }

  async function addAll() {
    for (const l of results) await add(l);
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="glass-card edge-light mt-4 overflow-hidden p-4"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-glow/12 text-emerald-glow">
            <MapPin size={15} />
          </span>
          <div>
            <div className="text-[14px] font-semibold text-ink">Lead Finder</div>
            <div className="label-mono !text-[9px]">free · openstreetmap · no api key</div>
          </div>
        </div>
        <button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-lg text-ink-faint transition hover:bg-white/5 hover:text-ink">
          <X size={16} />
        </button>
      </div>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input
          value={niche}
          onChange={(e) => setNiche(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && search()}
          placeholder="Niche (e.g. dentist, med spa, restaurant)"
          className="axio-input flex-1"
        />
        <input
          value={city}
          onChange={(e) => setCity(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && search()}
          placeholder="City (e.g. Miami, FL)"
          className="axio-input sm:max-w-[220px]"
        />
        <button
          onClick={search}
          disabled={loading || !niche.trim() || !city.trim()}
          className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-br from-emerald-glow/90 to-emerald-600 px-5 py-2 text-[13px] font-semibold text-[#04140d] transition hover:brightness-110 disabled:opacity-40"
        >
          {loading ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />}
          Search
        </button>
      </div>

      {/* No-website filter — the core of the "build them a page, then DM" play */}
      <button onClick={() => setNoWebsite((v) => !v)} className="mt-2.5 flex items-center gap-2 text-[12px]">
        <span className={cn("flex h-4 w-7 items-center rounded-full p-0.5 transition", noWebsite ? "bg-emerald-glow/50" : "bg-white/10")}>
          <span className={cn("h-3 w-3 rounded-full bg-white transition-transform", noWebsite && "translate-x-3")} />
        </span>
        <span className={noWebsite ? "text-ink" : "text-ink-soft"}>No-website businesses only</span>
        <span className="text-ink-faint">— the ones who need a landing page</span>
      </button>

      {error && <div className="mt-3 rounded-lg bg-rose-glow/10 px-3 py-2 text-[12px] text-rose-glow">{error}</div>}

      {results.length > 0 && (
        <>
          <div className="mt-3 flex items-center justify-between">
            <div className="label-mono">{results.length} businesses found</div>
            <button
              onClick={addAll}
              className="flex items-center gap-1.5 rounded-lg border border-[var(--glass-border)] px-2.5 py-1.5 text-[11.5px] text-ink-soft transition hover:text-ink"
            >
              <Plus size={12} /> Add all to pipeline
            </button>
          </div>
          <div className="no-scrollbar mt-2 max-h-[360px] space-y-1.5 overflow-y-auto">
            {results.map((l) => {
              const isAdded = added.has(l.name);
              return (
                <div key={l.name + l.mapUrl} className="flex items-center gap-3 rounded-xl border border-[var(--glass-border)] bg-white/[0.02] px-3 py-2.5">
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[13px] font-medium text-ink">{l.name}</span>
                      <span className="shrink-0 rounded bg-white/[0.05] px-1.5 py-px text-[9.5px] uppercase tracking-wider text-ink-faint">{l.category}</span>
                      {!l.hasWebsite && (
                        <span className="shrink-0 rounded bg-emerald-glow/12 px-1.5 py-px text-[9px] font-medium uppercase tracking-wider text-emerald-glow">needs site</span>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-ink-faint">
                      {l.phone && (
                        <a href={`tel:${l.phone}`} className="flex items-center gap-1 text-ink-soft hover:text-ink"><Phone size={10} /> {l.phone}</a>
                      )}
                      {l.instagram && (
                        <a href={l.instagram} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-axio-300 hover:text-axio-200" onClick={(e) => e.stopPropagation()}><Instagram size={10} /> DM</a>
                      )}
                      {l.facebook && (
                        <a href={l.facebook} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-blue-glow hover:brightness-110" onClick={(e) => e.stopPropagation()}><Facebook size={10} /> FB</a>
                      )}
                      {l.website && (
                        <a href={l.website} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:text-ink-soft" onClick={(e) => e.stopPropagation()}><Globe size={10} /> site</a>
                      )}
                      {l.address && <span className="truncate">{l.address}</span>}
                      {!l.phone && !l.instagram && !l.facebook && (
                        <a
                          href={findContactHref(l.name, city)}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1 text-emerald-glow/80 hover:text-emerald-glow"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Search size={10} /> find contact
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="font-mono text-[11px] text-ink-soft" title="reachability score">{l.score}</span>
                    <Link
                      href={buildPageHref(l, city)}
                      title="Build a landing page for this business"
                      className="flex items-center gap-1 rounded-lg border border-axio-500/40 bg-axio-500/10 px-2.5 py-1.5 text-[11.5px] font-medium text-axio-200 transition hover:bg-axio-500/20"
                    >
                      <LayoutTemplate size={12} /> Build page
                    </Link>
                    <button
                      onClick={() => add(l)}
                      disabled={isAdded}
                      className={cn(
                        "flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11.5px] font-medium transition",
                        isAdded ? "bg-emerald-glow/15 text-emerald-glow" : "bg-white/[0.06] text-ink-soft hover:text-ink",
                      )}
                    >
                      {isAdded ? <><Check size={12} /> Added</> : <><Plus size={12} /> Add</>}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </motion.div>
  );
}
