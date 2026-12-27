import { useState } from "react";
import {
  Bar, BarChart, CartesianGrid, ErrorBar, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer,
  Scatter, ScatterChart, Symbols, Tooltip, XAxis, YAxis,
} from "recharts";
import { domain, percent, pivot, ticks, type ExperimentName, type Method, type Row } from "../lib/results";

interface Props { kind: ExperimentName; rows: unknown[]; methods: Method[] }

// Colour follows the method everywhere; shape repeats it for readers who cannot tell the colours apart.
const SHAPES = ["circle", "square", "triangle", "diamond"] as const;
const colour = (m: Method) => `var(--series-${m.series})`;
const shape = (m: Method) => SHAPES[m.series - 1]!;

const tick = { fill: "var(--muted)", fontSize: 12 };
const axis = { tick, stroke: "var(--axis)", tickLine: false } as const;
const xTitle = (value: string) => ({ value, position: "insideBottom" as const, offset: -12, fill: "var(--muted)", fontSize: 12 });
const yTitle = (value: string) => ({
  value, angle: -90, position: "insideLeft" as const, style: { textAnchor: "middle" as const }, fill: "var(--muted)", fontSize: 12,
});
const tooltip = {
  contentStyle: { background: "var(--surface)", border: "1px solid var(--control)", borderRadius: 6, fontSize: 13 },
  itemStyle: { color: "var(--text)" }, labelStyle: { color: "var(--muted)" }, isAnimationActive: false,
};
const margin = { top: 8, right: 16, bottom: 20, left: 8 };
const grid = <CartesianGrid stroke="var(--grid)" />;
const reference = { stroke: "var(--muted)", strokeDasharray: "6 4", strokeWidth: 1.5, ifOverflow: "hidden" as const };

const Frame = ({ height = 320, children }: { height?: number; children: React.ReactElement }) => (
  <ResponsiveContainer width="100%" height={height}>{children}</ResponsiveContainer>
);

function Lines({ methods, ci }: { methods: Method[]; ci?: boolean }) {
  return methods.map((m) => (
    <Line
      key={m.id} dataKey={m.id} name={m.label} stroke={colour(m)} strokeWidth={2} connectNulls legendType={shape(m)}
      isAnimationActive={false}
      dot={({ cx, cy, key }: { cx?: number; cy?: number; key?: React.Key | null }) =>
        cx == null || cy == null ? <g key={key} /> : (
          <Symbols key={key} cx={cx} cy={cy} type={shape(m)} size={80} fill={colour(m)} stroke="var(--surface)" strokeWidth={2} />
        )}
    >
      {ci && <ErrorBar isAnimationActive={false} dataKey={`${m.id}:ci`} stroke={colour(m)} width={6} strokeWidth={1.5} />}
    </Line>
  ));
}

const legend = (methods: Method[]) =>
  methods.length > 1 && (
    <Legend position="top" height={28} wrapperStyle={{ fontSize: 12 }} formatter={(label) => <span style={{ color: "var(--text)" }}>{label}</span>} />
  );

function Coverage({ rows, methods }: { rows: Row<"coverage">[]; methods: Method[] }) {
  const data = pivot(rows, (r) => percent(r.target), (r) => percent(r.coverage), (r) => [percent(r.ciLow), percent(r.ciHigh)]);
  // Both axes share one range, so the dashed diagonal is "exactly on target".
  const range = domain(rows.flatMap((r) => [percent(r.target), percent(r.ciLow), percent(r.ciHigh)]));
  return (
    <Frame>
      <LineChart aria-label="Measured coverage against target coverage. Use arrow keys to read values; the table below has them all." data={data} margin={margin}>
        {grid}
        <XAxis {...axis} type="number" dataKey="x" domain={range} ticks={ticks(range)} allowDataOverflow label={xTitle("Target coverage (%)")} />
        <YAxis {...axis} type="number" domain={range} ticks={ticks(range)} allowDataOverflow label={yTitle("Measured coverage (%)")} />
        <ReferenceLine {...reference} segment={[{ x: range[0], y: range[0] }, { x: range[1], y: range[1] }]} />
        <Tooltip {...tooltip} labelFormatter={(x) => `Target ${x}%`} formatter={(v) => `${v}%`} />
        {legend(methods)}
        {Lines({ methods, ci: true })}
      </LineChart>
    </Frame>
  );
}

