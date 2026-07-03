const express = require("express");
const router = express.Router();
const generatePlanning = require("../services/planning/generatePlanning");

const Groupe = require("../models/Groupe");
const Module = require("../models/Module");
const Formateur = require("../models/Formateur");
const Salle = require("../models/Salle");
const DisponibiliteFormateur = require("../models/DisponibiliteFormateur");
const Seance = require("../models/Seance");

router.post("/generate", async (req, res) => {
  try {
    const groupes = await Groupe.find();
    const modules = await Module.find();
    const formateurs = await Formateur.find();
    const salles = await Salle.find();

    const disponibilitesFormateurs = await DisponibiliteFormateur.find();
    const existingSeances = await Seance.find();

    const planning = await generatePlanning({
      groupes,
      modules,
      formateurs,
      salles,
      disponibilitesFormateurs,
      existingSeances,
    });

    res.json(planning);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur génération planning" });
  }
});

module.exports = router;