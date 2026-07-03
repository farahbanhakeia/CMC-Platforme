const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  nom: String,
  email: { type: String, required: true },
  password: { type: String, required: true },

  role: {
    type: String,
    enum: ["user", "admin"],
    default: "user"
  },

  departement: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Departement",
    required: function () {
      return this.role !== "admin"; // 🔥 admin peut ne pas avoir de département
    }
  }
});

module.exports = mongoose.model("User", userSchema);