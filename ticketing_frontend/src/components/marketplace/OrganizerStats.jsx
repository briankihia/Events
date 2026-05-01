import { THEME, CSS } from "../../constants/theme";
import { SectionLabel } from "../common/SectionLabel";
import { Badge } from "../common/Badge";
import { Sparkline } from "./Sparkline";
import { ORGANIZER_STATS, EVENTS } from "../../data/mockData";

export function OrganizerStats() {
  const S = ORGANIZER_STATS;
  const fmt = n => n.toLocaleString("en-KE");

  const StatCard = ({ label, value, change, spark, sparkColor, sub, wide }) => (
    <div style={{
      ...CSS.glassPanel, padding: "18px 20px",
      gridColumn: wide ? "span 2" : "span 1",
      display: "flex", flexDirection: "column", gap: 10,
      borderColor: change > 0 ? THEME.emeraldBorder : change < 0 ? THEME.redBorder : THEME.glassBorder,
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <SectionLabel style={{ marginBottom: 6 }}>{label}</SectionLabel>
          <div style={{ fontSize: 26, fontWeight: 700, color: THEME.textPrimary, ...CSS.mono }}>
            {value}
          </div>
          {sub && <div style={{ fontSize: 11, color: THEME.textMuted, marginTop: 3 }}>{sub}</div>}
        </div>
        {change !== undefined && (
          <div style={{
            padding: "3px 9px", borderRadius: 20, fontSize: 11, fontWeight: 600,
            background: change > 0 ? THEME.emeraldBg : THEME.redBg,
            border: `1px solid ${change > 0 ? THEME.emeraldBorder : THEME.redBorder}`,
            color: change > 0 ? THEME.emerald : THEME.red,
            ...CSS.mono,
          }}>
            {change > 0 ? "+" : ""}{change}%
          </div>
        )}
      </div>
      {spark && <Sparkline data={spark} color={sparkColor || THEME.emerald} height={36} />}
    </div>
  );

  const total = S.boundToDevice + S.unassigned;
  const pctBound = (S.boundToDevice / total) * 100;
  const r = 28, circ = 2 * Math.PI * r;
  const boundDash = (pctBound / 100) * circ;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
        <StatCard
          label="Total Revenue" value={`KES ${(S.totalRevenue / 1_000_000).toFixed(2)}M`}
          change={S.revenueChange} spark={S.sparkline} sparkColor={THEME.emerald}
        />
        <StatCard
          label="Tickets Sold" value={fmt(S.ticketsSold)}
          change={S.soldChange} spark={S.sparkline.map(v => Math.round(v * 0.7))} sparkColor={THEME.blue}
        />
        <StatCard
          label="Transfer Velocity" value={`${S.transferVelocity}x`}
          change={S.tvChange} sub="avg transfers per ticket"
          spark={S.transferHistory} sparkColor={THEME.gold}
        />
      </div>

      {/* Ticket Distribution */}
      <div style={{ ...CSS.glassPanel, padding: "18px 20px", display: "flex", alignItems: "center", gap: 24 }}>
        <div style={{ flexShrink: 0 }}>
          <svg width="72" height="72" viewBox="0 0 72 72">
            <circle cx="36" cy="36" r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="6" />
            <circle cx="36" cy="36" r={r} fill="none" stroke={THEME.emerald} strokeWidth="6"
              strokeDasharray={`${boundDash} ${circ}`} strokeDashoffset={circ / 4}
              strokeLinecap="round" />
            <circle cx="36" cy="36" r={r} fill="none" stroke={THEME.gold} strokeWidth="6"
              strokeDasharray={`${circ - boundDash} ${circ}`}
              strokeDashoffset={circ / 4 - boundDash} strokeLinecap="round" />
          </svg>
        </div>
        <div style={{ flex: 1 }}>
          <SectionLabel style={{ marginBottom: 10 }}>Ticket Distribution</SectionLabel>
          <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
            {[
              { label: "Bound to Device", val: S.boundToDevice, color: THEME.emerald, pct: pctBound },
              { label: "Unassigned", val: S.unassigned, color: THEME.gold, pct: 100 - pctBound },
            ].map(row => (
              <div key={row.label} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: row.color, flexShrink: 0 }} />
                <span style={{ fontSize: 12, color: THEME.textSecondary, flex: 1 }}>{row.label}</span>
                <span style={{ fontSize: 12, color: THEME.textPrimary, ...CSS.mono }}>{fmt(row.val)}</span>
                <span style={{ fontSize: 11, color: THEME.textMuted, ...CSS.mono, minWidth: 38, textAlign: "right" }}>
                  {row.pct.toFixed(1)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <SectionLabel style={{ marginTop: 4 }}>My Events</SectionLabel>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {EVENTS.slice(0, 3).map(ev => {
          const soldPct = (ev.sold / ev.totalTickets) * 100;
          return (
            <div key={ev.id} style={{
              ...CSS.glassPanel, padding: "13px 16px", display: "flex", alignItems: "center", gap: 14,
            }}>
              <div style={{
                width: 40, height: 40, borderRadius: 9, background: ev.gradient, flexShrink: 0,
                border: `1px solid ${ev.accentColor}33`, display: "flex", alignItems: "center",
                justifyContent: "center", fontSize: 16,
              }}>
                {ev.category === "Music" ? "🎵" : ev.category === "Tech" ? "⚡" : ev.category === "Sports" ? "🏆" : "🎨"}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 500, color: THEME.textPrimary }}>{ev.name}</div>
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 5 }}>
                  <div style={{ flex: 1, height: 3, borderRadius: 2, background: "rgba(255,255,255,0.06)" }}>
                    <div style={{ width: `${soldPct}%`, height: "100%", borderRadius: 2, background: ev.accentColor, transition: "width 0.5s" }} />
                  </div>
                  <span style={{ fontSize: 10, color: THEME.textSecondary, ...CSS.mono, flexShrink: 0 }}>
                    {ev.sold}/{ev.totalTickets}
                  </span>
                </div>
              </div>
              <Badge variant={ev.verified ? "success" : "slate"}>{ev.verified ? "Verified" : "Pending"}</Badge>
            </div>
          );
        })}
      </div>
    </div>
  );
}
