const {
  construireSourceAffectations,
  synchroniserAffectations
} = require("../services/affectationSyncService");

exports.getAffectationsByDepartement = async (req, res) => {
  try {

    const departementId = req.isAdmin && !req.departementId
      ? undefined
      : req.departementId;

    const source = await construireSourceAffectations({ departementId });
    await synchroniserAffectations({ departementId, source });

    res.json(source.affichage);

  } catch (err) {

    console.error(err);

    res.status(500).json({
      message: err.message
    });

  }
};
