const Planning = require("../../../models/Planning");
const Seance = require("../../../models/Seance");
const Affectation = require("../../../models/Affectation");
const Salle = require("../../../models/Salle");
const DisponibiliteFormateur = require("../../../models/DisponibiliteFormateur");
const DisponibiliteSalle = require("../../../models/DisponibiliteSalle");
const Formateur = require("../../../models/Formateur");
const Groupe = require("../../../models/Groupe");
const Module = require("../../../models/Module");
const Reservation = require("../../../models/Reservation");
const Departement = require("../../../models/Departement");
const { solvePlanning } = require("../solver/planningSolver");
const { generateSlots } = require("../generators/slotGenerator");
const { generateSemesterSessions } = require("../generators/semesterGenerator");
const {
  PLANNING_STATES,
  ACTIVE_STATES,
  ARCHIVED_STATES,
  NOT_DELETED_FILTER,
  isActiveState,
  isDraftState,
  isReadonlyState,
  normalizePlanningState
} = require("../constants/planningStates");
const { logPlanningAction, getPlanningAuditLog } = require("./planningAuditService");
const { validatePlanningSessions } = require("./planningConflictService");
const lifecycle = require("./planningLifecycleService");

const REFERENCE_WEEKLY_HOURS = 2.5;
const MAX_MODULE_HOURS_PER_WEEK = 10;
const COMPLETION_PRECISION = 0.001;

function idOf(value) {
  return value && (value._id || value.id || value);
}

function sameId(left, right) {
  return String(idOf(left)) === String(idOf(right));
}

function hours(value) {
  const number = Number(value || 0);
  return Number.isFinite(number) && number > 0 ? number : 0;
}

