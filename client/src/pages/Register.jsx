import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { authApi, authStore } from "../api/client.js";

const Register = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [error, setError] = useState("");
  const [demoLoading, setDemoLoading] = useState(false);

  const update = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    try {
      const data = await authApi.register({
        name: form.name,
        email: form.email,
        password: form.password,
      });
      authStore.set(data.token, data.user);
      navigate("/");
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDemoLogin = async () => {
    setError("");
    setDemoLoading(true);
    try {
      const data = await authApi.demo();
      authStore.set(data.token, data.user);
      navigate("/");
    } catch (err) {
      setError(err.message);
      setDemoLoading(false);
    }
  };

  return (
    <div className="auth-card">
      <div className="auth-header">
        <h2>Create Account</h2>
        <p className="auth-subtitle">Sign up to manage shared expenses and group balances.</p>
      </div>

      {error ? <div className="error">{error}</div> : null}

      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="auth-field">
          <label className="auth-label" htmlFor="register-name">
            Full Name
          </label>
          <input
            id="register-name"
            className="input"
            placeholder="Your Name"
            value={form.name}
            onChange={(e) => update("name", e.target.value)}
            required
          />
        </div>
        <div className="auth-field">
          <label className="auth-label" htmlFor="register-email">
            Email
          </label>
          <input
            id="register-email"
            className="input"
            type="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={(e) => update("email", e.target.value)}
            required
          />
        </div>
        <div className="auth-field">
          <label className="auth-label" htmlFor="register-password">
            Password
          </label>
          <input
            id="register-password"
            className="input"
            type="password"
            placeholder="••••••••"
            value={form.password}
            onChange={(e) => update("password", e.target.value)}
            required
          />
        </div>
        <div className="auth-field">
          <label className="auth-label" htmlFor="register-confirm-password">
            Confirm Password
          </label>
          <input
            id="register-confirm-password"
            className="input"
            type="password"
            placeholder="••••••••"
            value={form.confirmPassword}
            onChange={(e) => update("confirmPassword", e.target.value)}
            required
          />
        </div>
        <div className="auth-actions">
          <button className="btn primary auth-submit" type="submit">
            Sign Up
          </button>
        </div>
      </form>

      <p className="auth-footer">
        Already have an account? <Link to="/login">Login</Link>
      </p>

      <div className="divider-line">
        <span>or</span>
      </div>

      <div className="demo-section">
        <button
          type="button"
          className="btn btn-demo-action"
          disabled={demoLoading}
          onClick={handleDemoLogin}
        >
          {demoLoading ? "Loading demo..." : "Try demo account"}
        </button>
      </div>
    </div>
  );
};

export default Register;
