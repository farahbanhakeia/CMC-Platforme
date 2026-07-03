const mongoose = require("mongoose");

const formateurSchema = new mongoose.Schema(
  {
    matricule: {
      type: String,
      required: true,
      unique: true,
      index: true
    },

    nom_formateur: { type: String, required: true },
    prenom_formateur: { type: String, required: true },

    type_contrat: { type: String, default: "" },

    // ================= POLYVALENT (AJOUT FINAL)
    polyvalent: { type: Boolean, default: false },

    departementsAccess: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Departement",
        default: []
      }
    ],

    nbr_houre: { type: Number, default: 0 },

    // ================= MODULES
    modules: [
      {
        module_id: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Module"
        },
        module_nom: String,
        module_abbr: String
      }
    ],

    // ================= GROUPES
    groupes: [
      {
        groupe_id: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Groupe"
        },
        groupe_nom: String
      }
    ],

    // ================= DEPARTEMENT PRINCIPAL
    departement: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Departement",
      required: true
    }
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.Formateur || mongoose.model("Formateur", formateurSchema);