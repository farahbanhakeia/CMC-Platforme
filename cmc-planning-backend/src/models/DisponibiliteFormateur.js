const mongoose = require("mongoose");

const DEFAULT_JOURS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];

const ALLOWED_HEURES = [
  "08:00","08:30","09:00","09:30",
  "10:00","10:30","11:00","11:30",
  "13:30","14:00","14:30",
  "15:00","15:30","16:00","16:30","17:00"
];

const isValidHeure = (h) => ALLOWED_HEURES.includes(h);

const disponibiliteSchema = new mongoose.Schema(
  {
    formateur: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Formateur",
      required: true
    },

    jours: {
      type: [String],
      default: []
    },

    planning: {
      type: Object,
      default: {}
    },

    heure_debut: {
      type: String,
      validate: {
        validator: isValidHeure,
        message: "Heure début invalide (08:00–17:00)"
      }
    },

    heure_fin: {
      type: String,
      validate: {
        validator: isValidHeure,
        message: "Heure fin invalide (08:00–17:00)"
      }
    },

    departement: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Departement",
      required: true
    }
  },
  { timestamps: true }
);
disponibiliteSchema.pre("save", function () {

  // ✅ jours par défaut si vide
  if (!this.jours || this.jours.length === 0) {
    this.jours = DEFAULT_JOURS;
  }

  // ✅ horaires par défaut
  if (!this.heure_debut) this.heure_debut = "08:00";
  if (!this.heure_fin) this.heure_fin = "17:00";
});
module.exports =
  mongoose.models.DisponibiliteFormateur ||
  mongoose.model("DisponibiliteFormateur", disponibiliteSchema);