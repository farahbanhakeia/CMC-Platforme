import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";

export default function Modules() {
  const [modules, setModules] = useState([]);
  const [departements, setDepartements] = useState([]);
  const [selectedDepartement, setSelectedDepartement] = useState("");

  const user = JSON.parse(localStorage.getItem("user"));

  const [loading, setLoading] = useState(false);

  const [search, setSearch] = useState("");

  const [form, setForm] = useState({
    nom: "",
    abbreviation: "",
    polyvalent: false,
    nbr_heures: "",
    nbr_distance: ""
  });

  const [editingId, setEditingId] = useState(null);

  // ================= LOAD
  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);

        const modulesRes = await api.get("/modules");
        setModules(modulesRes.data);

        const depRes = await api.get("/departements");
        setDepartements(depRes.data);

      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  // ================= FILTER BY DEPARTEMENT
  const handleDepartementChange = async (e) => {

    const depId = e.target.value;
    setSelectedDepartement(depId);

    try {

      setLoading(true);

      let res;

     if (depId === "") {

    res = await api.get("/modules", {
        headers: {
            "x-departement-id": ""
        }
    });

}else {

        res = await api.get("/modules", {
          headers: {
            "x-departement-id": depId,
          },
        });

      }

      setModules(res.data);

    } catch (err) {

      console.error(err);

    } finally {

      setLoading(false);

    }

  };

  // ================= RESET
  const resetForm = () => {
    setForm({
      nom: "",
      abbreviation: "",
      polyvalent: false,
      nbr_heures: "",
      nbr_distance: ""
    });
    setEditingId(null);
  };

  // ================= SUBMIT
  const handleSubmit = async () => {
    if (!form.nom.trim() || !form.abbreviation.trim()) {
      alert("Nom et abbreviation obligatoires");
      return;
    }

    const payload = {
      nom: form.nom.trim(),
      abbreviation: form.abbreviation.toUpperCase(),
      polyvalent: form.polyvalent,
      nbr_heures: Number(form.nbr_heures || 0),
      nbr_distance: Number(form.nbr_distance || 0),
    };

    try {
      if (editingId) {
        const res = await api.put(
          `/modules/${editingId}`,
          payload,
          {
            headers:
              user?.role === "admin" && selectedDepartement
                ? { "x-departement-id": selectedDepartement }
                : {}
          }
        );

        setModules((prev) =>
          prev.map((m) => (m._id === editingId ? res.data : m))
        );
      } else {
        const res = await api.post(
          "/modules",
          payload,
          {
            headers:
              user?.role === "admin" && selectedDepartement
                ? { "x-departement-id": selectedDepartement }
                : {}
          }
        );
        setModules((prev) => [...prev, res.data]);
      }

      resetForm();
    } catch (err) {
      console.error(err.response?.data || err.message);
    }
  };

  // ================= EDIT (SAFE)
  const handleEdit = (m) => {
    setForm({
      nom: m.nom,
      abbreviation: m.abbreviation,
      polyvalent: m.polyvalent,
      nbr_heures: m.nbr_heures,
      nbr_distance: m.nbr_distance
    });

    setEditingId(m._id);
  };

  // ================= DELETE
  const handleDelete = async (id) => {
    if (!window.confirm("Supprimer ce module ?")) return;

    try {
      await api.delete(
        `/modules/${id}`,
        {
          headers:
            user?.role === "admin" && selectedDepartement
              ? { "x-departement-id": selectedDepartement }
              : {}
        }
      );
      setModules((prev) => prev.filter((m) => m._id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  // ================= FILTER (SEARCH)
  const filteredModules = useMemo(() => {
    return modules.filter((m) =>
      `${m.nom} ${m.abbreviation}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );
  }, [modules, search]);

  // ================= STATS
  const totalHeures = useMemo(() => {
    return modules.reduce((acc, m) => acc + (m.nbr_heures || 0), 0);
  }, [modules]);

  const totalDistance = useMemo(() => {
    return modules.reduce((acc, m) => acc + (m.nbr_distance || 0), 0);
  }, [modules]);

  return (
    <div className="container mt-4">

      {/* HEADER */}
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h3>📘 Gestion des Modules</h3>

        <div className="d-flex gap-2">
          <span className="badge bg-primary">
            Modules: {modules.length}
          </span>
          <span className="badge bg-success">
            Total H: {totalHeures}
          </span>
          <span className="badge bg-warning text-dark">
            Total Dist: {totalDistance}
          </span>
        </div>
      </div>

      {/* SEARCH */}
      <input
        className="form-control mb-3"
        placeholder="🔍 Rechercher module..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {/* FILTER BY DEPARTEMENT (admin only) */}
      {user?.role === "admin" && (

        <select
          className="form-select mb-3"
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

      )}

      {/* FORM */}
      <div className="card p-3 mb-3 shadow-sm">
        <div className="row g-2">

          <div className="col-md-3">
            <input
              className="form-control"
              placeholder="Nom module"
              value={form.nom}
              onChange={(e) =>
                setForm({ ...form, nom: e.target.value })
              }
            />
          </div>

          <div className="col-md-2">
            <input
              className="form-control"
              placeholder="Abbr"
              value={form.abbreviation}
              onChange={(e) =>
                setForm({ ...form, abbreviation: e.target.value })
              }
            />
          </div>

          <div className="col-md-2">
            <input
              type="number"
              className="form-control"
              placeholder="Heures"
              value={form.nbr_heures}
              onChange={(e) =>
                setForm({ ...form, nbr_heures: e.target.value })
              }
            />
          </div>

          <div className="col-md-2">
            <input
              type="number"
              className="form-control"
              placeholder="Distance"
              value={form.nbr_distance}
              onChange={(e) =>
                setForm({ ...form, nbr_distance: e.target.value })
              }
            />
          </div>

          <div className="col-md-2 d-flex align-items-center">
            <input
              type="checkbox"
              className="form-check-input me-2"
              checked={form.polyvalent}
              onChange={(e) =>
                setForm({ ...form, polyvalent: e.target.checked })
              }
            />
            <label>Polyvalent</label>
          </div>

          <div className="col-md-1">
            <button
              className={`btn w-100 ${
                editingId ? "btn-warning" : "btn-primary"
              }`}
              onClick={handleSubmit}
              disabled={!form.nom || !form.abbreviation}
            >
              {editingId ? "✏️" : "➕"}
            </button>

            {editingId && (
              <button
                className="btn btn-secondary w-100 mt-1"
                onClick={resetForm}
              >
                ❌
              </button>
            )}
          </div>

        </div>
      </div>

      {/* LOADING */}
      {loading && <p>⏳ Chargement...</p>}

      {/* LIST */}
      <div className="list-group">
        {filteredModules.map((m) => (
          <div
            key={m._id}
            className="list-group-item d-flex justify-content-between align-items-center"
          >
            <div>
              <strong>{m.nom}</strong> ({m.abbreviation})<br />
              <small>

                📚 Présentiel: {m.nbr_heures}h |

                💻 Distance: {m.nbr_distance}h |

                {m.polyvalent ? " ✔ Polyvalent" : " ❌ Normal"}

                {user?.role === "admin" && (
                  <>
                    <br />
                    🏢 Département : <strong>{m.departement?.nom}</strong>
                  </>
                )}

              </small>
            </div>

            <div className="d-flex gap-2">
              <button
                className="btn btn-warning btn-sm"
                onClick={() => handleEdit(m)}
              >
                ✏️ Edit
              </button>

              <button
                className="btn btn-danger btn-sm"
                onClick={() => handleDelete(m._id)}
              >
                🗑 Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* EMPTY STATE */}
      {filteredModules.length === 0 && !loading && (
        <div className="text-center text-muted mt-4">
          Aucun module trouvé
        </div>
      )}

    </div>
  );
}
