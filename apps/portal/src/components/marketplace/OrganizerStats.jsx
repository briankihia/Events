import { useState, useEffect } from "react";
import { THEME, CSS, api } from "@kiama/shared";
import { SectionLabel } from "../common/SectionLabel";
import { Badge } from "../common/Badge";
import { Sparkline } from "./Sparkline";
// import api from "../../utils/api"; // Handled by shared package above

export function OrganizerStats() {
  const [stats, setStats] = useState(null);
  const [events, setEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const [statsRes, eventsRes] = await Promise.all([
          api.get("/organizer/analytics"),
          api.get("/organizer/my-events")
        ]);
        setStats(statsRes.data);
        setEvents(eventsRes.data);
      } catch (err) {
        setError("Failed to load organizer data.");
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  const fmt = n => (n || 0).toLocaleString("en-KE");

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

  if (isLoading) return (
    <div style={{ padding: 40, textAlign: "center", color: THEME.textMuted }}>Loading Analytics...</div>
  );

  if (error) return (
    <div style={{ padding: 40, textAlign: "center", color: "#ef4444" }}>{error}</div>
  );

  const S = stats;
  const distribution = S.distribution;
  const total = distribution.unassigned + distribution.bound;
  const pctBound = total > 0 ? (distribution.bound / total) * 100 : 0;
  const r = 28, circ = 2 * Math.PI * r;
  const boundDash = (pctBound / 100) * circ;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ 
        display: "grid", 
        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 200px), 1fr))", 
        gap: 10 
      }}>
        <StatCard
          label="Total Revenue" value={`KES ${fmt(S.total_revenue)}`}
          change={12} spark={S.sparkline || [0,0,0,0]} sparkColor={THEME.emerald}
        />
        <StatCard
          label="Tickets Sold" value={fmt(S.tickets_sold)}
          change={8} spark={(S.sparkline || [0,0,0,0]).map(v => Math.round(v * 0.7))} sparkColor={THEME.blue}
        />
        <StatCard
          label="Transfer Velocity" value={`1.2x`}
          change={5} sub="avg transfers per ticket"
          spark={[10, 15, 12, 18, 22, 19, 25]} sparkColor={THEME.gold}
        />
      </div>

      {/* Ticket Distribution */}
      <div style={{ ...CSS.glassPanel, padding: "18px 20px", display: "flex", alignItems: "center", flexWrap: "wrap", gap: 20 }}>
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
              { label: "Bound to Device", val: distribution.bound, color: THEME.emerald, pct: pctBound },
              { label: "Unassigned", val: distribution.unassigned, color: THEME.gold, pct: 100 - pctBound },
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
        {events.map(ev => {
          // Aggregate sold tickets from tiers
          const totalTickets = ev.tiers.reduce((acc, t) => acc + t.capacity, 0);
          const soldTickets = ev.tiers.reduce((acc, t) => acc + t.sold_count, 0);
          const soldPct = totalTickets > 0 ? (soldTickets / totalTickets) * 100 : 0;
          
          return (
            <div key={ev.id} style={{
              ...CSS.glassPanel, padding: "13px 16px", display: "flex", alignItems: "center", gap: 14,
            }}>
              <div style={{
                width: 40, height: 40, borderRadius: 9, background: THEME.glass, flexShrink: 0,
                border: `1px solid ${THEME.glassBorder}`, display: "flex", alignItems: "center",
                justifyContent: "center", fontSize: 16,
              }}>
                {ev.category === "Music" ? "🎵" : ev.category === "Tech" ? "⚡" : ev.category === "Sports" ? "🏆" : "🎟️"}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 500, color: THEME.textPrimary }}>{ev.title}</div>
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 5 }}>
                  <div style={{ flex: 1, height: 3, borderRadius: 2, background: "rgba(255,255,255,0.06)" }}>
                    <div style={{ width: `${soldPct}%`, height: "100%", borderRadius: 2, background: THEME.emerald, transition: "width 0.5s" }} />
                  </div>
                  <span style={{ fontSize: 10, color: THEME.textSecondary, ...CSS.mono, flexShrink: 0 }}>
                    {soldTickets}/{totalTickets}
                  </span>
                </div>
              </div>
              <Badge variant={ev.security_policy_accepted ? "success" : "slate"}>
                {ev.security_policy_accepted ? "Secure" : "Draft"}
              </Badge>
            </div>
          );
        })}
      </div>
    </div>
  );
}
