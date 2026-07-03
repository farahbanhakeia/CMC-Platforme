import { useNavigate } from "react-router-dom";

export default function ErrorPage() {
  const navigate = useNavigate();

  return (
    <div className="d-flex justify-content-center align-items-center vh-100 bg-light">

      <div className="text-center p-4">

        <h1 className="display-1 fw-bold text-danger">404</h1>

        <h3 className="mb-3">Page introuvable</h3>

        <p className="text-muted mb-4">
          La page que vous cherchez n'existe pas ou a été déplacée.
        </p>

        <button
          className="btn btn-primary px-4"
          onClick={() => navigate("/")}
        >
          Retour à l’accueil
        </button>

      </div>

    </div>
  );
}