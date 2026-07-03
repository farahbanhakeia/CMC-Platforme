import { useEffect, useState } from "react";
import api from "../api/axios";

export default function Filieres() {
  const user = JSON.parse(localStorage.getItem("user"));

  const [filieres, setFilieres] = useState([]);

  const [departements, setDepartements] = useState([]);
  const [selectedDepartement, setSelectedDepartement] = useState("");

  const [loading, setLoading] = useState(false);

  const [search, setSearch] = useState("");

  const [form, setForm] = useState({
    nom: "",
    abbreviation: "",
    niveau: "",
    secteur: "",
    type_formation: "diplomante",
  });

  const [editingId, setEditingId] = useState(null);

  // ================= LOAD
  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);

        // Charger toutes les filières
        const filieresRes = await api.get("/filieres");
        setFilieres(filieresRes.data);

        // Charger la liste des départements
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
        // Tous les départements
        res = await api.get("/filieres");
      } else {
        // Un seul département
        res = await api.get("/filieres", {
          headers: {
            "x-departement-id": depId,
          },
        });
      }

      setFilieres(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // ================= RESET FORM
  const resetForm = () => {
    setForm({
      nom: "",
      abbreviation: "",
      niveau: "",
      secteur: "",
      type_formation: "diplomante",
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
      ...form,
      nom: form.nom.trim(),
      abbreviation: form.abbreviation.toUpperCase(),
    };

    try {
      if (editingId) {
        const res = await api.put(`/filieres/${editingId}`, payload);

        setFilieres((prev) =>
          prev.map((f) => (f._id === editingId ? res.data : f))
        );
      } else {
        const res = await api.post("/filieres", payload);
        setFilieres((prev) => [...prev, res.data]);
      }

      resetForm();
    } catch (err) {
      console.error(err);
    }
  };

  // ================= EDIT
  const handleEdit = (f) => {
    setForm({
      nom: f.nom,
      abbreviation: f.abbreviation,
      niveau: f.niveau,
      secteur: f.secteur,
      type_formation: f.type_formation,
    });
    setEditingId(f._id);
  };

  // ================= DELETE
  const handleDelete = async (id) => {
    if (!window.confirm("Supprimer cette filière ?")) return;

    try {
      await api.delete(`/filieres/${id}`);
      setFilieres((prev) => prev.filter((f) => f._id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  // ================= SEARCH FILTER
  const filtered = filieres.filter((f) =>
    `${f.nom} ${f.abbreviation} ${f.niveau} ${f.secteur}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="container mt-4">

      {/* HEADER */}
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h3>🎓 Gestion des Filières</h3>
        <span className="badge bg-primary">
          Total: {filieres.length}
        </span>
      </div>

      {/* SEARCH */}
      <input
        className="form-control mb-3"
        placeholder="🔍 Rechercher une filière..."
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
          <option value="">📚 Tous les départements</option>

          {departements.map((dep) => (
            <option key={dep._id} value={dep._id}>
              {dep.nom}
            </option>
          ))}
        </select>
      )}

      {/* FORM */}
      <div className="card p-3 mb-3 shadow-sm">
        <div className="row g-2">

          <input
            className="form-control col"
            placeholder="Nom"
            value={form.nom}
            onChange={(e) =>
              setForm({ ...form, nom: e.target.value })
            }
          />

          <input
            className="form-control col"
            placeholder="Abbreviation"
            value={form.abbreviation}
            onChange={(e) =>
              setForm({ ...form, abbreviation: e.target.value })
            }
          />

          <input
            className="form-control col"
            placeholder="Niveau"
            value={form.niveau}
            onChange={(e) =>
              setForm({ ...form, niveau: e.target.value })
            }
          />

          <input
            className="form-control col"
            placeholder="Secteur"
            value={form.secteur}
            onChange={(e) =>
              setForm({ ...form, secteur: e.target.value })
            }
          />

          <select
            className="form-select col"
            value={form.type_formation}
            onChange={(e) =>
              setForm({ ...form, type_formation: e.target.value })
            }
          >
            <option value="diplomante">Diplômante</option>
            <option value="autre">Autre</option>
          </select>

          <button
            className="btn btn-primary col"
            onClick={handleSubmit}
            disabled={!form.nom || !form.abbreviation}
          >
            {editingId ? "Modifier" : "Ajouter"}
          </button>

          {editingId && (
            <button
              className="btn btn-secondary col"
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
      <div className="list-group">
        {filtered.map((f) => (
          <div
            key={f._id}
            className="list-group-item d-flex justify-content-between align-items-center"
          >
            <div>
              <strong>{f.nom}</strong> ({f.abbreviation})<br />
              <small className="text-muted">
                {f.niveau} | {f.secteur} | {f.type_formation}

                {user?.role === "admin" && (
                  <>
                    <br />
                    Département : <strong>{f.departement?.nom}</strong>
                  </>
                )}
              </small>
            </div>

            <div className="d-flex gap-2">
              <button
                className="btn btn-warning btn-sm"
                onClick={() => handleEdit(f)}
              >
                ✏️ Modifier
              </button>

              <button
                className="btn btn-danger btn-sm"
                onClick={() => handleDelete(f._id)}
              >
                🗑 Supprimer
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* EMPTY STATE */}
      {filtered.length === 0 && !loading && (
        <div className="text-center text-muted mt-4">
          Aucune filière trouvée
        </div>
      )}
    </div>
  );
}