function SetSize({ rows, methods }: { rows: Row<"setSize">[]; methods: Method[] }) {
  const targets = [...new Set(rows.map((r) => r.target))].sort();
  const [target, setTarget] = useState(targets.includes(0.9) ? 0.9 : targets.at(-1)!);
  const atTarget = rows.filter((r) => r.target === target);
  const sizes = [0, 1, 2, 3, 4].filter((s) => s > 0 || atTarget.some((r) => r.sizeShare[0] > 0));
  const bars = sizes.map((s) => ({
    size: s, ...Object.fromEntries(atTarget.map((r) => [r.method, percent(r.sizeShare[s]!)])),
  }));
  const means = pivot(rows, (r) => percent(r.target), (r) => r.meanSize);
  return (
    <>
      <Frame height={260}>
        <LineChart aria-label="Mean set size at each target coverage. Use arrow keys to read values; the table below has them all." data={means} margin={margin}>
          {grid}
          <XAxis {...axis} type="number" dataKey="x" domain={["dataMin", "dataMax"]} padding={{ left: 16, right: 16 }} label={xTitle("Target coverage (%)")} />
          <YAxis {...axis} type="number" domain={[0, 4]} ticks={[0, 1, 2, 3, 4]} label={yTitle("Mean types per set")} />
          <Tooltip {...tooltip} labelFormatter={(x) => `Target ${x}%`} />
          {legend(methods)}
          {Lines({ methods })}
        </LineChart>
      </Frame>
      <label className="small row mt-4">
        Share of cases by set size at target
        <select className="!w-auto" value={target} onChange={(e) => setTarget(Number(e.target.value))}>
          {targets.map((t) => <option key={t} value={t}>{percent(t)}%</option>)}
        </select>
      </label>
      <Frame height={240}>
        <BarChart aria-label="Share of cases by set size. Use arrow keys to read values; the table below has them all." data={bars} margin={margin} barGap={2}>
          <CartesianGrid stroke="var(--grid)" vertical={false} />
          <XAxis {...axis} dataKey="size" label={xTitle("Types in the set")} />
          <YAxis {...axis} domain={[0, 100]} label={yTitle("Cases (%)")} />
          <Tooltip {...tooltip} cursor={{ fill: "var(--surface-2)" }} labelFormatter={(s) => `${s} in the set`} formatter={(v) => `${v}%`} />
          {legend(methods)}
          {methods.map((m) => (
            <Bar key={m.id} dataKey={m.id} name={m.label} fill={colour(m)} maxBarSize={24} radius={[4, 4, 0, 0]} isAnimationActive={false} />
          ))}
        </BarChart>
      </Frame>
    </>
  );
}

function Abstention({ rows, methods }: { rows: Row<"abstention">[]; methods: Method[] }) {
  const data = pivot(rows, (r) => percent(r.abstentionRate), (r) => percent(r.accuracy));
  const accuracy = domain(rows.map((r) => percent(r.accuracy)));
  return (
    <Frame>
      <LineChart aria-label="Accuracy against share of cases deferred. Use arrow keys to read values; the table below has them all." data={data} margin={margin}>
        {grid}
        <XAxis {...axis} type="number" dataKey="x" domain={[0, "dataMax"]} label={xTitle("Cases deferred (%)")} />
        <YAxis {...axis} type="number" domain={accuracy} ticks={ticks(accuracy)} label={yTitle("Accuracy on the rest (%)")} />
        <Tooltip {...tooltip} labelFormatter={(x) => `${x}% deferred`} formatter={(v) => `${v}%`} />
        {legend(methods)}
        {Lines({ methods })}
      </LineChart>
    </Frame>
  );
}

