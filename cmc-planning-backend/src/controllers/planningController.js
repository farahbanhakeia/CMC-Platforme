// controllers/planningController.js

const { generatePlanningForGroup } = require("../services/planning/generatePlanning");

exports.generate = async (req, res) => {
  try {
    const { groupeId } = req.body;

    const seances = await generatePlanningForGroup(groupeId);

    res.json({
      message: "Planning généré avec succès",
      count: seances.length,
      data: seances
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};