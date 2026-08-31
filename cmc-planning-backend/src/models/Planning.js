const mongoose = require("mongoose");
const { PLANNING_STATES } = require("../services/planning/constants/planningStates");

const suiviModuleSchema = new mongoose.Schema(
  {
    affectation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Affectation",
      default: null
    },

    groupe: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Groupe",
      required: true
    },

    module: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Module",
      required: true
    },

    formateur: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Formateur",
      default: null
    },

    heuresPrevues: {
      type: Number,
      required: true,
      min: 0
    },

    heuresPlanifiees: {
      type: Number,
      default: 0,
      min: 0
    },

    heuresRealisees: {
      type: Number,
      default: 0,
      min: 0
    },

    heuresRestantes: {
      type: Number,
      default: 0,
      min: 0
    },

    progressionPourcentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },

    etat: {
      type: String,
      enum: ["A_REALISER", "TERMINE"],
      default: "A_REALISER"
    },

    termineLe: {
      type: Date,
      default: null
    }
  },
  {
    _id: false
  }
);

const planningSchema = new mongoose.Schema(
  {
    departement: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Departement",
      required: true
    },

    nom: {
      type: String,
      required: true
    },

    semestre: {
      type: String,
      default: "S1"
    },

    anneeAcademique: {
      type: String,
      default: null,
      trim: true
    },

    version: {
      type: Number,
      default: 1,
      min: 1
    },

    dureeSemaines: {
      type: Number,
      required: true,
      min: 1
    },

    heuresHebdomadairesReference: {
      type: Number,
      default: 2.5,
      min: 0.1
    },

    dateDebut: {
      type: Date,
      required: true
    },

    dateFin: {
      type: Date,
      default: null
    },

    dateFinReelle: {
      type: Date,
      default: null
    },

    etat: {
      type: String,
      enum: [
        PLANNING_STATES.BROUILLON,
        PLANNING_STATES.ACTIF,
        "EN_COURS",
        PLANNING_STATES.TERMINE,
        PLANNING_STATES.ARCHIVE,
        PLANNING_STATES.ANNULE,
        PLANNING_STATES.REMPLACE
      ],
      default: PLANNING_STATES.BROUILLON
    },

    genereLe: {
      type: Date,
      default: null
    },

    activeLe: {
      type: Date,
      default: null
    },

    demarreLe: {
      type: Date,
      default: null
    },

    termineLe: {
      type: Date,
      default: null
    },

    archiveLe: {
      type: Date,
      default: null
    },

    annuleLe: {
      type: Date,
      default: null
    },

    remplacePar: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Planning",
      default: null
    },

    creePar: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    modifiePar: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    annulePar: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    motifAnnulation: {
      type: String,
      default: null,
      trim: true
    },

    deletedAt: {
      type: Date,
      default: null
    },

    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    deletionReason: {
      type: String,
      default: null,
      trim: true
    },

    conflitsDetectes: {
      type: Number,
      default: 0,
      min: 0
    },

    suivis: {
      type: [suiviModuleSchema],
      default: []
    }
  },
  {
    timestamps: true
  }
);

planningSchema.index({ departement: 1, anneeAcademique: 1, etat: 1 });
planningSchema.index({ departement: 1, deletedAt: 1, etat: 1 });
planningSchema.index(
  { departement: 1, anneeAcademique: 1, semestre: 1 },
  {
    unique: true,
    partialFilterExpression: {
      etat: PLANNING_STATES.ACTIF,
      deletedAt: null
    }
  }
);

module.exports =
  mongoose.models.Planning ||
  mongoose.model("Planning", planningSchema);
