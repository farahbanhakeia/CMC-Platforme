const DisponibiliteFormateur = require("../../../models/DisponibiliteFormateur");
const DisponibiliteSalle = require("../../../models/DisponibiliteSalle");
const {
  checkTeacherAvailability,
  hasTeacherAvailability,
  checkRoomAvailability,
  sameId,
  timeToMinutes,
  overlap,
  isOfficialSlot,
  checkDuration
} = require("../solver/constraintChecker");
const { SESSION_DURATION_MINUTES } = require("../constants/planningRules");

function idOf(value) {
  return value && (value._id || value.id || value);
}

function sessionKey(session) {
  return `${session.jour}|${session.start}|${session.end}|${new Date(session.date).toDateString()}`;
}

function buildConflict(type, message, session, related = null) {
  return {
    type,
    severity: "error",
    message,
    session: {
      id: idOf(session._id),
      jour: session.jour,
      date: session.date,
      start: session.start || session.heureDebut,
      end: session.end || session.heureFin,
      groupe: session.groupe?.nom_groupe || idOf(session.groupe),
      module: session.module?.nom || idOf(session.module),
      formateur: session.formateur
        ? [session.formateur.prenom_formateur, session.formateur.nom_formateur]
            .filter(Boolean)
            .join(" ")
        : idOf(session.formateur),
      salle: session.salle?.numero || session.salle?.nom || idOf(session.salle)
    },
    related
  };
}

function buildWarning(type, message, session) {
  return {
    type,
    severity: "warning",
    message,
    session: {
      id: idOf(session._id),
      jour: session.jour,
      date: session.date,
      start: session.start || session.heureDebut,
      end: session.end || session.heureFin
    }
  };
}

function detectSessionConflicts(sessions = []) {
  const errors = [];
  const warnings = [];
  const active = sessions.filter((session) => session.etat !== "ANNULEE");

  for (let index = 0; index < active.length; index += 1) {
    const session = active[index];
    const normalized = {
      ...session,
      start: session.start || session.heureDebut,
      end: session.end || session.heureFin,
      duree: session.duree || SESSION_DURATION_MINUTES
    };

    if (!isOfficialSlot(normalized)) {
      errors.push(
        buildConflict(
          "CRENEAU_NON_OFFICIEL",
          `Créneau hors grille officielle (${normalized.start}–${normalized.end})`,
          normalized
        )
      );
    }

    if (!checkDuration(normalized)) {
      errors.push(
        buildConflict(
          "DUREE_INVALIDE",
          `Durée invalide : une séance doit durer ${SESSION_DURATION_MINUTES} minutes`,
          normalized
        )
      );
    }

    for (let otherIndex = index + 1; otherIndex < active.length; otherIndex += 1) {
      const other = active[otherIndex];
      const sameDay =
        normalized.jour === other.jour &&
        new Date(normalized.date).toDateString() === new Date(other.date).toDateString();

      if (!sameDay) continue;

      const otherStart = other.start || other.heureDebut;
      const otherEnd = other.end || other.heureFin;
      const overlaps = overlap(normalized.start, normalized.end, otherStart, otherEnd);

      if (!overlaps) continue;

      if (sameId(normalized.groupe, other.groupe)) {
        errors.push(
          buildConflict(
            "CONFLIT_GROUPE",
            "Un groupe ne peut pas avoir deux séances simultanées",
            normalized,
            { groupe: idOf(other.groupe) }
          )
        );
      }

      if (sameId(normalized.formateur, other.formateur)) {
        errors.push(
          buildConflict(
            "CONFLIT_FORMATEUR",
            "Un formateur ne peut pas être planifié dans deux groupes en même temps",
            normalized,
            { formateur: idOf(other.formateur) }
          )
        );
      }

      if (sameId(normalized.salle, other.salle)) {
        errors.push(
          buildConflict(
            "CONFLIT_SALLE",
            "Une salle ne peut pas accueillir deux groupes simultanément",
            normalized,
            { salle: idOf(other.salle) }
          )
        );
      }
    }
  }

  const groupModuleDays = new Map();
  for (const session of active) {
    const key = `${idOf(session.groupe)}:${idOf(session.module)}:${session.jour}`;
    groupModuleDays.set(key, (groupModuleDays.get(key) || 0) + 1);
  }

  for (const [key, count] of groupModuleDays.entries()) {
    if (count > 1) {
      warnings.push({
        type: "MODULE_DUPLIQUE_SEMAINE",
        severity: "warning",
        message: `Le même module apparaît ${count} fois le même jour pour un groupe`,
        key
      });
    }
  }

  return { errors, warnings };
}

