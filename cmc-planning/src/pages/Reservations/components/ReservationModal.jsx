const EMPTY_FORM = {
  formateur: "",
  groupe: "",
  module: "",
  salle: "",
  date: "",
  heure_debut: "",
  heure_fin: "",
  statut: "PROVISOIRE",
  notes: "",
};

export { EMPTY_FORM };

const FIXED_SLOTS = [
  { start: "08:30", end: "11:00" },
  { start: "11:00", end: "13:30" },
  { start: "13:30", end: "16:00" },
  { start: "16:00", end: "18:30" },
];

export default function ReservationModal({
  open,
  mode = "create",
  form,
  setForm,
  formateurs,
  groupes,
  modules,
  salles,
  roomsLoading,
  saving,
  error,
  onClose,
  onSubmit,
  onDelete,
  onIntegrate,
}) {
  if (!open) return null;

  const isReadOnly = mode === "view";
  const isEditing = mode === "edit" || mode === "create";

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="reservation-modal-overlay" onClick={onClose} role="presentation">
      <div
        className="reservation-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="reservation-modal-title"
      >
        <header className="reservation-modal-header">
          <div>
            <p className="reservation-eyebrow">
              {mode === "create" ? "Nouvelle réservation" : mode === "edit" ? "Modifier" : "Détails"}
            </p>
            <h2 id="reservation-modal-title">
              {mode === "create" ? "Nouvelle réservation" : form.module ? "Séance planifiée" : "Réservation"}
            </h2>
          </div>
          <button type="button" className="reservation-modal-close" onClick={onClose} aria-label="Fermer">
            ×
          </button>
        </header>

        <div className="reservation-workflow-note">
          <strong>Réservation ponctuelle</strong>
          <span>Elle est visible dans le calendrier du planning choisi, sans être répétée les semaines suivantes.</span>
        </div>

        {error && (
          <div className="reservation-modal-error" role="alert">
            {error}
          </div>
        )}

        <form
          className="reservation-modal-form"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
        >
          <div className="reservation-form-grid">
            <label>
              Groupe
              <select
                value={form.groupe}
                onChange={(e) => handleChange("groupe", e.target.value)}
                required
                disabled={!isEditing}
              >
                <option value="">Sélectionner un groupe</option>
                {groupes.map((g) => (
                  <option key={g._id} value={g._id}>
                    {g.nom_groupe}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Choix du module
              <select
                value={form.module}
                onChange={(e) => handleChange("module", e.target.value)}
                required
                disabled={!isEditing}
              >
                <option value="">Sélectionner un module</option>
                {modules.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.nom} ({m.abbreviation})
                  </option>
                ))}
              </select>
            </label>

            <label>
              Formateur
              <select
                value={form.formateur}
                onChange={(e) => handleChange("formateur", e.target.value)}
                required
                disabled={!isEditing}
              >
                <option value="">Sélectionner un formateur</option>
                {formateurs.map((f) => (
                  <option key={f._id} value={f._id}>
                    {f.matricule} — {f.prenom_formateur} {f.nom_formateur}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Salle {roomsLoading ? "(recherche…)" : form.date && form.heure_debut && form.heure_fin ? "(disponibles)" : ""}
              <select
                value={form.salle}
                onChange={(e) => handleChange("salle", e.target.value)}
                required
                disabled={!isEditing}
              >
                <option value="">{roomsLoading ? "Recherche des salles disponibles…" : "Sélectionner une salle"}</option>
                {salles.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.nom}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Choix du jour
              <input
                type="date"
                value={form.date}
                onChange={(e) => handleChange("date", e.target.value)}
                required
                disabled={!isEditing}
              />
            </label>

            <label>
              Horaire
              <select
                value={form.heure_debut ? `${form.heure_debut}-${form.heure_fin}` : ""}
                onChange={(e) => {
                  const slot = FIXED_SLOTS.find(({ start, end }) => `${start}-${end}` === e.target.value);
                  setForm((prev) => ({
                    ...prev,
                    heure_debut: slot?.start || "",
                    heure_fin: slot?.end || "",
                  }));
                }}
                required
                disabled={!isEditing}
              >
                <option value="">Sélectionner un créneau</option>
                {FIXED_SLOTS.map(({ start, end }) => (
                  <option key={start} value={`${start}-${end}`}>{start} – {end}</option>
                ))}
              </select>
            </label>

          </div>

          <label className="reservation-notes-field">
            Notes / remarques
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => handleChange("notes", e.target.value)}
              placeholder="Informations complémentaires…"
              disabled={!isEditing}
            />
          </label>

          <footer className="reservation-modal-footer">
            {mode !== "create" && form._id && form.statut === "PROVISOIRE" && (
              <div className="reservation-modal-lifecycle-actions">
                <button type="button" className="reservation-btn-danger" onClick={onDelete} disabled={saving}>
                  Supprimer
                </button>
                <button type="button" className="reservation-btn-integrate" onClick={onIntegrate} disabled={saving}>
                  {saving ? "Validation…" : "Valider et intégrer au planning"}
                </button>
              </div>
            )}
            <div className="reservation-modal-actions">
              <button type="button" className="reservation-btn-secondary" onClick={onClose}>
                {isReadOnly ? "Fermer" : "Annuler"}
              </button>
              {isEditing && (
                <button type="submit" className="reservation-btn-primary" disabled={saving}>
                  {saving ? "Enregistrement…" : mode === "create" ? "Créer la réservation" : "Enregistrer"}
                </button>
              )}
            </div>
          </footer>
        </form>
      </div>
    </div>
  );
}
