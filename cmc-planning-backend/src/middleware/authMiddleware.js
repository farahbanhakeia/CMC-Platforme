const jwt = require("jsonwebtoken");

module.exports = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(401).json({ message: "Token manquant" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.user = {
      id: decoded.id,
      role: decoded.role,
      departement: decoded.departement || null
    };
    console.log("USER JWT:", decoded);

    next();
  } catch (err) {
    return res.status(401).json({ message: "Token invalide" });
  }
};