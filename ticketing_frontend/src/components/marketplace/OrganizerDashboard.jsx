import { useState } from "react";
import { THEME, CSS } from "../../constants/theme";
import { Button } from "../common/Button";
import { SectionLabel } from "../common/SectionLabel";
import { OrganizerStats } from "./OrganizerStats";
import { EventCreationStepper } from "./EventCreationStepper";

export function OrganizerDashboard() {
  const [view, setView] = useState("overview"); // overview | create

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
          <Button variant="emerald" onClick={() => setView("create")}>
            + Create New Event
          </Button>
        ) : (
          <Button variant="ghost" onClick={() => setView("overview")}>
            ← Back to Overview
          </Button>
        )}
      </div>

      {view === "overview" ? (
        <OrganizerStats />
      ) : (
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
    </div>
  );
}
