const Reservation = require("../models/Reservation");
const Seance = require("../models/Seance");
const Planning = require("../models/Planning");
const Salle = require("../models/Salle");
const Formateur = require("../models/Formateur");
const DisponibiliteSalle = require("../models/DisponibiliteSalle");
const Disponibilite = require("../models/DisponibiliteFormateur");
const { ACTIVE_STATES, PLANNING_STATES, NOT_DELETED_FILTER } = require("../services/planning/constants/planningStates");

const FIXED_RESERVATION_SLOTS = new Set([
  "08:30-11:00",
  "11:00-13:30",
  "13:30-16:00",
  "16:00-18:30",
]);

const POPULATE_FIELDS = [
  { path: "formateur", select: "nom_formateur prenom_formateur matricule" },
  { path: "groupe", select: "nom_groupe annee filiere", populate: { path: "filiere", select: "nom abbreviation niveau" } },
  { path: "module", select: "nom abbreviation" },
  { path: "salle", select: "nom capacite type" },
];

function toIsoDateTime(date, time) {
  return `${date}T${time || "08:30"}:00`;
}

function computeDuree(heureDebut, heureFin) {
  const [h1, m1] = heureDebut.split(":").map(Number);
  const [h2, m2] = heureFin.split(":").map(Number);
  return h2 * 60 + m2 - (h1 * 60 + m1);
}

function hasTimeOverlap(start1, end1, start2, end2) {
  return start1 < end2 && end1 > start2;
}

async function checkDisponibilite(formateurId, jour, heureDebut, heureFin) {
  const dispos = await Disponibilite.find({ formateur: formateurId });

  // Sans disponibilité déclarée, aucune indisponibilité ne doit être inventée.
  if (!dispos.length) return true;

  for (const d of dispos) {
    const jourOk = d.jours.includes(jour);
    const heureOk = heureDebut >= d.heure_debut && heureFin <= d.heure_fin;
    if (jourOk && heureOk) return true;
  }

  return false;
}

function isFixedReservationSlot(heureDebut, heureFin) {
  return FIXED_RESERVATION_SLOTS.has(`${heureDebut}-${heureFin}`);
}

function getReservationPayload(body) {
  const { formateur, groupe, module, salle, date, heure_debut, heure_fin, notes } = body;
  return { formateur, groupe, module, salle, date, heure_debut, heure_fin, notes };
}

function weekdayInFrench(date) {
  return new Intl.DateTimeFormat("fr-FR", { weekday: "long" }).format(date);
}

function calculateWeekNumber(date, planningStart) {
  const start = new Date(planningStart);
  const current = new Date(date);
  start.setHours(0, 0, 0, 0);
  current.setHours(0, 0, 0, 0);
  return Math.max(1, Math.floor((current - start) / (7 * 24 * 60 * 60 * 1000)) + 1);
}

// Un formateur choisi pour une réservation doit être visible
// dans le département de la réservation. Cette vérification est
// faite côté serveur pour empêcher le contournement de la liste React.
async function formateurVisibleDansDepartement(formateurId, departementId) {
  const formateur = await Formateur.findOne({
    _id: formateurId,
    $or: [
      {
        departement: departementId,
        // Compatibilité avec les anciens formateurs qui n'avaient
        // pas encore le champ polyvalent.
        polyvalent: { $ne: true },
      },
      {
        polyvalent: true,
        departementsAccess: departementId,
      },
    ],
  }).select("_id");

  return Boolean(formateur);
}

async function findTargetPlanning(departementId) {
  const activePlanning = await Planning.findOne({
    departement: departementId,
    etat: { $in: ACTIVE_STATES },
    ...NOT_DELETED_FILTER,
  }).sort({ activeLe: -1, updatedAt: -1 });
  if (activePlanning) return activePlanning;

  return Planning.findOne({
    departement: departementId,
    etat: PLANNING_STATES.BROUILLON,
    ...NOT_DELETED_FILTER,
  }).sort({ updatedAt: -1 });
}

