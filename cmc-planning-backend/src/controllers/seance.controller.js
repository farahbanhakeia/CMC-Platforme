const Seance = require("../models/Seance");

// 📌 GET all séances
exports.getAll = async (req, res) => {
  try {
    const seances = await Seance.find()
      .populate("groupe")
      .populate("module")
      .populate("formateur")
      .populate("salle");

    res.json(seances);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// 📌 GET one séance
exports.getById = async (req, res) => {
  try {
    const seance = await Seance.findById(req.params.id)
      .populate("groupe")
      .populate("module")
      .populate("formateur")
      .populate("salle");

    if (!seance) return res.status(404).json({ message: "Not found" });

    res.json(seance);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// 📌 CREATE séance (manuel si besoin)
exports.create = async (req, res) => {
  try {
    const seance = await Seance.create(req.body);
    res.status(201).json(seance);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// 📌 UPDATE séance
exports.update = async (req, res) => {
  try {
    const seance = await Seance.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    res.json(seance);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// 📌 DELETE séance
exports.delete = async (req, res) => {
  try {
    await Seance.findByIdAndDelete(req.params.id);
    res.json({ message: "Deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};