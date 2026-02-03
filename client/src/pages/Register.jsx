import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { authApi, authStore } from "../api/client.js";

const Register = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");

  const update = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    try {
      const data = await authApi.register(form);
      authStore.set(data.token, data.user);
      navigate("/");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="auth-card">
      <h2>Create your account</h2>
      <p className="muted">Start splitting with clarity.</p>
      {error ? <div className="error">{error}</div> : null}
      <form onSubmit={handleSubmit}>
        <input
          className="input"
          placeholder="Name"
          value={form.name}
          onChange={(e) => update("name", e.target.value)}
          required
        />
        <input
          className="input"
          type="email"
          placeholder="Email"
          value={form.email}
          onChange={(e) => update("email", e.target.value)}
          required
        />
        <input
          className="input"
          type="password"
          placeholder="Password"
          value={form.password}
          onChange={(e) => update("password", e.target.value)}
          required
        />
        <button className="btn primary" type="submit">
          Register
        </button>
      </form>
      <p className="muted">
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </div>
  );
};

export default Register;
