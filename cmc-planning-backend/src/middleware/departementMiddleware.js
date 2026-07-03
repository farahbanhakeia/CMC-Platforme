module.exports = (req, res, next) => {
  const depFromHeader = req.headers["x-departement-id"];

  // admin => peut changer de département librement
  if (req.user?.role === "admin") {
    req.departementId = depFromHeader || null;
    req.isAdmin = true;
    return next();
  }

  // user => forcé sur son département JWT
  req.departementId = req.user?.departement || null;
  req.isAdmin = false;

  next();
};