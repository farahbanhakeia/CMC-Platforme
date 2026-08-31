// middleware/departementMiddleware.js

module.exports = (req, res, next) => {
  const rawHeader = req.headers["x-departement-id"];

  const depFromHeader =
    typeof rawHeader === "string" &&
    rawHeader.trim() &&
    rawHeader !== "[object Object]"
      ? rawHeader.trim()
      : null;

  console.log(
    "HEADER DEPARTEMENT :",
    depFromHeader
  );

  console.log(
    "USER JWT :",
    req.user
  );


  // =====================================================
  // ADMIN
  // =====================================================

  if (req.user?.role === "admin") {
    req.departementId = depFromHeader || null;

    req.isAdmin = true;

    return next();
  }


  // =====================================================
  // UTILISATEUR NORMAL
  // =====================================================

  // IMPORTANT :
  // Le département vient du JWT.
  //
  // Le header x-departement-id ne peut pas permettre
  // à un utilisateur normal de changer de département.
  // =====================================================

  const userDepartement = req.user?.departement || null;

  if (!userDepartement) {
    return res.status(403).json({
      message:
        "Aucun département associé à cet utilisateur."
    });
  }

  req.departementId = userDepartement;

  req.isAdmin = false;

  next();
};