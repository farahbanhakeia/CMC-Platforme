const mongoose = require("mongoose");

const reservationSchema = new mongoose.Schema(
  {
    formateur: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Formateur",
      required: true,
    },
    groupe: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Groupe",
      required: true,
    },
    module: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Module",
      required: true,
    },
    salle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Salle",
      required: true,
    },

    date: { type: String, required: true },
    heure_debut: { type: String, required: true },
    heure_fin: { type: String, required: true },

    typeSeance: {
      type: String,
      enum: ["COURS", "TP", "TD", "EXAMEN"],
      default: "COURS",
    },

    duree: { type: Number, default: null },

    statut: {
      type: String,
      enum: ["PROVISOIRE", "VALIDEE", "ANNULEE"],
      default: "PROVISOIRE",
    },

    notes: { type: String, default: "" },

    departement: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Departement",
      required: true,
    },

    // Une réservation validée devient une séance manuelle du planning ciblé.
    planning: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Planning",
      default: null,
    },
    seance: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Seance",
      default: null,
    },
    integreeLe: { type: Date, default: null },
  },
  { timestamps: true }
);

reservationSchema.index({ departement: 1, date: 1 });
reservationSchema.index({ formateur: 1, date: 1 });
reservationSchema.index({ groupe: 1, date: 1 });
reservationSchema.index({ salle: 1, date: 1 });
reservationSchema.index({ planning: 1, seance: 1 });

module.exports = mongoose.model("Reservation", reservationSchema);
