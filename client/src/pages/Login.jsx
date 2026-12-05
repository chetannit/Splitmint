import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { authApi, authStore } from "../api/client.js";

const Login = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [demoLoading, setDemoLoading] = useState(false);

  const update = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    try {
      const data = await authApi.login(form);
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
        <h2>Login</h2>
        <p className="auth-subtitle">Access your account to track and settle shared expenses.</p>
      </div>

      {error ? <div className="error">{error}</div> : null}

      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="auth-field">
          <label className="auth-label" htmlFor="login-email">
            Email
          </label>
          <input
            id="login-email"
            className="input"
            type="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={(e) => update("email", e.target.value)}
            required
          />
        </div>
        <div className="auth-field">
          <label className="auth-label" htmlFor="login-password">
            Password
          </label>
          <input
            id="login-password"
            className="input"
            type="password"
            placeholder="••••••••"
            value={form.password}
            onChange={(e) => update("password", e.target.value)}
            required
          />
        </div>
        <div className="auth-actions">
          <button className="btn primary auth-submit" type="submit">
            Login
          </button>
        </div>
      </form>

      <p className="auth-footer">
        Don&apos;t have an account? <Link to="/register">Sign Up</Link>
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

export default Login;
