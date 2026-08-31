import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../api/axios";

export default function Affectations() {
  const [data, setData] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // ================= ADMIN / DEPARTEMENT
  const [user] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user")) || {};
    } catch {
      return {};
    }
  });

  const isAdmin = user?.role === "admin";

  // Pour un responsable (non admin), on garde son département fixe
  const ownDepartementId = localStorage.getItem("departementId");

  const [departements, setDepartements] = useState([]);

  // "" = Tous les départements (admin uniquement)
  const [selectedDepartement, setSelectedDepartement] = useState("");

  // ================= LOAD AFFECTATIONS
  const loadAffectations = useCallback(async (depId) => {
    try {
      setLoading(true);

      const headers =
        isAdmin && depId
          ? { "x-departement-id": depId }
          : !isAdmin && ownDepartementId
          ? { "x-departement-id": ownDepartementId }
          : {};

      const res = await api.get("/affectations", { headers });

      setData(res.data || {});
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [isAdmin, ownDepartementId]);

  // ================= INITIAL LOAD
  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        setLoading(true);

        const requests = [
          api.get("/affectations", {
            headers:
              isAdmin
                ? {}
                : ownDepartementId
                ? { "x-departement-id": ownDepartementId }
                : {}
          })
        ];

        if (isAdmin) {
          requests.push(api.get("/departements"));
        }

        const results = await Promise.all(requests);

        if (!mounted) return;

        setData(results[0].data || {});

        if (isAdmin) {
          setDepartements(results[1].data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ================= CHANGEMENT DE DÉPARTEMENT (admin)
  const handleDepartementChange = (e) => {
    const depId = e.target.value;
    setSelectedDepartement(depId);
    loadAffectations(depId);
  };

  // ================= FILTER + STATS
  const filteredData = useMemo(() => {
    if (!search.trim()) return data;

    const q = search.toLowerCase();

    const result = {};

    Object.entries(data).forEach(([dep, groupes]) => {
      const filteredGroupes = groupes.filter(g => {

        // 👥 groupe
        const matchGroupe =
          g.groupe?.toLowerCase().includes(q);

        // 🎓 filière (nom + abbr)
        const matchFiliere =
          g.filiere?.nom?.toLowerCase().includes(q) ||
          g.filiere?.abbr?.toLowerCase().includes(q);

        //  modules (nom + abbr)
        const matchModule = g.modules?.some(m =>
          m.nom?.toLowerCase().includes(q) ||
          m.abbr?.toLowerCase().includes(q)
        );

        // 👨 formateurs
        const matchFormateur = g.modules?.some(m =>
          m.formateurs?.some(f =>
            (f || "").toLowerCase().includes(q)
          )
        );

        return (
          matchGroupe ||
          matchFiliere ||
          matchModule ||
          matchFormateur
        );
      });

      if (filteredGroupes.length > 0) {
        result[dep] = filteredGroupes;
      }
    });

    return result;
  }, [data, search]);

  // ================= EMPTY STATE
  const isEmpty =
    !loading && Object.keys(filteredData).length === 0;

  return (
    <div className="container mt-4">

      <h3>📚 Affectations {isAdmin ? "" : "du département"}</h3>

      {/* SÉLECTEUR DE DÉPARTEMENT (admin uniquement) */}
      {isAdmin && (
        <select
          className="form-select mb-3"
          value={selectedDepartement}
          onChange={handleDepartementChange}
        >
          <option value="">Tous les départements</option>
          {departements.map(d => (
            <option key={d._id} value={d._id}>
              {d.nom}
            </option>
          ))}
        </select>
      )}

      {/* SEARCH */}
      <input
        className="form-control my-3"
        placeholder="🔎 Rechercher groupe ou filière..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {/* LOADING */}
      {loading && <p>⏳ Chargement des affectations...</p>}

      {/* EMPTY */}
      {isEmpty && (
        <div className="alert alert-warning">
          Aucune affectation trouvée
        </div>
      )}

      {/* DATA */}
      {!loading &&
        Object.entries(filteredData).map(([dep, groupes]) => (
          <div key={dep} className="mb-4">

            {/* HEADER DEP */}
            <h4 className="bg-dark text-white p-2 rounded">
              Département: {dep}
            </h4>

            {/* GROUPES */}
            {groupes.map((g, i) => (
              <div key={i} className="card p-3 mb-3">

                {/* GROUPE */}
                <h5>👥 {g.groupe}</h5>

                {/* FILIERE */}
                <p className="text-muted">
                  🎓 {g.filiere?.nom || "N/A"} ({g.filiere?.abbr || "N/A"})
                </p>

                {/* MODULES */}
                {g.modules?.length > 0 ? (
                  g.modules.map((m, j) => (
                    <div key={j} className="border p-2 mb-2 rounded">

                      <strong>
                         {m.nom} ({m.abbr})
                      </strong>

                      {/* FORMATEURS */}
                      <div className="mt-1">
                        {" "}
                        {m.formateurs?.length > 0 ? (
                          m.formateurs.map((f, k) => (
                            <span
                              key={k}
                              className={`badge ms-2 ${
                                !f || f === "undefined"
                                  ? "bg-danger"
                                  : "bg-primary"
                              }`}
                            >
                              {f && f !== "undefined"
                                ? f
                                : "Non assigné"}
                            </span>
                          ))
                        ) : (
                          <span className="badge bg-secondary ms-2">
                            Aucun formateur
                          </span>
                        )}
                      </div>

                    </div>
                  ))
                ) : (
                  <div className="text-muted">
                    Aucun module pour ce groupe
                  </div>
                )}

              </div>
            ))}
          </div>
        ))}

    </div>
  );
}
