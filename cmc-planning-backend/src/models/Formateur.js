const mongoose = require("mongoose");

const formateurSchema = new mongoose.Schema(
  {
    matricule: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true
    },

    nom_formateur: {
      type: String,
      required: true,
      trim: true
    },

    prenom_formateur: {
      type: String,
      required: true,
      trim: true
    },

    type_contrat: {
      type: String,
      default: "",
      trim: true
    },

    // =====================================================
    // TYPE DE FORMATEUR
    //
    // false = formateur classique
    // true  = formateur mutualisé / polyvalent
    // =====================================================

    polyvalent: {
      type: Boolean,
      default: false
    },

    // =====================================================
    // DEPARTEMENTS ACCESSIBLES
    //
    // Utilisé uniquement pour les formateurs mutualisés.
    //
    // Exemple :
    // [
    //   agricultureId,
    //   elevageId,
    //   informatiqueId
    // ]
    // =====================================================

    departementsAccess: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Departement"
      }
    ],

    nbr_houre: {
      type: Number,
      default: 0
    },

    // =====================================================
    // MODULES
    // =====================================================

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

    // =====================================================
    // GROUPES
    // =====================================================

    groupes: [
      {
        groupe_id: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Groupe"
        },

        groupe_nom: String
      }
    ],

    // =====================================================
    // DEPARTEMENT PRINCIPAL
    //
    // On le conserve afin de ne pas casser les anciens
    // formateurs et les anciennes relations.
    // =====================================================

    departement: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Departement",
      required: true
    }
  },

  {
    timestamps: true
  }
);


// =====================================================
// VALIDATION METIER
// =====================================================
//
// Un formateur mutualisé doit avoir au moins un
// département accessible.
//
// Un formateur classique ne doit pas conserver
// de départements accessibles.
// =====================================================

formateurSchema.pre("validate", function () {
  if (this.polyvalent) {
    if (
      !Array.isArray(this.departementsAccess) ||
      this.departementsAccess.length === 0
    ) {
      throw new Error(
        "Un formateur mutualisé doit avoir au moins un département accessible."
      );
    }
  } else {
    // Formateur classique
    this.departementsAccess = [];
  }
});


module.exports =
  mongoose.models.Formateur ||
  mongoose.model("Formateur", formateurSchema);
