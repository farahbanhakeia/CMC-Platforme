import { useState } from "react";
import api from "../api/axios";
import { useNavigate, Link } from "react-router-dom";

export default function Register() {
  const [form, setForm] = useState({
    nom: "",
    email: "",
    password: "",
    departementId: "",
    nouveauDepartement: ""
  });

  const navigate = useNavigate();

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.post("/auth/register", form);
      alert("Compte créé !");
      navigate("/login");
    } catch (err) {
      alert(err.response?.data?.message || "Erreur");
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h3 className="auth-title">Créer un compte</h3>

        <form onSubmit={submit} className="auth-form">
          <div className="form-group">
            <label htmlFor="nom" className="form-label">Nom</label>
            <input
              id="nom"
              name="nom"
              className="form-control"
              placeholder="Votre nom"
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="email" className="form-label">Adresse e-mail</label>
            <input
              id="email"
              name="email"
              type="email"
              className="form-control"
              placeholder="email@example.com"
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password" className="form-label">Mot de passe</label>
            <input
              id="password"
              name="password"
              type="password"
              className="form-control"
              placeholder="Mot de passe"
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="departementId" className="form-label">
              ID département (optionnel)
            </label>
            <input
              id="departementId"
              name="departementId"
              className="form-control"
              placeholder="ID département"
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="nouveauDepartement" className="form-label">
              Nouveau département (optionnel)
            </label>
            <input
              id="nouveauDepartement"
              name="nouveauDepartement"
              className="form-control"
              placeholder="Nom du département"
              onChange={handleChange}
            />
          </div>

          <button type="submit" className="btn-auth">
            Créer compte
          </button>

          <Link to="/login" className="auth-link">
            Déjà un compte ? Se connecter
          </Link>
        </form>
      </div>
    </div>
  );
}
