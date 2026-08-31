import { Link } from "react-router-dom";

const formatDate = (value) =>
  value
    ? new Intl.DateTimeFormat("fr-FR", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }).format(new Date(value))
    : "—";

const formatHours = (value) =>
  Number(value || 0).toLocaleString("fr-FR", { maximumFractionDigits: 2 });

export default function PlanningLifecycleStatus({ status, displayedPlanning, isDraft }) {
  if (!status) return null;

  const planning = displayedPlanning || status.planning;
  // Le badge reflète l'état du planning AFFICHÉ (comme `archived`), pas l'état
  // global du département. Le backend normalise l'état actif vers "ACTIF"
  // (l'ancien "EN_COURS" reste toléré pour les plannings d'avant la refonte).
  const active = ["ACTIF", "EN_COURS"].includes(planning?.etat);
  const archived = ["ARCHIVE", "TERMINE"].includes(planning?.etat);
  const progression = status.progression;

  return (
    <section className={`planning-lifecycle ${active ? "is-active" : "is-ready"}`} aria-live="polite">
      <div className="planning-lifecycle-main">
          <span className="planning-lifecycle-badge">
            {archived ? "Planning archivé" : active ? "Planning actif" : isDraft ? "Brouillon à publier" : "Prêt pour une génération"}
        </span>
        <div>
          <strong>{planning?.nom || "Aucun planning actif"}</strong>
          <p>{archived ? "Historique conservé : les modules terminés restent affichés avec 0 h restante." : isDraft ? "Prévisualisation du planning généré. Activez-le pour le publier." : status.message}</p>
        </div>
      </div>

      {(active || isDraft) && (
        <div className="planning-lifecycle-details">
          <span>{formatDate(planning.dateDebut)} → {formatDate(planning.dateFin)}</span>
          <span>{planning.dureeSemaines || 0} semaines</span>
          <span>{status.sessions?.realisees || 0}/{status.sessions?.total || 0} séances réalisées</span>
        </div>
      )}

      {active && progression && (
        <div className="planning-lifecycle-progress">
          <span>
            <strong>{progression.modulesTermines || 0}/{progression.modules || 0}</strong>
            modules terminés
          </span>
          <span>
            <strong>{formatHours(progression.heuresRestantes)} h</strong>
            restantes
          </span>
          <span>
            <strong>{progression.groupesTermines || 0}/{progression.groupes || 0}</strong>
            groupes terminés
          </span>
        </div>
      )}

      <Link className="planning-archives-link" to="/planning/archives">
        Archives ({status.archives || 0})
      </Link>
    </section>
  );
}