function roundHours(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

function invalidSelection(message) {
  const error = new Error(message);
  error.code = "INVALID_SELECTION";
  return error;
}

function minutes(value) {
  const [hour, minute] = String(value).split(":").map(Number);
  return hour * 60 + minute;
}

function volumeFor(affectation) {
  return hours(
    affectation.heures_prevues ||
      affectation.module?.nbr_heures ||
      affectation.module?.volumeHoraire
  );
}

function calculatePlanningWeeks(affectations = []) {
  const maximumVolume = Math.max(0, ...affectations.map(volumeFor));
  return Math.max(1, Math.ceil(maximumVolume / MAX_MODULE_HOURS_PER_WEEK));
}

function academicYear(value) {
  const date = new Date(value);
  const startYear = date.getMonth() >= 7 ? date.getFullYear() : date.getFullYear() - 1;
  return `${startYear}-${startYear + 1}`;
}

function latestSessionDate(sessions, fallback) {
  const dates = sessions
    .map((session) => new Date(session.date).getTime())
    .filter((value) => Number.isFinite(value));

  return dates.length ? new Date(Math.max(...dates)) : new Date(fallback);
}

function trackingKey(value) {
  if (value.affectation) return `affectation:${String(idOf(value.affectation))}`;

  return ["groupe", "module", "formateur"]
    .map((field) => String(idOf(value[field]) || ""))
    .join(":");
}

function buildTrackingEntries(affectations = []) {
  return affectations.map((affectation) => {
    const heuresPrevues = volumeFor(affectation);

    return {
      affectation: idOf(affectation._id),
      groupe: idOf(affectation.groupe),
      module: idOf(affectation.module),
      formateur: idOf(affectation.formateur) || null,
      heuresPrevues,
      heuresPlanifiees: 0,
      heuresRealisees: 0,
      heuresRestantes: heuresPrevues,
      progressionPourcentage: heuresPrevues === 0 ? 100 : 0,
      etat: heuresPrevues === 0 ? "TERMINE" : "A_REALISER",
      termineLe: heuresPrevues === 0 ? new Date() : null
    };
  });
}

function buildLegacyTrackingEntries(sessions = []) {
  const entries = new Map();

  for (const session of sessions) {
    const key = trackingKey(session);
    if (entries.has(key)) continue;

    entries.set(key, {
      affectation: idOf(session.affectation) || null,
      groupe: idOf(session.groupe),
      module: idOf(session.module),
      formateur: idOf(session.formateur) || null,
      heuresPrevues: 0,
      heuresPlanifiees: 0,
      heuresRealisees: 0,
      heuresRestantes: 0,
      progressionPourcentage: 0,
      etat: "A_REALISER",
      termineLe: null
    });
  }

  for (const session of sessions) {
    const entry = entries.get(trackingKey(session));
    entry.heuresPrevues = roundHours(
      entry.heuresPrevues + Number(session.duree || 0) / 60
    );
  }

  for (const entry of entries.values()) {
    entry.heuresRestantes = entry.heuresPrevues;
  }

  return [...entries.values()];
}

async function ensurePlanningTracking(planning) {
  if (planning.suivis?.length) return planning;

  const sessions = await Seance.find({ planning: planning._id })
    .select("affectation groupe module formateur duree")
    .lean();
  const suivis = buildLegacyTrackingEntries(sessions);

  await Planning.updateOne({ _id: planning._id }, { $set: { suivis } });
  return Planning.findById(planning._id);
}

function trackingMatchesSession(suivi, session) {
  if (suivi.affectation && session.affectation) {
    return sameId(suivi.affectation, session.affectation);
  }

  if (!sameId(suivi.groupe, session.groupe) || !sameId(suivi.module, session.module)) {
    return false;
  }

  return !suivi.formateur || !session.formateur || sameId(suivi.formateur, session.formateur);
}

async function calculateTracking(planning) {
  const trackedPlanning = await ensurePlanningTracking(planning);
  const sessions = await Seance.find({ planning: trackedPlanning._id })
    .select("affectation groupe module formateur duree etat")
    .lean();
  const now = new Date();

  const suivis = trackedPlanning.suivis.map((rawSuivi) => {
    const suivi = rawSuivi.toObject ? rawSuivi.toObject() : { ...rawSuivi };
    const related = sessions.filter((session) => trackingMatchesSession(suivi, session));
    const heuresPlanifiees = roundHours(
      related
        .filter((session) => session.etat !== "ANNULEE")
        .reduce((total, session) => total + Number(session.duree || 0) / 60, 0)
    );
    const heuresRealisees = roundHours(
      related
        .filter((session) => session.etat === "REALISEE")
        .reduce((total, session) => total + Number(session.duree || 0) / 60, 0)
    );
    const heuresRestantes = roundHours(Math.max(hours(suivi.heuresPrevues) - heuresRealisees, 0));
    const termine = heuresRestantes <= COMPLETION_PRECISION;
    const progressionPourcentage = suivi.heuresPrevues
      ? Math.min(100, Math.round((heuresRealisees / suivi.heuresPrevues) * 100))
      : 100;

    return {
      ...suivi,
      heuresPlanifiees,
      heuresRealisees,
      heuresRestantes: termine ? 0 : heuresRestantes,
      progressionPourcentage: termine ? 100 : progressionPourcentage,
      etat: termine ? "TERMINE" : "A_REALISER",
      termineLe: termine ? suivi.termineLe || now : null
    };
  });

  return { planning: trackedPlanning, suivis };
}

function summarizeTracking(suivis = []) {
  const heuresPrevues = roundHours(
    suivis.reduce((total, suivi) => total + hours(suivi.heuresPrevues), 0)
  );
  const heuresRealisees = roundHours(
    suivis.reduce((total, suivi) => total + hours(suivi.heuresRealisees), 0)
  );
  const heuresRestantes = roundHours(
    suivis.reduce((total, suivi) => total + hours(suivi.heuresRestantes), 0)
  );
  const groupes = new Map();

  for (const suivi of suivis) {
    const key = String(idOf(suivi.groupe));
    if (!groupes.has(key)) groupes.set(key, []);
    groupes.get(key).push(suivi);
  }

  const groupSummaries = [...groupes.entries()].map(([groupeId, items]) => {
    const modulesTermines = items.filter((item) => item.etat === "TERMINE").length;
    const heuresRestantesGroupe = roundHours(
      items.reduce((total, item) => total + hours(item.heuresRestantes), 0)
    );
    const heuresPrevuesGroupe = roundHours(
      items.reduce((total, item) => total + hours(item.heuresPrevues), 0)
    );
    const heuresRealiseesGroupe = roundHours(
      items.reduce((total, item) => total + hours(item.heuresRealisees), 0)
    );
    const termine = items.every((item) => item.etat === "TERMINE");
    const progression = heuresPrevuesGroupe
      ? Math.min(100, Math.round((heuresRealiseesGroupe / heuresPrevuesGroupe) * 100))
      : 100;

    return {
      groupeId,
      modules: items.length,
      modulesTermines,
      heuresPrevues: heuresPrevuesGroupe,
      heuresRealisees: heuresRealiseesGroupe,
      heuresRestantes: heuresRestantesGroupe,
      progression,
      termine,
      statut: termine ? "Terminé" : "En cours"
    };
  });

  return {
    modules: suivis.length,
    modulesTermines: suivis.filter((suivi) => suivi.etat === "TERMINE").length,
    groupes: groupes.size,
    groupesTermines: groupSummaries.filter((group) => group.termine).length,
    heuresPrevues,
    heuresRealisees,
    heuresRestantes,
    progressionGlobale: heuresPrevues
      ? Math.min(100, Math.round((heuresRealisees / heuresPrevues) * 100))
      : 100,
    groupesDetails: groupSummaries
  };
}

async function refreshPlanningProgress(planningId) {
  const planning = await Planning.findById(planningId);
  if (!planning || !isActiveState(planning.etat)) {
    return { planning, archived: false, completed: false, summary: null };
  }

  const { suivis } = await calculateTracking(planning);
  const summary = summarizeTracking(suivis);
  const isCompleted = summary.modules > 0 && summary.modulesTermines === summary.modules;
  const update = { suivis };

  await Planning.updateOne({ _id: planning._id }, { $set: update });

  if (isCompleted) {
    const completed = await lifecycle.markPlanningCompleted(planning, summary);
    return {
      planning: completed,
      archived: true,
      completed: true,
      summary
    };
  }

  return {
    planning: { ...planning.toObject(), ...update },
    archived: false,
    completed: false,
    summary
  };
}

async function processAutomaticTransitions(departementId) {
  const filter = { etat: { $in: ACTIVE_STATES }, ...NOT_DELETED_FILTER };
  if (departementId) filter.departement = departementId;

  const plannings = await Planning.find(filter);
  let archived = 0;

  for (const planning of plannings) {
    const result = await refreshPlanningProgress(planning._id);
    if (result.archived) archived += 1;
  }

  return { archived };
}

async function getActivePlanning(departementId) {
  await processAutomaticTransitions(departementId);

  return Planning.findOne({
    departement: departementId,
    etat: { $in: ACTIVE_STATES },
    ...NOT_DELETED_FILTER
  }).sort({ activeLe: -1, createdAt: -1 });
}

async function saveSessions(sessions, planning, departementId) {
  const payload = sessions.map((session) => ({
    planning: planning._id,
    affectation: idOf(session.affectationId) || null,
    departement: departementId,
    groupe: idOf(session.groupe),
    module: idOf(session.module),
    formateur: idOf(session.formateur),
    salle: idOf(session.salle),
    date: session.date,
    jour: session.jour,
    start: session.start,
    end: session.end,
    heureDebut: session.start,
    heureFin: session.end,
    duree: session.duree,
    semaine: session.semaine,
    typeSeance: "COURS",
    source: "AUTO",
    etat: "PLANIFIEE"
  }));

  return Seance.insertMany(payload);
}

function ensureRoomReservationsAreRespected(sessions, reservations) {
  for (const session of sessions) {
    for (const reservation of reservations) {
      if (String(idOf(session.salle)) !== String(idOf(reservation.salle))) continue;
      if (new Date(session.date).toDateString() !== new Date(reservation.date).toDateString()) continue;

      const overlaps =
        minutes(session.start) < minutes(reservation.heure_fin) &&
        minutes(reservation.heure_debut) < minutes(session.end);

      if (overlaps) {
        throw new Error(
          `Salle indisponible le ${new Date(session.date).toLocaleDateString("fr-FR")} (${reservation._id})`
        );
      }
    }
  }
}

async function nextVersion(departementId, year, semestre) {
  const latest = await Planning.findOne({
    departement: departementId,
    anneeAcademique: year,
    semestre
  })
    .sort({ version: -1 })
    .select("version")
    .lean();

  return (latest?.version || 0) + 1;
}

async function validateGenerationSelection(departementId, selection) {
  if (!Array.isArray(selection) || !selection.length) {
    throw invalidSelection("Veuillez sélectionner au moins un groupe.");
  }

  const requested = new Map();
  for (const item of selection) {
    const groupeId = String(item?.groupeId || "");
    const moduleIds = [...new Set((Array.isArray(item?.moduleIds) ? item.moduleIds : []).filter(Boolean).map(String))];
    if (!groupeId || !moduleIds.length || requested.has(groupeId)) {
      throw invalidSelection("La sélection des groupes et modules est invalide.");
    }
    requested.set(groupeId, new Set(moduleIds));
  }

  const groups = await Groupe.find({
    _id: { $in: [...requested.keys()] },
    departement: departementId
  }).select("_id modules").lean();

  if (groups.length !== requested.size) {
    throw invalidSelection("Un groupe sélectionné n'appartient pas au département courant.");
  }

  for (const group of groups) {
    const validModules = new Set((group.modules || []).map((module) => String(idOf(module))));
    const selectedModules = requested.get(String(group._id));
    if ([...selectedModules].some((moduleId) => !validModules.has(moduleId))) {
      throw invalidSelection("Un module sélectionné n'appartient pas au groupe choisi.");
    }
  }

  return requested;
}

async function runGenerationCore({ departementId, dateDebut, semestre = "S1", selection }) {
  const selectedModulesByGroup = await validateGenerationSelection(departementId, selection);
  const affectationFilter = {
    departement: departementId,
    $or: [...selectedModulesByGroup.entries()].map(([groupe, modules]) => ({
      groupe,
      module: { $in: [...modules] }
    }))
  };
  const [affectations, salles, disponibilites, disponibilitesSalles] = await Promise.all([
    Affectation.find(affectationFilter)
      .populate("groupe")
      .populate("module")
      .populate("formateur"),
    Salle.find({ departement: departementId }),
    DisponibiliteFormateur.find({ departement: departementId }),
    DisponibiliteSalle.find({ departement: departementId })
  ]);

  if (!affectations.length) throw new Error("Aucune affectation trouvée");
  if (!salles.length) throw new Error("Aucune salle trouvée");

  const missingTeacher = affectations.find((affectation) => !affectation.formateur);
  if (missingTeacher) {
    throw new Error(`Formateur manquant pour l'affectation ${missingTeacher._id}`);
  }

  // Disponibilité OBLIGATOIRE : aucun formateur ne peut être planifié sans une
  // disponibilité réellement enregistrée. On n'invente jamais de disponibilité
  // « toute la journée » (cf. contrainte métier). Les formateurs concernés sont
  // signalés explicitement afin que l'utilisateur les renseigne avant de générer.
  const teachersWithAvailability = new Set(
    disponibilites.map((dispo) => String(idOf(dispo.formateur)))
  );
  const teachersMissingAvailability = new Map();
  for (const affectation of affectations) {
    const formateurId = String(idOf(affectation.formateur));
    if (!teachersWithAvailability.has(formateurId) && !teachersMissingAvailability.has(formateurId)) {
      const nom = [affectation.formateur?.prenom_formateur, affectation.formateur?.nom_formateur]
        .filter(Boolean)
        .join(" ")
        .trim();
      teachersMissingAvailability.set(formateurId, nom || `Formateur ${formateurId}`);
    }
  }
  if (teachersMissingAvailability.size) {
    const noms = [...teachersMissingAvailability.values()];
    const liste = noms.join(", ");
    const error = new Error(
      noms.length === 1
        ? `Le formateur ${liste} ne possède aucune disponibilité enregistrée.`
        : `Ces formateurs ne possèdent aucune disponibilité enregistrée : ${liste}.`
    );
    error.code = "MISSING_TEACHER_AVAILABILITY";
    error.details = { formateurs: noms };
    throw error;
  }

  const invalidVolume = affectations.find((affectation) => volumeFor(affectation) <= 0);
  if (invalidVolume) {
    throw new Error(
      `Le module ${invalidVolume.module?.nom || invalidVolume.module} doit avoir un volume horaire supérieur à zéro.`
    );
  }

  const semaines = calculatePlanningWeeks(affectations);
  const result = solvePlanning({
    affectations,
    planningWeeks: semaines,
    slots: generateSlots(),
    salles,
    disponibilites,
    disponibilitesSalles
  });

  if (!result.sessions.length) {
    throw new Error(
      "Impossible de trouver un planning valide avec les contraintes actuelles. " +
        "Vérifiez que les disponibilités déclarées des formateurs et les salles sont suffisantes " +
        "pour couvrir le volume horaire des modules sélectionnés."
    );
  }

  const semesterSessions = generateSemesterSessions(result.sessions, semaines, dateDebut);
  ensureRoomReservationsAreRespected(semesterSessions, disponibilitesSalles);

  return {
    affectations,
    semaines,
    semesterSessions,
    result
  };
}

async function generatePlanning({
  departementId,
  dateDebut,
  semestre = "S1",
  user = null,
  mode = "new_draft",
  replaceDraftId = null,
  selection
}) {
  if (!departementId) throw new Error("Département obligatoire");
  if (!dateDebut) throw new Error("Date de début obligatoire");

  let replaceTarget = null;
  if (mode === "replace_draft") {
    if (!replaceDraftId) throw new Error("Brouillon à remplacer non spécifié");
    replaceTarget = await lifecycle.findPlanningById(replaceDraftId, departementId);
    if (!replaceTarget || !isDraftState(replaceTarget.etat)) {
      const error = new Error("Brouillon introuvable");
      error.code = "PLANNING_NOT_FOUND";
      throw error;
    }
  }

  const { affectations, semaines, semesterSessions, result } = await runGenerationCore({
    departementId,
    dateDebut,
    semestre,
    selection
  });

  const year = academicYear(dateDebut);
  const version = await nextVersion(departementId, year, semestre);
  const now = new Date();

  const planning = await Planning.create({
    departement: departementId,
    nom: `Planning ${semestre} ${year} — version ${version}`,
    semestre,
    anneeAcademique: year,
    version,
    dureeSemaines: semaines,
    heuresHebdomadairesReference: REFERENCE_WEEKLY_HOURS,
    dateDebut,
    dateFin: latestSessionDate(semesterSessions, dateDebut),
    etat: PLANNING_STATES.BROUILLON,
    genereLe: now,
    creePar: idOf(user),
    modifiePar: idOf(user),
    suivis: buildTrackingEntries(affectations)
  });

  try {
    const seances = await saveSessions(semesterSessions, planning, departementId);
    const sessions = await Seance.find({ planning: planning._id })
      .populate("groupe module formateur salle")
      .lean();
    const validation = await validatePlanningSessions(planning, sessions);

    await Planning.updateOne(
      { _id: planning._id },
      { $set: { conflitsDetectes: validation.summary.errors } }
    );

    // Do not destroy the current draft until its replacement has been fully
    // generated and validated. This prevents a solver failure from leaving a
    // department without any usable draft.
    if (replaceTarget) {
      await lifecycle.replaceDraft({
        planningId: replaceTarget._id,
        departementId,
        user
      });
      await lifecycle.markReplaced({
        planningId: replaceTarget._id,
        replacedBy: planning._id,
        user
      });
    }

    await logPlanningAction({
      planningId: planning._id,
      departementId,
      action: replaceTarget ? "BROUILLON_REGENERE" : "PLANNING_GENERE",
      user,
      metadata: {
        version,
        semaines,
        seances: seances.length,
        conflits: validation.summary.errors
      }
    });

    return {
      planning: await Planning.findById(planning._id),
      semaines,
      seances,
      score: result.score,
      diagnostics: result.diagnostics,
      validation
    };
  } catch (error) {
    await Planning.deleteOne({ _id: planning._id });
    throw error;
  }
}

async function createSemesterPlanning(departementId, dateDebut, options = {}) {
  return generatePlanning({ departementId, dateDebut, ...options });
}

async function getPlanning(departementId, planningId = null) {
  const planning = planningId
    ? await lifecycle.findPlanningById(planningId, departementId)
    : await getActivePlanning(departementId);

  if (!planning) return [];

  return Seance.find({ planning: planning._id })
    .sort({ date: 1, heureDebut: 1 })
    .populate("module")
    .populate("groupe")
    .populate("formateur")
    .populate("salle");
}

async function getPlanningById(departementId, planningId) {
  const planning = await lifecycle.findPlanningById(planningId, departementId);
  if (!planning) {
    const error = new Error("Planning introuvable");
    error.code = "PLANNING_NOT_FOUND";
    throw error;
  }

  const seances = await Seance.find({ planning: planning._id })
    .sort({ date: 1, heureDebut: 1 })
    .populate("module groupe formateur salle")
    .lean();

  const validation = await validatePlanningSessions(planning, seances);
  const { suivis } = await calculateTracking(planning);

  return {
    planning: { ...planning.toObject(), etat: normalizePlanningState(planning.etat) },
    seances,
    validation,
    summary: summarizeTracking(suivis)
  };
}

async function getPlanningStatus(departementId) {
  const [planning, drafts, archives] = await Promise.all([
    getActivePlanning(departementId),
    lifecycle.getDraftPlannings(departementId),
    Planning.countDocuments({
      departement: departementId,
      etat: { $in: [...ARCHIVED_STATES, PLANNING_STATES.ARCHIVE] },
      ...NOT_DELETED_FILTER
    })
  ]);

  if (!planning) {
    return {
      etat: "AUCUN_PLANNING_ACTIF",
      canGenerate: true,
      drafts: drafts.length,
      archives,
      message: drafts.length
        ? `${drafts.length} brouillon(s) en attente de publication.`
        : archives
          ? "Le dernier planning est archivé. Vous pouvez générer un nouveau planning."
          : "Aucun planning actif. Vous pouvez générer le premier planning."
    };
  }

  const result = await refreshPlanningProgress(planning._id);
  if (result.archived) return getPlanningStatus(departementId);

  const stateCounts = await Seance.aggregate([
    { $match: { planning: planning._id } },
    { $group: { _id: "$etat", count: { $sum: 1 } } }
  ]);
  const sessions = stateCounts.reduce((accumulator, item) => {
    accumulator[item._id] = item.count;
    return accumulator;
  }, {});

  return {
    etat: normalizePlanningState(planning.etat),
    canGenerate: true,
    drafts: drafts.length,
    archives,
    planning: {
      id: planning._id,
      nom: planning.nom,
      semestre: planning.semestre,
      anneeAcademique: planning.anneeAcademique,
      version: planning.version,
      dateDebut: planning.dateDebut,
      dateFin: planning.dateFin,
      dureeSemaines: planning.dureeSemaines,
      heuresHebdomadairesReference: planning.heuresHebdomadairesReference,
      activeLe: planning.activeLe,
      conflitsDetectes: planning.conflitsDetectes || 0
    },
    sessions: {
      total: Object.values(sessions).reduce((total, count) => total + count, 0),
      planifiees: sessions.PLANIFIEE || 0,
      realisees: sessions.REALISEE || 0,
      annulees: sessions.ANNULEE || 0
    },
    progression: result.summary,
    message:
      "Planning départemental actif. Seules les séances marquées réalisées réduisent les heures restantes."
  };
}

async function getActivePlanningConsultation(departementId) {
  await processAutomaticTransitions(departementId);
  const plannings = await Planning.find({ departement: departementId, etat: { $in: ACTIVE_STATES }, ...NOT_DELETED_FILTER })
    .populate("departement", "nom")
    .sort({ activeLe: -1, updatedAt: -1 })
    .lean();

  return Promise.all(plannings.map(async (planning) => {
    const [seances, progression] = await Promise.all([
      Seance.find({ planning: planning._id }).sort({ date: 1, heureDebut: 1 })
        .populate("groupe", "nom_groupe annee filiere departement")
        .populate("module", "nom abbreviation")
        .populate("formateur", "nom_formateur prenom_formateur matricule")
        .populate("salle", "nom numero").lean(),
      getProgression(departementId, undefined, planning._id)
    ]);
    const groupes = [...new Map(seances.map((seance) => [String(idOf(seance.groupe)), seance.groupe])).values()];
    return { planning, groupes, seances, progression };
  }));
}

async function getDashboard(departementId) {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const tomorrowStart = new Date(todayStart);
  tomorrowStart.setDate(todayStart.getDate() + 1);
  const weekStart = new Date(todayStart);
  weekStart.setDate(todayStart.getDate() - ((todayStart.getDay() + 6) % 7));
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 7);

  const [status, activePlanning, departement, formateurs, salles, groupesCount, modules, provisoires, todaySessions, weekSessions] = await Promise.all([
    getPlanningStatus(departementId),
    getActivePlanning(departementId),
    Departement.findById(departementId).select("nom").lean(),
    Formateur.countDocuments({ departement: departementId }),
    Salle.countDocuments({ departement: departementId }),
    Groupe.countDocuments({ departement: departementId }),
    Module.countDocuments({ departement: departementId }),
    Reservation.countDocuments({ departement: departementId, statut: "PROVISOIRE" }),
    Seance.find({
      departement: departementId,
      date: { $gte: todayStart, $lt: tomorrowStart },
      etat: { $ne: "ANNULEE" }
    }).sort({ heureDebut: 1 }).populate("module groupe formateur salle").lean(),
    Seance.find({
      departement: departementId,
      date: { $gte: weekStart, $lt: weekEnd },
      etat: { $ne: "ANNULEE" }
    }).select("date duree formateur groupe salle heureDebut heureFin").lean()
  ]);

  const weeklyActivity = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(weekStart);
    day.setDate(weekStart.getDate() + index);
    return { date: day.toISOString().slice(0, 10), sessions: 0, hours: 0 };
  });
  const dayIndex = new Map(weeklyActivity.map((item, index) => [item.date, index]));
  for (const session of weekSessions) {
    const index = dayIndex.get(new Date(session.date).toISOString().slice(0, 10));
    if (index === undefined) continue;
    weeklyActivity[index].sessions += 1;
    weeklyActivity[index].hours = roundHours(weeklyActivity[index].hours + Number(session.duree || 0) / 60);
  }

  const alerts = [];
  if (provisoires) {
    alerts.push({
      level: "attention",
      title: "Réservations à valider",
      description: `${provisoires} réservation${provisoires > 1 ? "s" : ""} provisoire${provisoires > 1 ? "s" : ""} nécessite${provisoires > 1 ? "nt" : ""} une action.`,
      route: "/reservations"
    });
  }

  const conflictFields = [
    ["salle", "Conflit de salle"],
    ["formateur", "Conflit de formateur"],
    ["groupe", "Conflit de groupe"]
  ];
  for (const [field, label] of conflictFields) {
    const conflictingSlots = new Set();
    for (let i = 0; i < weekSessions.length; i += 1) {
      const current = weekSessions[i];
      for (let j = i + 1; j < weekSessions.length; j += 1) {
        const other = weekSessions[j];
        if (String(current[field]) !== String(other[field])) continue;
        if (new Date(current.date).toDateString() !== new Date(other.date).toDateString()) continue;
        if ((current.heureDebut || "") < (other.heureFin || "") && (current.heureFin || "") > (other.heureDebut || "")) {
          conflictingSlots.add(`${String(current[field])}-${new Date(current.date).toISOString().slice(0, 10)}`);
        }
      }
    }
    if (conflictingSlots.size) {
      alerts.push({ level: "critique", title: label, description: `${conflictingSlots.size} chevauchement${conflictingSlots.size > 1 ? "s détectés" : " détecté"} cette semaine.`, route: "/planning" });
    }
  }

  if (!activePlanning && groupesCount) {
    alerts.push({ level: "information", title: "Planning à générer", description: "Des groupes existent, mais aucun planning actif n'est disponible.", route: "/planning" });
  }

  if (!activePlanning) {
    return {
      ...status,
      departement,
      ressources: { formateurs, salles, groupes: groupesCount, modules },
      operationnel: { planningsActifs: 0, seancesSemaine: weekSessions.length, reservationsProvisoires: provisoires },
      seancesAujourdHui: todaySessions,
      activiteHebdomadaire: weeklyActivity,
      alertes: alerts,
      groupes: [],
      audit: []
    };
  }

  const progression = await getProgression(departementId);
  const audit = await getPlanningAuditLog(activePlanning._id, 20);
  const populated = await Planning.findById(activePlanning._id)
    .populate("suivis.groupe suivis.module")
    .lean();

  const groupMap = new Map();
  for (const suivi of populated.suivis || []) {
    const key = String(idOf(suivi.groupe));
    if (!groupMap.has(key)) {
      groupMap.set(key, {
        groupe: suivi.groupe,
        modules: [],
        heuresRestantes: 0,
        heuresPrevues: 0,
        heuresRealisees: 0
      });
    }
    const entry = groupMap.get(key);
    entry.modules.push(suivi);
    entry.heuresRestantes += hours(suivi.heuresRestantes);
    entry.heuresPrevues += hours(suivi.heuresPrevues);
    entry.heuresRealisees += hours(suivi.heuresRealisees);
  }

  const groupes = [...groupMap.values()].map((entry) => {
    const modulesTermines = entry.modules.filter((m) => m.etat === "TERMINE").length;
    const termine = entry.modules.every((m) => m.etat === "TERMINE");
    const progressionGroupe = entry.heuresPrevues
      ? Math.min(100, Math.round((entry.heuresRealisees / entry.heuresPrevues) * 100))
      : 100;

    return {
      groupe: entry.groupe,
      progression: progressionGroupe,
      modulesTermines,
      modulesTotal: entry.modules.length,
      heuresRealisees: roundHours(entry.heuresRealisees),
      heuresRestantes: roundHours(entry.heuresRestantes),
      statut: termine ? "Terminé" : "En cours",
      modules: entry.modules
    };
  });

  return {
    ...status,
    departement,
    ressources: { formateurs, salles, groupes: groupesCount, modules },
    operationnel: { planningsActifs: 1, seancesSemaine: weekSessions.length, reservationsProvisoires: provisoires },
    seancesAujourdHui: todaySessions,
    activiteHebdomadaire: weeklyActivity,
    alertes: alerts,
    groupes,
    progressionDetails: progression,
    audit: audit.map((entry) => ({
      action: entry.action,
      utilisateur: entry.utilisateurNom,
      date: entry.createdAt,
      motif: entry.motif,
      metadata: entry.metadata
    }))
  };
}

