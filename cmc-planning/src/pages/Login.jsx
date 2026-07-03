import { useState } from "react";
import api from "../api/axios";
import { useNavigate } from "react-router-dom";

export default function Login() {
  const [form, setForm] = useState({
    email: "",
    password: ""
  });

  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // ===================== INPUT
  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  // ===================== LOGIN
  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await api.post("/auth/login", form);

      const { token, user } = res.data;

      // 🔐 stockage sécurisé
      localStorage.setItem("token", token);
localStorage.setItem("user", JSON.stringify(user));

// On nettoie un éventuel ancien département sélectionné
localStorage.removeItem("departementId");

      // ===================== REDIRECTION LOGIC
      if (user.role === "admin") {
        // 👑 admin → choix département
        navigate("/dashboard");
      } else {
        // 👤 user → dashboard direct
        navigate("/dashboard");
      }

    } catch (err) {
      alert(err?.response?.data?.message || "Erreur login");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mt-5" style={{ maxWidth: "420px" }}>
      <h3 className="mb-3 text-center">Connexion</h3>

      <form onSubmit={submit} className="card p-3 shadow-sm">

        <input
          name="email"
          className="form-control mb-2"
          placeholder="Email"
          onChange={handleChange}
          required
        />

        <input
          name="password"
          type="password"
          className="form-control mb-3"
          placeholder="Mot de passe"
          onChange={handleChange}
          required
        />

        <button className="btn btn-primary w-100" disabled={loading}>
          {loading ? "Connexion..." : "Se connecter"}
        </button>

      </form>
    </div>
  );
}