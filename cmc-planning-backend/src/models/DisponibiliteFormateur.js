const mongoose = require("mongoose");
const DEFAULT_JOURS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const ALLOWED_HEURES = ["08:30", "09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "13:30", "14:00", "14:30", "15:00", "15:30", "16:00", "16:30", "17:00", "17:30", "18:00", "18:30"];
const disponibiliteSchema = new mongoose.Schema({
  formateur: { type: mongoose.Schema.Types.ObjectId, ref: "Formateur", required: true },
  jours: { type: [String], default: [], validate: { validator: jours => (jours || []).every(jour => DEFAULT_JOURS.includes(String(jour).toLowerCase())), message: "Jours disponibles invalides" } }, planning: { type: Object, default: {} },
  heure_debut: { type: String, validate: { validator: h => ALLOWED_HEURES.includes(h), message: "Heure début invalide" } },
  heure_fin: { type: String, validate: { validator: h => ALLOWED_HEURES.includes(h), message: "Heure fin invalide" } },
  departement: { type: mongoose.Schema.Types.ObjectId, ref: "Departement", required: true }
}, { timestamps: true });
disponibiliteSchema.pre("save", function () { if (!this.jours?.length) this.jours = DEFAULT_JOURS; if (!this.heure_debut) this.heure_debut = "08:30"; if (!this.heure_fin) this.heure_fin = "18:30"; });
module.exports = mongoose.models.DisponibiliteFormateur || mongoose.model("DisponibiliteFormateur", disponibiliteSchema);