async function getProgression(departementId, semaine, planningId = null) {
  const planning = planningId
    ? await lifecycle.findPlanningById(planningId, departementId)
    : await getActivePlanning(departementId);

  if (!planning) return [];

  const { suivis } = await calculateTracking(planning);
  const sessions = await Seance.find({ planning: planning._id }).lean();
  const requestedWeek = Number(semaine);
  const selectedWeek =
    Number.isInteger(requestedWeek) && requestedWeek > 0
      ? Math.min(requestedWeek, planning.dureeSemaines || 1)
      : null;
  const totalWeeks = Math.max(
    1,
    Number(planning.dureeSemaines || 0),
    ...sessions.map((session) => Number(session.semaine || 0))
  );

  const populatedPlanning = await Planning.findById(planning._id)
    .populate("suivis.groupe")
    .populate("suivis.module")
    .populate("suivis.formateur")
    .lean();
  const populatedByKey = new Map(
    (populatedPlanning.suivis || []).map((suivi) => [trackingKey(suivi), suivi])
  );

  return suivis.map((suivi) => {
    const display = populatedByKey.get(trackingKey(suivi)) || suivi;
    const related = sessions.filter((session) => trackingMatchesSession(suivi, session));
    const progressionParSemaine = Array.from({ length: totalWeeks }, (_, index) => {
      const numeroSemaine = index + 1;
      const beforeOrDuringWeek = related.filter(
        (session) => Number(session.semaine) <= numeroSemaine
      );
      const heuresPlanifiees = roundHours(
        beforeOrDuringWeek
          .filter((session) => session.etat !== "ANNULEE")
          .reduce((sum, session) => sum + Number(session.duree || 0) / 60, 0)
      );
      const heuresRealisees = roundHours(
        beforeOrDuringWeek
          .filter((session) => session.etat === "REALISEE")
          .reduce((sum, session) => sum + Number(session.duree || 0) / 60, 0)
      );
      const heuresRestantes = roundHours(
        Math.max(hours(suivi.heuresPrevues) - heuresRealisees, 0)
      );

      return {
        semaine: numeroSemaine,
        heuresPlanifiees,
        heuresRealisees,
        heuresRestantes: heuresRestantes <= COMPLETION_PRECISION ? 0 : heuresRestantes
      };
    });
    const stateForWeek = selectedWeek
      ? progressionParSemaine[selectedWeek - 1]
      : {
          heuresPlanifiees: suivi.heuresPlanifiees,
          heuresRealisees: suivi.heuresRealisees,
          heuresRestantes: suivi.heuresRestantes
        };

    return {
      affectationId: suivi.affectation || null,
      groupe: display.groupe,
      module: display.module,
      formateur: display.formateur,
      semaine: selectedWeek,
      heuresPrevues: suivi.heuresPrevues,
      heuresPlanifiees: stateForWeek.heuresPlanifiees,
      heuresRealisees: stateForWeek.heuresRealisees,
      heuresRestantes: stateForWeek.heuresRestantes,
      progressionPourcentage: suivi.progressionPourcentage,
      termine: stateForWeek.heuresRestantes <= COMPLETION_PRECISION,
      statut: stateForWeek.heuresRestantes <= COMPLETION_PRECISION ? "Terminé" : "En cours",
      termineLe: suivi.termineLe || null,
      progressionParSemaine
    };
  });
}

