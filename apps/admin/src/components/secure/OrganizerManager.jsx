import { useState, useEffect } from "react";
import { THEME, CSS, api, Badge, Button, SectionLabel, Input } from "@kiama/shared";

export function OrganizerManager() {
  const [organizers, setOrganizers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  const fetchOrganizers = async () => {
    setIsLoading(true);
    try {
      const res = await api.get("/agent/organizers");
      setOrganizers(res.data);
    } catch (err) {
      console.error("Failed to load organizers", err);
      setError("Failed to load organizer directory.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOrganizers();
  }, []);

  const handleToggleVerify = async (userId, currentStatus) => {
    setUpdatingId(userId);
    try {
      await api.post(`/agent/organizers/${userId}/verify?verify=${!currentStatus}`);
      setOrganizers(prev => prev.map(o => o.id === userId ? { ...o, is_verified: !currentStatus } : o));
    } catch (err) {
      console.error("Failed to update organizer verification", err);
      alert("Failed to update organizer status.");
    } finally {
      setUpdatingId(null);
    }
  };

  const fmt = (n) => (n || 0).toLocaleString("en-KE");

  const filtered = organizers.filter(o => 
    o.email.toLowerCase().includes(search.toLowerCase()) || 
    (o.full_name && o.full_name.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, width: "100%", maxWidth: "100%" }}>
      <div style={{
        ...CSS.glassPanel,
        padding: "clamp(16px, 3.5vw, 22px)",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 14
      }}>
        <div>
          <div style={{ fontSize: 10, color: THEME.emerald, fontWeight: 800, letterSpacing: "0.15em", textTransform: "uppercase", marginBottom: 4 }}>
            Partner Directory
          </div>
          <div style={{ fontSize: "clamp(20px, 4vw, 24px)", fontWeight: 800, color: THEME.textPrimary, ...CSS.display }}>
            Organizer Management
          </div>
          <div style={{ fontSize: 12, color: THEME.textSecondary, marginTop: 2 }}>
            Review, verify, and monitor event creators across Kiama Protocol
          </div>
        </div>
        <Button variant="ghost" onClick={fetchOrganizers} style={{ fontSize: 11 }}>
          ↻ Refresh List
        </Button>
      </div>

      <div style={{ width: "100%", maxWidth: 360 }}>
        <Input 
          label="Search Organizers" 
          placeholder="Filter by email or name..." 
          value={search} 
          onChange={setSearch} 
        />
      </div>

      {isLoading ? (
        <div style={{ padding: 40, textAlign: "center", color: THEME.textMuted }}>Loading Organizers...</div>
      ) : error ? (
        <div style={{ padding: 40, textAlign: "center", color: THEME.red }}>{error}</div>
      ) : filtered.length === 0 ? (
        <div style={{ padding: 40, textAlign: "center", color: THEME.textMuted, ...CSS.glassPanel }}>
          No organizers found matching your criteria.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {filtered.map((org) => (
            <div key={org.id} style={{
              ...CSS.glassPanel,
              padding: "16px 20px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 14,
              borderColor: org.is_verified ? THEME.glassBorder : THEME.goldBorder
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 220 }}>
                <div style={{
                  width: 44, height: 44, borderRadius: 12,
                  background: org.is_verified ? THEME.emeraldBg : THEME.goldBg,
                  border: `1px solid ${org.is_verified ? THEME.emeraldBorder : THEME.goldBorder}`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 16, fontWeight: 800,
                  color: org.is_verified ? THEME.emerald : THEME.gold
                }}>
                  {org.email.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 15, fontWeight: 700, color: THEME.textPrimary }}>
                      {org.full_name || org.email.split("@")[0]}
                    </span>
                    <Badge variant={org.is_verified ? "success" : "warning"}>
                      {org.is_verified ? "✓ Verified Partner" : "Pending Verification"}
                    </Badge>
                  </div>
                  <div style={{ fontSize: 12, color: THEME.textMuted, marginTop: 2, ...CSS.mono }}>
                    {org.email} · ID #{org.id}
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 24, flexWrap: "wrap" }}>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 10, color: THEME.textMuted, textTransform: "uppercase" }}>Events Hosted</div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: THEME.textPrimary, ...CSS.mono }}>{org.event_count}</div>
                </div>

                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 10, color: THEME.textMuted, textTransform: "uppercase" }}>Tickets Sold</div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: THEME.textPrimary, ...CSS.mono }}>{fmt(org.tickets_sold)}</div>
                </div>

                <div style={{ textAlign: "right", minWidth: 100 }}>
                  <div style={{ fontSize: 10, color: THEME.textMuted, textTransform: "uppercase" }}>Gross Volume</div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: THEME.emerald, ...CSS.mono }}>KES {fmt(org.total_revenue)}</div>
                </div>

                <Button
                  variant={org.is_verified ? "ghost" : "emerald"}
                  onClick={() => handleToggleVerify(org.id, org.is_verified)}
                  disabled={updatingId === org.id}
                  style={{ fontSize: 11, padding: "8px 14px" }}
                >
                  {updatingId === org.id ? "Updating..." : org.is_verified ? "Revoke Verification" : "Approve & Verify"}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
