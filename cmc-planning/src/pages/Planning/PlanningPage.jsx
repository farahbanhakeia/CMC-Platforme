import { useEffect, useMemo, useState } from "react";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import {
  getPlanning,
  getPlanningStatus,
  getPlanningDrafts,
  getPlanningArchives,
  generatePlanning,
  getProgression,
  updateSeance,
  updateSeanceStatus,
  getGroups,
  getTeachers,
  getRooms,
  validatePlanning,
  activatePlanning,
  downloadPlanningExcel,
} from "../../services/planningApi";
import PlanningCalendar from "./components/PlanningCalendar";
import PlanningLifecycleStatus from "./components/PlanningLifecycleStatus";
import SeanceStatusModal from "./components/SeanceStatusModal";

const valueOf = (value) => value?._id || value?.id || value;

const formatHours = (value) =>
  Number(value || 0).toLocaleString("fr-FR", { maximumFractionDigits: 2 });

const dateInputValue = () => new Date().toISOString().slice(0, 10);

const convertDate = (date, time) => {
  const normalizedDate = new Date(date);
  const day = Number.isNaN(normalizedDate.getTime())
    ? dateInputValue()
    : normalizedDate.toISOString().slice(0, 10);

  return `${day}T${time || "08:30"}:00`;
};

const dayNames = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

const itemId = (value) => String(valueOf(value) || "");

const formatConflictDate = (value) =>
  value
    ? new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(value))
    : "";

// Détail lisible d'un conflit / avertissement : groupe, module, formateur,
// salle, jour, heure et raison (cf. section « comportement attendu »).
function ConflictDetails({ item }) {
  const session = item?.session;
  return (
    <li className="mb-2">
      <div className="fw-semibold">{item.message}</div>
      {session && (
        <div className="small text-muted">
          {[
            session.jour && [session.jour, formatConflictDate(session.date)].filter(Boolean).join(" "),
            (session.start || session.end) && `${session.start || "?"} → ${session.end || "?"}`,
            session.groupe && `Groupe : ${session.groupe}`,
            session.module && `Module : ${session.module}`,
            session.formateur && `Formateur : ${session.formateur}`,
            session.salle && `Salle : ${session.salle}`,
          ]
            .filter(Boolean)
            .join(" · ")}
        </div>
      )}
    </li>
  );
}

