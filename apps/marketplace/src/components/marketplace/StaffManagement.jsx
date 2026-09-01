import { useState, useEffect } from "react";
import { THEME, CSS, api } from "@kiama/shared";
import { Button } from "../common/Button";
import { Input } from "../common/Input";
import { SectionLabel } from "../common/SectionLabel";
// import api from "../../utils/api"; // Handled by shared package above

export function StaffManagement() {
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState("");
  const [staff, setStaff] = useState([]);
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    if (selectedEventId) {
      fetchStaff(selectedEventId);
    } else {
      setStaff([]);
    }
  }, [selectedEventId]);

  const fetchEvents = async () => {
    try {
      const res = await api.get("/organizer/my-events");
      setEvents(res.data);
      if (res.data.length > 0) {
        setSelectedEventId(res.data[0].id);
      }
    } catch (err) {
      console.error("Failed to fetch events", err);
    }
  };

  const fetchStaff = async (eventId) => {
    try {
      const res = await api.get(`/organizer/events/${eventId}/staff`);
      setStaff(res.data);
    } catch (err) {
      console.error("Failed to fetch staff", err);
    }
  };

  const handleAddStaff = async (e) => {
    e.preventDefault();
    if (!email || !selectedEventId) return;

    setIsLoading(true);
    setError("");
    try {
      await api.post(`/organizer/events/${selectedEventId}/staff`, { email });
      setEmail("");
      fetchStaff(selectedEventId);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to add staff member.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveStaff = async (staffId) => {
    if (!window.confirm("Are you sure you want to remove this staff member?")) return;
    try {
      await api.delete(`/organizer/events/${selectedEventId}/staff/${staffId}`);
      fetchStaff(selectedEventId);
    } catch (err) {
      console.error("Failed to remove staff", err);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <style>{`
        .staff-form-grid {
          display: flex;
          gap: 12px;
          margin-bottom: 24px;
          align-items: flex-end;
          flex-wrap: wrap;
        }
        .staff-event-select {
          flex: 1;
          min-width: 240px;
        }
        .staff-add-form {
          flex: 1.5;
          min-width: 280px;
        }
        @media (max-width: 640px) {
          .staff-form-grid {
            flex-direction: column;
            align-items: stretch;
          }
          .staff-event-select, .staff-add-form {
            width: 100%;
            min-width: 0;
          }
          .staff-add-row {
            flex-direction: column;
            align-items: stretch;
          }
          .staff-add-row button {
            width: 100%;
            padding: 12px !important;
          }
        }
      `}</style>
      <div style={{ ...CSS.glassPanel, padding: "clamp(16px, 4vw, 24px)" }}>
        <SectionLabel>Assign Event Staff (Ushers)</SectionLabel>
        <p style={{ fontSize: 13, color: THEME.textSecondary, marginBottom: 20 }}>
          Assign trusted personnel to scan tickets at the gate. They will only have access during the event window.
        </p>

        <div className="staff-form-grid">
          <div className="staff-event-select">
            <label style={{ fontSize: 11, color: THEME.textSecondary, letterSpacing: "0.06em", display: "block", marginBottom: 5 }}>Select Event</label>
            <select 
              value={selectedEventId} 
              onChange={(e) => setSelectedEventId(e.target.value)}
              style={{
                width: "100%",
                background: THEME.glass,
                border: `1px solid ${THEME.glassBorder}`,
                borderRadius: 8,
                padding: "10px 13px",
                color: THEME.textPrimary,
                fontSize: 13,
                fontFamily: "'Syne', sans-serif",
                outline: "none",
              }}
            >
              {events.map(e => (
                <option key={e.id} value={e.id}>{e.title}</option>
              ))}
            </select>
          </div>
          <div className="staff-add-form">
            <form onSubmit={handleAddStaff} className="staff-add-row" style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
              <div style={{ flex: 1 }}>
                <Input 
                  label="Staff Email" 
                  placeholder="usher@example.com" 
                  value={email} 
                  onChange={setEmail}
                  required
                />
              </div>
              <Button variant="emerald" type="submit" disabled={isLoading || !selectedEventId}>
                {isLoading ? "Adding..." : "Add Staff"}
              </Button>
            </form>
          </div>
        </div>

        {error && (
          <div style={{ padding: 12, background: "rgba(239, 68, 68, 0.1)", border: "1px solid rgba(239, 68, 68, 0.2)", borderRadius: 8, color: "#ef4444", fontSize: 12, marginBottom: 20 }}>
            {error}
          </div>
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <SectionLabel style={{ fontSize: 11 }}>Active Assignments</SectionLabel>
          {staff.length === 0 ? (
            <div style={{ padding: 20, textAlign: "center", color: THEME.textMuted, fontSize: 13, border: `1px dashed ${THEME.glassBorder}`, borderRadius: 8 }}>
              No staff assigned to this event yet.
            </div>
          ) : (
            staff.map((s) => (
              <div key={s.id} style={{ 
                ...CSS.glassPanel, 
                padding: "12px 16px", 
                display: "flex", 
                justifyContent: "space-between", 
                alignItems: "center",
                background: "rgba(255,255,255,0.03)"
              }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: THEME.textPrimary }}>{s.full_name}</div>
                  <div style={{ fontSize: 12, color: THEME.textMuted }}>{s.email}</div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <span style={{ 
                    fontSize: 10, 
                    padding: "4px 8px", 
                    borderRadius: 4, 
                    background: THEME.emeraldBg, 
                    color: THEME.emerald,
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                    fontWeight: 700
                  }}>
                    {s.role}
                  </span>
                  <button 
                    onClick={() => handleRemoveStaff(s.id)}
                    style={{ background: "transparent", border: "none", color: "#ef4444", cursor: "pointer", fontSize: 12 }}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div style={{ ...CSS.glassPanel, padding: 16, borderLeft: `3px solid ${THEME.gold}` }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: THEME.gold, marginBottom: 4 }}>Security Protocol Info</div>
        <div style={{ fontSize: 12, color: THEME.textSecondary, lineHeight: 1.5 }}>
          Ushers must log in to the **KIAMA Scanner App** using their registered email. 
          Assignments are only active 4 hours before the event starts and expire automatically 12 hours after.
        </div>
      </div>
    </div>
  );
}
