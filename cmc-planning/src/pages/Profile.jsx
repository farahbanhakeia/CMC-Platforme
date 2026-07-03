import { useEffect, useState } from "react";
import api from "../api/axios";
import { useNavigate } from "react-router-dom";

export default function Profile() {
  const [user, setUser] = useState(null);

  const [form, setForm] = useState({
    nom: "",
    email: "",
    currentPassword: "",
    newPassword: ""
  });

  const [verified, setVerified] = useState(false);
  const [message, setMessage] = useState("");

  const navigate = useNavigate();

  // ===================== LOAD PROFILE
  useEffect(() => {
    api.get("/users/me").then((res) => {
      setUser(res.data);

      setForm({
        nom: res.data.nom,
        email: res.data.email,
        currentPassword: "",
        newPassword: ""
      });
    });
  }, []);

  // ===================== VERIFY PASSWORD
  const verifyPassword = async () => {
    try {
      await api.post("/users/verify-password", {
        currentPassword: form.currentPassword
      });

      setVerified(true);
      setMessage("✅ Mot de passe validé");
    } catch {
      setVerified(false);
      setMessage("❌ Mot de passe incorrect");
    }
  };

  // ===================== UPDATE PROFILE
  const updateProfile = async () => {
    try {
      await api.put("/users/me", {
        nom: form.nom,
        email: form.email,
        password: form.newPassword || undefined
      });

      alert("Profil mis à jour !");
    } catch (err) {
      console.log(err);
    }
  };

  // ===================== LOGOUT
  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("departementId");

    navigate("/login");
  };

  if (!user) return <p>Chargement...</p>;

  return (
    <div className="container mt-5">

      <div className="d-flex justify-content-between align-items-center">
        <h2>👤 Mon Profil</h2>

        <button className="btn btn-danger btn-sm" onClick={logout}>
          Déconnexion
        </button>
      </div>

      <hr />

      {/* ===================== INFOS USER */}
      <div className="card p-3 mb-3">
        <h5>Informations utilisateur</h5>

        <p><b>ID User :</b> {user._id}</p>
        <p><b>Nom :</b> {user.nom}</p>
        <p><b>Email :</b> {user.email}</p>

        <hr />

        <p><b>Département :</b> {user.departement?.nom || "—"}</p>
        <p><b>ID Département :</b> {user.departement?._id || "—"}</p>

        <p><b>Rôle :</b> {user.role}</p>
      </div>

      {/* ===================== VERIFY PASSWORD */}
      {!verified && (
        <div className="card p-3 mb-3">
          <h5>🔐 Sécurité</h5>

          <input
            type="password"
            className="form-control mb-2"
            placeholder="Mot de passe actuel"
            value={form.currentPassword}
            onChange={(e) =>
              setForm({ ...form, currentPassword: e.target.value })
            }
          />

          <button className="btn btn-warning" onClick={verifyPassword}>
            Vérifier
          </button>

          {message && <p className="mt-2">{message}</p>}
        </div>
      )}

      {/* ===================== UPDATE FORM */}
      {verified && (
        <div className="card p-3">
          <h5>✏️ Modifier profil</h5>

          <input
            className="form-control mb-2"
            value={form.nom}
            onChange={(e) => setForm({ ...form, nom: e.target.value })}
          />

          <input
            className="form-control mb-2"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />

          <input
            type="password"
            className="form-control mb-2"
            placeholder="Nouveau mot de passe (optionnel)"
            onChange={(e) =>
              setForm({ ...form, newPassword: e.target.value })
            }
          />

          <button className="btn btn-success" onClick={updateProfile}>
            Enregistrer
          </button>
        </div>
      )}
    </div>
  );
}