function Calibration({ rows, methods }: { rows: Row<"calibration">[]; methods: Method[] }) {
  const data = pivot(rows.filter((r) => r.n > 0), (r) => percent(r.confidence), (r) => percent(r.accuracy));
  return (
    <Frame>
      <LineChart aria-label="Accuracy against model confidence. Use arrow keys to read values; the table below has them all." data={data} margin={margin}>
        {grid}
        <XAxis {...axis} type="number" dataKey="x" domain={[0, 100]} label={xTitle("Model confidence (%)")} />
        <YAxis {...axis} type="number" domain={[0, 100]} label={yTitle("Accuracy (%)")} />
        <ReferenceLine {...reference} segment={[{ x: 0, y: 0 }, { x: 100, y: 100 }]} />
        <Tooltip {...tooltip} labelFormatter={(x) => `Confidence ${x}%`} formatter={(v) => `${v}% correct`} />
        {legend(methods)}
        {Lines({ methods })}
      </LineChart>
    </Frame>
  );
}

function Subgroups({ rows, methods }: { rows: Row<"subgroups">[]; methods: Method[] }) {
  const used = methods.filter((m) => rows.some((r) => r.method === m.id));
  const targets = [...new Set(rows.map((r) => r.target))].sort();
  const [methodId, setMethod] = useState(used[0]!.id);
  const [target, setTarget] = useState(targets.includes(0.9) ? 0.9 : targets.at(-1)!);
  const method = used.find((m) => m.id === methodId)!;
  const range = domain(rows.flatMap((r) => [percent(r.target), percent(r.ciLow), percent(r.ciHigh)]));
  return (
    <>
      <div className="row mb-4">
        {used.length > 1 && (
          <label className="small row">
            Method
            <select className="!w-auto" value={methodId} onChange={(e) => setMethod(e.target.value)}>
              {used.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
            </select>
          </label>
        )}
        {targets.length > 1 && (
          <label className="small row">
            Target
            <select className="!w-auto" value={target} onChange={(e) => setTarget(Number(e.target.value))}>
              {targets.map((t) => <option key={t} value={t}>{percent(t)}%</option>)}
            </select>
          </label>
        )}
      </div>
      {(["site", "subgroup"] as const).map((grouping) => {
        const data = rows
          .filter((r) => r.grouping === grouping && r.method === methodId && r.target === target)
          .map((r) => ({
            group: `${r.group} (n=${r.n})`, x: percent(r.coverage),
            ci: [Math.round((r.coverage - r.ciLow) * 1000) / 10, Math.round((r.ciHigh - r.coverage) * 1000) / 10],
          }));
        if (!data.length) return null;
        return (
          <div key={grouping}>
            <p className="small mb-1"><strong>By {grouping}</strong>: {method.label}, target {percent(target)}% (dashed)</p>
            <Frame height={76 + 40 * data.length}>
              <ScatterChart aria-label="Coverage for each group. Use arrow keys to read values; the table below has them all." margin={margin}>
                <CartesianGrid stroke="var(--grid)" horizontal={false} />
                <XAxis {...axis} type="number" dataKey="x" domain={range} ticks={ticks(range)} allowDataOverflow name="Coverage" label={xTitle("Measured coverage (%)")} />
                <YAxis {...axis} type="category" dataKey="group" width={130} reversed allowDuplicatedCategory={false} />
                <ReferenceLine {...reference} x={percent(target)} />
                <Tooltip {...tooltip} cursor={false} formatter={(v, name) => (name === "Coverage" ? `${v}%` : String(v))} />
                <Scatter data={data} name={method.label} fill={colour(method)} shape={shape(method)} isAnimationActive={false}>
                  <ErrorBar isAnimationActive={false} dataKey="ci" direction="x" stroke={colour(method)} width={6} strokeWidth={1.5} />
                </Scatter>
              </ScatterChart>
            </Frame>
          </div>
        );
      })}
    </>
  );
}

const CHARTS = { coverage: Coverage, setSize: SetSize, abstention: Abstention, calibration: Calibration, subgroups: Subgroups };

export default function ResultChart({ kind, rows, methods }: Props) {
  const Chart = CHARTS[kind] as (props: { rows: unknown[]; methods: Method[] }) => React.ReactElement;
  const present = methods.filter((m) => (rows as { method: string }[]).some((r) => r.method === m.id));
  return <Chart rows={rows} methods={present} />;
}
