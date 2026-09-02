import { useState } from "react";
import { THEME, CSS, useAuth } from "@kiama/shared";
import { motion, AnimatePresence } from "framer-motion";
import { LogIn, UserPlus, X, Mail, Lock, User as UserIcon, ShieldCheck } from "lucide-react";
// import { useAuth } from "../../context/AuthContext";

export function AuthModal({ isOpen, onClose }) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState("buyer"); // buyer | organizer | agent
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  
  const { login, register } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      if (isLogin) {
        await login(email, password);
      } else {
        await register(email, password, fullName, role);
        setIsLogin(true); // Switch to login after registration
        return;
      }
      onClose();
    } catch (err) {
      setError(err.response?.data?.detail || "Authentication failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div style={{
        position: "fixed",
        inset: 0,
        zIndex: 1000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20
      }}>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          style={{
            position: "absolute",
            inset: 0,
            background: "rgba(0,0,0,0.8)",
            backdropFilter: "blur(10px)"
          }}
        />

        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          style={{
            position: "relative",
            width: "100%",
            maxWidth: 420,
            maxHeight: "95vh",
            overflowY: "auto",
            background: THEME.charcoal,
            border: `1px solid ${THEME.glassBorder}`,
            borderRadius: 24,
            boxShadow: "0 25px 50px -12px rgba(0,0,0,0.5)"
          }}
        >
          {/* Header */}
          <div style={{
            padding: "32px 32px 16px",
            textAlign: "center"
          }}>
            <div style={{ 
              width: 48, height: 48, borderRadius: 12, 
              background: THEME.emerald, 
              margin: "0 auto 16px",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 24, fontWeight: 900, color: "#fff"
            }}>N</div>
            <h2 style={{ fontSize: 24, fontWeight: 800, color: THEME.textPrimary, marginBottom: 8 }}>
              {isLogin ? "Welcome Back" : "Join Protocol"}
            </h2>
            <p style={{ fontSize: 14, color: THEME.textSecondary }}>
              {isLogin ? "Sign in to access your authorized session." : "Create your hardware-bound identity."}
            </p>
          </div>

          <form onSubmit={handleSubmit} style={{ padding: "0 32px 32px" }}>
            {error && (
              <div style={{ 
                padding: "12px 16px", 
                background: "rgba(239, 68, 68, 0.1)", 
                border: "1px solid rgba(239, 68, 68, 0.2)",
                borderRadius: 8,
                color: "#ef4444",
                fontSize: 13,
                marginBottom: 20
              }}>
                {error}
              </div>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {!isLogin && (
                <>
                  <div style={{ position: "relative" }}>
                    <UserIcon size={18} style={{ position: "absolute", left: 16, top: "50%", transform: "translateY(-50%)", color: THEME.textMuted }} />
                    <input
                      type="text"
                      placeholder="Full Name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                      style={{
                        width: "100%",
                        padding: "14px 16px 14px 48px",
                        background: THEME.surface,
                        border: `1px solid ${THEME.glassBorder}`,
                        borderRadius: 12,
                        color: THEME.textPrimary,
                        fontSize: 14,
                        outline: "none",
                        fontFamily: "'Syne', sans-serif"
                      }}
                    />
                  </div>

                  <div style={{ display: "flex", gap: 8 }}>
                    {["buyer", "organizer"].map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setRole(r)}
                        style={{
                          flex: 1,
                          padding: "10px",
                          borderRadius: 10,
                          fontSize: 12,
                          fontWeight: 600,
                          textTransform: "capitalize",
                          border: `1px solid ${role === r ? THEME.emerald : THEME.glassBorder}`,
                          background: role === r ? "rgba(16, 185, 129, 0.1)" : THEME.surface,
                          color: role === r ? THEME.emerald : THEME.textMuted,
                          cursor: "pointer",
                          transition: "all 0.2s"
                        }}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </>
              )}

              <div style={{ position: "relative" }}>
                <Mail size={18} style={{ position: "absolute", left: 16, top: "50%", transform: "translateY(-50%)", color: THEME.textMuted }} />
                <input
                  type="email"
                  placeholder="Email Address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  style={{
                    width: "100%",
                    padding: "14px 16px 14px 48px",
                    background: THEME.surface,
                    border: `1px solid ${THEME.glassBorder}`,
                    borderRadius: 12,
                    color: THEME.textPrimary,
                    fontSize: 14,
                    outline: "none",
                    fontFamily: "'Syne', sans-serif"
                  }}
                />
              </div>

              <div style={{ position: "relative" }}>
                <Lock size={18} style={{ position: "absolute", left: 16, top: "50%", transform: "translateY(-50%)", color: THEME.textMuted }} />
                <input
                  type="password"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  style={{
                    width: "100%",
                    padding: "14px 16px 14px 48px",
                    background: THEME.surface,
                    border: `1px solid ${THEME.glassBorder}`,
                    borderRadius: 12,
                    color: THEME.textPrimary,
                    fontSize: 14,
                    outline: "none",
                    fontFamily: "'Syne', sans-serif"
                  }}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              style={{
                width: "100%",
                marginTop: 24,
                padding: "14px",
                background: THEME.emerald,
                color: "#fff",
                border: "none",
                borderRadius: 12,
                fontSize: 15,
                fontWeight: 700,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 10,
                transition: "transform 0.2s, opacity 0.2s",
                opacity: isLoading ? 0.7 : 1
              }}
            >
              {isLoading ? (
                "Processing..."
              ) : (
                <>
                  {isLogin ? <LogIn size={18} /> : <UserPlus size={18} />}
                  {isLogin ? "Sign In" : "Create Account"}
                </>
              )}
            </button>

            <div style={{ textAlign: "center", marginTop: 24 }}>
              <button
                type="button"
                onClick={() => setIsLogin(!isLogin)}
                style={{
                  background: "none",
                  border: "none",
                  color: THEME.textMuted,
                  fontSize: 13,
                  cursor: "pointer"
                }}
              >
                {isLogin ? "New to KIAMA? " : "Already have an account? "}
                <span style={{ color: THEME.emerald, fontWeight: 600 }}>
                  {isLogin ? "Register now" : "Login here"}
                </span>
              </button>
            </div>
          </form>

          {/* Close button */}
          <button
            onClick={onClose}
            style={{
              position: "absolute",
              top: 16,
              right: 16,
              background: THEME.surface,
              border: `1px solid ${THEME.glassBorder}`,
              color: THEME.textMuted,
              width: 32,
              height: 32,
              borderRadius: 8,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer"
            }}
          >
            <X size={16} />
          </button>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
