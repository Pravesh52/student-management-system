import { useState } from "react";
import { GraduationCap, Eye, EyeOff, LockKeyhole, IdCard, UserRound, BookUser } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { getErrorMessage } from "../services/api";
import { homePath } from "../utils/roleRoutes";

const ROLE_INFO = {
  student: { label: "Student", placeholder: "e.g. CF2026S0001", icon: UserRound },
  teacher: { label: "Teacher", placeholder: "e.g. CF2026T0001", icon: BookUser },
  admin: { label: "Admin", placeholder: "e.g. CFADMIN01", icon: IdCard },
};

// portal="campus" -> /login  (Student + Teacher tabs)
// portal="admin"  -> /admin  (sirf Admin)
export default function Login({ portal = "campus" }) {
  const isAdminPortal = portal === "admin";
  const [role, setRole] = useState(isAdminPortal ? "admin" : "student");
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { login } = useAuth();
  const navigate = useNavigate();
  const info = ROLE_INFO[role];

  const switchRole = (next) => { setRole(next); setError(""); setUserId(""); setPassword(""); };

  const submit = async (e) => {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      const data = await login({ userId: userId.trim().toUpperCase(), password, role });
      navigate(data?.user?.mustChangePassword ? "/change-password" : homePath(data.user.role), { replace: true });
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setBusy(false); }
  };

  return (
    <div className="login-page">
      <div className="login-decoration">
        <div className="login-orb orb-one" /><div className="login-orb orb-two" />
        <div className="login-brand"><div className="brand-mark"><GraduationCap size={27} /></div><b>Campus<span>Flow</span></b></div>
        <div className="login-message">
          <span className="pill-light">{isAdminPortal ? "ADMINISTRATION" : "SCHOOL PORTAL"}</span>
          <h1>Manage your campus.<br /><em>Empower every student.</em></h1>
          <p>Attendance, homework, results and fees — everything about school life in one place.</p>
        </div>
        <small className="login-copy">© {new Date().getFullYear()} CampusFlow. All rights reserved.</small>
      </div>

      <div className="login-panel">
        <form className="login-form" onSubmit={submit}>
          <div className="mobile-login-brand"><div className="brand-mark"><GraduationCap /></div><b>Campus<span>Flow</span></b></div>
          <span className="eyebrow">{isAdminPortal ? "ADMIN LOGIN" : "WELCOME BACK"}</span>
          <h2>{isAdminPortal ? "Admin sign in" : "Sign in to your account"}</h2>
          <p className="muted">Enter your CampusFlow ID and password to continue.</p>

          {!isAdminPortal && (
            <div className="role-tabs" role="tablist">
              {["student", "teacher"].map((r) => {
                const Icon = ROLE_INFO[r].icon;
                return (
                  <button key={r} type="button" role="tab" aria-selected={role === r}
                    className={`role-tab ${role === r ? "active" : ""}`} onClick={() => switchRole(r)}>
                    <Icon size={17} /> {ROLE_INFO[r].label} Login
                  </button>
                );
              })}
            </div>
          )}

          {error && <div className="alert alert-error">{error}</div>}

          <label className="login-label">{info.label} ID
            <div className="input-icon"><IdCard size={18} />
              <input type="text" value={userId} onChange={(e) => setUserId(e.target.value)}
                placeholder={info.placeholder} required autoComplete="username" />
            </div>
          </label>

          <label className="login-label">Password
            <div className="input-icon"><LockKeyhole size={18} />
              <input type={show ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password" required autoComplete="current-password" />
              <button type="button" className="password-toggle" onClick={() => setShow(!show)} aria-label="Toggle password visibility">
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </label>

          <button className="btn btn-primary login-submit" disabled={busy}>
            {busy ? "Signing in..." : `Sign in as ${info.label}`} <span>→</span>
          </button>

          <p className="login-hint">
            Forgot your password? Contact the school office to get it reset.
            {!isAdminPortal && <> · <Link to="/admin">Admin login</Link></>}
            {isAdminPortal && <> · <Link to="/login">Student / Teacher login</Link></>}
          </p>
        </form>
      </div>
    </div>
  );
}
