const mongoose = require("mongoose");

const salleSchema = new mongoose.Schema(
  {
    nom: { type: String, required: true },
    capacite: { type: Number, required: true },

    // ✅ NOUVEAU
    type: {
      type: String,
      enum: ["salle", "atelier", "autre"],
      default: "salle"
    },

    polyvalente: {
      type: Boolean,
      default: false
    },

    departement: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Departement",
      required: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Salle", salleSchema);