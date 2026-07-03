import { useEffect, useState } from "react";
import api from "../api/axios";

export default function Reservations() {
  const [reservations, setReservations] = useState([]);

  const [formateurs, setFormateurs] = useState([]);
  const [modules, setModules] = useState([]);
  const [groupes, setGroupes] = useState([]);
  const [salles, setSalles] = useState([]);

  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({
    formateur: "",
    groupe: "",
    module: "",
    salle: "",
    date: "",
    heure_debut: "",
    heure_fin: ""
  });

  // ================= LOAD DATA
  useEffect(() => {
    const load = async () => {
      try {
        const [r, f, m, g, s] = await Promise.all([
          api.get("/reservations"),
          api.get("/formateurs"),
          api.get("/modules"),
          api.get("/groupes"),
          api.get("/salles")
        ]);

        setReservations(r.data);
        setFormateurs(f.data);
        setModules(m.data);
        setGroupes(g.data);
        setSalles(s.data);
      } catch (err) {
        console.error(err);
      }
    };

    load();
  }, []);

  // ================= SUBMIT
  const handleSubmit = async () => {
    try {
      if (editingId) {
        const res = await api.put(`/reservations/${editingId}`, form);

        setReservations((prev) =>
          prev.map((r) => (r._id === editingId ? res.data : r))
        );

        setEditingId(null);
      } else {
        const res = await api.post("/reservations", form);
        setReservations((prev) => [...prev, res.data]);
      }

      setForm({
        formateur: "",
        groupe: "",
        module: "",
        salle: "",
        date: "",
        heure_debut: "",
        heure_fin: ""
      });

    } catch (err) {
      alert(err.response?.data?.message || "Erreur réservation");
    }
  };

  // ================= EDIT
  const handleEdit = (r) => {
    setForm({
      formateur: r.formateur?._id,
      groupe: r.groupe?._id,
      module: r.module?._id,
      salle: r.salle?._id,
      date: r.date,
      heure_debut: r.heure_debut,
      heure_fin: r.heure_fin
    });

    setEditingId(r._id);
  };

  // ================= DELETE
  const handleDelete = async (id) => {
    await api.delete(`/reservations/${id}`);
    setReservations((prev) => prev.filter((r) => r._id !== id));
  };

  return (
    <div className="container mt-3">
      <h2>📅 Réservations pédagogiques</h2>

      {/* FORM */}
      <div className="card p-3 mb-3">
        <div className="row g-2">

          <select
  className="form-select"
  value={form.formateur}
  onChange={(e) =>
    setForm({ ...form, formateur: e.target.value })
  }
>
  <option value="">Formateur</option>

  {formateurs.map((f) => (
    <option key={f._id} value={f._id}>
      {f.matricule} - {f.nom_formateur} {f.prenom_formateur}
    </option>
  ))}
</select>

          {/* GROUPE */}
          <div className="col-md-2">
            <select
              className="form-select"
              value={form.groupe}
              onChange={(e) =>
                setForm({ ...form, groupe: e.target.value })
              }
            >
              <option value="">Groupe</option>
              {groupes.map((g) => (
                <option key={g._id} value={g._id}>
                  {g.nom_groupe}
                </option>
              ))}
            </select>
          </div>

          {/* MODULE */}
          <div className="col-md-3">
            <select
              className="form-select"
              value={form.module}
              onChange={(e) =>
                setForm({ ...form, module: e.target.value })
              }
            >
              <option value="">Module</option>
              {modules.map((m) => (
                <option key={m._id} value={m._id}>
                  {m.nom} ({m.abbreviation})
                </option>
              ))}
            </select>
          </div>

          {/* SALLE */}
          <div className="col-md-2">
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

          {/* DATE */}
          <div className="col-md-2">
            <input
              type="date"
              className="form-control"
              value={form.date}
              onChange={(e) =>
                setForm({ ...form, date: e.target.value })
              }
            />
          </div>

          {/* HEURE DEBUT */}
          <div className="col-md-2">
            <input
              type="time"
              className="form-control"
              value={form.heure_debut}
              onChange={(e) =>
                setForm({ ...form, heure_debut: e.target.value })
              }
            />
          </div>

          {/* HEURE FIN */}
          <div className="col-md-2">
            <input
              type="time"
              className="form-control"
              value={form.heure_fin}
              onChange={(e) =>
                setForm({ ...form, heure_fin: e.target.value })
              }
            />
          </div>

          {/* BTN */}
          <div className="col-md-2">
            <button
              className="btn btn-primary w-100"
              onClick={handleSubmit}
            >
              {editingId ? "Modifier" : "Ajouter"}
            </button>
          </div>

        </div>
      </div>

      {/* LIST */}
      <div className="list-group">
        {reservations.map((r) => (
          <div key={r._id} className="list-group-item">
            <b>
              👨‍🏫 {r.formateur?.matricule} - {r.formateur?.nom} {r.formateur?.prenom}
            </b>
            <br />

            📘 {r.module?.nom} ({r.module?.abbreviation})
            <br />

            👥 {r.groupe?.nom_groupe} | 🏫 {r.salle?.nom}
            <br />

            📅 {r.date} | ⏰ {r.heure_debut} - {r.heure_fin}

            <div className="mt-2 d-flex gap-2">
              <button
                className="btn btn-sm btn-warning"
                onClick={() => handleEdit(r)}
              >
                Edit
              </button>

              <button
                className="btn btn-sm btn-danger"
                onClick={() => handleDelete(r._id)}
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}