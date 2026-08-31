import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

// ===================== REQUEST INTERCEPTOR
api.interceptors.request.use(
  (config) => {

    const token = localStorage.getItem("token");
    const user = JSON.parse(localStorage.getItem("user") || "{}");

    config.headers = config.headers || {};

    // JWT
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Le département choisi dans le contexte est aussi requis pour les
    // administrateurs. Les utilisateurs non-admin restent limités à celui
    // porté par leur JWT côté serveur.
    const selectedDepartement = localStorage.getItem("departementId");
    if (selectedDepartement) {
      config.headers["x-departement-id"] = selectedDepartement;
    } else if (user.role !== "admin" && user.departement) {
      config.headers["x-departement-id"] = user.departement;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// ===================== RESPONSE INTERCEPTOR
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isUnauthorized = error.response?.status === 401;
    const isLoginRequest = error.config?.url?.includes("/auth/login");

    console.error("❌ API ERROR:", {
      status: error.response?.status,
      message: error.response?.data?.message,
      data: error.response?.data,
      url: error.config?.url,
    });

    // Un token expiré ou invalide ne doit pas laisser l'utilisateur sur une
    // page protégée qui échouera à chaque requête.
    if (isUnauthorized && !isLoginRequest) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      localStorage.removeItem("departementId");

      if (window.location.pathname !== "/login") {
        window.location.replace("/login");
      }
    }

    return Promise.reject(error);
  }
);

export default api;