async function findConflicts({ formateur, groupe, salle, date, heure_debut, heure_fin, departementId, excludeId }) {
  const reservationFilter = { date, departement: departementId };
  if (excludeId) reservationFilter._id = { $ne: excludeId };

  const reservations = await Reservation.find(reservationFilter);

  for (const r of reservations) {
    if (!hasTimeOverlap(heure_debut, heure_fin, r.heure_debut, r.heure_fin)) continue;

    if (String(r.salle) === String(salle)) {
      return { type: "salle", message: "La salle est déjà occupée sur ce créneau horaire." };
    }
    if (String(r.formateur) === String(formateur)) {
      return { type: "formateur", message: "Le formateur possède déjà une réservation sur ce créneau." };
    }
    if (String(r.groupe) === String(groupe)) {
      return { type: "groupe", message: "Le groupe est déjà programmé sur ce créneau." };
    }
  }

  const seanceDate = new Date(date);
  const dayStart = new Date(seanceDate);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(seanceDate);
  dayEnd.setHours(23, 59, 59, 999);

  const seances = await Seance.find({
    departement: departementId,
    date: { $gte: dayStart, $lte: dayEnd },
    etat: { $ne: "ANNULEE" },
  });

  for (const s of seances) {
    const sStart = s.heureDebut || s.start;
    const sEnd = s.heureFin || s.end;
    if (!hasTimeOverlap(heure_debut, heure_fin, sStart, sEnd)) continue;

    if (String(s.salle) === String(salle)) {
      return { type: "salle", message: "La salle est occupée par une séance officielle sur ce créneau." };
    }
    if (String(s.formateur) === String(formateur)) {
      return { type: "formateur", message: "Le formateur a une séance officielle sur ce créneau." };
    }
    if (String(s.groupe) === String(groupe)) {
      return { type: "groupe", message: "Le groupe a une séance officielle sur ce créneau." };
    }
  }

  return null;
}

function buildReservationQuery(req) {
  const query = { departement: req.departementId };
  const { groupe, formateur, salle, statut, start, end } = req.query;

  if (groupe) query.groupe = groupe;
  if (formateur) query.formateur = formateur;
  if (salle) query.salle = salle;
  if (statut) query.statut = statut;
  if (start && end) {
    query.date = { $gte: start, $lte: end };
  }

  return query;
}

function seanceToEvent(seance) {
  const dateStr = new Date(seance.date).toISOString().slice(0, 10);
  const start = seance.start || seance.heureDebut;
  const end = seance.end || seance.heureFin;

  return {
    id: seance._id,
    title: `${seance.module?.nom || "Module"} · ${seance.groupe?.nom_groupe || "Groupe"}`,
    start: toIsoDateTime(dateStr, start),
    end: toIsoDateTime(dateStr, end),
    extendedProps: {
      eventType: "seance",
      statut: seance.etat,
      typeSeance: seance.typeSeance,
      formateur: seance.formateur,
      groupe: seance.groupe,
      salle: seance.salle,
      module: seance.module,
      duree: seance.duree,
      notes: "",
      editable: false,
    },
  };
}

function reservationToEvent(reservation) {
  return {
    id: reservation._id,
    title: `${reservation.module?.nom || "Module"} · ${reservation.groupe?.nom_groupe || "Groupe"}`,
    start: toIsoDateTime(reservation.date, reservation.heure_debut),
    end: toIsoDateTime(reservation.date, reservation.heure_fin),
    extendedProps: {
      eventType: "reservation",
      statut: reservation.statut,
      typeSeance: reservation.typeSeance,
      formateur: reservation.formateur,
      groupe: reservation.groupe,
      salle: reservation.salle,
      module: reservation.module,
      duree: reservation.duree,
      notes: reservation.notes,
      editable: reservation.statut === "PROVISOIRE",
    },
  };
}

