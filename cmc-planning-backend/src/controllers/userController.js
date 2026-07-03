const User = require("../models/User");
const bcrypt = require("bcryptjs");

// ===================== GET ALL USERS (ADMIN ONLY)
exports.getAllUsers = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Accès refusé" });
    }

    const users = await User.find()
      .populate("departement", "nom");

    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ===================== CREATE USER
exports.createUser = async (req, res) => {
  try {
    const { nom, email, password, role, departement } = req.body;

    const exists = await User.findOne({ email });
    if (exists) {
      return res.status(400).json({ message: "Email déjà utilisé" });
    }

    const hashed = await bcrypt.hash(password, 10);

    const user = await User.create({
      nom,
      email,
      password: hashed,
      role: role || "user",
      departement: role === "admin" ? null : departement
    });

    res.status(201).json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ===================== UPDATE USER (ADMIN)
exports.updateUser = async (req, res) => {
  try {
    const { nom, email, role, departement } = req.body;

    const updated = await User.findByIdAndUpdate(
      req.params.id,
      {
        nom,
        email,
        role,
        departement: role === "admin" ? null : departement
      },
      { returnDocument: "after" }
    ).populate("departement", "nom");

    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ===================== DELETE USER
exports.deleteUser = async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: "Utilisateur supprimé" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .populate("departement", "nom");

    if (!user) {
      return res.status(404).json({ message: "User introuvable" });
    }

    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// =====================
exports.updateProfile = async (req, res) => {
  try {
    const { nom, email, password } = req.body;

    const data = { nom, email };

    if (password) {
      const bcrypt = require("bcryptjs");
      data.password = await bcrypt.hash(password, 10);
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      data,
      { new: true }
    ).populate("departement", "nom");

    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};