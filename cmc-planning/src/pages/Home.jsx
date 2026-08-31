import { useNavigate } from "react-router-dom";

export default function Home() {
  const navigate = useNavigate();

  return (
    <div className="home-page container py-5">

      {/* ================= HERO INSTITUTIONNEL ================= */}
      <div className="home-hero text-center mb-5">

        <h6 className="home-eyebrow text-uppercase fw-bold">
          CMC - Cité des Métiers & des Compétences
        </h6>

        <h1 className="home-title fw-bold mt-2">
          Plateforme de Gestion{" "}
          <span style={{ color: "var(--color-primary-light)" }}>Pédagogique</span>{" "}
          Intelligente
        </h1>

        <p className="home-lead mt-3 mx-auto">
          Le CMC met à disposition une solution digitale avancée permettant de
          centraliser, organiser et optimiser la gestion pédagogique.
          Cette application permet la gestion des groupes, filières, modules,
          formateurs, salles et affectations dans un seul système intelligent,
          rapide et sécurisé.
        </p>

        {/* BTN PRINCIPAL */}
        <div className="mt-4 d-flex justify-content-center gap-3 flex-wrap">
          <button
            className="btn-home-primary"
            onClick={() => navigate("/login")}
          >
            Se connecter
          </button>
        </div>
      </div>

      {/* ================= SERVICES ================= */}
      <div className="row text-center g-4">

        <div className="col-md-3">
          <div className="home-card h-100">
            <h5>Groupes</h5>
            <p>Création et gestion avancée des groupes étudiants par filière.</p>
          </div>
        </div>

        <div className="col-md-3">
          <div className="home-card h-100">
            <h5>Filières</h5>
            <p>Organisation des parcours de formation avec leurs abréviations.</p>
          </div>
        </div>

        <div className="col-md-3">
          <div className="home-card h-100">
            <h5>Modules</h5>
            <p>Gestion des modules pédagogiques et contenus associés.</p>
          </div>
        </div>

        <div className="col-md-3">
          <div className="home-card h-100">
            <h5>Formateurs</h5>
            <p>Affectation intelligente des formateurs aux modules et groupes.</p>
          </div>
        </div>

      </div>

      {/* ================= ROLE APPLICATION ================= */}
      <div className="home-role mt-5 p-4">

        <h4 className="text-center fw-bold mb-3">
          Rôle de la plateforme
        </h4>

        <p className="text-center mx-auto">
          Cette application a été conçue pour digitaliser et automatiser la gestion pédagogique au sein du CMC.
          Elle permet de réduire les erreurs manuelles, améliorer la coordination entre les départements,
          optimiser l'utilisation des ressources (formateurs, salles, modules) et offrir une vision claire
          et centralisée de toute l'organisation académique.
        </p>

      </div>

      {/* ================= AVANTAGES ================= */}
      <div className="mt-5 p-4 text-center">

        <h4 className="home-section-title text-center fw-bold mb-4">
          Pourquoi utiliser cette plateforme ?
        </h4>

        <div className="row g-3">

          <div className="col-md-3">
            <div className="home-card home-card-compact">
              Gain de temps
            </div>
          </div>

          <div className="col-md-3">
            <div className="home-card home-card-compact">
              Centralisation des données
            </div>
          </div>

          <div className="col-md-3">
            <div className="home-card home-card-compact">
              Recherche intelligente
            </div>
          </div>

          <div className="col-md-3">
            <div className="home-card home-card-compact">
              Interface moderne
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}