function applyEventFilters(events, filters) {
  return events.filter((event) => {
    const props = event.extendedProps;

    if (filters.groupe && String(props.groupe?._id || props.groupe) !== String(filters.groupe)) {
      return false;
    }
    if (filters.formateur && String(props.formateur?._id || props.formateur) !== String(filters.formateur)) {
      return false;
    }
    if (filters.salle && String(props.salle?._id || props.salle) !== String(filters.salle)) {
      return false;
    }
    if (filters.statut) {
      const eventStatut = props.eventType === "seance" ? props.statut : props.statut;
      if (eventStatut !== filters.statut) return false;
    }
    if (filters.typeSeance && props.typeSeance !== filters.typeSeance) {
      return false;
    }
    if (filters.filiere) {
      const filiereId = props.groupe?.filiere?._id || props.groupe?.filiere;
      if (String(filiereId) !== String(filters.filiere)) return false;
    }
    if (filters.niveau) {
      const niveau = props.groupe?.filiere?.niveau;
      if (niveau !== filters.niveau) return false;
    }

    return true;
  });
}

// ================= AVAILABLE ROOMS FOR A REQUESTED SLOT
exports.getAvailableRooms = async (req, res) => {
  try {
    const { date, heure_debut, heure_fin, excludeId } = req.query;
    if (!date || !heure_debut || !heure_fin || !hasTimeOverlap(heure_debut, heure_fin, "00:00", "23:59")) {
      return res.status(400).json({ message: "Indiquez une date et des horaires valides." });
    }
    if (!isFixedReservationSlot(heure_debut, heure_fin)) {
      return res.status(400).json({ message: "Choisissez l'un des créneaux fixes de 2h30." });
    }

    if (!await formateurVisibleDansDepartement(formateur, req.departementId)) {
      return res.status(403).json({
        message: "Ce formateur n'est pas accessible dans ce département.",
      });
    }

    const reservationFilter = { departement: req.departementId, date };
    if (excludeId) reservationFilter._id = { $ne: excludeId };
    const [reservations, indisponibilites] = await Promise.all([
      Reservation.find(reservationFilter).select("salle heure_debut heure_fin"),
      DisponibiliteSalle.find({ departement: req.departementId, date }).select("salle heure_debut heure_fin"),
    ]);

    const dayStart = new Date(`${date}T00:00:00`);
    const dayEnd = new Date(`${date}T23:59:59`);
    const seances = await Seance.find({
      departement: req.departementId,
      date: { $gte: dayStart, $lte: dayEnd },
      etat: { $ne: "ANNULEE" },
    }).select("salle heureDebut heureFin start end");

    const occupied = new Set();
    for (const item of [...reservations, ...indisponibilites]) {
      if (hasTimeOverlap(heure_debut, heure_fin, item.heure_debut, item.heure_fin)) occupied.add(String(item.salle));
    }
    for (const seance of seances) {
      if (hasTimeOverlap(heure_debut, heure_fin, seance.heureDebut || seance.start, seance.heureFin || seance.end)) occupied.add(String(seance.salle));
    }

    const rooms = await Salle.find({ departement: req.departementId, _id: { $nin: [...occupied] } })
      .sort({ nom: 1 })
      .lean();
    return res.json(rooms);
  } catch (err) {
    return res.status(500).json({ message: "Impossible de déterminer les salles disponibles." });
  }
};

