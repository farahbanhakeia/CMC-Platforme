import { useEffect, useState } from "react";
import api from "../api/axios";

export default function Salles() {
  const [salles, setSalles] = useState([]);
  const [form, setForm] = useState({
    nom: "",
    capacite: "",
    type: "salle",
    polyvalente: false
  });

  const [editingId, setEditingId] = useState(null);

  const [departements, setDepartements] = useState([]);
  const [selectedDepartement, setSelectedDepartement] = useState("");
  const [loading, setLoading] = useState(false);

  const user = JSON.parse(localStorage.getItem("user"));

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

  const handleSubmit = async () => {
    if (!form.nom || !form.capacite) return;

    const payload = {
      nom: form.nom,
      capacite: parseInt(form.capacite),
      type: form.type,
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

  const handleEdit = (s) => {
    setForm({
      nom: s.nom,
      capacite: s.capacite,
      type: s.type || "salle",
      polyvalente: s.polyvalente
    });

    setEditingId(s._id);
  };

  return (
    <div className="salles-page">
      <h2 className="salles-title mb-3">Gestion des Salles</h2>

      {user?.role === "admin" && (
        <select
          className="form-select salles-select mb-3"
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
      <div className="salle-card salle-form mb-3">
        <div className="row g-2">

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

          <div className="col-md-3">
            <select
              className="form-select"
              value={form.type}
              onChange={(e) =>
                setForm({ ...form, type: e.target.value })
              }
            >
              <option value="salle">Salle</option>
              <option value="atelier">Atelier</option>
              <option value="autre">Autre</option>
            </select>
          </div>

          <div className="col-md-2 d-flex align-items-center salle-checkbox-group">
            <input
              type="checkbox"
              id="polyvalente"
              className="form-check-input me-2"
              checked={form.polyvalente}
              onChange={(e) =>
                setForm({ ...form, polyvalente: e.target.checked })
              }
            />
            <label htmlFor="polyvalente">Polyvalente</label>
          </div>

          <div className="col-md-2">
            <button
              onClick={handleSubmit}
              className={`btn-salle w-100 ${
                editingId ? "btn-salle-warning" : "btn-salle-primary"
              }`}
            >
              {editingId ? "Modifier" : "Ajouter"}
            </button>
          </div>

        </div>
      </div>

      {/* LISTE */}
      <div className="salles-list">
        {salles.map((s) => (
          <div key={s._id} className="salle-item">
            <div className="salle-item-info">
              <strong className="salle-name">{s.nom}</strong>
              <span className="salle-capacity">{s.capacite} places</span>

              <div className="salle-tags">
                <span className="tag tag-type">{s.type}</span>
                <span className={`tag ${s.polyvalente ? "tag-global" : "tag-local"}`}>
                  {s.polyvalente ? "Polyvalente" : "Locale"}
                </span>

                {user?.role === "admin" && s.departement?.nom && (
                  <span className="tag tag-departement">
                    {s.departement.nom}
                  </span>
                )}
              </div>
            </div>

            <div className="salle-actions">
              <button
                className="btn-salle btn-salle-sm btn-salle-warning"
                onClick={() => handleEdit(s)}
              >
                Modifier
              </button>

              <button
                className="btn-salle btn-salle-sm btn-salle-danger"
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