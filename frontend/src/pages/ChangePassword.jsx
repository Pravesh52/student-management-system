import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { LockKeyhole } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { authService } from "../services/authService";
import { getErrorMessage } from "../services/api";
import { validatePassword } from "../utils/validators";
import { homePath, loginPath } from "../utils/roleRoutes";

export default function ChangePassword() {
  const { user, updateSession, logout } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ oldPassword: "", newPassword: "", confirmPassword: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const forced = user?.mustChangePassword;

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError(""); setSuccess("");

    const weak = validatePassword(form.newPassword);
    if (weak) return setError(weak);
    if (form.newPassword !== form.confirmPassword) return setError("New password and confirm password do not match.");
    if (form.newPassword === form.oldPassword) return setError("New password must be different from the old password.");

    setBusy(true);
    try {
      const data = await authService.changePassword(form);
      updateSession(data);
      setSuccess("Password changed successfully.");
      setForm({ oldPassword: "", newPassword: "", confirmPassword: "" });
      setTimeout(() => navigate(homePath(data.user.role), { replace: true }), 800);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const field = (name, label, placeholder) => (
    <label className="login-label">{label}
      <div className="input-icon">
        <LockKeyhole size={18} />
        <input type="password" name={name} value={form[name]} onChange={onChange}
          placeholder={placeholder} required autoComplete={name === "oldPassword" ? "current-password" : "new-password"} />
      </div>
    </label>
  );

  return (
    <div className="login-page" style={{ justifyContent: "center", alignItems: "center" }}>
      <div className="login-panel">
        <form className="login-form" onSubmit={submit}>
          <span className="eyebrow">{forced ? "FIRST LOGIN" : "ACCOUNT SECURITY"}</span>
          <h2>Change your password</h2>
          <p className="muted">
            {forced
              ? "You are using a temporary password. Please set a new password to continue."
              : "Enter your old password, then choose a new one."}
          </p>
          {error && <div className="alert alert-error">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}
          {field("oldPassword", "Old password", "Enter old / temporary password")}
          {field("newPassword", "New password", "Min 8 chars, 1 number, 1 special")}
          {field("confirmPassword", "Confirm new password", "Re-enter new password")}
          <button className="btn btn-primary login-submit" disabled={busy}>
            {busy ? "Saving..." : "Update password"}
          </button>
          {forced && (
            <button type="button" className="btn" onClick={() => { const t = loginPath(user?.role); logout(); navigate(t, { replace: true }); }} style={{ marginTop: 10 }}>
              Logout
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