async function getArchivedPlannings(departementId, filters = {}) {
  await processAutomaticTransitions(departementId);

  const query = {
    departement: departementId,
    etat: { $in: [...ARCHIVED_STATES, PLANNING_STATES.ARCHIVE] },
    ...NOT_DELETED_FILTER
  };

  if (filters.anneeAcademique) query.anneeAcademique = filters.anneeAcademique;
  if (filters.semestre) query.semestre = filters.semestre;
  if (filters.etat) query.etat = filters.etat;

  const sortMap = {
    recent: { archiveLe: -1, dateFin: -1 },
    oldest: { archiveLe: 1, dateFin: 1 },
    year: { anneeAcademique: -1 },
    department: { departement: 1 }
  };

  const plannings = await Planning.find(query)
    .sort(sortMap[filters.sort] || sortMap.recent)
    .lean();

  let filtered = plannings;
  if (filters.search) {
    const term = filters.search.toLowerCase();
    filtered = plannings.filter(
      (planning) =>
        planning.nom?.toLowerCase().includes(term) ||
        planning.anneeAcademique?.toLowerCase().includes(term)
    );
  }

  const enriched = await lifecycle.enrichPlanningSummaries(filtered);

  return enriched.map((planning) => ({
    ...planning,
    etat: normalizePlanningState(planning.etat),
    progression: summarizeTracking(planning.suivis || [])
  }));
}

