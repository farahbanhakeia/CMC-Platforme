import { Link } from "react-router-dom";

export default function Navbar() {

  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const isAdmin = user?.role === "admin";

  return (
    <nav className="navbar navbar-expand-lg navbar-dark bg-primary shadow-sm">

      <div className="container-fluid">

        {/* BRAND */}
        <Link className="navbar-brand fw-bold" to="/">
          🎓 CMC Planner
        </Link>

        {/* MOBILE */}
        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#nav"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className="collapse navbar-collapse" id="nav">

          <ul className="navbar-nav ms-auto">

            {isAdmin && (
              <li className="nav-item">
                <Link className="nav-link" to="/departement">
                  🏢 Departments
                </Link>
              </li>
            )}

            <li className="nav-item">
              <Link className="nav-link" to="/profile">
                👤 Profile
              </Link>
            </li>

          </ul>

        </div>

      </div>

    </nav>
  );
}