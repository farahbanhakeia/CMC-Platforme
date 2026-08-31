import { useState } from "react";

const STATUS_LABELS = {
  PLANIFIEE: "Planifiée",
  REALISEE: "Réalisée",
  ANNULEE: "Annulée",
};

const teacherName = (formateur) =>
  [formateur?.prenom_formateur, formateur?.nom_formateur]
    .filter(Boolean)
    .join(" ") || "Non affecté";

export default function SeanceStatusModal({ seance, onClose, onSave, saving }) {
  const [etat, setEtat] = useState(seance?.extendedProps?.etat || "PLANIFIEE");

  if (!seance) return null;

  const props = seance.extendedProps || {};

  return (
    <div className="seance-status-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="seance-status-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="seance-status-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="seance-status-heading">
          <div>
            <span className="seance-status-kicker">Suivi pédagogique</span>
            <h2 id="seance-status-title">{props.module?.nom || "Séance"}</h2>
          </div>
          <button type="button" className="seance-status-close" onClick={onClose} aria-label="Fermer">
            ×
          </button>
        </div>

        <dl className="seance-status-details">
          <div>
            <dt>Groupe</dt>
            <dd>{props.groupe?.nom_groupe || "—"}</dd>
          </div>
          <div>
            <dt>Formateur</dt>
            <dd>{teacherName(props.formateur)}</dd>
          </div>
          <div>
            <dt>Créneau</dt>
            <dd>{props.start} – {props.end}</dd>
          </div>
          <div>
            <dt>Durée</dt>
            <dd>{Number(props.duree || 0) / 60} h</dd>
          </div>
        </dl>

        <label className="seance-status-field" htmlFor="seance-status">
          État de la séance
          <select
            id="seance-status"
            value={etat}
            onChange={(event) => setEtat(event.target.value)}
            disabled={saving}
          >
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>

        <p className="seance-status-help">
          Seules les séances marquées « Réalisée » diminuent les heures restantes du module.
        </p>

        <div className="seance-status-actions">
          <button type="button" className="seance-status-secondary" onClick={onClose} disabled={saving}>
            Fermer
          </button>
          <button type="button" className="seance-status-primary" onClick={() => onSave(etat)} disabled={saving}>
            {saving ? "Enregistrement…" : `Marquer « ${STATUS_LABELS[etat]} »`}
          </button>
        </div>
      </section>
    </div>
  );
}
