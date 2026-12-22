"use client";

import AppShell from "@/components/AppShell";
import { useEffect, useState } from "react";
import { Empty, ErrorNote, PageHeader } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { momentDate, momentDay } from "@/lib/dates";
import { formatStrength } from "@/lib/format";

type TN = {
  overallScore: number;
  fruit: number | null;
  strength: number | null;
  chocolate: number | null;
  sourness: number | null;
  clarity?: number | null;
  body?: number | null;
  flavorTags: string[];
  wouldBrewAgain: boolean | null;
};

type Brew = {
  id: string;
  brewedAt: string;
  bean: { name: string; producer: { name: string }; roastLevel: string; process?: string | null };
  grindProfile: { setting: number };
  aidenProfile: { name: string; coffeeG: number; waterG: number };
  tastingNote: TN | null;
};

// Radar chart: axes normalised to 0–1
// A null means that brew left it unrated.
const over = (n: number | null | undefined, max: number) => (n == null ? null : n / max);
const AXES: { label: string; fn: (n: TN) => number | null }[] = [
  { label: "Overall", fn: (n) => over(n.overallScore, 10) },
  { label: "Fruit", fn: (n) => over(n.fruit, 5) },
  { label: "Choc.", fn: (n) => over(n.chocolate, 5) },
  { label: "Sour.", fn: (n) => over(n.sourness, 5) },
  { label: "Clar.", fn: (n) => over(n.clarity, 5) },
  { label: "Body", fn: (n) => over(n.body, 5) },
  { label: "Strength", fn: (n) => (n.strength == null ? null : (10 - Math.abs(n.strength)) / 10) },
];
const CX = 130, CY = 130, R = 85, LR = 106;

function axisXY(radius: number, i: number, count: number): [number, number] {
  const a = (i * 2 * Math.PI) / count - Math.PI / 2;
  return [CX + radius * Math.cos(a), CY + radius * Math.sin(a)];
}

function polyPoints(values: number[]) {
  return values
    .map((v, i) => axisXY(v * R, i, values.length).map((n) => n.toFixed(1)).join(","))
    .join(" ");
}

function RadarChart({ labels, a, b }: { labels: string[]; a: number[]; b: number[] }) {
  const rings = [0.25, 0.5, 0.75, 1];
  return (
    <svg viewBox="0 0 260 260" className="w-full max-w-[260px] mx-auto" aria-hidden>
      {rings.map((r) => (
        <polygon
          key={r}
          fill="none"
          stroke="var(--hairline)"
          strokeWidth={1}
          points={labels.map((_, i) =>
            axisXY(r * R, i, labels.length).map((n) => n.toFixed(1)).join(",")
          ).join(" ")}
        />
      ))}
      {labels.map((_, i) => {
        const [ex, ey] = axisXY(R, i, labels.length);
        return (
          <line
            key={i}
            x1={CX}
            y1={CY}
            x2={ex.toFixed(1)}
            y2={ey.toFixed(1)}
            stroke="var(--hairline-strong)"
            strokeWidth={1}
          />
        );
      })}
      <polygon
        points={polyPoints(a)}
        fill="var(--accent)"
        fillOpacity={0.25}
        stroke="var(--accent)"
        strokeWidth={2}
      />
      <polygon
        points={polyPoints(b)}
        fill="var(--cool)"
        fillOpacity={0.18}
        stroke="var(--cool)"
        strokeWidth={2}
        strokeDasharray="5 3"
      />
      {labels.map((label, i) => {
        const [lx, ly] = axisXY(LR, i, labels.length);
        return (
          <text
            key={i}
            x={lx.toFixed(1)}
            y={ly.toFixed(1)}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize={9}
            fill="var(--text-3)"
          >
            {label}
          </text>
        );
      })}
    </svg>
  );
}