async function validatePlanningSessions(planning, sessions = []) {
  const [teacherAvailabilities, roomAvailabilities] = await Promise.all([
    DisponibiliteFormateur.find({ departement: planning.departement }).lean(),
    DisponibiliteSalle.find({ departement: planning.departement }).lean()
  ]);

  const { errors, warnings } = detectSessionConflicts(sessions);
  const successes = [];

  for (const session of sessions.filter((item) => item.etat !== "ANNULEE")) {
    const normalized = {
      ...session,
      start: session.start || session.heureDebut,
      end: session.end || session.heureFin
    };

    const teacherName = session.formateur
      ? [session.formateur.prenom_formateur, session.formateur.nom_formateur]
          .filter(Boolean)
          .join(" ")
          .trim()
      : "";

    // On distingue « aucune disponibilité enregistrée » (donnée manquante) de
    // « créneau hors des disponibilités déclarées ». Dans les deux cas on ne
    // suppose jamais une disponibilité par défaut.
    if (!hasTeacherAvailability(normalized.formateur, teacherAvailabilities)) {
      errors.push(
        buildConflict(
          "FORMATEUR_SANS_DISPONIBILITE",
          teacherName
            ? `Le formateur ${teacherName} ne possède aucune disponibilité enregistrée.`
            : "Le formateur ne possède aucune disponibilité enregistrée.",
          normalized
        )
      );
    } else if (checkTeacherAvailability(normalized, teacherAvailabilities)) {
      successes.push({ type: "DISPONIBILITE_FORMATEUR", sessionId: idOf(session._id) });
    } else {
      errors.push(
        buildConflict(
          "FORMATEUR_INDISPONIBLE",
          teacherName
            ? `Le formateur ${teacherName} n'est pas disponible sur ce créneau (hors disponibilités déclarées).`
            : "Le formateur n'est pas disponible sur ce créneau (hors disponibilités déclarées).",
          normalized
        )
      );
    }

    if (checkRoomAvailability(normalized, roomAvailabilities)) {
      successes.push({ type: "DISPONIBILITE_SALLE", sessionId: idOf(session._id) });
    } else {
      errors.push(
        buildConflict(
          "SALLE_INDISPONIBLE",
          "La salle est indisponible ou réservée sur ce créneau",
          normalized
        )
      );
    }
  }

  // validateVolumes peut produire des blocages (severity "error") ou de simples
  // avertissements (severity "warning"). On les route vers le bon canal au lieu
  // de les perdre entre les deux.
  const volumeIssues = validateVolumes(planning, sessions);
  for (const issue of volumeIssues) {
    if (issue.severity === "warning") warnings.push(issue);
    else errors.push(issue);
  }

  const blockingErrors = errors.filter((item) => item.severity === "error");

  return {
    valid: blockingErrors.length === 0,
    summary: {
      errors: blockingErrors.length,
      warnings: warnings.length,
      checks: successes.length
    },
    errors: blockingErrors,
    warnings,
    successes: [
      { label: "Conflits de groupes", status: !blockingErrors.some((e) => e.type === "CONFLIT_GROUPE") },
      { label: "Conflits de formateurs", status: !blockingErrors.some((e) => e.type === "CONFLIT_FORMATEUR") },
      { label: "Conflits de salles", status: !blockingErrors.some((e) => e.type === "CONFLIT_SALLE") },
      { label: "Disponibilités respectées", status: !blockingErrors.some((e) => e.type.startsWith("FORMATEUR_") || e.type.startsWith("SALLE_")) },
      { label: "Volumes horaires", status: volumeIssues.length === 0 }
    ]
  };
}

function validateVolumes(planning, sessions = []) {
  const errors = [];
  const suivis = planning.suivis || [];

  for (const suivi of suivis) {
    const related = sessions.filter(
      (session) =>
        sameId(session.groupe, suivi.groupe) &&
        sameId(session.module, suivi.module) &&
        session.etat !== "ANNULEE"
    );
    const plannedHours = related.reduce(
      (total, session) => total + Number(session.duree || 0) / 60,
      0
    );

    if (plannedHours + 0.001 < Number(suivi.heuresPrevues || 0)) {
      errors.push({
        type: "VOLUME_INSUFFISANT",
        severity: "warning",
        message: `Volume planifié insuffisant pour le module (${plannedHours.toFixed(1)}h / ${suivi.heuresPrevues}h)`,
        groupe: idOf(suivi.groupe),
        module: idOf(suivi.module)
      });
    }
  }

  return errors;
}

module.exports = {
  detectSessionConflicts,
  validatePlanningSessions,
  validateVolumes
};
