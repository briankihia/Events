import { useState, useEffect } from "react";
import { THEME, CSS, api, Badge, Button, SectionLabel } from "@kiama/shared";
import { Sparkline } from "../marketplace/Sparkline";

export function PlatformOverview({ onNavigate }) {
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchOverview = async () => {
    setIsLoading(true);
    try {
      const res = await api.get("/agent/platform-overview");
      setData(res.data);
    } catch (err) {
      console.error("Failed to load platform overview", err);
      setError("Failed to load platform metrics.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  const fmt = (n) => (n || 0).toLocaleString("en-KE");

  if (isLoading) {
    return (
      <div style={{ padding: 40, textAlign: "center", color: THEME.textMuted }}>
        Loading Platform Mission Control...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div style={{ padding: 40, textAlign: "center", color: THEME.red }}>
        {error || "Unable to load dashboard data."}
      </div>
    );
  }

  const { total_revenue, total_tickets_sold, total_capacity, total_events, total_organizers, bound_rate, distribution, security_stats, events } = data;

  const totalIssued = distribution.total || 1;
  const boundPct = bound_rate;
  const r = 28, circ = 2 * Math.PI * r;
  const boundDash = (boundPct / 100) * circ;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, width: "100%", maxWidth: "100%" }}>
      {/* Top Banner */}
      <div style={{
        ...CSS.glassPanel,
        padding: "clamp(16px, 3.5vw, 22px)",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 14,
        background: "linear-gradient(135deg, rgba(16, 185, 129, 0.08) 0%, rgba(10, 10, 10, 0.7) 100%)",
        border: `1px solid ${THEME.emerald}44`
      }}>
        <div>
          <div style={{ fontSize: 10, color: THEME.emerald, fontWeight: 800, letterSpacing: "0.15em", textTransform: "uppercase", marginBottom: 4 }}>
            System Master Cockpit
          </div>
          <div style={{ fontSize: "clamp(20px, 4vw, 24px)", fontWeight: 800, color: THEME.textPrimary, ...CSS.display }}>
            Global Platform Overview
          </div>
          <div style={{ fontSize: 12, color: THEME.textSecondary, marginTop: 2 }}>
            Real-time telemetry across {total_events} live events & {total_organizers} authorized organizers
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="ghost" onClick={fetchOverview} style={{ fontSize: 11 }}>
            ↻ Refresh Metrics
          </Button>
          <Button variant="emerald" onClick={() => onNavigate("organizers")} style={{ fontSize: 11 }}>
            Manage Organizers →
          </Button>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 200px), 1fr))",
        gap: 12
      }}>
        {/* Total GMV */}
        <div style={{ ...CSS.glassPanel, padding: "18px 20px", display: "flex", flexDirection: "column", gap: 8, borderColor: THEME.emeraldBorder }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <SectionLabel style={{ marginBottom: 0 }}>Gross Revenue (GMV)</SectionLabel>
            <span style={{ fontSize: 10, padding: "2px 6px", borderRadius: 12, background: THEME.emeraldBg, color: THEME.emerald, ...CSS.mono, border: `1px solid ${THEME.emeraldBorder}` }}>
              Live
            </span>
          </div>
          <div style={{ fontSize: "clamp(22px, 5vw, 28px)", fontWeight: 800, color: THEME.textPrimary, ...CSS.mono }}>
            KES {fmt(total_revenue)}
          </div>
          <div style={{ fontSize: 11, color: THEME.textMuted }}>Total primary ticket sales volume</div>
          <Sparkline data={[12, 18, 15, 24, 30, 28, 38]} color={THEME.emerald} height={32} />
        </div>

        {/* Tickets Sold */}
        <div style={{ ...CSS.glassPanel, padding: "18px 20px", display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <SectionLabel style={{ marginBottom: 0 }}>Total Tickets Sold</SectionLabel>
            <span style={{ fontSize: 10, color: THEME.textMuted, ...CSS.mono }}>
              {total_capacity > 0 ? `${((total_tickets_sold / total_capacity) * 100).toFixed(0)}% Cap` : "—"}
            </span>
          </div>
          <div style={{ fontSize: "clamp(22px, 5vw, 28px)", fontWeight: 800, color: THEME.textPrimary, ...CSS.mono }}>
            {fmt(total_tickets_sold)}
          </div>
          <div style={{ fontSize: 11, color: THEME.textMuted }}>Across {total_capacity} total capacity</div>
          <Sparkline data={[8, 14, 12, 19, 22, 26, 31]} color={THEME.blue} height={32} />
        </div>

        {/* Hardware Bound Rate */}
        <div style={{ ...CSS.glassPanel, padding: "18px 20px", display: "flex", flexDirection: "column", gap: 8, borderColor: THEME.emeraldBorder }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <SectionLabel style={{ marginBottom: 0 }}>Hardware Passkey Rate</SectionLabel>
            <Badge variant="success">Anti-Tamper Active</Badge>
          </div>
          <div style={{ fontSize: "clamp(22px, 5vw, 28px)", fontWeight: 800, color: THEME.emerald, ...CSS.mono }}>
            {bound_rate}%
          </div>
          <div style={{ fontSize: 11, color: THEME.textMuted }}>
            {distribution.bound} of {distribution.total} tickets bound to device
          </div>
          <div style={{ width: "100%", height: 4, background: "rgba(255,255,255,0.06)", borderRadius: 2, marginTop: "auto" }}>
            <div style={{ width: `${bound_rate}%`, height: "100%", background: THEME.emerald, borderRadius: 2 }} />
          </div>
        </div>

        {/* Security & Gate Health */}
        <div style={{ ...CSS.glassPanel, padding: "18px 20px", display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <SectionLabel style={{ marginBottom: 0 }}>Fraud & Scalping Blocked</SectionLabel>
            <Badge variant={security_stats.pending_kyc > 0 ? "warning" : "muted"}>
              {security_stats.pending_kyc} in Queue
            </Badge>
          </div>
          <div style={{ fontSize: "clamp(22px, 5vw, 28px)", fontWeight: 800, color: THEME.gold, ...CSS.mono }}>
            {security_stats.fraud_attempts_blocked}
          </div>
          <div style={{ fontSize: 11, color: THEME.textMuted }}>
            Gate Entry Pass Rate: <strong style={{ color: THEME.emerald }}>{security_stats.gate_pass_rate}%</strong>
          </div>
          <Button variant="ghost" onClick={() => onNavigate("agent")} style={{ fontSize: 10, padding: "4px 8px", marginTop: "auto" }}>
            Open Security Queue →
          </Button>
        </div>
      </div>

      {/* Middle Section: Ticket Distribution & Gate Activity */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))", gap: 12 }}>
        {/* Ticket Distribution Card */}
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
          <div style={{ flex: 1, minWidth: 160 }}>
            <SectionLabel style={{ marginBottom: 10 }}>Global Ticket Distribution</SectionLabel>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {[
                { label: "Hardware Bound", val: distribution.bound, color: THEME.emerald },
                { label: "Unassigned", val: distribution.unassigned, color: THEME.gold },
                { label: "Used / Checked-in", val: distribution.used, color: THEME.blue },
                { label: "Pending Agent Review", val: distribution.pending_verification, color: THEME.red },
              ].map(row => (
                <div key={row.label} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ width: 8, height: 8, borderRadius: "50%", background: row.color, flexShrink: 0 }} />
                  <span style={{ fontSize: 11, color: THEME.textSecondary, flex: 1 }}>{row.label}</span>
                  <span style={{ fontSize: 11, color: THEME.textPrimary, ...CSS.mono, fontWeight: 600 }}>{fmt(row.val)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Live Gate Ops Feed */}
        <div style={{ ...CSS.glassPanel, padding: "18px 20px", display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <SectionLabel style={{ marginBottom: 0 }}>Gate Ingress & Infrastructure</SectionLabel>
            <span style={{ fontSize: 10, color: THEME.emerald, ...CSS.mono }}>● All Services Operational</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 4 }}>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 12px", background: "rgba(255,255,255,0.02)", borderRadius: 8, border: `1px solid ${THEME.glassBorder}` }}>
              <span style={{ fontSize: 12, color: THEME.textSecondary }}>WebAuthn Dynamic QR Refresh:</span>
              <span style={{ fontSize: 12, color: THEME.emerald, ...CSS.mono, fontWeight: 600 }}>15s Interval (Active)</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 12px", background: "rgba(255,255,255,0.02)", borderRadius: 8, border: `1px solid ${THEME.glassBorder}` }}>
              <span style={{ fontSize: 12, color: THEME.textSecondary }}>Biometric Challenge Engine:</span>
              <span style={{ fontSize: 12, color: THEME.emerald, ...CSS.mono, fontWeight: 600 }}>Zero-Knowledge (OK)</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 12px", background: "rgba(255,255,255,0.02)", borderRadius: 8, border: `1px solid ${THEME.glassBorder}` }}>
              <span style={{ fontSize: 12, color: THEME.textSecondary }}>Incident Resolution Queue:</span>
              <span style={{ fontSize: 12, color: security_stats.pending_kyc > 0 ? THEME.gold : THEME.emerald, ...CSS.mono, fontWeight: 600 }}>
                {security_stats.pending_kyc} Open · {security_stats.resolved_kyc} Resolved
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Global Event Roster */}
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <SectionLabel style={{ marginBottom: 0 }}>Platform Events Performance</SectionLabel>
          <span style={{ fontSize: 11, color: THEME.textMuted, ...CSS.mono }}>{events.length} Events Total</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {events.map((ev) => (
            <div key={ev.id} style={{
              ...CSS.glassPanel,
              padding: "14px 16px",
              display: "flex",
              alignItems: "center",
              gap: 14,
              flexWrap: "wrap"
            }}>
              <div style={{
                width: 40, height: 40, borderRadius: 10, background: THEME.glass, flexShrink: 0,
                border: `1px solid ${THEME.glassBorder}`, display: "flex", alignItems: "center",
                justifyContent: "center", fontSize: 16
              }}>
                {ev.category === "Music" ? "🎵" : ev.category === "Tech" ? "⚡" : ev.category === "Sports" ? "🏆" : "🎟️"}
              </div>

              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 14, fontWeight: 700, color: THEME.textPrimary }}>{ev.title}</span>
                  <Badge variant={ev.security_policy_accepted ? "success" : "muted"}>
                    {ev.security_policy_accepted ? "Secure Policy" : "Standard"}
                  </Badge>
                </div>
                <div style={{ fontSize: 11, color: THEME.textMuted, marginTop: 3 }}>
                  Organizer: <span style={{ color: THEME.textSecondary }}>{ev.organizer_email}</span> · {ev.venue}
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6 }}>
                  <div style={{ flex: 1, height: 4, borderRadius: 2, background: "rgba(255,255,255,0.06)", maxWidth: 160 }}>
                    <div style={{ width: `${Math.min(100, ev.sold_percentage)}%`, height: "100%", borderRadius: 2, background: THEME.emerald }} />
                  </div>
                  <span style={{ fontSize: 10, color: THEME.textSecondary, ...CSS.mono }}>
                    {ev.sold_count}/{ev.capacity} sold ({ev.sold_percentage}%)
                  </span>
                </div>
              </div>

              <div style={{ textAlign: "right", flexShrink: 0, minWidth: 120 }}>
                <div style={{ fontSize: 15, fontWeight: 700, color: THEME.textPrimary, ...CSS.mono }}>
                  KES {fmt(ev.revenue)}
                </div>
                <div style={{ fontSize: 10, color: THEME.textMuted, marginTop: 2 }}>Gross Volume</div>
              </div>
            </div>
          ))}

          {events.length === 0 && (
            <div style={{ padding: 30, textAlign: "center", color: THEME.textMuted, ...CSS.glassPanel }}>
              No events found on the platform.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
