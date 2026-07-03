import { useEffect, useState, useMemo, useCallback } from "react";
import FullCalendar from "@fullcalendar/react";
import timeGridPlugin from "@fullcalendar/timegrid";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";
import api from "../api/axios";

export default function DisponibiliteSalles() {
  const [events, setEvents] = useState([]);
  const [salles, setSalles] = useState([]);
  const [formateurs, setFormateurs] = useState([]);
  const [selectedFormateur, setSelectedFormateur] = useState(null);

  // ================= ADMIN / DEPARTEMENT
  // useState paresseux (lazy init) plutôt que useMemo/appel direct,
  // pour rester compatible avec le React Compiler (voir fix précédent).
  const [user] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user")) || {};
    } catch {
      return {};
    }
  });

  const [departements, setDepartements] = useState([]);
  const [selectedDepartement, setSelectedDepartement] = useState("");

  const [loading, setLoading] = useState(false);
  const [currentRange, setCurrentRange] = useState(null);

  const [form, setForm] = useState({
    salle: "",
    formateur: "",
    module: "",
    groupe: "",
    date: "",
    heure_debut: "",
    heure_fin: "",
  });

  // ================= LOAD DATA
  // Déclaré avec useCallback AVANT le useEffect qui l'utilise,
  // pour éviter "accessed before it is declared".
  const loadData = useCallback(async (depId = "") => {
    try {
      setLoading(true);

      const headers =
        user?.role === "admin" && depId
          ? { "x-departement-id": depId }
          : {};

      const requests = [
        api.get("/salles", { headers }),
        api.get("/disponibilite-salles", { headers }),
        api.get("/formateurs", { headers }),
      ];

      if (user?.role === "admin") {
        requests.push(api.get("/departements"));
      }

      const [sRes, rRes, fRes, depRes] = await Promise.all(requests);

      setSalles(sRes.data);
      setFormateurs(fRes.data);

      if (user?.role === "admin") {
        setDepartements(depRes.data);
      }

      const formatted = rRes.data.map((r) => ({
        id: r._id,
        title: `${r.salle?.nom} - ${r.formateur?.nom_formateur} - ${r.module?.module_nom} - ${r.groupe?.groupe_nom}`,
        start: `${r.date}T${r.heure_debut}`,
        end: `${r.date}T${r.heure_fin}`,
        extendedProps: {
          salleId: r.salle?._id,
        },
      }));

      setEvents(formatted);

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

    await loadData(depId);
  };

  // ================= STATS
  const stats = useMemo(() => {
    if (!currentRange || salles.length === 0) return {};

    const startWeek = new Date(currentRange.start);
    const endWeek = new Date(currentRange.end);

    const minutesPerDay = 11 * 60;
    const totalMinutesPossible = salles.length * 5 * minutesPerDay;

    let totalUsedMinutes = 0;
    const bySalle = {};

    events.forEach((e) => {
      const s = new Date(e.start);
      const f = new Date(e.end);

      if (s >= startWeek && f <= endWeek) {
        const diff = (f - s) / 60000;
        totalUsedMinutes += diff;
        bySalle[e.extendedProps.salleId] =
          (bySalle[e.extendedProps.salleId] || 0) + diff;
      }
    });

    const tauxGlobal = (
      (totalUsedMinutes / totalMinutesPossible) *
      100
    ).toFixed(1);

    const detail = salles.map((s) => {
      const used = bySalle[s._id] || 0;
      const possible = 5 * minutesPerDay;
      return {
        nom: s.nom,
        taux: ((used / possible) * 100).toFixed(1),
      };
    });

    return { tauxGlobal, detail };
  }, [events, currentRange, salles]);

  // ================= DELETE
  const deleteEvent = async (id) => {
    await api.delete(
      `/disponibilite-salles/${id}`,
      {
        headers:
          user?.role === "admin" && selectedDepartement
            ? { "x-departement-id": selectedDepartement }
            : {}
      }
    );

    await loadData(selectedDepartement);
  };

  // ================= SUBMIT
  const handleSubmit = async () => {
    if (
      !form.salle ||
      !form.formateur ||
      !form.module ||
      !form.groupe ||
      !form.date ||
      !form.heure_debut ||
      !form.heure_fin
    ) {
      return alert("Tous les champs sont obligatoires");
    }

    if (form.heure_debut < "08:00" || form.heure_fin > "19:00") {
      return alert("Réservation autorisée entre 08h00 et 19h00");
    }

    if (form.heure_fin <= form.heure_debut) {
      return alert("Heure invalide");
    }

    await api.post(
      "/disponibilite-salles",
      form,
      {
        headers:
          user?.role === "admin" && selectedDepartement
            ? { "x-departement-id": selectedDepartement }
            : {}
      }
    );

    // Rechargement complet pour rester synchro avec le backend
    // (populate, nouveaux champs, filtrage département, etc.)
    await loadData(selectedDepartement);

    setForm({
      salle: "",
      formateur: "",
      module: "",
      groupe: "",
      date: "",
      heure_debut: "",
      heure_fin: "",
    });

    setSelectedFormateur(null);
  };

  return (
    <div className="container mt-4">
      <h3>🏫 Vue intelligente d’occupation des salles</h3>

      {/* SÉLECTEUR DE DÉPARTEMENT (admin uniquement) */}
      {user?.role === "admin" && (
        <select
          className="form-select my-3"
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

      {/* STATS */}
      {stats.tauxGlobal && (
        <div className="alert alert-info mt-3">
          <strong>Taux global :</strong> {stats.tauxGlobal} %
          <div className="mt-2">
            {stats.detail.map((d, i) => (
              <span key={i} className="badge bg-secondary me-2">
                {d.nom} : {d.taux}%
              </span>
            ))}
          </div>
        </div>
      )}

      {/* FORM */}
      <div className="card p-3 mb-4 shadow-sm">
        <div className="row g-2">

          <div className="col-md-3">
            <select
              className="form-select"
              value={form.salle}
              onChange={(e) =>
                setForm({ ...form, salle: e.target.value })
              }
            >
              <option value="">Salle</option>
              {salles.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.nom}
                </option>
              ))}
            </select>
          </div>

          <div className="col-md-3">
            <select
              className="form-select"
              value={form.formateur}
              onChange={(e) => {
                const f = formateurs.find(x => x._id === e.target.value);
                setSelectedFormateur(f);
                setForm({
                  ...form,
                  formateur: e.target.value,
                  module: "",
                  groupe: "",
                });
              }}
            >
              <option value="">Formateur</option>
              {formateurs.map((f) => (
                <option key={f._id} value={f._id}>
                  {f.nom_formateur}
                </option>
              ))}
            </select>
          </div>

          <div className="col-md-2">
            <input type="date" className="form-control"
              value={form.date}
              onChange={(e) =>
                setForm({ ...form, date: e.target.value })
              } />
          </div>

          <div className="col-md-2">
            <input type="time" className="form-control"
              value={form.heure_debut}
              onChange={(e) =>
                setForm({ ...form, heure_debut: e.target.value })
              } />
          </div>

          <div className="col-md-2">
            <input type="time" className="form-control"
              value={form.heure_fin}
              onChange={(e) =>
                setForm({ ...form, heure_fin: e.target.value })
              } />
          </div>
        </div>

        {/* MODULE + GROUPE */}
        {selectedFormateur && (
          <div className="row mt-3 g-2">
            <div className="col-md-6">
              <select
                className="form-select"
                value={form.module}
                onChange={(e) =>
                  setForm({ ...form, module: e.target.value })
                }
              >
                <option value="">Choisir module</option>
                {selectedFormateur.modules?.map((m) => (
                  <option key={m.module_id} value={m.module_id}>
                    {m.module_nom} ({m.module_abbr})
                  </option>
                ))}
              </select>
            </div>

            <div className="col-md-6">
              <select
                className="form-select"
                value={form.groupe}
                onChange={(e) =>
                  setForm({ ...form, groupe: e.target.value })
                }
              >
                <option value="">Choisir groupe</option>
                {selectedFormateur.groupes?.map((g) => (
                  <option key={g.groupe_id} value={g.groupe_id}>
                    {g.groupe_nom}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        <button className="btn btn-success mt-3" onClick={handleSubmit}>
          Réserver
        </button>
      </div>

      {/* CALENDAR */}
      <div className="card p-3 shadow-sm">
        {loading && <p>Chargement...</p>}

        <FullCalendar
          plugins={[timeGridPlugin, dayGridPlugin, interactionPlugin]}
          initialView="timeGridWeek"
          slotMinTime="08:00:00"
          slotMaxTime="19:00:00"
          events={events}
          datesSet={(arg) => setCurrentRange(arg)}
          selectable={true}
          eventContent={(arg) => (
            <div className="d-flex justify-content-between align-items-center">
              <span>{arg.event.title}</span>
              <span
                style={{ cursor: "pointer" }}
                onClick={() => deleteEvent(arg.event.id)}
              >
                🗑️
              </span>
            </div>
          )}
        />
      </div>
    </div>
  );
}
