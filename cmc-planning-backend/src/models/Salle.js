const mongoose = require("mongoose");
const salleSchema = new mongoose.Schema({
  nom: { type: String, required: true, trim: true },
  capacite: { type: Number, default: 0, min: 0 },
  type: { type: String, default: "COURS" },
  polyvalente: { type: Boolean, default: false },
  departement: { type: mongoose.Schema.Types.ObjectId, ref: "Departement", required: true }
}, { timestamps: true });
salleSchema.index({ nom: 1, departement: 1 }, { unique: true });
module.exports = mongoose.models.Salle || mongoose.model("Salle", salleSchema);