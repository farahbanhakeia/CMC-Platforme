const Departement = require("../models/Departement");

// ===================== GET ALL
exports.getAll = async (req, res) => {
  try {
    const deps = await Departement.find().sort({ createdAt: -1 });
    res.json(deps);
  } catch (err) {
    console.error("GET ALL DEPARTEMENTS ERROR:", err);
    res.status(500).json({ error: err.message });
  }
};

// ===================== GET ONE
exports.getOne = async (req, res) => {
  try {
    const dep = await Departement.findById(req.params.id);

    if (!dep) {
      return res.status(404).json({ message: "Département introuvable" });
    }

    res.json(dep);
  } catch (err) {
    console.error("GET ONE DEPARTEMENT ERROR:", err);
    res.status(500).json({ error: err.message });
  }
};

// ===================== CREATE
exports.create = async (req, res) => {
  try {
    const { nom } = req.body;

    if (!nom) {
      return res.status(400).json({ message: "Nom requis" });
    }

    const existing = await Departement.findOne({ nom });
    if (existing) {
      return res.status(400).json({ message: "Département déjà existant" });
    }

    const dep = await Departement.create({ nom });

    res.status(201).json(dep);
  } catch (err) {
    console.error("CREATE DEPARTEMENT ERROR:", err);
    res.status(500).json({ error: err.message });
  }
};

// ===================== UPDATE
exports.update = async (req, res) => {
  try {
    const { nom } = req.body;

    const dep = await Departement.findByIdAndUpdate(
      req.params.id,
      { nom },
      { new: true, runValidators: true }
    );

    if (!dep) {
      return res.status(404).json({ message: "Département introuvable" });
    }

    res.json(dep);
  } catch (err) {
    console.error("UPDATE DEPARTEMENT ERROR:", err);
    res.status(500).json({ error: err.message });
  }
};

// ===================== DELETE
exports.remove = async (req, res) => {
  try {
    const dep = await Departement.findByIdAndDelete(req.params.id);

    if (!dep) {
      return res.status(404).json({ message: "Département introuvable" });
    }

    res.json({ message: "Département supprimé" });
  } catch (err) {
    console.error("DELETE DEPARTEMENT ERROR:", err);
    res.status(500).json({ error: err.message });
  }
};