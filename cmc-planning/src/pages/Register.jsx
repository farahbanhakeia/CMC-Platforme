import { useState } from "react";
import api from "../api/axios";
import { useNavigate } from "react-router-dom";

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

  const submit = async () => {
    try {
      await api.post("/auth/register", form);

      alert("Compte créé !");
      navigate("/login");

    } catch (err) {
      alert(err.response?.data?.message || "Erreur");
    }
  };

  return (
    <div className="container mt-5">

      <h2>Créer un compte</h2>

      <input
        name="nom"
        placeholder="Nom"
        className="form-control mb-2"
        onChange={handleChange}
      />

      <input
        name="email"
        placeholder="Email"
        className="form-control mb-2"
        onChange={handleChange}
      />

      <input
        name="password"
        type="password"
        placeholder="Mot de passe"
        className="form-control mb-2"
        onChange={handleChange}
      />

      <input
        name="departementId"
        placeholder="ID département (optionnel)"
        className="form-control mb-2"
        onChange={handleChange}
      />

      <input
        name="nouveauDepartement"
        placeholder="Créer nouveau département (optionnel)"
        className="form-control mb-2"
        onChange={handleChange}
      />

      <button className="btn btn-success" onClick={submit}>
        Créer compte
      </button>

    </div>
  );
}