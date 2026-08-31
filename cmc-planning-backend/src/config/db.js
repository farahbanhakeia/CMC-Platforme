const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI est absent de la configuration du backend.");
    }

    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000
    });
    console.log("MongoDB connecté");
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

module.exports = connectDB;