function Row({
  label,
  a,
  b,
  win = "none",
}: {
  label: string;
  a: string;
  b: string;
  win?: "a" | "b" | "none";
}) {
  return (
    <div className="grid grid-cols-[5fr_4fr_4fr] gap-1 py-2 border-b border-line last:border-0 text-xs items-center">
      <span className="text-ink-3">{label}</span>
      <span
        className={`text-right font-medium truncate ${
          win === "a" ? "text-accent-bright" : "text-ink"
        }`}
      >
        {a}
      </span>
      <span
        className={`text-right font-medium truncate ${
          win === "b" ? "text-cool" : "text-ink"
        }`}
      >
        {b}
      </span>
    </div>
  );
}

function winOf(a: number | null | undefined, b: number | null | undefined): "a" | "b" | "none" {
  if (a == null || b == null || a === b) return "none";
  return a > b ? "a" : "b";
}

const show = (n: number | null | undefined) => (n == null ? "—" : String(n));

export default function ComparePage() {
  const [brews, setBrews] = useState<Brew[]>([]);
  const [idA, setIdA] = useState("");
  const [idB, setIdB] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get<Brew[]>("/api/brews?limit=200")
      .then((data) => setBrews(data.filter((b) => b.tastingNote != null)))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const brewA = brews.find((b) => b.id === idA) ?? null;
  const brewB = brews.find((b) => b.id === idB) ?? null;
  const tn_a = brewA?.tastingNote ?? null;
  const tn_b = brewB?.tastingNote ?? null;

  // Only chart what both brews rated; a blank isn't a zero.
  const shared = tn_a && tn_b
    ? AXES.map((ax) => ({ label: ax.label, a: ax.fn(tn_a), b: ax.fn(tn_b) }))
        .filter((x): x is { label: string; a: number; b: number } => x.a != null && x.b != null)
    : [];

  function brewLabel(b: Brew) {
    return `${b.bean.producer.name} – ${b.bean.name} · ${momentDay(b.brewedAt)}`;
  }

  return (
    <AppShell>
      <PageHeader title="Compare" sub="Pick two rated brews" />
      <div className="h-5" />

      {error ? <ErrorNote>{error}</ErrorNote> : loading ? null : brews.length < 2 ? (
        <Empty title="Not enough rated brews">Rate at least two to compare them.</Empty>
      ) : (
        <div className="space-y-5">
          {/* Selectors */}
          <div className="grid grid-cols-2 gap-3">
            {(
              [
                { id: idA, setId: setIdA, color: "text-accent-bright", label: "Brew A", other: idB },
                { id: idB, setId: setIdB, color: "text-cool", label: "Brew B", other: idA },
              ] as const
            ).map(({ id, setId, color, label, other }) => (
              <div key={label}>
                <p className={`text-xs font-semibold mb-1.5 ${color}`}>{label}</p>
                <select
                  value={id}
                  onChange={(e) => setId(e.target.value)}
                  className="at-input !text-[13px]"
                >
                  <option value="">Select…</option>
                  {brews
                    .filter((b) => b.id !== other)
                    .map((b) => (
                      <option key={b.id} value={b.id}>
                        {brewLabel(b)}
                      </option>
                    ))}
                </select>
              </div>
            ))}
          </div>

          {brewA && brewB && tn_a && tn_b ? (
            <>
              {/* Radar */}
              {shared.length >= 3 && <div className="at-card p-4">
                <div className="flex justify-center gap-6 mb-2 text-xs">
                  <span className="flex items-center gap-1.5 text-accent-bright">
                    <svg width={16} height={2}><line x1={0} y1={1} x2={16} y2={1} stroke="var(--accent)" strokeWidth={2}/></svg>
                    A
                  </span>
                  <span className="flex items-center gap-1.5 text-cool">
                    <svg width={16} height={2}><line x1={0} y1={1} x2={16} y2={1} stroke="var(--cool)" strokeWidth={2} strokeDasharray="5 3"/></svg>
                    B
                  </span>
                </div>
                <RadarChart labels={shared.map((x) => x.label)} a={shared.map((x) => x.a)} b={shared.map((x) => x.b)} />
              </div>}

              {/* Headers */}
              <div className="at-card p-4">
                <div className="grid grid-cols-[5fr_4fr_4fr] gap-1 mb-3 text-xs font-semibold">
                  <span />
                  <span className="text-right text-accent-bright truncate">A</span>
                  <span className="text-right text-cool truncate">B</span>
                </div>

                <p className="at-eyebrow mb-1">Bean</p>
                <Row label="Producer" a={brewA.bean.producer.name} b={brewB.bean.producer.name} />
                <Row label="Name" a={brewA.bean.name} b={brewB.bean.name} />
                <Row label="Roast" a={brewA.bean.roastLevel} b={brewB.bean.roastLevel} />
                <Row
                  label="Process"
                  a={brewA.bean.process ?? "—"}
                  b={brewB.bean.process ?? "—"}
                />

                <p className="at-eyebrow mt-4 mb-1">Brew</p>
                <Row
                  label="Grind"
                  a={String(brewA.grindProfile.setting)}
                  b={String(brewB.grindProfile.setting)}
                />
                <Row label="Profile" a={brewA.aidenProfile.name} b={brewB.aidenProfile.name} />
                <Row
                  label="Dose"
                  a={`${brewA.aidenProfile.coffeeG}g`}
                  b={`${brewB.aidenProfile.coffeeG}g`}
                />
                <Row
                  label="Date"
                  a={momentDate(brewA.brewedAt)}
                  b={momentDate(brewB.brewedAt)}
                />

                <p className="at-eyebrow mt-4 mb-1">Scores</p>
                <Row
                  label="Overall"
                  a={String(tn_a.overallScore)}
                  b={String(tn_b.overallScore)}
                  win={winOf(tn_a.overallScore, tn_b.overallScore)}
                />
                <Row
                  label="Fruit"
                  a={show(tn_a.fruit)}
                  b={show(tn_b.fruit)}
                  win={winOf(tn_a.fruit, tn_b.fruit)}
                />
                <Row
                  label="Chocolate"
                  a={show(tn_a.chocolate)}
                  b={show(tn_b.chocolate)}
                  win={winOf(tn_a.chocolate, tn_b.chocolate)}
                />
                <Row
                  label="Sourness"
                  a={show(tn_a.sourness)}
                  b={show(tn_b.sourness)}
                  win={winOf(tn_b.sourness, tn_a.sourness)}
                />
                <Row
                  label="Clarity"
                  a={show(tn_a.clarity)}
                  b={show(tn_b.clarity)}
                  win={winOf(tn_a.clarity, tn_b.clarity)}
                />
                <Row
                  label="Body"
                  a={show(tn_a.body)}
                  b={show(tn_b.body)}
                  win={winOf(tn_a.body, tn_b.body)}
                />
                <Row
                  label="Strength"
                  a={formatStrength(tn_a.strength)}
                  b={formatStrength(tn_b.strength)}
                  win={winOf(tn_a.strength == null ? null : -Math.abs(tn_a.strength), tn_b.strength == null ? null : -Math.abs(tn_b.strength))}
                />

                <p className="at-eyebrow mt-4 mb-2">Tags</p>
                <div className="grid grid-cols-2 gap-x-2">
                  <div className="flex flex-wrap gap-1">
                    {tn_a.flavorTags.slice(0, 6).map((t) => (
                      <span key={t} className="bg-accent-soft text-accent-bright text-[10px] px-1.5 py-0.5 rounded-full">
                        {t}
                      </span>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {tn_b.flavorTags.slice(0, 6).map((t) => (
                      <span key={t} className="bg-cool/15 text-cool text-[10px] px-1.5 py-0.5 rounded-full">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-[5fr_4fr_4fr] gap-1 mt-3 pt-2 border-t border-line text-xs items-center">
                  <span className="text-ink-3">Brew again</span>
                  <span className={`text-right font-medium ${tn_a.wouldBrewAgain ? "text-good" : "text-ink-3"}`}>
                    {tn_a.wouldBrewAgain == null ? "—" : tn_a.wouldBrewAgain ? "✓" : "✗"}
                  </span>
                  <span className={`text-right font-medium ${tn_b.wouldBrewAgain ? "text-good" : "text-ink-3"}`}>
                    {tn_b.wouldBrewAgain == null ? "—" : tn_b.wouldBrewAgain ? "✓" : "✗"}
                  </span>
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-10 text-ink-3 text-sm">
              Select two brews above to see the comparison
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