async function getArchivedPlanning(departementId, planningId) {
  const planning = await Planning.findOne({
    _id: planningId,
    departement: departementId,
    etat: { $in: [...ARCHIVED_STATES, PLANNING_STATES.ARCHIVE] },
    ...NOT_DELETED_FILTER
  }).lean();

  if (!planning) {
    const error = new Error("Planning archivé introuvable");
    error.code = "ARCHIVE_NOT_FOUND";
    throw error;
  }

  const seances = await Seance.find({ planning: planning._id })
    .sort({ date: 1, heureDebut: 1 })
    .populate("module groupe formateur salle")
    .lean();

  const audit = await getPlanningAuditLog(planning._id, 50);

  return {
    planning: { ...planning, etat: normalizePlanningState(planning.etat), readonly: true },
    seances,
    progression: summarizeTracking(planning.suivis || []),
    audit
  };
}

async function validatePlanningConflicts(departementId, planningId) {
  const data = await getPlanningById(departementId, planningId);
  return data.validation;
}

async function cleanPlanning(departementId, user) {
  const draft = await Planning.findOne({
    departement: departementId,
    etat: PLANNING_STATES.BROUILLON,
    ...NOT_DELETED_FILTER
  }).sort({ createdAt: -1 });

  if (!draft) {
    const error = new Error("Aucun brouillon à supprimer");
    error.code = "NO_DRAFT";
    throw error;
  }

  return lifecycle.deleteDraftPlanning({
    planningId: draft._id,
    departementId,
    user
  });
}

