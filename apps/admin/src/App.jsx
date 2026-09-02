import { useState, useEffect } from "react";
import { THEME, CSS, Divider, Button, AuthProvider, useAuth } from "@kiama/shared";
import { AgentDashboard } from "./components/secure/AgentDashboard";
import { PlatformOverview } from "./components/secure/PlatformOverview";
import { OrganizerManager } from "./components/secure/OrganizerManager";
import { AgentManager } from "./components/secure/AgentManager";
import { CommandPalette } from "./components/secure/CommandPalette";
import { AuthModal } from "./components/auth/AuthModal";
import { MFAChallenge } from "./components/auth/MFAChallenge";
import { MFASetupModal } from "./components/auth/MFASetupModal";
import { LogOut } from "lucide-react";



function AppContent() {
  const { user, logout, loading, mfaVerify } = useAuth();
  const [activeView, setActiveView] = useState("overview");
  const [cmdOpen, setCmdOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [mfaModalOpen, setMfaModalOpen] = useState(false);

  useEffect(() => {
    if (user?.role === "agent") {
      setActiveView("agent");
    } else if (user?.role === "admin") {
      setActiveView(prev => (prev === "agent" ? "overview" : prev));
    }
  }, [user]);

  useEffect(() => {
    const handler = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setCmdOpen((o) => !o);
      }
      if (e.key === "Escape") {
        setCmdOpen(false);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const navItems = [
    { id: "overview", label: "Platform Overview", icon: "🌐", roles: ["admin"] },
    { id: "organizers", label: "Organizers", icon: "🏢", roles: ["admin"] },
    { id: "field-agents", label: "Field Agents", icon: "🛡️", roles: ["admin"] },
    { id: "agent", label: "Security Terminal", icon: "⚡", roles: ["admin", "agent"] },
  ];

  const filteredNav = navItems.filter(item => 
    user && item.roles.includes(user.role)
  );



  if (loading) return (
    <div style={{ height: "100vh", background: "#0A0A0A", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ color: THEME.emerald, fontSize: 24, fontWeight: 900 }}>KIAMA...</div>
    </div>
  );

  return (
    <div style={{ 
      minHeight: "100vh", 
      background: THEME.obsidian, 
      color: THEME.textPrimary, 
      fontFamily: "'Syne', sans-serif" 
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&family=Cabinet+Grotesk:wght@400;500;700;800&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        html, body, #root {
          width: 100%;
          max-width: 100%;
          overflow-x: hidden !important;
          position: relative;
          background: #0A0A0A;
        }
        img, svg, video, canvas {
          max-width: 100%;
          height: auto;
        }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-thumb { background: #222830; border-radius: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        
        @media (max-width: 768px) {
          .nav-label { display: none; }
          .nav-logo-text { display: none; }
          .search-kbd { display: none; }
          .search-text { display: none; }
          .nav-container { padding: 0 12px !important; }
          .main-content { padding: 20px 12px !important; max-width: 100vw !important; overflow-x: hidden !important; }
          .footer-container { flex-direction: column; gap: 20px; text-align: center; }
          .hero-title { font-size: clamp(28px, 7vw, 36px) !important; }
          .nav-items { gap: 0 !important; }
        }
      `}</style>

      {cmdOpen && <CommandPalette onClose={() => setCmdOpen(false)} />}
      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
      <MFASetupModal isOpen={mfaModalOpen} onClose={() => setMfaModalOpen(false)} />

      {/* Navigation Bar */}
      <nav className="nav-container" style={{
        position: "sticky",
        top: 0,
        zIndex: 100,
        background: THEME.charcoal,
        borderBottom: `1px solid ${THEME.glassBorder}`,
        padding: "0 24px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        height: 64,
        backdropFilter: "blur(20px)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "clamp(8px, 4vw, 32px)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ 
              width: 32, height: 32, borderRadius: 8, 
              background: THEME.emerald, 
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 18, fontWeight: 900, color: "#fff"
            }}>N</div>
            <span className="nav-logo-text" style={{ fontSize: 18, fontWeight: 800, letterSpacing: "-0.03em" }}>
              KIAMA<span style={{ color: THEME.emerald }}>{user?.role === "admin" ? "ADMIN" : "PROTOCOL"}</span>
            </span>
          </div>

          <div className="nav-items" style={{ display: "flex", gap: 4 }}>
            {filteredNav.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveView(item.id)}
                title={item.label}
                style={{
                  padding: "8px clamp(8px, 2vw, 16px)",
                  borderRadius: 8,
                  border: "none",
                  cursor: "pointer",
                  fontSize: 13,
                  fontWeight: 600,
                  fontFamily: "'Syne', sans-serif",
                  background: activeView === item.id ? THEME.surface3 : "transparent",
                  color: activeView === item.id ? THEME.textPrimary : THEME.textSecondary,
                  transition: "all 0.2s",
                  display: "flex",
                  alignItems: "center",
                  gap: 8
                }}
              >
                <span style={{ fontSize: 16 }}>{item.icon}</span>
                <span className="nav-label">{item.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button
            onClick={() => setCmdOpen(true)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "8px 12px",
              background: THEME.glass,
              border: `1px solid ${THEME.glassBorder}`,
              borderRadius: 8,
              cursor: "pointer",
              color: THEME.textMuted,
              fontSize: 12,
              fontFamily: "'Syne', sans-serif",
              transition: "all 0.2s",
            }}
          >
            <span>🔍</span>
            <span className="search-text">Search...</span>
            <kbd className="search-kbd" style={{ 
              background: THEME.surface, 
              border: `1px solid ${THEME.glassBorder}`, 
              borderRadius: 4, 
              padding: "2px 6px", 
              fontSize: 10, 
              ...CSS.mono 
            }}>⌘K</kbd>
          </button>

          {user ? (
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <button
                onClick={() => setMfaModalOpen(true)}
                title="Configure 2FA Authenticator App"
                style={{
                  padding: "6px 10px",
                  borderRadius: 8,
                  border: `1px solid ${THEME.emeraldBorder}`,
                  background: THEME.emeraldBg,
                  color: THEME.emerald,
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 5,
                  fontFamily: "'Syne', sans-serif"
                }}
              >
                <span>🔐</span>
                <span className="nav-label">2FA Setup</span>
              </button>

              <div className="nav-label" style={{ textAlign: "right" }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: THEME.textPrimary }}>{user.full_name?.split(' ')[0] || user.email.split('@')[0]}</div>
                <div style={{ fontSize: 9, color: THEME.emerald, textTransform: "uppercase", fontWeight: 800 }}>{user.role}</div>
              </div>
              <button
                onClick={logout}
                style={{
                  width: 32, height: 32, borderRadius: 8, border: `1px solid ${THEME.glassBorder}`,
                  background: THEME.surface, color: THEME.textMuted, display: "flex", alignItems: "center", justifyContent: "center",
                  cursor: "pointer", transition: "all 0.2s"
                }}
              >
                <LogOut size={14} />
              </button>
            </div>
          ) : (
            <button
              onClick={() => setAuthModalOpen(true)}
              style={{
                padding: "8px 16px",
                background: THEME.emerald,
                color: "#fff",
                border: "none",
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
                fontFamily: "'Syne', sans-serif"
              }}
            >
              Sign In
            </button>
          )}
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="main-content" style={{ 
        maxWidth: 1200, 
        margin: "0 auto", 
        padding: "clamp(20px, 4vw, 40px) clamp(12px, 3vw, 24px)",
        minHeight: "calc(100vh - 64px)"
      }}>
        {user && (user.role === "admin" || user.role === "agent") && (
          user.mfa_secret && !user.mfa_verified ? (
            <div style={{ display: "flex", justifyContent: "center", padding: "40px 20px" }}>
              <MFAChallenge onVerify={mfaVerify} onCancel={logout} />
            </div>
          ) : (
            <>
              {activeView === "overview" && user.role === "admin" && (
                <PlatformOverview onNavigate={setActiveView} />
              )}
              {activeView === "organizers" && user.role === "admin" && (
                <OrganizerManager />
              )}
              {activeView === "field-agents" && user.role === "admin" && (
                <AgentManager />
              )}
              {activeView === "agent" && (
                <div style={{ maxWidth: 760, margin: "0 auto" }}>
                  <AgentDashboard />
                </div>
              )}
            </>
          )
        )}

        {user && user.role !== "admin" && user.role !== "agent" && (
          <div style={{ textAlign: "center", padding: "80px 20px" }}>
            <div style={{ fontSize: 40, marginBottom: 20 }}>🚫</div>
            <h2 style={{ marginBottom: 10 }}>Unauthorized Access</h2>
            <p style={{ color: THEME.textSecondary, marginBottom: 24 }}>This terminal is restricted to authorized personnel only.</p>
            <Button variant="ghost" onClick={logout}>Sign Out</Button>
          </div>
        )}

        {!user && !loading && (
          <div style={{ textAlign: "center", padding: "80px 20px" }}>
            <div style={{ 
              width: 56, height: 56, borderRadius: 16, 
              background: THEME.glass, border: `1px solid ${THEME.glassBorder}`,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 24, margin: "0 auto 20px"
            }}>
              🛡️
            </div>
            <h2 style={{ marginBottom: 12, fontSize: 24, fontWeight: 800 }}>KIAMA Operations Terminal</h2>
            <p style={{ color: THEME.textSecondary, marginBottom: 24, maxWidth: 420, margin: "0 auto 24px", fontSize: 13, lineHeight: 1.6 }}>
              Authorized verification gateway for event security, hardware verification, and gate personnel.
            </p>
            <button 
              onClick={() => setAuthModalOpen(true)}
              style={{ 
                padding: "12px 28px", 
                background: THEME.emerald, 
                color: "#fff", 
                border: "none", 
                borderRadius: 10, 
                cursor: "pointer", 
                fontWeight: 700,
                fontSize: 13,
                fontFamily: "'Syne', sans-serif"
              }}
            >
              Sign In to Terminal
            </button>
          </div>
        )}

      </main>

      {/* Footer */}
      <footer style={{
        padding: "60px 24px",
        borderTop: `1px solid ${THEME.glassBorder}`,
        background: THEME.charcoal,
        marginTop: 40
      }}>
        <div className="footer-container" style={{ maxWidth: 1200, margin: "0 auto", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: 12, color: THEME.textMuted }}>
            © 2025 KIAMA Ticketing Protocol.
          </div>
          <div style={{ display: "flex", gap: 20 }}>
            {["Privacy", "Terms", "Support"].map(l => (
              <a key={l} href="#" style={{ fontSize: 12, color: THEME.textMuted, textDecoration: "none" }}>{l}</a>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
