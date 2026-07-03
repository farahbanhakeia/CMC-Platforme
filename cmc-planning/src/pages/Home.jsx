import { useNavigate } from "react-router-dom";

export default function Home() {
  const navigate = useNavigate();

  return (
    <div className="container py-5">

      {/* ================= HERO INSTITUTIONNEL ================= */}
      <div className="text-center mb-5">

        <h6 className="text-uppercase text-primary fw-bold">
          CMC - Cité des Métiers & des Compétences
        </h6>

        <h1 className="fw-bold mt-2">
          Plateforme de Gestion Pédagogique Intelligente
        </h1>

        <p className="text-muted mt-3 mx-auto" style={{ maxWidth: "800px" }}>
          Le CMC met à disposition une solution digitale avancée permettant de
          centraliser, organiser et optimiser la gestion pédagogique.
          Cette application permet la gestion des groupes, filières, modules,
          formateurs, salles et affectations dans un seul système intelligent,
          rapide et sécurisé.
        </p>

        {/* BTN PRINCIPAL */}
        <div className="mt-4 d-flex justify-content-center gap-3 flex-wrap">
          {/* BTN LOGIN */}
          <button
            className="btn btn-outline-dark px-4 py-2 shadow-sm"
            onClick={() => navigate("/login")}
          >
            Se connecter
          </button>

        </div>
      </div>

      {/* ================= SERVICES ================= */}
      <div className="row text-center g-4">

        <div className="col-md-3">
          <div className="p-3 border rounded shadow-sm h-100 hover-card">
            <h5>📚 Groupes</h5>
            <p>Création et gestion avancée des groupes étudiants par filière.</p>
          </div>
        </div>

        <div className="col-md-3">
          <div className="p-3 border rounded shadow-sm h-100 hover-card">
            <h5>🎓 Filières</h5>
            <p>Organisation des parcours de formation avec leurs abréviations.</p>
          </div>
        </div>

        <div className="col-md-3">
          <div className="p-3 border rounded shadow-sm h-100 hover-card">
            <h5>📦 Modules</h5>
            <p>Gestion des modules pédagogiques et contenus associés.</p>
          </div>
        </div>

        <div className="col-md-3">
          <div className="p-3 border rounded shadow-sm h-100 hover-card">
            <h5>👨‍🏫 Formateurs</h5>
            <p>Affectation intelligente des formateurs aux modules et groupes.</p>
          </div>
        </div>

      </div>

      {/* ================= ROLE APPLICATION ================= */}
      <div className="mt-5 p-4 bg-light rounded shadow-sm">

        <h4 className="text-center fw-bold mb-3">
          🎯 Rôle de la plateforme
        </h4>

        <p className="text-center text-muted mx-auto" style={{ maxWidth: "900px" }}>
          Cette application a été conçue pour digitaliser et automatiser la gestion pédagogique au sein du CMC.
          Elle permet de réduire les erreurs manuelles, améliorer la coordination entre les départements,
          optimiser l’utilisation des ressources (formateurs, salles, modules) et offrir une vision claire
          et centralisée de toute l’organisation académique.
        </p>

      </div>

      {/* ================= AVANTAGES ================= */}
      <div className="mt-5 p-4 text-center">

        <h4 className="fw-bold mb-4">
          Pourquoi utiliser cette plateforme ?
        </h4>

        <div className="row g-3">

          <div className="col-md-3">
            <div className="p-3 border rounded shadow-sm hover-card">
              ⚡ Gain de temps
            </div>
          </div>

          <div className="col-md-3">
            <div className="p-3 border rounded shadow-sm hover-card">
              📊 Centralisation des données
            </div>
          </div>

          <div className="col-md-3">
            <div className="p-3 border rounded shadow-sm hover-card">
              🔍 Recherche intelligente
            </div>
          </div>

          <div className="col-md-3">
            <div className="p-3 border rounded shadow-sm hover-card">
              💡 Interface moderne
            </div>
          </div>

        </div>

      </div>

      {/* STYLE CSS INLINE BONUS */}
      <style>{`
        .hover-card {
          transition: all 0.3s ease;
          cursor: pointer;
        }

        .hover-card:hover {
          transform: translateY(-8px);
          box-shadow: 0 15px 30px rgba(0,0,0,0.15);
          background: #f8f9ff;
        }
      `}</style>

    </div>
  );
}