// ================= GET ALL
exports.getAll = async (req, res) => {
  try {
    const data = await Reservation.find(buildReservationQuery(req))
      .populate(POPULATE_FIELDS)
      .sort({ date: 1, heure_debut: 1 });

    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ================= GET CALENDAR (séances + réservations)
exports.getCalendar = async (req, res) => {
  try {
    const { start, end, groupe, formateur, salle, statut, filiere, niveau, typeSeance } = req.query;

    // Dès qu'elle est intégrée, la réservation est représentée uniquement par
    // sa séance manuelle afin de ne jamais dupliquer l'événement au calendrier.
    const reservationQuery = { departement: req.departementId, seance: null };
    if (start && end) {
      reservationQuery.date = { $gte: start, $lte: end };
    }

    const reservations = await Reservation.find(reservationQuery)
      .populate(POPULATE_FIELDS);

    const seanceQuery = { departement: req.departementId, etat: { $ne: "ANNULEE" } };
    if (start && end) {
      seanceQuery.date = {
        $gte: new Date(`${start}T00:00:00`),
        $lte: new Date(`${end}T23:59:59`),
      };
    }

    const seances = await Seance.find(seanceQuery)
      .populate("module", "nom abbreviation")
      .populate("formateur", "nom_formateur prenom_formateur matricule")
      .populate({ path: "groupe", select: "nom_groupe annee filiere", populate: { path: "filiere", select: "nom abbreviation niveau" } })
      .populate("salle", "nom capacite type");

    let events = [
      ...seances.map(seanceToEvent),
      ...reservations.map(reservationToEvent),
    ];

    events = applyEventFilters(events, { groupe, formateur, salle, statut, filiere, niveau, typeSeance });

    res.json(events);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ================= CREATE
exports.create = async (req, res) => {
  try {
    const payload = getReservationPayload(req.body);
    const { formateur, groupe, salle, date, heure_debut, heure_fin } = payload;

    if (!formateur || !groupe || !payload.module || !salle || !date || !heure_debut || !heure_fin) {
      return res.status(400).json({ message: "Complétez le groupe, module, formateur, salle, date et horaires." });
    }
    if (!isFixedReservationSlot(heure_debut, heure_fin)) {
      return res.status(400).json({ message: "Choisissez l'un des créneaux fixes de 2h30." });
    }

    if (!await formateurVisibleDansDepartement(formateur, req.departementId)) {
      return res.status(403).json({
        message: "Ce formateur n'est pas accessible dans ce département.",
      });
    }

    const planning = await findTargetPlanning(req.departementId);
    if (!planning) {
      return res.status(409).json({
        message: "Générez d'abord un planning : une réservation doit être rattachée à un planning existant.",
      });
    }

    const jour = weekdayInFrench(new Date(`${date}T12:00:00`));

    const conflict = await findConflicts({ formateur, groupe, salle, date, heure_debut, heure_fin, departementId: req.departementId });
    if (conflict) {
      return res.status(400).json({ message: conflict.message, conflictType: conflict.type });
    }

    const disponible = await checkDisponibilite(formateur, jour, heure_debut, heure_fin);
    if (!disponible) {
      return res.status(400).json({
        message: "Le formateur n'est pas disponible selon ses horaires déclarés.",
      });
    }

    const reservation = await Reservation.create({
      ...payload,
      duree: 150,
      typeSeance: "COURS",
      statut: "PROVISOIRE",
      departement: req.departementId,
      planning: planning._id,
    });

    const populated = await Reservation.findById(reservation._id).populate(POPULATE_FIELDS);

    res.status(201).json({
      reservation: populated,
      planning: { id: planning._id, nom: planning.nom, etat: planning.etat },
      message: "Réservation créée et rattachée au planning.",
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ================= UPDATE
exports.update = async (req, res) => {
  try {
    const existing = await Reservation.findOne({
      _id: req.params.id,
      departement: req.departementId,
    });

    if (!existing) {
      return res.status(404).json({ message: "Réservation introuvable." });
    }

    const payload = getReservationPayload(req.body);
    const merged = { ...existing.toObject(), ...payload };
    const { formateur, groupe, salle, date, heure_debut, heure_fin } = merged;

    const jour = weekdayInFrench(new Date(`${date}T12:00:00`));

    if (!isFixedReservationSlot(heure_debut, heure_fin)) {
      return res.status(400).json({ message: "Choisissez l'un des créneaux fixes de 2h30." });
    }

    const conflict = await findConflicts({
      formateur,
      groupe,
      salle,
      date,
      heure_debut,
      heure_fin,
      departementId: req.departementId,
      excludeId: req.params.id,
    });

    if (conflict) {
      return res.status(400).json({ message: conflict.message, conflictType: conflict.type });
    }

    const disponible = await checkDisponibilite(formateur, jour, heure_debut, heure_fin);
    if (!disponible) {
      return res.status(400).json({
        message: "Le formateur n'est pas disponible selon ses horaires déclarés.",
      });
    }

    const updated = await Reservation.findOneAndUpdate(
      { _id: req.params.id, departement: req.departementId },
      { ...payload, duree: 150 },
      { new: true }
    ).populate(POPULATE_FIELDS);

    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ================= VALIDATE + INTEGRATE INTO THE PLANNING
exports.integrate = async (req, res) => {
  try {
    const reservation = await Reservation.findOne({
      _id: req.params.id,
      departement: req.departementId,
    });

    if (!reservation) {
      return res.status(404).json({ message: "Réservation introuvable." });
    }
    if (reservation.seance) {
      return res.status(409).json({ message: "Cette réservation est déjà intégrée au planning." });
    }
    if (reservation.statut === "ANNULEE") {
      return res.status(409).json({ message: "Une réservation annulée ne peut pas être intégrée." });
    }

    // Une séance ne peut être rattachée qu'à un planning actif ou brouillon.
    // Si la réservation cible un planning désormais archivé/terminé, on refuse
    // (un planning archivé ne reçoit plus de nouvelles séances).
    const planning = reservation.planning
      ? await Planning.findOne({
          _id: reservation.planning,
          departement: req.departementId,
          etat: { $in: [...ACTIVE_STATES, PLANNING_STATES.BROUILLON] },
          ...NOT_DELETED_FILTER,
        })
      : await findTargetPlanning(req.departementId);
    if (!planning) {
      return res.status(409).json({
        message: "Aucun planning actif ou brouillon n'est disponible pour recevoir cette réservation.",
      });
    }

    const conflict = await findConflicts({
      formateur: reservation.formateur,
      groupe: reservation.groupe,
      salle: reservation.salle,
      date: reservation.date,
      heure_debut: reservation.heure_debut,
      heure_fin: reservation.heure_fin,
      departementId: req.departementId,
      excludeId: reservation._id,
    });
    if (conflict) {
      return res.status(400).json({ message: conflict.message, conflictType: conflict.type });
    }

    const date = new Date(`${reservation.date}T12:00:00`);
    const seance = await Seance.create({
      planning: planning._id,
      departement: req.departementId,
      formateur: reservation.formateur,
      groupe: reservation.groupe,
      module: reservation.module,
      salle: reservation.salle,
      date,
      jour: weekdayInFrench(date),
      start: reservation.heure_debut,
      end: reservation.heure_fin,
      heureDebut: reservation.heure_debut,
      heureFin: reservation.heure_fin,
      duree: reservation.duree || computeDuree(reservation.heure_debut, reservation.heure_fin),
      semaine: calculateWeekNumber(date, planning.dateDebut),
      typeSeance: reservation.typeSeance,
      etat: "PLANIFIEE",
      source: "MANUEL",
    });

    reservation.statut = "VALIDEE";
    reservation.planning = planning._id;
    reservation.seance = seance._id;
    reservation.integreeLe = new Date();
    await reservation.save();

    return res.status(201).json({
      message: `Réservation validée et ajoutée au planning ${planning.etat === PLANNING_STATES.BROUILLON ? "brouillon" : "actif"}.`,
      reservation,
      seance,
      planning: { id: planning._id, nom: planning.nom, etat: planning.etat },
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// ================= DELETE
exports.remove = async (req, res) => {
  try {
    const deleted = await Reservation.findOneAndDelete({
      _id: req.params.id,
      departement: req.departementId,
    });

    if (!deleted) {
      return res.status(404).json({ message: "Réservation introuvable." });
    }

    res.json({ message: "Réservation supprimée." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
