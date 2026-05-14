import { useState } from "react";
import { THEME, CSS } from "../../constants/theme";
import { Button } from "../common/Button";
import { SectionLabel } from "../common/SectionLabel";
import { OrganizerStats } from "./OrganizerStats";
import { EventCreationStepper } from "./EventCreationStepper";
import { StaffManagement } from "./StaffManagement";

export function OrganizerDashboard() {
  const [view, setView] = useState("overview"); // overview | create | staff

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <div style={{ fontSize: 24, fontWeight: 700, color: THEME.textPrimary, ...CSS.display }}>
            Organizer Portal
          </div>
          <div style={{ fontSize: 13, color: THEME.textSecondary, marginTop: 4 }}>
            Manage your high-security event ecosystem
          </div>
        </div>
        {view === "overview" ? (
          <div style={{ display: "flex", gap: 12 }}>
            <Button variant="ghost" onClick={() => setView("staff")}>
              Manage Team
            </Button>
            <Button variant="emerald" onClick={() => setView("create")}>
              + Create New Event
            </Button>
          </div>
        ) : (
          <Button variant="ghost" onClick={() => setView("overview")}>
            ← Back to Overview
          </Button>
        )}
      </div>

      {view === "overview" && <OrganizerStats />}
      
      {view === "create" && (
        <div style={{ maxWidth: 800, margin: "0 auto", width: "100%" }}>
          <div style={{ marginBottom: 24 }}>
            <SectionLabel>New Event Deployment</SectionLabel>
            <div style={{ fontSize: 13, color: THEME.textSecondary, marginTop: 8 }}>
              Deploying an event requires mandatory Nexus Secure protocol binding.
            </div>
          </div>
          <EventCreationStepper onComplete={() => setView("overview")} />
        </div>
      )}

      {view === "staff" && (
        <div style={{ maxWidth: 900, margin: "0 auto", width: "100%" }}>
          <div style={{ marginBottom: 24 }}>
            <SectionLabel>Nexus Field Agents & Staff</SectionLabel>
          </div>
          <StaffManagement />
        </div>
      )}
    </div>
  );
}
