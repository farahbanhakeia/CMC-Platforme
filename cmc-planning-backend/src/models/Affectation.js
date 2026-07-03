const mongoose = require("mongoose");

const affectationSchema = new mongoose.Schema(
  {
    groupe: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Groupe",
      required: true,
      unique: true   // un seul enregistrement par groupe
    }
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.Affectation ||
  mongoose.model("Affectation", affectationSchema);