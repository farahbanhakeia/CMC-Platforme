const mongoose = require("mongoose");

const moduleSchema = new mongoose.Schema({
  nom: { type: String, required: true },
  abbreviation: { type: String, required: true },

  polyvalent: {
    type: Boolean,
    default: false
  },

  nbr_heures: {
    type: Number,
    default: 0
  },

  nbr_distance: {
    type: Number,
    default: 0
  },

  departement: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Departement",
    required: true
  }
});

module.exports = mongoose.model("Module", moduleSchema);