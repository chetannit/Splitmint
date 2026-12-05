import { Link, useNavigate } from "react-router-dom";
import { authStore } from "../api/client.js";

const Layout = ({ children }) => {
  const navigate = useNavigate();
  const user = authStore.getUser();

  const handleLogout = () => {
    authStore.clear();
    navigate("/login");
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <Link to="/" className="logo">
          Splitmint.ai
        </Link>
        {user ? (
          <div className="header-actions">
            <span className="user-pill">{user.name}</span>
            <button className="btn ghost" onClick={handleLogout}>
              Logout
            </button>
          </div>
        ) : null}
      </header>
      <main className="app-content">{children}</main>
    </div>
  );
};

export default Layout;
