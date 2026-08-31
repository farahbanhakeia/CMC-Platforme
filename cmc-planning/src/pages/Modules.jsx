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

  const handleDepartementChange = async (e) => {
    const depId = e.target.value;
    setSelectedDepartement(depId);

    try {
      setLoading(true);

      let res;

      if (depId === "") {
        res = await api.get("/modules", {
          headers: { "x-departement-id": "" }
        });
      } else {
        res = await api.get("/modules", {
          headers: { "x-departement-id": depId }
        });
      }

      setModules(res.data);

    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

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

  const filteredModules = useMemo(() => {
    return modules.filter((m) =>
      `${m.nom} ${m.abbreviation}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );
  }, [modules, search]);

  const totalHeures = useMemo(() => {
    return modules.reduce((acc, m) => acc + (m.nbr_heures || 0), 0);
  }, [modules]);

  const totalDistance = useMemo(() => {
    return modules.reduce((acc, m) => acc + (m.nbr_distance || 0), 0);
  }, [modules]);

  return (
    <div className="modules-page container mt-4">

      {/* HEADER */}
      <div className="modules-header mb-3">
        <h3 className="modules-title">Gestion des Modules</h3>

        <div className="modules-stats">
          <span className="stat-chip stat-chip-primary">
            Modules <strong>{modules.length}</strong>
          </span>
          <span className="stat-chip stat-chip-success">
            Total heures <strong>{totalHeures}h</strong>
          </span>
          <span className="stat-chip stat-chip-warning">
            Total distance <strong>{totalDistance}h</strong>
          </span>
        </div>
      </div>

      {/* SEARCH */}
      <input
        className="form-control modules-search mb-3"
        placeholder="Rechercher un module..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {/* FILTER BY DEPARTEMENT (admin only) */}
      {user?.role === "admin" && (
        <select
          className="form-select modules-select mb-3"
          value={selectedDepartement}
          onChange={handleDepartementChange}
        >
          <option value="">Tous les départements</option>

          {departements.map(dep => (
            <option key={dep._id} value={dep._id}>
              {dep.nom}
            </option>
          ))}
        </select>
      )}

      {/* FORM */}
      <div className="module-card module-form mb-3">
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

          <div className="col-md-2 d-flex align-items-center module-checkbox-group">
            <input
              type="checkbox"
              id="polyvalent"
              className="form-check-input me-2"
              checked={form.polyvalent}
              onChange={(e) =>
                setForm({ ...form, polyvalent: e.target.checked })
              }
            />
            <label htmlFor="polyvalent">Polyvalent</label>
          </div>

          <div className="col-md-1">
            <button
              className={`btn-module w-100 ${
                editingId ? "btn-module-warning" : "btn-module-primary"
              }`}
              onClick={handleSubmit}
              disabled={!form.nom || !form.abbreviation}
              title={editingId ? "Modifier" : "Ajouter"}
            >
              {editingId ? "Modifier" : "Ajouter"}
            </button>

            {editingId && (
              <button
                className="btn-module btn-module-secondary w-100 mt-1"
                onClick={resetForm}
                title="Annuler"
              >
                Annuler
              </button>
            )}
          </div>

        </div>
      </div>

      {loading && <p className="modules-loading">Chargement...</p>}

      {/* LIST */}
      <div className="modules-list">
        {filteredModules.map((m) => (
          <div key={m._id} className="module-item">
            <div className="module-item-info">
              <strong className="module-name">{m.nom}</strong>
              <span className="module-abbr">({m.abbreviation})</span>

              <div className="module-tags">
                <span className="tag tag-hours">Présentiel {m.nbr_heures}h</span>
                <span className="tag tag-distance">Distance {m.nbr_distance}h</span>
                <span className={`tag ${m.polyvalent ? "tag-yes" : "tag-no"}`}>
                  {m.polyvalent ? "Polyvalent" : "Normal"}
                </span>

                {user?.role === "admin" && m.departement?.nom && (
                  <span className="tag tag-departement">
                    {m.departement.nom}
                  </span>
                )}
              </div>
            </div>

            <div className="module-actions">
              <button
                className="btn-module btn-module-sm btn-module-warning"
                onClick={() => handleEdit(m)}
              >
                Modifier
              </button>

              <button
                className="btn-module btn-module-sm btn-module-danger"
                onClick={() => handleDelete(m._id)}
              >
                Supprimer
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* EMPTY STATE */}
      {filteredModules.length === 0 && !loading && (
        <div className="modules-empty">
          Aucun module trouvé
        </div>
      )}

    </div>
  );
}