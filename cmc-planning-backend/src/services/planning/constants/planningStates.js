const PLANNING_STATES = {
  BROUILLON: "BROUILLON",
  ACTIF: "ACTIF",
  TERMINE: "TERMINE",
  ARCHIVE: "ARCHIVE",
  ANNULE: "ANNULE",
  REMPLACE: "REMPLACE"
};

// Compatibilité avec les plannings existants créés avant la refonte.
const LEGACY_ACTIVE_STATE = "EN_COURS";

const ACTIVE_STATES = [PLANNING_STATES.ACTIF, LEGACY_ACTIVE_STATE];

const EDITABLE_STATES = [PLANNING_STATES.BROUILLON, ...ACTIVE_STATES];

const READONLY_STATES = [
  PLANNING_STATES.TERMINE,
  PLANNING_STATES.ARCHIVE,
  PLANNING_STATES.ANNULE,
  PLANNING_STATES.REMPLACE
];

const ARCHIVED_STATES = [
  PLANNING_STATES.TERMINE,
  PLANNING_STATES.ARCHIVE,
  PLANNING_STATES.ANNULE
];

const HISTORY_STATES = [
  ...ARCHIVED_STATES,
  PLANNING_STATES.REMPLACE
];

const NOT_DELETED_FILTER = { deletedAt: null };

function isActiveState(etat) {
  return ACTIVE_STATES.includes(etat);
}

function isEditableState(etat) {
  return EDITABLE_STATES.includes(etat);
}

function isDraftState(etat) {
  return etat === PLANNING_STATES.BROUILLON;
}

function isReadonlyState(etat) {
  return READONLY_STATES.includes(etat);
}

function normalizePlanningState(etat) {
  if (etat === LEGACY_ACTIVE_STATE) return PLANNING_STATES.ACTIF;
  return etat;
}

module.exports = {
  PLANNING_STATES,
  LEGACY_ACTIVE_STATE,
  ACTIVE_STATES,
  EDITABLE_STATES,
  READONLY_STATES,
  ARCHIVED_STATES,
  HISTORY_STATES,
  NOT_DELETED_FILTER,
  isActiveState,
  isEditableState,
  isDraftState,
  isReadonlyState,
  normalizePlanningState
};
