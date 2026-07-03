import { useEffect, useState } from "react";
import api from "../api/axios";
import { useNavigate } from "react-router-dom";
import { useDepartement } from "../context/DepartementContext";

export default function SelectDepartement() {
  const [deps, setDeps] = useState([]);

  const { changeDepartement } = useDepartement();
  const navigate = useNavigate();

  // ===================== LOAD DEPARTEMENTS
  const loadDeps = () => {
    api.get("/departements")
      .then(res => setDeps(res.data))
      .catch(err => console.log(err));
  };

  useEffect(() => {
    loadDeps();
  }, []);

  // ===================== SELECT DEPARTEMENT
  const choose = (dep) => {
    // 🔥 sauvegarde département global
    changeDepartement(dep._id);
    localStorage.setItem("departementId", dep._id);

    // 🔥 récupérer user (login déjà fait)
    const user = JSON.parse(localStorage.getItem("user"));

    // 👑 ADMIN → direct dashboard
    if (user?.role === "admin") {
      navigate("/dashboard");
      return;
    }

    // 👤 USER → dashboard aussi
    navigate("/dashboard");
  };

  // ===================== DELETE (admin only logique backend)
  const remove = (id) => {
    if (!window.confirm("Supprimer ce département ?")) return;

    api.delete(`/departements/${id}`)
      .then(() => loadDeps())
      .catch(err => console.log(err));
  };

  return (
    <div className="container mt-5">

      {/* HEADER */}
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2>Départements</h2>

        <button
          className="btn btn-success"
          onClick={() => navigate("/register")}
        >
          + Nouveau département
        </button>
      </div>

      {/* LIST */}
      {deps.map((dep) => (
        <div
          key={dep._id}
          className="d-flex justify-content-between align-items-center border p-2 mb-2"
        >
          <span>{dep.nom}</span>

          <div className="d-flex gap-2">
            <button
              className="btn btn-primary btn-sm"
              onClick={() => choose(dep)}
            >
              Choisir
            </button>

            <button
              className="btn btn-danger btn-sm"
              onClick={() => remove(dep._id)}
            >
              Supprimer
            </button>
          </div>
        </div>
      ))}

    </div>
  );
}