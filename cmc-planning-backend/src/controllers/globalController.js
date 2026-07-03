const Formateur = require("../models/Formateur");
const Groupe = require("../models/Groupe");
const Salle = require("../models/Salle");

exports.getDropdown = async (req, res) => {
  const formateurs = await Formateur.find();
  const groupes = await Groupe.find();
  const salles = await Salle.find();

  res.json({ formateurs, groupes, salles });
};

// SIMPLE CONFLICT CHECK
exports.checkConflict = async (req, res) => {
  res.json({ conflict: false });
};