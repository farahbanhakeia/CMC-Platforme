import { useState } from "react";
import { Link } from "react-router-dom";

export default function Sidebar() {
  const [open, setOpen] = useState(true);

  return (
    <div className={`d-flex ${open ? "sidebar-open" : "sidebar-closed"}`}>
      {/* SIDEBAR */}
      <div className={`bg-dark text-white p-3 vh-100 sidebar ${open ? "w-250" : "w-70"}`}>

        {/* HEADER */}
        <div className="d-flex justify-content-between align-items-center mb-4">
          {open && <h5 className="m-0">CMC Panel</h5>}
          <button
            className="btn btn-sm btn-outline-light"
            onClick={() => setOpen(!open)}
          >
            {open ? "⟨" : "⟩"}
          </button>
        </div>

        {/* MENU */}
        <ul className="nav flex-column gap-2">

          <li>
            <Link className="nav-link text-white" to="/dashboard">
              {open && "Dashboard"}
            </Link>
          </li>

          <li>
            <Link className="nav-link text-white" to="/seances">
              {open && "Séances"}
            </Link>
          </li>

          <li>
            <Link className="nav-link text-white" to="/affectations">
              {open && "Affectations"}
            </Link>
          </li>

          <li>
            <Link className="nav-link text-white" to="/formateurs">
              {open && "Formateurs"}
            </Link>
          </li>

          {/* DISPONIBILITÉS */}
          <li>
            <Link className="nav-link text-white" to="/disponibilites">
              {open && "Disponibilité formateurs"}
            </Link>
          </li>

          <li>
            <Link className="nav-link text-white" to="/disponibilites-salles">
              {open && "Disponibilité des salles"}
            </Link>
          </li>

          <li>
            <Link className="nav-link text-white" to="/salles">
              {open && "Salles"}
            </Link>
          </li>

          <li>
            <Link className="nav-link text-white" to="/groupes">
              {open && "Groupes"}
            </Link>
          </li>

          <li>
            <Link className="nav-link text-white" to="/modules">
              {open && "Modules"}
            </Link>
          </li>

          <li>
            <Link className="nav-link text-white" to="/reservations">
              {open && "Réservations"}
            </Link>
          </li>

          <li>
            <Link className="nav-link text-white" to="/filieres">
              {open && "Filières"}
            </Link>
          </li>

        </ul>

        {/* FOOTER */}
        {open && (
          <div className="mt-5 small text-muted">
            CMC Nador • Academic System
          </div>
        )}
      </div>

      <div className="flex-grow-1"></div>
    </div>
  );
}