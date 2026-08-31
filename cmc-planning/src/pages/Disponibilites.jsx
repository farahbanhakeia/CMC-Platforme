import { useCallback, useEffect, useState } from "react";
import api from "../api/axios";

const JOURS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

const HEURES_AUTORISEES = [
  "08:30","09:00","09:30",
  "10:00","10:30","11:00","11:30",
  "13:30","14:00","14:30",
  "15:00","15:30","16:00","16:30","17:00","17:30","18:00","18:30"
];

const emptyPlanning = JOURS.reduce((acc, j) => {
  acc[j] = { debut: "", fin: "" };
  return acc;
}, {});

const planningParDefaut = () =>
  JOURS.reduce((acc, j) => {
    acc[j] = { debut: "08:30", fin: "18:30" };
    return acc;
  }, {});

export default function Disponibilites() {
  const [formateurs, setFormateurs] = useState([]);
  const [dispos, setDispos] = useState([]);
  const [loading, setLoading] = useState(true);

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

  const handleDepartementChange = async (e) => {
    const depId = e.target.value;

    setSelectedDepartement(depId);
    setLoading(true);

    await loadData(depId);
  };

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
        [jour]: { debut: "08:30", fin: "18:30" },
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

    const payload = {
      formateur,
      jours: joursSelectionnes,
      planning,
      heure_debut: "08:30",
      heure_fin: "18:30",
    };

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
    setJoursSelectionnes(
      (d.jours || []).map(
        (jour) => `${String(jour).charAt(0).toUpperCase()}${String(jour).slice(1).toLowerCase()}`
      )
    );
    setPlanning(d.planning || emptyPlanning);
    setEditingId(d._id);
  };

  const handleDelete = async (id) => {
    await api.delete(`/disponibilites/${id}`, getHeaders());

    const res = await api.get("/disponibilites", getHeaders());
    setDispos(res.data);
  };

  return (
    <div className="dispo-page container mt-4">
      <h3 className="dispo-title mb-4">Disponibilités des Formateurs</h3>

      {user?.role === "admin" && (
        <select
          className="form-select dispo-select mb-3"
          value={selectedDepartement}
          onChange={handleDepartementChange}
        >
          <option value="">Tous les départements</option>
          {departements.map((dep) => (
            <option key={dep._id} value={dep._id}>
              {dep.nom}
            </option>
          ))}
        </select>
      )}

      <div className="dispo-card dispo-form mb-4">

        <label className="dispo-label">Formateur</label>
        <select
          className="form-select dispo-select mb-3"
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
          <div className="dispo-info-banner">
            <strong>
              {selectedFormateurObj.nom_formateur}{" "}
              {selectedFormateurObj.prenom_formateur}
            </strong>
            <span className="dispo-info-sep">•</span>
            Matricule : {selectedFormateurObj.matricule}
          </div>
        )}

        <button
          className="btn-dispo btn-dispo-outline mb-3"
          onClick={setDisponibiliteParDefaut}
        >
          Disponible par défaut (Lun–Sam 08:30–18:30)
        </button>

        <label className="dispo-label">Jours disponibles</label>
        <div className="dispo-days mb-3">
          {JOURS.map((j) => (
            <span
              key={j}
              className={`day-pill ${
                joursSelectionnes.includes(j) ? "day-pill-active" : ""
              }`}
              onClick={() => toggleJour(j)}
            >
              {j}
            </span>
          ))}
        </div>

        {joursSelectionnes.map((jour) => (
          <div key={jour} className="dispo-day-block mb-2">
            <div className="dispo-day-name">{jour}</div>
            <div className="row g-3">
              <div className="col-md-6">
                <label className="dispo-sublabel">Début</label>
                <select
                  className="form-select"
                  value={planning[jour]?.debut || "08:30"}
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
                <label className="dispo-sublabel">Fin</label>
                <select
                  className="form-select"
                  value={planning[jour]?.fin || "18:30"}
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

        <button className="btn-dispo btn-dispo-primary mt-3" onClick={handleSubmit}>
          {editingId ? "Modifier disponibilité" : "Ajouter disponibilité"}
        </button>
      </div>

      <div className="dispo-card">
        <h5 className="dispo-subtitle mb-3">Liste des disponibilités</h5>

        {loading && <p className="dispo-loading">Chargement...</p>}

        <div className="table-responsive">
          <table className="dispo-table">
            <thead>
              <tr>
                <th>Formateur</th>
                <th>Disponibilités</th>
                <th style={{ width: 140 }}>Actions</th>
              </tr>
            </thead>

            <tbody>
              {dispos.map((d) => (
                <tr key={d._id}>
                  <td>
                    <strong className="dispo-table-name">
                      {d.formateur?.nom_formateur}{" "}
                      {d.formateur?.prenom_formateur}
                    </strong>
                    <div className="dispo-table-matricule">
                      {d.formateur?.matricule}
                    </div>
                  </td>

                  <td>
                    {d.jours?.map((j) => (
                      <span key={j} className="slot-chip">
                        {j} · {d.planning?.[j]?.debut} → {d.planning?.[j]?.fin}
                      </span>
                    ))}
                  </td>

                  <td>
                    <button
                      className="btn-dispo btn-dispo-sm btn-dispo-outline"
                      onClick={() => handleEdit(d)}
                    >
                      Modifier
                    </button>

                    <button
                      className="btn-dispo btn-dispo-sm btn-dispo-outline-danger"
                      onClick={() => handleDelete(d._id)}
                    >
                      Supprimer
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