function ActivationReviewModal({ review, loading, onCancel, onConfirm }) {
  const blocked = review.mode === "blocked";
  const errors = review.errors || [];
  const warnings = review.warnings || [];

  return (
    <div className="modal d-block" role="dialog" aria-modal="true" style={{ background: "rgba(0,0,0,0.4)" }}>
      <div className="modal-dialog modal-lg modal-dialog-scrollable">
        <div className="modal-content">
          <div className={`modal-header ${blocked ? "bg-danger-subtle" : "bg-warning-subtle"}`}>
            <h2 className="h5 mb-0">
              {blocked
                ? "Conflits bloquants — activation impossible"
                : "Avertissements à confirmer avant activation"}
            </h2>
            <button type="button" className="btn-close" onClick={onCancel} aria-label="Fermer" />
          </div>
          <div className="modal-body">
            {blocked && (
              <p className="text-danger">
                Ce planning contient des conflits qui doivent être corrigés. L’activation est refusée
                tant qu’ils subsistent.
              </p>
            )}
            {!blocked && (
              <p className="text-muted">
                Aucun conflit bloquant détecté. Les points suivants ne sont pas bloquants mais
                nécessitent votre confirmation explicite.
              </p>
            )}

            {errors.length > 0 && (
              <section className="mb-3">
                <h3 className="h6 text-danger">Conflits bloquants ({errors.length})</h3>
                <ul className="list-unstyled mb-0">
                  {errors.map((item, index) => (
                    <ConflictDetails key={`err-${index}`} item={item} />
                  ))}
                </ul>
              </section>
            )}

            {warnings.length > 0 && (
              <section>
                <h3 className="h6 text-warning-emphasis">Avertissements ({warnings.length})</h3>
                <ul className="list-unstyled mb-0">
                  {warnings.map((item, index) => (
                    <ConflictDetails key={`warn-${index}`} item={item} />
                  ))}
                </ul>
              </section>
            )}
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-outline-secondary" onClick={onCancel} disabled={loading}>
              {blocked ? "Fermer" : "Annuler"}
            </button>
            {!blocked && (
              <button type="button" className="btn btn-warning" onClick={onConfirm} disabled={loading}>
                {loading ? "Activation…" : "Confirmer et activer"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PlanningPage() {
  const [events, setEvents] = useState([]);
  const [planningStatus, setPlanningStatus] = useState(null);
  const [drafts, setDrafts] = useState([]);
  const [archives, setArchives] = useState([]);
  const [selectedPlanningId, setSelectedPlanningId] = useState("");
  const [progression, setProgression] = useState([]);
  const [filters, setFilters] = useState({ groupes: [], formateurs: [], salles: [] });
  const [viewMode, setViewMode] = useState("groupe");
  const [selectedFilter, setSelectedFilter] = useState("all");
  const [showProgress, setShowProgress] = useState(true);
  const [dateDebut, setDateDebut] = useState(dateInputValue);
  const [loading, setLoading] = useState(false);
  const [savingStatus, setSavingStatus] = useState(false);
  const [selectedSeance, setSelectedSeance] = useState(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  // Revue d'activation : { mode: "blocked" | "confirm", errors, warnings }
  const [activationReview, setActivationReview] = useState(null);
  const [generationStep, setGenerationStep] = useState(0);
  const [generationGroups, setGenerationGroups] = useState([]);
  const [generationModules, setGenerationModules] = useState({});

  const loadWorkspace = async (preferredPlanningId) => {
    try {
      setError("");
      const [status, availableDrafts, availableArchives, groupes, formateurs, salles] = await Promise.all([
        getPlanningStatus(),
        getPlanningDrafts(),
        getPlanningArchives(),
        getGroups(),
        getTeachers(),
        getRooms(),
      ]);

      const planningId =
        preferredPlanningId ||
        selectedPlanningId ||
        status?.planning?.id ||
        availableDrafts?.[0]?._id ||
        availableDrafts?.[0]?.id ||
        availableArchives?.[0]?._id ||
        availableArchives?.[0]?.id ||
        "";
      const [planning, progress] = await Promise.all([
        getPlanning(planningId || undefined),
        getProgression(undefined, planningId || undefined),
      ]);

      setPlanningStatus(status || null);
      setDrafts(Array.isArray(availableDrafts) ? availableDrafts : []);
      setArchives(Array.isArray(availableArchives) ? availableArchives : []);
      setSelectedPlanningId(planningId);
      setProgression(Array.isArray(progress) ? progress : []);
      setFilters({
        groupes: Array.isArray(groupes) ? groupes : [],
        formateurs: Array.isArray(formateurs) ? formateurs : [],
        salles: Array.isArray(salles) ? salles : [],
      });

      setEvents(
        (Array.isArray(planning) ? planning : []).map((seance) => ({
          id: seance._id,
          title: `${seance.module?.nom || "Module"} · ${seance.groupe?.nom_groupe || "Groupe"}`,
          start: convertDate(seance.date, seance.start || seance.heureDebut),
          end: convertDate(seance.date, seance.end || seance.heureFin),
          extendedProps: {
            module: seance.module,
            formateur: seance.formateur,
            groupe: seance.groupe,
            salle: seance.salle,
            jour: seance.jour,
            start: seance.start || seance.heureDebut,
            end: seance.end || seance.heureFin,
            semaine: seance.semaine,
            duree: seance.duree,
            etat: seance.etat,
          },
        }))
      );

      return { status: status || null, planningId };
    } catch (requestError) {
      setError(
        requestError.response?.data?.message || "Impossible de charger le planning."
      );
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadWorkspace();
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  const openGenerationWizard = () => {
    setError("");
    setGenerationGroups([]);
    setGenerationModules({});
    setGenerationStep(1);
  };

  const selectedGroups = filters.groupes.filter((group) =>
    generationGroups.includes(itemId(group))
  );

  const toggleGenerationGroup = (groupId) => {
    setGenerationGroups((current) =>
      current.includes(groupId)
        ? current.filter((id) => id !== groupId)
        : [...current, groupId]
    );
  };

  const toggleGenerationModule = (groupId, moduleId) => {
    setGenerationModules((current) => {
      const modules = current[groupId] || [];
      return {
        ...current,
        [groupId]: modules.includes(moduleId)
          ? modules.filter((id) => id !== moduleId)
          : [...modules, moduleId],
      };
    });
  };

  const selectedGeneration = selectedGroups.map((group) => ({
    groupeId: itemId(group),
    moduleIds: generationModules[itemId(group)] || [],
  }));

  const handleGenerate = async () => {
    try {
      setLoading(true);
      setError("");
      setNotice("");
      const result = await generatePlanning(dateDebut, selectedGeneration);
      await loadWorkspace(result?.planning?._id || result?.planning?.id);

      // Message informatif (non bloquant) : le backend a choisi automatiquement
      // un créneau pour les formateurs dont la disponibilité n'est pas renseignée.
      const sansDispo = Array.isArray(result?.teachersWithoutAvailability)
        ? result.teachersWithoutAvailability
        : [];
      const infoDispo = sansDispo.length
        ? ` Certains formateurs n'ont pas de disponibilité renseignée (${sansDispo.join(", ")}) : des créneaux compatibles leur ont été attribués automatiquement.`
        : "";
      setNotice(
        `Le planning a été généré. Il est affiché ci-dessous en brouillon, prêt à être vérifié puis publié.${infoDispo}`
      );
      setGenerationStep(0);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message || "Erreur de génération du planning."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleEventMove = async (info) => {
    const { event } = info;
    if (event.extendedProps.etat !== "PLANIFIEE") {
      setError("Seules les séances planifiées peuvent être déplacées.");
      info.revert();
      return;
    }

    try {
      const start = event.start;
      const end = event.end;
      await updateSeance(event.id, {
        date: start.toISOString(),
        jour: dayNames[start.getDay()],
        start: start.toTimeString().slice(0, 5),
        end: end.toTimeString().slice(0, 5),
        duree: Math.round((end.getTime() - start.getTime()) / 60000),
      });
      await loadWorkspace();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Conflit détecté lors du déplacement.");
      info.revert();
    }
  };

  const handleSaveStatus = async (etat) => {
    if (!selectedSeance) return;

    try {
      setSavingStatus(true);
      setError("");
      const planningId = selectedPlanningId || planningStatus?.planning?.id;
      await updateSeanceStatus(selectedSeance.id, etat);
      setSelectedSeance(null);
      const refreshed = await loadWorkspace(planningId);

      if (planningId && !refreshed?.status?.planning?.id) {
        setNotice("Toutes les heures ont été réalisées : le planning a été archivé automatiquement.");
      }
    } catch (requestError) {
      setError(
        requestError.response?.data?.message || "Impossible de mettre à jour l’état de la séance."
      );
    } finally {
      setSavingStatus(false);
    }
  };

  const filteredEvents = useMemo(
    () =>
      events.filter((event) => {
        if (selectedFilter === "all") return true;
        const props = event.extendedProps;
        const target =
          viewMode === "groupe"
            ? props.groupe
            : viewMode === "formateur"
              ? props.formateur
              : props.salle;

        return String(valueOf(target)) === String(selectedFilter);
      }),
    [events, selectedFilter, viewMode]
  );

  const displayedPlanning = useMemo(() => {
    if (String(planningStatus?.planning?.id || "") === String(selectedPlanningId)) {
      return planningStatus?.planning || null;
    }
    return [...drafts, ...archives].find((planning) => String(planning._id || planning.id) === String(selectedPlanningId)) || null;
  }, [archives, drafts, planningStatus, selectedPlanningId]);

  const isDraftPreview = Boolean(displayedPlanning && displayedPlanning.etat === "BROUILLON");
  const isActivePlanning = ["ACTIF", "EN_COURS"].includes(planningStatus?.etat) &&
    String(planningStatus?.planning?.id || "") === String(selectedPlanningId);
  const planningChoices = [
    ...(planningStatus?.planning ? [planningStatus.planning] : []),
    ...drafts.filter((draft) => String(draft._id || draft.id) !== String(planningStatus?.planning?.id || "")),
    ...archives.filter((archive) => String(archive._id || archive.id) !== String(planningStatus?.planning?.id || "")),
  ];

  const progressForEvent = (event) => {
    const props = event.extendedProps;
    return progression.find(
      (item) =>
        String(valueOf(item.groupe)) === String(valueOf(props.groupe)) &&
        String(valueOf(item.module)) === String(valueOf(props.module)) &&
        (!item.formateur || String(valueOf(item.formateur)) === String(valueOf(props.formateur)))
    );
  };

  const calendarEvents = filteredEvents.map((event) => {
    const currentProgress = progressForEvent(event);
    const weeklyProgress = currentProgress?.progressionParSemaine?.find(
      (item) => Number(item.semaine) === Number(event.extendedProps.semaine)
    );
    const remaining = weeklyProgress?.heuresRestantes ?? currentProgress?.heuresRestantes;

    return {
      ...event,
      extendedProps: {
        ...event.extendedProps,
        moduleProgress: currentProgress && remaining !== undefined
          ? {
              heuresPrevues: currentProgress.heuresPrevues,
              heuresRealisees: currentProgress.heuresRealisees,
              heuresRestantes: remaining,
              termine: remaining === 0,
              termineLe: currentProgress.termineLe,
            }
          : null,
      },
    };
  });

  const displayedProgress = progression.filter((item) => {
    if (selectedFilter === "all" || viewMode !== "groupe") return true;
    return String(valueOf(item.groupe)) === String(selectedFilter);
  });

  const exportPDF = async () => {
    const element = document.querySelector(".planning-calendar");
    if (!element) return;

    const canvas = await html2canvas(element);
    const pdf = new jsPDF("landscape");
    pdf.addImage(canvas.toDataURL("image/png"), "PNG", 10, 10, 280, 150);
    pdf.save("planning_CMC.pdf");
  };

  const exportExcel = async () => {
    const id = selectedPlanningId || planningStatus?.planning?.id;
    if (!id) return;
    try {
      const file = await downloadPlanningExcel(id);
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url; link.download = "planning-cmc.xlsx"; link.click();
      URL.revokeObjectURL(url);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Impossible d’exporter le fichier Excel.");
    }
  };

  // ÉTAPE 6-8 : envoi de l'activation au backend (source de vérité). Le
  // paramètre allowWarnings n'est vrai que si l'utilisateur a confirmé les
  // avertissements. Le backend revérifie et peut toujours refuser.
  const performActivation = async (allowWarnings) => {
    try {
      setLoading(true); setError("");
      await activatePlanning(selectedPlanningId, { allowWarnings });
      setActivationReview(null);
      setNotice("Planning activé avec succès : le brouillon est maintenant actif.");
      await loadWorkspace(selectedPlanningId);
    } catch (requestError) {
      const data = requestError.response?.data;
      if (data?.code === "VALIDATION_FAILED") {
        setActivationReview({
          mode: "blocked",
          errors: data.validation?.errors || [],
          warnings: data.validation?.warnings || [],
        });
      } else if (data?.code === "VALIDATION_WARNINGS") {
        setActivationReview({
          mode: "confirm",
          errors: [],
          warnings: data.validation?.warnings || [],
        });
      } else {
        setActivationReview(null);
        setError(data?.message || "Impossible d’activer ce planning.");
      }
    } finally {
      setLoading(false);
    }
  };

  // ÉTAPE 1-3 du flux "Contrôler puis activer" : on contrôle le brouillon,
  // on récupère erreurs + avertissements, puis on décide.
  //  - conflits bloquants   -> activation interdite (on affiche le détail)
  //  - avertissements seuls -> on demande une confirmation explicite
  //  - aucun problème        -> activation immédiate
  const runControl = async () => {
    if (!selectedPlanningId) return;
    try {
      setLoading(true); setError(""); setNotice(""); setActivationReview(null);
      const report = await validatePlanning(selectedPlanningId);
      const errors = Array.isArray(report?.errors) ? report.errors : [];
      const warnings = Array.isArray(report?.warnings) ? report.warnings : [];

      if (errors.length) {
        setActivationReview({ mode: "blocked", errors, warnings });
        return;
      }
      if (warnings.length) {
        setActivationReview({ mode: "confirm", errors: [], warnings });
        return;
      }
      await performActivation(false);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Impossible de contrôler ce planning.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="planning-page">
      <div className="planning-page-heading">
        <div>
          <p className="planning-eyebrow">Pilotage académique</p>
          <h1>Planning départemental</h1>
        </div>
      </div>

      <PlanningLifecycleStatus
        status={planningStatus}
        displayedPlanning={displayedPlanning}
        isDraft={isDraftPreview}
      />

      {notice && <p className="planning-feedback is-success" role="status">{notice}</p>}
      {error && <p className="planning-feedback is-error" role="alert">{error}</p>}

      <section className="planning-actions" aria-label="Actions du planning">
        <label className="planning-start-date">
          Début du planning
          <input
            type="date"
            value={dateDebut}
            onChange={(event) => setDateDebut(event.target.value)}
            disabled={planningStatus?.canGenerate === false || loading}
          />
        </label>
        <button
          type="button"
          className="planning-generate"
          onClick={openGenerationWizard}
          disabled={loading || planningStatus?.canGenerate === false}
          title={planningStatus?.canGenerate === false ? planningStatus.message : undefined}
        >
          {loading ? "Génération…" : "Générer le planning"}
        </button>
        <button type="button" className="planning-export" onClick={exportPDF} disabled={!events.length}>Exporter en PDF</button>
        <button type="button" className="planning-export" onClick={exportExcel} disabled={!events.length}>Exporter en Excel</button>
        <button type="button" className="planning-print" onClick={() => window.print()} disabled={!events.length}>Imprimer</button>
        <button type="button" className="progress-toggle" onClick={() => setShowProgress((value) => !value)}>
          {showProgress ? "Masquer le panneau de suivi" : "Afficher le panneau de suivi"}
        </button>
      </section>

      {isDraftPreview && <section className="alert alert-info d-flex flex-wrap justify-content-between align-items-center gap-3" role="status"><span><strong>Brouillon à contrôler.</strong> Les conflits sont vérifiés avant toute activation.</span><button type="button" className="btn btn-primary" onClick={runControl} disabled={loading}>{loading ? "Contrôle…" : "Contrôler puis activer"}</button></section>}

      {activationReview && (
        <ActivationReviewModal
          review={activationReview}
          loading={loading}
          onCancel={() => setActivationReview(null)}
          onConfirm={() => performActivation(true)}
        />
      )}

      {generationStep > 0 && (
        <div className="modal d-block" role="dialog" aria-modal="true">
          <div className="modal-dialog modal-lg modal-dialog-scrollable">
            <div className="modal-content">
              <div className="modal-header">
                <h2 className="h5 mb-0">
                  {generationStep === 1 && "1. Sélectionner les groupes"}
                  {generationStep === 2 && "2. Sélectionner les modules"}
                  {generationStep === 3 && "3. Vérifier la génération"}
                </h2>
                <button type="button" className="btn-close" onClick={() => setGenerationStep(0)} aria-label="Fermer" />
              </div>
              <div className="modal-body">
                {error && <p className="planning-feedback is-error" role="alert">{error}</p>}
                {generationStep === 1 && (
                  <>
                    <label className="form-check mb-3">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        checked={filters.groupes.length > 0 && generationGroups.length === filters.groupes.length}
                        onChange={(event) => setGenerationGroups(event.target.checked ? filters.groupes.map(itemId) : [])}
                      />
                      <span className="form-check-label ms-2">Sélectionner tout</span>
                    </label>
                    {filters.groupes.map((group) => {
                      const groupId = itemId(group);
                      return <label className="form-check mb-2" key={groupId}>
                        <input className="form-check-input" type="checkbox" checked={generationGroups.includes(groupId)} onChange={() => toggleGenerationGroup(groupId)} />
                        <span className="form-check-label ms-2">{group.nom_groupe}</span>
                      </label>;
                    })}
                  </>
                )}
                {generationStep === 2 && selectedGroups.map((group) => {
                  const groupId = itemId(group);
                  const groupModules = Array.isArray(group.modules) ? group.modules : [];
                  const moduleIds = generationModules[groupId] || [];
                  return <section className="border rounded p-3 mb-3" key={groupId}>
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <strong>{group.nom_groupe}</strong>
                      <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setGenerationModules((current) => ({ ...current, [groupId]: moduleIds.length === groupModules.length ? [] : groupModules.map(itemId) }))}>Tout sélectionner</button>
                    </div>
                    {groupModules.map((module) => {
                      const moduleId = itemId(module);
                      return <label className="form-check mb-2" key={moduleId}>
                        <input className="form-check-input" type="checkbox" checked={moduleIds.includes(moduleId)} onChange={() => toggleGenerationModule(groupId, moduleId)} />
                        <span className="form-check-label ms-2">{module.nom} {module.abbreviation ? `(${module.abbreviation})` : ""}</span>
                      </label>;
                    })}
                  </section>;
                })}
                {generationStep === 3 && selectedGroups.map((group) => {
                  const moduleIds = generationModules[itemId(group)] || [];
                  const names = (group.modules || []).filter((module) => moduleIds.includes(itemId(module))).map((module) => module.nom).join(", ");
                  return <div className="mb-3" key={itemId(group)}><strong>{group.nom_groupe}</strong><div className="text-muted">{names || "Aucun module"}</div></div>;
                })}
              </div>
              <div className="modal-footer">
                {generationStep > 1 && <button type="button" className="btn btn-outline-secondary" onClick={() => setGenerationStep((step) => step - 1)}>Retour</button>}
                {generationStep < 3 ? <button type="button" className="btn btn-primary" onClick={() => {
                  if (generationStep === 1 && !generationGroups.length) return setError("Veuillez sélectionner au moins un groupe.");
                  if (generationStep === 2 && selectedGeneration.some((item) => !item.moduleIds.length)) return setError("Veuillez sélectionner au moins un module pour chaque groupe.");
                  setError(""); setGenerationStep((step) => step + 1);
                }}>Continuer</button> : <button type="button" className="btn btn-primary" onClick={handleGenerate} disabled={loading}>Générer le planning</button>}
              </div>
            </div>
          </div>
        </div>
      )}

      {planningChoices.length > 0 && (
        <section className="planning-browser" aria-label="Planning affiché">
          <div>
            <p className="planning-eyebrow">Calendrier académique</p>
            <h2>Planning affiché</h2>
            <p>Consultez chaque version générée avant sa publication.</p>
          </div>
          <label>
            Version
            <select
              value={selectedPlanningId}
              onChange={(event) => void loadWorkspace(event.target.value)}
            >
              {planningChoices.map((planning) => {
                const id = planning._id || planning.id;
                return (
                  <option key={id} value={id}>
                    {planning.nom} · {planning.etat === "BROUILLON" ? "Brouillon" : planning.etat === "ARCHIVE" || planning.etat === "TERMINE" ? "Archivé" : "Actif"}
                  </option>
                );
              })}
            </select>
          </label>
        </section>
      )}

      {events.length > 0 && (
        <section className="planning-view" aria-label="Filtrer le planning">
          <label>
            Affichage
            <select
              value={viewMode}
              onChange={(event) => {
                setViewMode(event.target.value);
                setSelectedFilter("all");
              }}
            >
              <option value="groupe">Par groupe</option>
              <option value="formateur">Par formateur</option>
              <option value="salle">Par salle</option>
            </select>
          </label>

          <label>
            Filtre
            <select value={selectedFilter} onChange={(event) => setSelectedFilter(event.target.value)}>
              <option value="all">Tous</option>
              {viewMode === "groupe" && filters.groupes.map((group) => (
                <option key={group._id} value={group._id}>{group.nom_groupe}</option>
              ))}
              {viewMode === "formateur" && filters.formateurs.map((teacher) => (
                <option key={teacher._id} value={teacher._id}>
                  {[teacher.prenom_formateur, teacher.nom_formateur].filter(Boolean).join(" ")}
                </option>
              ))}
              {viewMode === "salle" && filters.salles.map((room) => (
                <option key={room._id} value={room._id}>{room.numero || room.nom}</option>
              ))}
            </select>
          </label>
        </section>
      )}

      {showProgress && events.length > 0 && (
        <section className="planning-progress-panel">
          <div className="planning-progress-heading">
            <div>
              <p className="planning-eyebrow">Suivi réel</p>
              <h2>Avancement des modules</h2>
            </div>
            <p>Une séance planifiée ne consomme aucune heure avant validation.</p>
          </div>

          <div className="planning-progress-list">
            {displayedProgress.map((item) => {
              const completion = item.heuresPrevues
                ? Math.min(100, (item.heuresRealisees / item.heuresPrevues) * 100)
                : 100;

              return (
                <article className={`planning-progress-item ${item.termine ? "is-complete" : ""}`} key={item.affectationId || `${valueOf(item.groupe)}-${valueOf(item.module)}`}>
                  <div className="planning-progress-title">
                    <div>
                      <strong>{item.module?.nom || "Module"}</strong>
                      <span>{item.groupe?.nom_groupe || "Groupe"}</span>
                    </div>
                    <span className="planning-progress-badge">{item.termine ? "Terminé" : `${formatHours(item.heuresRestantes)} h restantes`}</span>
                  </div>
                  <div className="planning-progress-track" aria-label={`${formatHours(completion)} % réalisé`}>
                    <span style={{ width: `${completion}%` }} />
                  </div>
                  <div className="planning-progress-metrics">
                    <span>{formatHours(item.heuresRealisees)} h réalisées</span>
                    <span>{formatHours(item.heuresPlanifiees)} h planifiées</span>
                    <span>sur {formatHours(item.heuresPrevues)} h</span>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {events.length ? (
        <PlanningCalendar
          events={calendarEvents}
          onEventDrop={handleEventMove}
          onEventResize={handleEventMove}
          onEventClick={isActivePlanning ? (info) => setSelectedSeance(info.event) : undefined}
          editable={isActivePlanning}
          initialDate={displayedPlanning?.dateDebut || events[0]?.start}
        />
      ) : (
        <section className="planning-empty-state">
          <strong>{planningStatus?.canGenerate ? "Prêt à générer un planning" : "Aucune séance à afficher"}</strong>
          <p>
            {planningStatus?.canGenerate
              ? "Configurez les groupes, modules, formateurs et salles, puis générez le planning du département."
              : "Le planning actif ne contient pas encore de séance."}
          </p>
        </section>
      )}

      <SeanceStatusModal
        key={selectedSeance?.id || "closed"}
        seance={selectedSeance}
        onClose={() => setSelectedSeance(null)}
        onSave={handleSaveStatus}
        saving={savingStatus}
      />
    </div>
  );
}
