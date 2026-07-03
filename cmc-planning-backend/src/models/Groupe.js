const mongoose = require("mongoose");

const groupeSchema = new mongoose.Schema({
  nom_groupe: { type: String, required: true },

  annee: { type: String, required: true },

  filiere: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Filiere",
    required: true
  },

  modules: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "Module"
  }],

  departement: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Departement",
    required: true
  }
});

// ❗️éviter doublon
groupeSchema.index(
  { nom_groupe: 1, annee: 1, filiere: 1, departement: 1 },
  { unique: true }
);

module.exports = mongoose.model("Groupe", groupeSchema);