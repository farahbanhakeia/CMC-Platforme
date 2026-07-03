import { useCallback, useEffect, useState } from "react";
import api from "../api/axios";

const JOURS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

const HEURES_AUTORISEES = [
  "08:00","08:30","09:00","09:30",
  "10:00","10:30","11:00","11:30",
  "13:30","14:00","14:30",
  "15:00","15:30","16:00","16:30","17:00"
];

const emptyPlanning = JOURS.reduce((acc, j) => {
  acc[j] = { debut: "", fin: "" };
  return acc;
}, {});

const planningParDefaut = () =>
  JOURS.reduce((acc, j) => {
    acc[j] = { debut: "08:00", fin: "17:00" };
    return acc;
  }, {});

export default function Disponibilites() {
  const [formateurs, setFormateurs] = useState([]);
  const [dispos, setDispos] = useState([]);

  // true par défaut : évite d'appeler setLoading(true) de façon
  // synchrone au tout début de l'effet de montage.
  const [loading, setLoading] = useState(true);

  // ================= ADMIN / DEPARTEMENT
  const [user] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user")) || {};
    } catch {
      return {};
    }
  });

  const [departements, setDepartements] = useState([]);
  const [selectedDepartement, setSelectedDepartement] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [selectedFormateurObj, setSelectedFormateurObj] = useState(null);

  const [formateur, setFormateur] = useState("");
  const [joursSelectionnes, setJoursSelectionnes] = useState([]);
  const [planning, setPlanning] = useState(emptyPlanning);

  // ================= LOAD DATA
  // Déclaré avec useCallback AVANT le useEffect qui l'utilise,
  // et sans setLoading(true) synchrone (loading démarre déjà à true).
  const loadData = useCallback(async (depId = "") => {
    try {
      const headers =
        user?.role === "admin" && depId
          ? { "x-departement-id": depId }
          : {};

      const requests = [
        api.get("/formateurs", { headers }),
        api.get("/disponibilites", { headers }),
      ];

      if (user?.role === "admin") {
        requests.push(api.get("/departements"));
      }

      const [fRes, dRes, depRes] = await Promise.all(requests);

      setFormateurs(fRes.data);
      setDispos(dRes.data);

      if (user?.role === "admin") {
        setDepartements(depRes.data);
      }

    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ================= CHANGEMENT DE DÉPARTEMENT
  const handleDepartementChange = async (e) => {
    const depId = e.target.value;

    setSelectedDepartement(depId);
    setLoading(true);

    await loadData(depId);
  };

  // ================= HEADERS HELPER (pour les rechargements ponctuels)
  const getHeaders = () => ({
    headers:
      user?.role === "admin" && selectedDepartement
        ? { "x-departement-id": selectedDepartement }
        : {}
  });

  const handleFormateurChange = (id) => {
    setFormateur(id);
    const obj = formateurs.find((f) => f._id === id);
    setSelectedFormateurObj(obj);
  };

  const toggleJour = (jour) => {
    setJoursSelectionnes((prev) => {
      const updated = prev.includes(jour)
        ? prev.filter((j) => j !== jour)
        : [...prev, jour];

      setPlanning((p) => ({
        ...p,
        [jour]: { debut: "08:00", fin: "17:00" },
      }));

      return updated;
    });
  };

  const updatePlanning = (jour, field, value) => {
    setPlanning((prev) => ({
      ...prev,
      [jour]: { ...prev[jour], [field]: value },
    }));
  };

  const setDisponibiliteParDefaut = () => {
    setJoursSelectionnes(JOURS);
    setPlanning(planningParDefaut());
  };

  const handleSubmit = async () => {
    if (!formateur) return alert("Choisir un formateur");

    const payload = { formateur, jours: joursSelectionnes, planning };

    if (editingId) {
      await api.put(
        `/disponibilites/${editingId}`,
        payload,
        getHeaders()
      );
    } else {
      await api.post(
        "/disponibilites",
        payload,
        getHeaders()
      );
    }

    setFormateur("");
    setSelectedFormateurObj(null);
    setJoursSelectionnes([]);
    setPlanning(emptyPlanning);
    setEditingId(null);

    const res = await api.get("/disponibilites", getHeaders());
    setDispos(res.data);
  };

  const handleEdit = (d) => {
    setFormateur(d.formateur?._id);
    setSelectedFormateurObj(d.formateur);
    setJoursSelectionnes(d.jours || []);
    setPlanning(d.planning || emptyPlanning);
    setEditingId(d._id);
  };

  const handleDelete = async (id) => {
    await api.delete(`/disponibilites/${id}`, getHeaders());

    const res = await api.get("/disponibilites", getHeaders());
    setDispos(res.data);
  };

  return (
    <div className="container mt-4">
      <h3 className="mb-4">📅 Disponibilités des Formateurs</h3>

      {/* SÉLECTEUR DE DÉPARTEMENT (admin uniquement) */}
      {user?.role === "admin" && (
        <select
          className="form-select mb-3"
          value={selectedDepartement}
          onChange={handleDepartementChange}
        >
          <option value="">
            Tous les départements
          </option>

          {departements.map((dep) => (
            <option
              key={dep._id}
              value={dep._id}
            >
              {dep.nom}
            </option>
          ))}
        </select>
      )}

      <div className="card shadow-sm p-4 mb-4">

        <label className="form-label fw-bold">Formateur</label>
        <select
          className="form-select mb-3"
          value={formateur}
          onChange={(e) => handleFormateurChange(e.target.value)}
        >
          <option value="">-- Choisir formateur --</option>
          {formateurs.map((f) => (
            <option key={f._id} value={f._id}>
              {f.nom_formateur} {f.prenom_formateur} — {f.matricule}
            </option>
          ))}
        </select>

        {selectedFormateurObj && (
          <div className="alert alert-info py-2">
            <strong>
              {selectedFormateurObj.nom_formateur}{" "}
              {selectedFormateurObj.prenom_formateur}
            </strong>{" "}
            | Matricule: {selectedFormateurObj.matricule}
          </div>
        )}

        <button
          className="btn btn-success mb-3"
          onClick={setDisponibiliteParDefaut}
        >
          ⭐ Disponible par défaut (Lun–Sam 08:00–17:00)
        </button>

        <label className="form-label fw-bold">Jours disponibles</label>
        <div className="d-flex flex-wrap gap-2 mb-3">
          {JOURS.map((j) => (
            <span
              key={j}
              className={`badge rounded-pill p-2 ${
                joursSelectionnes.includes(j)
                  ? "bg-success"
                  : "bg-light text-dark border"
              }`}
              style={{ cursor: "pointer" }}
              onClick={() => toggleJour(j)}
            >
              {j}
            </span>
          ))}
        </div>

        {joursSelectionnes.map((jour) => (
          <div key={jour} className="border rounded p-3 mb-2">
            <div className="fw-bold mb-2">{jour}</div>
            <div className="row">
              <div className="col-md-6">
                <label>Début</label>
                <select
                  className="form-select"
                  value={planning[jour]?.debut || "08:00"}
                  onChange={(e) =>
                    updatePlanning(jour, "debut", e.target.value)
                  }
                >
                  {HEURES_AUTORISEES.map((h) => (
                    <option key={h}>{h}</option>
                  ))}
                </select>
              </div>

              <div className="col-md-6">
                <label>Fin</label>
                <select
                  className="form-select"
                  value={planning[jour]?.fin || "17:00"}
                  onChange={(e) =>
                    updatePlanning(jour, "fin", e.target.value)
                  }
                >
                  {HEURES_AUTORISEES.map((h) => (
                    <option key={h}>{h}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        ))}

        <button className="btn btn-primary mt-3" onClick={handleSubmit}>
          {editingId ? "Modifier disponibilité" : "Ajouter disponibilité"}
        </button>
      </div>

      {/* ✅ TABLE UTILISE dispos + loading + actions */}
      <div className="card shadow-sm p-3">
        <h5 className="mb-3">Liste des disponibilités</h5>

        {loading && <p>Chargement...</p>}

        <table className="table align-middle">
          <thead className="table-light">
            <tr>
              <th>Formateur</th>
              <th>Disponibilités</th>
              <th width="140">Actions</th>
            </tr>
          </thead>

          <tbody>
            {dispos.map((d) => (
              <tr key={d._id}>
                <td>
                  <strong>
                    {d.formateur?.nom_formateur}{" "}
                    {d.formateur?.prenom_formateur}
                  </strong>
                  <div className="text-muted small">
                    {d.formateur?.matricule}
                  </div>
                </td>

                <td>
                  {d.jours?.map((j) => (
                    <span key={j} className="badge bg-secondary me-2 mb-1">
                      {j}: {d.planning?.[j]?.debut} → {d.planning?.[j]?.fin}
                    </span>
                  ))}
                </td>

                <td>
                  <button
                    className="btn btn-sm btn-outline-primary me-2"
                    onClick={() => handleEdit(d)}
                  >
                    Edit
                  </button>

                  <button
                    className="btn btn-sm btn-outline-danger"
                    onClick={() => handleDelete(d._id)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
