import { useState } from "react";
import { NavLink } from "react-router-dom";
import logo from "../assets/logo-cmc.png";

const MENU_ITEMS = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/planning", label: "Planning" },
  { to: "/plannings-actifs", label: "Plannings actifs" },
  { to: "/planning/archives", label: "Archives" },
  { to: "/affectations", label: "Affectations" },
  { to: "/formateurs", label: "Formateurs" },
  { to: "/disponibilites", label: "Disponibilité formateurs" },
  { to: "/disponibilites-salles", label: "Disponibilité des salles" },
  { to: "/salles", label: "Salles" },
  { to: "/groupes", label: "Groupes" },
  { to: "/modules", label: "Modules" },
  { to: "/reservations", label: "Réservations" },
  { to: "/filieres", label: "Filières" },
];

export default function Sidebar() {
  const [open, setOpen] = useState(true);

  return (
    <div className={`d-flex ${open ? "sidebar-open" : "sidebar-closed"}`}>
      {/* SIDEBAR */}
      <div className={`sidebar p-3 vh-100 ${open ? "w-250" : "w-70"}`}>

        {/* HEADER */}
        <div className="sidebar-header d-flex justify-content-between align-items-center mb-4">
          {open && <div className="d-flex align-items-center gap-2"><img src={logo} alt="CMC" className="sidebar-brand-logo" /><h5 className="m-0">CMC Panel</h5></div>}
          <button
            className="sidebar-toggle"
            onClick={() => setOpen(!open)}
            aria-label={open ? "Réduire le menu" : "Étendre le menu"}
          >
            {open ? "⟨" : "⟩"}
          </button>
        </div>

        {/* MENU */}
        <ul className="nav flex-column gap-1">
          {MENU_ITEMS.map((item) => (
            <li key={item.to}>
              <NavLink
                className={({ isActive }) =>
                  `nav-link ${isActive ? "active" : ""}`
                }
                to={item.to}
                title={!open ? item.label : undefined}
              >
                <span className="nav-link-bullet">
                  {item.label.charAt(0)}
                </span>
                {open && <span className="nav-link-text">{item.label}</span>}
              </NavLink>
            </li>
          ))}
        </ul>

        {/* FOOTER */}
        {open && (
          <div className="sidebar-footer mt-5 small">
            CMC Nador • Academic System
          </div>
        )}
      </div>

      <div className="flex-grow-1"></div>
    </div>
  );
}
