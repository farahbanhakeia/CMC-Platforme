import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getArchivedPlanning, getPlanningArchives } from "../../services/planningApi";
import PlanningCalendar from "./components/PlanningCalendar";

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

const dateTime = (date, time) => `${String(date).slice(0, 10)}T${time || "08:30"}:00`;

const teacherName = (formateur) =>
  [formateur?.prenom_formateur, formateur?.nom_formateur]
    .filter(Boolean)
    .join(" ") || "Non affecté";

export default function PlanningArchivesPage() {
  const [archives, setArchives] = useState([]);
  const [selectedArchive, setSelectedArchive] = useState(null);
  const [events, setEvents] = useState([]);
  const [progression, setProgression] = useState(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [error, setError] = useState("");

  const loadArchives = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await getPlanningArchives();
      setArchives(Array.isArray(data) ? data : []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Impossible de charger les archives.");
    } finally {
      setLoading(false);
    }
  };

  const openArchive = async (archive) => {
    try {
      setLoadingDetail(true);
      setError("");
      const data = await getArchivedPlanning(archive._id);
      setSelectedArchive(data.planning);
      setProgression(data.progression || null);
      setEvents(
        (data.seances || []).map((seance) => ({
          id: seance._id,
          title: `${seance.module?.nom || "Module"} · ${seance.groupe?.nom_groupe || "Groupe"} · ${teacherName(seance.formateur)}`,
          start: dateTime(seance.date, seance.start || seance.heureDebut),
          end: dateTime(seance.date, seance.end || seance.heureFin),
          extendedProps: {
            groupe: seance.groupe,
            formateur: seance.formateur,
            module: seance.module,
            etat: seance.etat,
            duree: seance.duree,
          },
        }))
      );
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Impossible d’ouvrir ce planning archivé.");
    } finally {
      setLoadingDetail(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadArchives();
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  const filteredArchives = useMemo(() => {
    const value = search.trim().toLowerCase();
    if (!value) return archives;
    return archives.filter((archive) =>
      [archive.nom, archive.anneeAcademique, archive.semestre]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(value)
    );
  }, [archives, search]);

  const statistics = useMemo(() => ({
    total: archives.length,
    completedHours: archives.reduce((total, archive) => total + Number(archive.progression?.heuresRealisees || 0), 0),
    completedModules: archives.reduce((total, archive) => total + Number(archive.progression?.modulesTermines || 0), 0),
  }), [archives]);

  return (
    <div className="planning-archives-page">
      <div className="planning-archives-heading">
        <div>
          <p className="planning-eyebrow">Historique académique</p>
          <h1>Archives des plannings</h1>
          <p>Les plannings archivés sont conservés en lecture seule.</p>
        </div>
        <Link className="planning-archives-back" to="/planning">Retour au planning actif</Link>
      </div>

      <section className="row g-3 mb-4">
        <div className="col-md-4"><div className="card border-0 shadow-sm h-100"><div className="card-body"><small className="text-muted">Plannings archivés</small><div className="h3 mb-0">{statistics.total}</div></div></div></div>
        <div className="col-md-4"><div className="card border-0 shadow-sm h-100"><div className="card-body"><small className="text-muted">Modules terminés</small><div className="h3 mb-0">{statistics.completedModules}</div></div></div></div>
        <div className="col-md-4"><div className="card border-0 shadow-sm h-100"><div className="card-body"><small className="text-muted">Heures réalisées</small><div className="h3 mb-0">{formatHours(statistics.completedHours)} h</div></div></div></div>
      </section>

      <input className="form-control mb-4" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Rechercher un planning, une année ou un semestre…" />

      {error && <p className="planning-archives-error" role="alert">{error}</p>}

      {loading ? (
        <p className="planning-archives-empty">Chargement des archives…</p>
      ) : filteredArchives.length ? (
        <div className="planning-archives-grid">
          {filteredArchives.map((archive) => (
            <article className="planning-archive-card" key={archive._id}>
              <span className="planning-archive-badge">Archivé automatiquement</span>
              <h2>{archive.nom}</h2>
              <p>{formatDate(archive.dateDebut)} → {formatDate(archive.dateFin)}</p>
              <p className="small text-muted mb-2">Terminé le {formatDate(archive.dateFinReelle || archive.termineLe)} · Archivé le {formatDate(archive.archiveLe)}</p>
              <div>
                <span>{archive.groupes || 0} groupes</span>
                <span>{archive.seancesRealisees || 0}/{archive.seances || 0} séances réalisées</span>
              </div>
              <p className="planning-archive-progress">
                {formatHours(archive.progression?.heuresRealisees)} h réalisées sur {formatHours(archive.progression?.heuresPrevues)} h
              </p>
              <div className="progress mb-3" role="progressbar" aria-label="Progression terminée"><div className="progress-bar bg-success" style={{ width: "100%" }}>100 % terminé</div></div>
              <button type="button" onClick={() => openArchive(archive)} disabled={loadingDetail}>
                {loadingDetail ? "Ouverture…" : "Consulter"}
              </button>
            </article>
          ))}
        </div>
      ) : (
        <p className="planning-archives-empty">Aucun planning archivé ne correspond à la recherche.</p>
      )}

      {selectedArchive && (
        <section className="planning-archive-detail">
          <div className="planning-archive-detail-heading">
            <div>
              <h2>{selectedArchive.nom}</h2>
              <p>Consultation en lecture seule · {events.length} séances · Archivé le {formatDate(selectedArchive.archiveLe)}</p>
            </div>
            <button type="button" onClick={() => setSelectedArchive(null)}>Fermer</button>
          </div>
          <PlanningCalendar events={events} editable={false} />
          {progression && <section className="card border-0 shadow-sm mt-4"><div className="card-body"><h3 className="h5">Bilan de clôture</h3><p className="text-muted">Tous les modules de ce planning ont atteint leur volume réel : 0 h restante.</p><div className="row text-center"><div className="col"><strong>{progression.modulesTermines || 0}/{progression.modules || 0}</strong><br /><small>modules terminés</small></div><div className="col"><strong>{formatHours(progression.heuresRealisees)} h</strong><br /><small>réalisées</small></div><div className="col"><strong>{formatHours(progression.heuresRestantes)} h</strong><br /><small>restantes</small></div></div></div></section>}
        </section>
      )}
    </div>
  );
}
