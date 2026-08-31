//===================== ENV (TOUJOURS EN PREMIER)
require("dotenv").config();
// ===================== IMPORTS
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
// ===================== INIT APP
const app = express();
// ===================== CONNECT DB
connectDB();

// ===================== MIDDLEWARES GLOBAUX
app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  })
);

app.use(express.json());

// ===================== DEBUG LOG (DEV ONLY)
app.use((req, res, next) => {
  console.log(`➡️ ${req.method} ${req.url}`);
  next();
});

// ===================== IMPORT MIDDLEWARES
const authMiddleware = require("./middleware/authMiddleware");
const departementMiddleware = require("./middleware/departementMiddleware");

// ===================== ROUTES
const departementRoutes = require("./routes/departementRoutes");
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");

const salleRoutes = require("./routes/salleRoutes");
const seanceRoutes = require("./routes/seanceRoutes");
const globalRoutes = require("./routes/globalRoutes");
const affectationRoutes = require("./routes/affectationRoutes");
const formateurRoutes = require("./routes/formateurRoutes");
const groupeRoutes = require("./routes/groupeRoutes");
const moduleRoutes = require("./routes/moduleRoutes");
const filiereRoutes = require("./routes/filiereRoutes");
const reservationRoutes = require("./routes/reservationRoutes");
const disponibiliteSalleRoutes = require("./routes/disponibiliteSalle");

// ===================== HOME API
app.get("/", (req, res) => {
  res.send("🚀 CMC Planning API OK");
});
const planningRoutes =
require("./routes/planning.routes");


// ===================== PUBLIC ROUTES (NO AUTH)
app.use("/api/departements", departementRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);

// ===================== GLOBAL AUTH ROUTES (NO DEPARTMENT REQUIRED)
// ===================== PLANNING ROUTES =====================

app.use(
  "/api/planning",
  authMiddleware,
  departementMiddleware,
  planningRoutes
);


app.use(
  "/api/disponibilites",
  authMiddleware,
  departementMiddleware,
  require("./routes/disponibiliteRoutes")
);

// ===================== PROTECTED ROUTES (AUTH ONLY)
app.use("/api/global", authMiddleware, globalRoutes);
app.use("/api/affectations", authMiddleware, affectationRoutes);

// ===================== DEPARTMENT-BASED ROUTES (IMPORTANT)
app.use(
  "/api/salles",
  authMiddleware,
  departementMiddleware,
  salleRoutes
);

app.use(
  "/api/seances",
  authMiddleware,
  departementMiddleware,
  seanceRoutes
);

app.use(
  "/api/formateurs",
  authMiddleware,
  departementMiddleware,
  formateurRoutes
);

app.use(
  "/api/groupes",
  authMiddleware,
  departementMiddleware,
  groupeRoutes
);

app.use(
  "/api/modules",
  authMiddleware,
  departementMiddleware,
  moduleRoutes
);

app.use(
  "/api/filieres",
  authMiddleware,
  departementMiddleware,
  filiereRoutes
);

app.use(
  "/api/reservations",
  authMiddleware,
  departementMiddleware,
  reservationRoutes
);

app.use(
  "/api/disponibilite-salles",
  authMiddleware,
  departementMiddleware,
  disponibiliteSalleRoutes
);

// ===================== START SERVER
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log("=================================");
  console.log(" SERVER RUNNING");
  console.log(` PORT: ${PORT}`);
  console.log(` JWT: ${process.env.JWT_SECRET ? "OK" : "MISSING"}`);
  console.log("=================================");
});