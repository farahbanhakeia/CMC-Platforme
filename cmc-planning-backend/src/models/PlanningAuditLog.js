const mongoose = require("mongoose");

const planningAuditLogSchema = new mongoose.Schema(
  {
    planning: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Planning",
      required: true,
      index: true
    },

    departement: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Departement",
      required: true,
      index: true
    },

    action: {
      type: String,
      required: true,
      trim: true
    },

    utilisateur: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    utilisateurNom: {
      type: String,
      default: null
    },

    ancienneValeur: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },

    nouvelleValeur: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },

    motif: {
      type: String,
      default: null,
      trim: true
    },

    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    }
  },
  {
    timestamps: { createdAt: true, updatedAt: false }
  }
);

planningAuditLogSchema.index({ planning: 1, createdAt: -1 });

module.exports =
  mongoose.models.PlanningAuditLog ||
  mongoose.model("PlanningAuditLog", planningAuditLogSchema);
