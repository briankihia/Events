import { useState } from "react";
import { THEME, CSS, useAuth, Badge } from "@kiama/shared";
import { Button } from "../common/Button";
import { SectionLabel } from "../common/SectionLabel";
import { OrganizerStats } from "./OrganizerStats";
import { EventCreationStepper } from "./EventCreationStepper";
import { StaffManagement } from "./StaffManagement";

export function OrganizerDashboard() {
  const [view, setView] = useState("overview"); // overview | create | staff
  const { user } = useAuth();
  const isVerified = Boolean(user?.is_verified);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {/* Pending Verification Banner */}
      {!isVerified && (
        <div style={{
          ...CSS.glassPanel,
          padding: "clamp(16px, 3.5vw, 24px)",
          background: "linear-gradient(135deg, rgba(234, 179, 8, 0.08) 0%, rgba(10, 10, 10, 0.7) 100%)",
          border: `1px solid ${THEME.gold}44`,
          display: "flex",
          flexDirection: "column",
          gap: 12
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{
                width: 36, height: 36, borderRadius: 10,
                background: THEME.goldBg, border: `1px solid ${THEME.goldBorder}`,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 16
              }}>
                ⏳
              </div>
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: THEME.gold }}>
                  Account Pending Administrator Approval
                </div>
                <div style={{ fontSize: 12, color: THEME.textSecondary, marginTop: 2 }}>
                  Application Status: <strong style={{ color: THEME.gold }}>Under Security Review</strong>
                </div>
              </div>
            </div>
            <Badge variant="warning">Approval Required</Badge>
          </div>

          <p style={{ fontSize: 13, color: THEME.textSecondary, lineHeight: 1.6 }}>
            Your application to publish events on the Kiama Protocol has been submitted. For platform integrity, anti-scalping verification, and compliance, an administrator must verify your account before you can create public events, deploy ticket tiers, or assign venue ushers.
          </p>

          <div style={{ display: "flex", gap: 16, flexWrap: "wrap", paddingTop: 8, borderTop: `1px solid ${THEME.glassBorder}`, fontSize: 12 }}>
            <span style={{ color: THEME.emerald }}>✓ Identity Registered</span>
            <span style={{ color: THEME.gold }}>⏳ Admin Clearance in Progress</span>
            <span style={{ color: THEME.textMuted }}>🔒 Event Deployment Locked</span>
          </div>
        </div>
      )}

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 14 }}>
        <div>
          <div style={{ fontSize: 24, fontWeight: 700, color: THEME.textPrimary, ...CSS.display }}>
            Organizer Portal
          </div>
          <div style={{ fontSize: 13, color: THEME.textSecondary, marginTop: 4 }}>
            Manage your high-security event ecosystem
          </div>
        </div>
        {view === "overview" ? (
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Button 
              variant="ghost" 
              onClick={() => isVerified && setView("staff")}
              disabled={!isVerified}
              style={{ opacity: !isVerified ? 0.5 : 1, cursor: !isVerified ? "not-allowed" : "pointer" }}
            >
              Manage Team
            </Button>
            <Button 
              variant="emerald" 
              onClick={() => isVerified && setView("create")}
              disabled={!isVerified}
              style={{ opacity: !isVerified ? 0.5 : 1, cursor: !isVerified ? "not-allowed" : "pointer" }}
            >
              {isVerified ? "+ Create New Event" : "🔒 Create Event (Locked)"}
            </Button>
          </div>
        ) : (
          <Button variant="ghost" onClick={() => setView("overview")}>
            ← Back to Overview
          </Button>
        )}
      </div>

      {view === "overview" && <OrganizerStats />}
      
      {view === "create" && isVerified && (
        <div style={{ maxWidth: 800, margin: "0 auto", width: "100%" }}>
          <div style={{ marginBottom: 24 }}>
            <SectionLabel>New Event Deployment</SectionLabel>
            <div style={{ fontSize: 13, color: THEME.textSecondary, marginTop: 8 }}>
              Deploying an event requires mandatory KIAMA Secure protocol binding.
            </div>
          </div>
          <EventCreationStepper onComplete={() => setView("overview")} />
        </div>
      )}

      {view === "staff" && isVerified && (
        <div style={{ maxWidth: 900, margin: "0 auto", width: "100%" }}>
          <div style={{ marginBottom: 24 }}>
            <SectionLabel>KIAMA Field Agents & Staff</SectionLabel>
          </div>
          <StaffManagement />
        </div>
      )}
    </div>
  );
}

