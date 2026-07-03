import { useCallback, useEffect, useState } from "react";
import api from "../api/axios";

export default function Dashboard() {
  // Lazy init: calculé une seule fois au montage
  const [user] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user")) || {};
    } catch {
      return {};
    }
  });

  const [stats, setStats] = useState({});
  const [view, setView] = useState(null);
  const [list, setList] = useState([]);

  const [departements, setDepartements] = useState([]);
  const [selectedDepartement, setSelectedDepartement] = useState("");

  // ================= LOAD DASHBOARD
  // Déclaré avec useCallback AVANT le useEffect qui l'utilise,
  // pour éviter l'erreur "accessed before it is declared".
  const loadDashboard = useCallback(async (depId = "") => {

    const headers =
      user?.role === "admin" && depId
        ? { "x-departement-id": depId }
        : {};

    try {

      const requests = [
        api.get("/formateurs", { headers }),
        api.get("/salles", { headers }),
        api.get("/groupes", { headers }),
        api.get("/modules", { headers }),
        api.get("/seances", { headers })
      ];

      if (user?.role === "admin") {
        requests.push(api.get("/departements"));
      }

      const res = await Promise.all(requests);

      const [f, s, g, m, sc, dep] = res;

      setStats({
        formateurs: f.data.length,
        salles: s.data.length,
        groupes: g.data.length,
        modules: m.data.length,
        seances: sc.data.length,
      });

      if (dep) {
        setDepartements(dep.data);
      }

    } catch (err) {
      console.error(err);
    }
  }, [user]);

  //  LOAD STATS (au montage)
  useEffect(() => {
    loadDashboard("");
  }, [loadDashboard]);

  const handleDepartementChange = (e) => {

    const depId = e.target.value;

    setSelectedDepartement(depId);

    loadDashboard(depId);

  };

  //  AFFICHER LISTES
  const showList = async (type) => {

    const headers =
      user?.role === "admin" && selectedDepartement
        ? { "x-departement-id": selectedDepartement }
        : {};

    const res = await api.get(`/${type}`, {
      headers
    });

    setList(res.data);
    setView(type);

  };

  return (
    <div>
      <h2> Dashboard</h2>

      {user?.role === "admin" && (

        <div className="mb-4">

          <select
            className="form-select"
            value={selectedDepartement}
            onChange={handleDepartementChange}
          >

            <option value="">
              📚 Tous les départements
            </option>

            {departements.map(dep => (

              <option
                key={dep._id}
                value={dep._id}
              >
                {dep.nom}
              </option>

            ))}

          </select>

        </div>

      )}

      {/* STATS */}
      <div className="row mb-3">
        <div className="col card p-3">Formateurs: {stats.formateurs}</div>
        <div className="col card p-3"> Salles: {stats.salles}</div>
        <div className="col card p-3"> Groupes: {stats.groupes}</div>
        <div className="col card p-3"> Modules: {stats.modules}</div>
        <div className="col card p-3"> Séances: {stats.seances}</div>
      </div>

      {/* BUTTONS */}
      <div className="d-flex gap-2 mb-3">
        <button className="btn btn-primary" onClick={() => showList("formateurs")}>
          Voir Formateurs
        </button>

        <button className="btn btn-success" onClick={() => showList("salles")}>
          Voir Salles
        </button>

        <button className="btn btn-warning" onClick={() => showList("groupes")}>
          Voir Groupes
        </button>

        <button className="btn btn-dark" onClick={() => showList("seances")}>
          Voir Séances
        </button>
      </div>

      {/* LIST DISPLAY */}
      {view && (
        <div className="card p-3">
          <h4> Liste {view}</h4>

          <ul className="list-group">
            {list.map((item) => (
              <li key={item._id} className="list-group-item">
                {view === "formateurs" && item.nom}
                {view === "salles" && `${item.nom} - ${item.capacite}`}
                {view === "groupes" && item.nom}
                {view === "seances" && (
                  <>
                    {item.module?.nom} - {item.teacher?.nom} -{" "}
                    {item.group?.nom} - {item.room?.nom}
                  </>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
