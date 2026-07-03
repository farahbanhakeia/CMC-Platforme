import { useEffect, useState } from "react";
import api from "../api/axios";

export default function Salles() {
  const [salles, setSalles] = useState([]);
  const [form, setForm] = useState({
    nom: "",
    capacite: "",
    type: "salle", // ✅ NEW
    polyvalente: false
  });

  const [editingId, setEditingId] = useState(null);

  // ===================== DEPARTEMENTS ✅ NEW
  const [departements, setDepartements] = useState([]);
  const [selectedDepartement, setSelectedDepartement] = useState("");
  const [loading, setLoading] = useState(false);

  const user = JSON.parse(localStorage.getItem("user"));

  // ===================== LOAD
  useEffect(() => {
    const loadData = async () => {
      try {
        const [sallesRes, depRes] = await Promise.all([
          api.get("/salles"),
          api.get("/departements")
        ]);

        setSalles(sallesRes.data);
        setDepartements(depRes.data);
      } catch (err) {
        console.error(err);
      }
    };

    loadData();
  }, []);

  // ===================== FILTRE PAR DEPARTEMENT ✅ NEW
  const handleDepartementChange = async (e) => {
    const depId = e.target.value;
    setSelectedDepartement(depId);

    try {
      setLoading(true);

      let res;

      if (depId === "") {
        res = await api.get("/salles");
      } else {
        res = await api.get("/salles", {
          headers: {
            "x-departement-id": depId
          }
        });
      }

      setSalles(res.data);

    } finally {
      setLoading(false);
    }
  };

  // ===================== CREATE / UPDATE
  const handleSubmit = async () => {
    if (!form.nom || !form.capacite) return;

    const payload = {
      nom: form.nom,
      capacite: parseInt(form.capacite),
      type: form.type, // ✅ NEW
      polyvalente: form.polyvalente
    };

    const headers =
      user?.role === "admin" && selectedDepartement
        ? { "x-departement-id": selectedDepartement }
        : {};

    try {
      if (editingId) {
        const res = await api.put(`/salles/${editingId}`, payload, { headers });

        setSalles((prev) =>
          prev.map((s) => (s._id === editingId ? res.data : s))
        );

        setEditingId(null);
      } else {
        const res = await api.post("/salles", payload, { headers });
        setSalles((prev) => [...prev, res.data]);
      }

      setForm({ nom: "", capacite: "", type: "salle", polyvalente: false });

    } catch (err) {
      console.error(err.response?.data || err.message);
    }
  };

  // ===================== DELETE
  const handleDelete = async (id) => {
    const headers =
      user?.role === "admin" && selectedDepartement
        ? { "x-departement-id": selectedDepartement }
        : {};

    try {
      await api.delete(`/salles/${id}`, { headers });
      setSalles((prev) => prev.filter((s) => s._id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  // ===================== EDIT
  const handleEdit = (s) => {
    setForm({
      nom: s.nom,
      capacite: s.capacite,
      type: s.type || "salle", // ✅ NEW
      polyvalente: s.polyvalente
    });

    setEditingId(s._id);
  };

  return (
    <div>
      <h2 className="mb-3">Gestion des Salles</h2>

      {/* SELECTEUR DEPARTEMENT (admin uniquement) ✅ NEW */}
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
      <div className="card p-3 mb-3">
        <div className="row g-2">

          {/* NOM */}
          <div className="col-md-3">
            <input
              className="form-control"
              placeholder="Nom salle"
              value={form.nom}
              onChange={(e) =>
                setForm({ ...form, nom: e.target.value })
              }
            />
          </div>

          {/* CAPACITÉ */}
          <div className="col-md-2">
            <input
              type="number"
              className="form-control"
              placeholder="Capacité"
              value={form.capacite}
              onChange={(e) =>
                setForm({ ...form, capacite: e.target.value })
              }
            />
          </div>

          {/* TYPE DE SALLE ✅ */}
          <div className="col-md-3">
            <select
              className="form-select"
              value={form.type}
              onChange={(e) =>
                setForm({ ...form, type: e.target.value })
              }
            >
              <option value="salle">Salle </option>
              <option value="atelier">Atelier</option>
              <option value="autre">Autre</option>
            </select>
          </div>

          {/* POLYVALENTE */}
          <div className="col-md-2 d-flex align-items-center">
            <input
              type="checkbox"
              className="form-check-input me-2"
              checked={form.polyvalente}
              onChange={(e) =>
                setForm({ ...form, polyvalente: e.target.checked })
              }
            />
            <label>Polyvalente</label>
          </div>

          {/* BUTTON */}
          <div className="col-md-2">
            <button
              onClick={handleSubmit}
              className={`btn w-100 ${
                editingId ? "btn-warning" : "btn-primary"
              }`}
            >
              {editingId ? "Modifier" : "Ajouter"}
            </button>
          </div>

        </div>
      </div>

      {/* LISTE */}
      <div className="list-group">
        {salles.map((s) => (
          <div
            key={s._id}
            className="list-group-item d-flex justify-content-between"
          >
            <div>
              <strong>{s.nom}</strong> — {s.capacite} places
              <br />
              <small>
                🏷️ {s.type} | {s.polyvalente ? "🌍 Polyvalente" : "🏢 Locale"}

                {/* DEPARTEMENT (admin uniquement) ✅ NEW */}
                {user?.role === "admin" && (
                  <>
                    <br />
                    🏢 Département : <strong>{s.departement?.nom}</strong>
                  </>
                )}
              </small>
            </div>

            <div className="d-flex gap-2">
              <button
                className="btn btn-sm btn-warning"
                onClick={() => handleEdit(s)}
              >
                Modifier
              </button>

              <button
                className="btn btn-sm btn-danger"
                onClick={() => handleDelete(s._id)}
              >
                Supprimer
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