function isPlanningEditable(planning) {
  if (!planning || planning.deletedAt) return false;
  return isDraftState(planning.etat) || isActiveState(planning.etat);
}

function isPlanningReadonly(planning) {
  if (!planning) return true;
  return isReadonlyState(planning.etat) || Boolean(planning.deletedAt);
}

module.exports = {
  generatePlanning,
  createSemesterPlanning,
  calculatePlanningWeeks,
  getPlanning,
  getPlanningById,
  getPlanningStatus,
  getActivePlanningConsultation,
  getDashboard,
  getProgression,
  getArchivedPlannings,
  getArchivedPlanning,
  processAutomaticTransitions,
  refreshPlanningProgress,
  validatePlanningConflicts,
  cleanPlanning,
  calculateTracking,
  summarizeTracking,
  isPlanningEditable,
  isPlanningReadonly,
  getPlanningAuditLog,
  activatePlanning: lifecycle.activatePlanning,
  cancelPlanning: lifecycle.cancelPlanning,
  softDeletePlanning: lifecycle.softDeletePlanning,
  deleteDraftPlanning: lifecycle.deleteDraftPlanning,
  restorePlanning: lifecycle.restorePlanning,
  permanentDeletePlanning: lifecycle.permanentDeletePlanning,
  getDraftPlannings: lifecycle.getDraftPlannings,
  getTrashPlannings: lifecycle.getTrashPlannings,
  getPlanningVersions: lifecycle.getPlanningVersions,
  findPlanningById: lifecycle.findPlanningById
};
