import { Link } from "react-router-dom";
import logo from "../assets/logo-cmc.png";

export default function Navbar() {

  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const isAdmin = user?.role === "admin";

  return (
    <nav className="navbar navbar-expand-lg navbar-light app-navbar shadow-sm">

      <div className="container-fluid">

        {/* BRAND */}
        <Link >
          <img src={logo} alt="CMC" className="app-brand-logo" />
          <span>CMC Planner</span>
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
                  Departments
                </Link>
              </li>
            )}

            <li className="nav-item">
              <Link className="nav-link" to="/profile">
                Profile
              </Link>
            </li>

          </ul>

        </div>

      </div>

    </nav>
  );
}
