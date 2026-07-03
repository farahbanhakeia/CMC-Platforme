const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// ===================== LOGIN
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "email et password obligatoires"
      });
    }

    const user = await User.findOne({ email }).populate("departement");

    if (!user) {
      return res.status(404).json({
        message: "Utilisateur introuvable"
      });
    }

    const ok = await bcrypt.compare(password, user.password);

    if (!ok) {
      return res.status(401).json({
        message: "Mot de passe incorrect"
      });
    }

    const token = jwt.sign(
      {
        id: user._id,
        role: user.role,
        departement: user.departement?._id || null
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    return res.json({
      token,
      user: {
        id: user._id,
        nom: user.nom,
        email: user.email,
        role: user.role,
        departement: user.departement
      }
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ===================== REGISTER
exports.register = async (req, res) => {
  try {
    const { nom, email, password, role, departementId } = req.body;

    const exists = await User.findOne({ email });

    if (exists) {
      return res.status(400).json({
        message: "Email déjà utilisé"
      });
    }

    const hashed = await bcrypt.hash(password, 10);

    const user = await User.create({
      nom,
      email,
      password: hashed,
      role: role || "user",
      departement: departementId || null
    });

    return res.status(201).json({
      message: "Utilisateur créé",
      user
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};