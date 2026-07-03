import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";

export default function Groupes() {
  const [groupes, setGroupes] = useState([]);
  const [modules, setModules] = useState([]);
  const [filieres, setFilieres] = useState([]);
  const [departements, setDepartements] = useState([]);
  const [selectedDepartement, setSelectedDepartement] = useState("");

  const user = JSON.parse(localStorage.getItem("user"));

  const [search, setSearch] = useState("");
  const [searchModules, setSearchModules] = useState("");

  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    nom_groupe: "",
    annee: "",
    filiere: "",
    modules: []
  });

  const [editingId, setEditingId] = useState(null);

  // ================= LOAD DATA
  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        setLoading(true);

        const [g, m, f, d] = await Promise.all([
          api.get("/groupes"),
          api.get("/modules"),
          api.get("/filieres"),
          api.get("/departements")
        ]);

        if (!mounted) return;

        setGroupes(g.data);
        setModules(m.data);
        setFilieres(f.data);
        setDepartements(d.data);

      } catch (err) {
        console.error(err);
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  // ================= CHANGE DEPARTEMENT
  const handleDepartementChange = async (e) => {

    const depId = e.target.value;
    setSelectedDepartement(depId);

    try {

      setLoading(true);

      let headers = {};

      if (depId !== "") {
        headers["x-departement-id"] = depId;
      }

      const [g, m, f] = await Promise.all([
        api.get("/groupes", { headers }),
        api.get("/modules", { headers }),
        api.get("/filieres", { headers }),
      ]);

      setGroupes(g.data);
      setModules(m.data);
      setFilieres(f.data);

    } finally {

      setLoading(false);

    }
  };

  // ================= RESET FORM
  const resetForm = () => {
    setForm({
      nom_groupe: "",
      annee: "",
      filiere: "",
      modules: []
    });
    setEditingId(null);
  };

  // ================= VALIDATION
  const validate = () => {
    if (!form.nom_groupe.trim()) return "Nom groupe requis";
    if (!form.annee.trim()) return "Année requise";
    if (!form.filiere) return "Filière obligatoire";
    return null;
  };

  // ================= SUBMIT
  const handleSubmit = async () => {
    const error = validate();
    if (error) return alert(error);

    const payload = {
      ...form,
      modules: form.modules || []
    };

    try {
      if (editingId) {
        const res = await api.put(
          `/groupes/${editingId}`,
          payload,
          {
            headers:
              user?.role === "admin" && selectedDepartement
                ? { "x-departement-id": selectedDepartement }
                : {}
          }
        );

        setGroupes((prev) =>
          prev.map((g) => (g._id === editingId ? res.data : g))
        );
      } else {
        const res = await api.post(
          "/groupes",
          payload,
          {
            headers:
              user?.role === "admin" && selectedDepartement
                ? { "x-departement-id": selectedDepartement }
                : {}
          }
        );
        setGroupes((prev) => [res.data, ...prev]);
      }

      resetForm();

    } catch (err) {
      console.error(err);
    }
  };

  // ================= EDIT SAFE
  const handleEdit = (g) => {
  setForm({
    nom_groupe: g.nom_groupe,
    annee: g.annee,
    filiere: g.filiere?._id || "",
    modules: (g.modules || []).map((m) =>
      typeof m === "object" ? m._id : m
    )
  });

  setEditingId(g._id);
};

  // ================= DELETE
  const handleDelete = async (id) => {
    if (!window.confirm("Supprimer ce groupe ?")) return;

    try {
      await api.delete(
        `/groupes/${id}`,
        {
          headers:
            user?.role === "admin" && selectedDepartement
              ? { "x-departement-id": selectedDepartement }
              : {}
        }
      );
      setGroupes((prev) => prev.filter((g) => g._id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  // ================= TOGGLE MODULE
  const toggleModule = (id) => {
  const idStr = id.toString();

  setForm((prev) => {
    const current = prev.modules.map(String);

    return {
      ...prev,
      modules: current.includes(idStr)
        ? current.filter((m) => m !== idStr)
        : [...current, idStr]
    };
  });
};

  // ================= FILTER MODULES
  const filteredModules = useMemo(() => {
    return modules.filter((m) =>
      `${m.nom} ${m.abbreviation}`
        .toLowerCase()
        .includes(searchModules.toLowerCase())
    );
  }, [modules, searchModules]);

  // ================= FILTER GROUPES
  const filteredGroupes = useMemo(() => {
    return groupes.filter((g) =>
      `${g.nom_groupe} ${g.annee} ${g.filiere?.nom}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );
  }, [groupes, search]);

  // ================= STATS
  const stats = useMemo(() => {
    return {
      total: groupes.length,
      totalModules: groupes.reduce(
        (acc, g) => acc + (g.modules?.length || 0),
        0
      )
    };
  }, [groupes]);

  return (
    <div className="container mt-4">

      {/* HEADER */}
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h3>📚 Gestion des Groupes</h3>

        <div className="d-flex gap-2">
          <span className="badge bg-primary">
            Groupes: {stats.total}
          </span>
          <span className="badge bg-success">
            Modules: {stats.totalModules}
          </span>
        </div>
      </div>

      {/* SEARCH GROUPES */}
      <input
        className="form-control mb-3"
        placeholder="🔍 Rechercher groupe..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {/* FILTRE DEPARTEMENT (ADMIN) */}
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
      <div className="card p-3 mb-4 shadow-sm">

        <input
          className="form-control mb-2"
          placeholder="Nom groupe"
          value={form.nom_groupe}
          onChange={(e) =>
            setForm({ ...form, nom_groupe: e.target.value })
          }
        />

        <input
          className="form-control mb-2"
          placeholder="Année"
          value={form.annee}
          onChange={(e) =>
            setForm({ ...form, annee: e.target.value })
          }
        />

        <select
  className="form-select mb-2"
  value={form.filiere}
  onChange={(e) =>
    setForm({ ...form, filiere: e.target.value })
  }
>
  <option value="">Choisir filière</option>

  {filieres.map((f) => (
    <option key={f._id} value={f._id}>
      {f.nom} ({f.abbreviation})
    </option>
  ))}
</select>

        {/* SEARCH MODULES */}
        <input
          className="form-control mb-2"
          placeholder="🔍 Rechercher modules..."
          value={searchModules}
          onChange={(e) => setSearchModules(e.target.value)}
        />

        {/* MODULES LIST */}
        <div
          className="border rounded p-2 mb-2"
          style={{ maxHeight: 200, overflowY: "auto" }}
        >
          {filteredModules.map((m) => (
            <div key={m._id} className="form-check">
              <input
                type="checkbox"
                className="form-check-input"
                checked={form.modules.includes(m._id)}
                onChange={() => toggleModule(m._id)}
              />
              <label className="form-check-label">
                {m.nom} ({m.abbreviation})
              </label>
            </div>
          ))}
        </div>

        {/* SELECTED COUNT */}
        <div className="mb-2 text-muted">
          📦 Modules sélectionnés: {form.modules.length}
        </div>

        {/* BUTTONS */}
        <div className="d-flex gap-2">
          <button
            className={`btn ${
              editingId ? "btn-warning" : "btn-success"
            }`}
            onClick={handleSubmit}
          >
            {editingId ? "Modifier" : "Créer"}
          </button>

          {editingId && (
            <button
              className="btn btn-secondary"
              onClick={resetForm}
            >
              Annuler
            </button>
          )}
        </div>
      </div>

      {/* LOADING */}
      {loading && <p>⏳ Chargement...</p>}

      {/* LIST */}
      {filteredGroupes.length === 0 && !loading ? (
        <div className="text-center text-muted">
          Aucun groupe trouvé
        </div>
      ) : (
        filteredGroupes.map((g) => (
          <div key={g._id} className="card p-3 mb-2">

            <h5>
              {g.nom_groupe} <small>({g.annee})</small>
            </h5>

            <div>
  🎓 Filière: <b>{g.filiere?.nom}</b>{" "}
  ({g.filiere?.abbreviation})
</div>

            {user?.role === "admin" && (
              <div>
                🏢 Département : <b>{g.departement?.nom}</b>
              </div>
            )}

            <div className="mt-2">
              📦 Modules:
              <div className="d-flex flex-wrap gap-2 mt-1">
                {g.modules?.map((m) => (
                  <span key={m._id} className="badge bg-primary">
                    {m.nom}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-3 d-flex gap-2">
              <button
                className="btn btn-warning btn-sm"
                onClick={() => handleEdit(g)}
              >
                ✏️ Edit
              </button>

              <button
                className="btn btn-danger btn-sm"
                onClick={() => handleDelete(g._id)}
              >
                🗑 Delete
              </button>
            </div>

          </div>
        ))
      )}

    </div>
  );
}
