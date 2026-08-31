import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDepartement } from "../hooks/useDepartement";
import { getPlanningDashboard } from "../services/planningApi";
import api from "../api/axios";
import "./dashboard.css";
import "./dashboard-admin.css";

const dayLabel = new Intl.DateTimeFormat("fr-FR", {
  weekday: "short",
});

const fullDate = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

const hours = (value) =>
  Number(value || 0).toLocaleString("fr-FR", {
    maximumFractionDigits: 1,
  });

/*
|--------------------------------------------------------------------------
| RESSOURCES DU DASHBOARD
|--------------------------------------------------------------------------
*/
const resources = [
  ["formateurs", "Formateurs", "♟", "/formateurs"],
  ["salles", "Salles", "▣", "/salles"],
  ["groupes", "Groupes", "◫", "/groupes"],
  ["modules", "Modules", "◆", "/modules"],
  ["filieres", "Filières", "⌘", "/filieres"],
];

function Skeleton({ className = "" }) {
  return (
    <span
      className={`dashboard-skeleton ${className}`}
      aria-hidden="true"
    />
  );
}

export default function Dashboard() {
  const { departement, changeDepartement } = useDepartement();
  const navigate = useNavigate();

  const [user] = useState(() =>
    JSON.parse(localStorage.getItem("user") || "{}")
  );

  const [departements, setDepartements] = useState([]);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  /*
  |--------------------------------------------------------------------------
  | CHARGEMENT DASHBOARD
  |--------------------------------------------------------------------------
  */
  const loadDashboard = useCallback(async () => {
    if (!departement) {
      setData(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const dashboardData = await getPlanningDashboard();

      setData(dashboardData);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Impossible de charger les données du tableau de bord."
      );
    } finally {
      setLoading(false);
    }
  }, [departement]);

  /*
  |--------------------------------------------------------------------------
  | CHARGEMENT INITIAL
  |--------------------------------------------------------------------------
  */
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadDashboard();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadDashboard]);

  /*
  |--------------------------------------------------------------------------
  | DEPARTEMENTS POUR ADMIN
  |--------------------------------------------------------------------------
  */
  useEffect(() => {
    if (user.role !== "admin") {
      return undefined;
    }

    const timer = window.setTimeout(() => {
      api
        .get("/departements")
        .then((response) => {
          setDepartements(response.data || []);
        })
        .catch(() => {});
    }, 0);

    return () => window.clearTimeout(timer);
  }, [user.role]);

  /*
  |--------------------------------------------------------------------------
  | ACTIVITE MAXIMALE
  |--------------------------------------------------------------------------
  */
  const maxActivity = useMemo(() => {
    return Math.max(
      1,
      ...(data?.activiteHebdomadaire || []).map(
        (item) => Number(item.hours) || 0
      )
    );
  }, [data]);

  /*
  |--------------------------------------------------------------------------
  | AUCUN DEPARTEMENT
  |--------------------------------------------------------------------------
  */
  if (!loading && !departement) {
    return (
      <section className="dashboard-empty dashboard-department-empty">
        <span className="dashboard-empty-icon">◈</span>

        <h1>Sélectionnez un département</h1>

        <p>
          {user.role === "admin"
            ? "Choisissez le département dont vous souhaitez consulter le pilotage académique."
            : "Votre compte ne possède pas de département associé. Contactez un administrateur."}
        </p>

        {user.role === "admin" && (
          <select
            className="dashboard-department-select"
            value=""
            onChange={(event) =>
              changeDepartement(event.target.value)
            }
          >
            <option value="" disabled>
              Choisir un département
            </option>

            {departements.map((item) => (
              <option key={item._id} value={item._id}>
                {item.nom}
              </option>
            ))}
          </select>
        )}
      </section>
    );
  }

  const counts = data?.ressources || {};
  const operational = data?.operationnel || {};
  const groupProgress = data?.groupes || [];
  const todaySessions = data?.seancesAujourdHui || [];
  const alerts = data?.alertes || [];

  return (
    <div className="academic-dashboard">

      {/* ================================================================
          HEADER
      ================================================================= */}
      <header className="dashboard-header">
        <div className="dashboard-header-main">
          <p className="dashboard-eyebrow">
            Pilotage académique
          </p>

          <h1>
            Dashboard
            <span className="dashboard-title-dot" />
          </h1>

          <p className="dashboard-subtitle">
            Vue générale et suivi opérationnel du département{" "}
            <strong>
              {loading
                ? "…"
                : data?.departement?.nom || "sélectionné"}
            </strong>
          </p>
        </div>

        <div className="dashboard-header-actions">
          <span className="dashboard-current-date">
            {fullDate.format(new Date())}
          </span>

          {user.role === "admin" && (
            <select
              className="dashboard-department-select"
              value={departement || ""}
              onChange={(event) =>
                changeDepartement(event.target.value)
              }
              aria-label="Département affiché"
            >
              <option value="">
                Choisir un département
              </option>

              {departements.map((item) => (
                <option key={item._id} value={item._id}>
                  {item.nom}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            className={`dashboard-refresh ${
              loading ? "is-loading" : ""
            }`}
            onClick={loadDashboard}
            disabled={loading}
          >
            <span className="dashboard-refresh-icon">↻</span>
            <span>Actualiser</span>
          </button>
        </div>
      </header>

      {/* ================================================================
          ERREUR
      ================================================================= */}
      {error && (
        <div className="dashboard-error" role="alert">
          <span>{error}</span>

          <button
            type="button"
            onClick={loadDashboard}
          >
            Réessayer
          </button>
        </div>
      )}

      {/* ================================================================
          RESSOURCES
      ================================================================= */}
      <section
        className="dashboard-card-grid"
        aria-label="Indicateurs académiques"
      >
        {resources.map(
          ([key, label, icon, route], index) => (
            <button
              type="button"
              className={`dashboard-stat-card dashboard-stat-card-${key}`}
              key={key}
              style={{
                "--card-delay": `${index * 70}ms`,
              }}
              onClick={() => navigate(route)}
            >
              <span className="dashboard-stat-glow" />

              <span className="dashboard-stat-icon">
                {icon}
              </span>

              <span className="dashboard-stat-label">
                {label}
              </span>

              <strong className="dashboard-stat-value">
                {loading ? (
                  <Skeleton />
                ) : (
                  counts[key] ?? 0
                )}
              </strong>

              <small>
                Ressources du département
              </small>

              <span className="dashboard-stat-arrow">
                →
              </span>
            </button>
          )
        )}
      </section>

      {/* ================================================================
          INDICATEURS OPERATIONNELS
      ================================================================= */}
      <section
        className="dashboard-operational"
        aria-label="Indicateurs opérationnels"
      >
        <Metric
          label="Plannings actifs"
          value={operational.planningsActifs}
          detail="Suivi en cours"
          loading={loading}
          icon="◈"
          onClick={() => navigate("/planning")}
        />

        <Metric
          label="Séances cette semaine"
          value={operational.seancesSemaine}
          detail="Du lundi au dimanche"
          loading={loading}
          icon="◷"
          onClick={() => navigate("/planning")}
        />

        <Metric
          label="Réservations provisoires"
          value={operational.reservationsProvisoires}
          detail="À traiter"
          loading={loading}
          icon="◌"
          onClick={() => navigate("/reservations")}
        />
      </section>

      {/* ================================================================
          CONTENU PRINCIPAL
      ================================================================= */}
      <div className="dashboard-content-grid">

        {/* --------------------------------------------------------------
            AVANCEMENT DES GROUPES
        --------------------------------------------------------------- */}
        <section className="dashboard-panel dashboard-progress-panel">
          <PanelTitle
            eyebrow="Suivi pédagogique"
            title="Avancement des groupes"
            action="Voir le planning →"
            onClick={() => navigate("/planning")}
          />

          {loading ? (
            <LoadingLines />
          ) : groupProgress.length ? (
            <div className="dashboard-progress-list">
              {groupProgress.map((item) => {
                const progression = Math.min(
                  100,
                  Math.max(0, Number(item.progression) || 0)
                );

                const status =
                  item.statut === "Terminé"
                    ? "Terminé"
                    : progression === 0
                    ? "Non démarré"
                    : progression >= 80
                    ? "Proche de la fin"
                    : "En cours";

                return (
                  <button
                    type="button"
                    className="dashboard-progress-item"
                    key={
                      item.groupe?._id ||
                      item.groupeId
                    }
                    onClick={() =>
                      navigate("/planning")
                    }
                  >
                    <div className="dashboard-progress-header">
                      <strong>
                        {item.groupe?.nom_groupe ||
                          "Groupe"}
                      </strong>

                      <span
                        className={`dashboard-status ${status
                          .toLowerCase()
                          .replaceAll(" ", "-")}`}
                      >
                        {status}
                      </span>
                    </div>

                    <b>{progression} %</b>

                    <div className="dashboard-progress-track">
                      <span
                        style={{
                          width: `${progression}%`,
                        }}
                      />
                    </div>

                    <small>
                      {hours(item.heuresRealisees)} h
                      réalisées ·{" "}
                      {hours(item.heuresRestantes)} h
                      restantes
                    </small>
                  </button>
                );
              })}
            </div>
          ) : (
            <Empty
              title="Aucun avancement disponible"
              text="Le suivi apparaîtra après l’activation d’un planning."
              action="Générer un planning"
              onAction={() => navigate("/planning")}
            />
          )}
        </section>

        {/* --------------------------------------------------------------
            SEANCES DU JOUR
        --------------------------------------------------------------- */}
        <section className="dashboard-panel dashboard-today-panel">
          <PanelTitle
            eyebrow="Programme du jour"
            title="Séances d’aujourd’hui"
            action="Planning →"
            onClick={() => navigate("/planning")}
          />

          {loading ? (
            <LoadingLines />
          ) : todaySessions.length ? (
            <div className="dashboard-session-list">
              {todaySessions.map((session) => (
                <button
                  type="button"
                  key={session._id}
                  onClick={() =>
                    navigate("/planning")
                  }
                  className="dashboard-session"
                >
                  <time>
                    {session.heureDebut ||
                      session.start}{" "}
                    —{" "}
                    {session.heureFin ||
                      session.end}
                  </time>

                  <div>
                    <strong>
                      {session.module?.nom ||
                        "Module"}
                    </strong>

                    <span>
                      {session.groupe?.nom_groupe ||
                        "Groupe"}{" "}
                      ·{" "}
                      {session.salle?.nom ||
                        "Salle"}
                    </span>

                    <small>
                      {[
                        session.formateur
                          ?.prenom_formateur,
                        session.formateur
                          ?.nom_formateur,
                      ]
                        .filter(Boolean)
                        .join(" ") ||
                        "Formateur non renseigné"}
                    </small>
                  </div>

                  <em>{session.etat}</em>
                </button>
              ))}
            </div>
          ) : (
            <Empty
              title="Aucune séance aujourd’hui"
              text="Aucune séance n’est programmée pour cette journée."
              action="Voir le planning"
              onAction={() => navigate("/planning")}
            />
          )}
        </section>

        {/* --------------------------------------------------------------
            ACTIVITE HEBDOMADAIRE
        --------------------------------------------------------------- */}
        <section className="dashboard-panel dashboard-week-panel">
          <PanelTitle
            eyebrow="Charge planifiée"
            title="Activité hebdomadaire"
          />

          <div className="dashboard-bar-chart">
            {loading ? (
              <LoadingLines />
            ) : (
              (data?.activiteHebdomadaire || []).map(
                (item, index) => {
                  const itemHours =
                    Number(item.hours) || 0;

                  const percentage = Math.max(
                    itemHours ? 8 : 0,
                    (itemHours / maxActivity) * 100
                  );

                  return (
                    <div
                      className="dashboard-bar-column"
                      key={item.date}
                      style={{
                        "--bar-delay": `${index * 90}ms`,
                      }}
                      title={`${item.sessions} séance(s), ${hours(
                        item.hours
                      )} h`}
                    >
                      <span>
                        {hours(item.hours)} h
                      </span>

                      <div>
                        <i
                          style={{
                            height: `${percentage}%`,
                          }}
                        />
                      </div>

                      <strong>
                        {dayLabel.format(
                          new Date(
                            `${item.date}T12:00:00`
                          )
                        )}
                      </strong>

                      <small>
                        {item.sessions} séance
                        {item.sessions > 1
                          ? "s"
                          : ""}
                      </small>
                    </div>
                  );
                }
              )
            )}
          </div>
        </section>

        {/* --------------------------------------------------------------
            ALERTES
        --------------------------------------------------------------- */}
        <section className="dashboard-panel dashboard-alert-panel">
          <PanelTitle
            eyebrow="À surveiller"
            title="Alertes et anomalies"
            action="Ouvrir →"
            onClick={() =>
              navigate("/reservations")
            }
          />

          {loading ? (
            <LoadingLines />
          ) : alerts.length ? (
            <div className="dashboard-alert-list">
              {alerts.map((alert, index) => (
                <button
                  type="button"
                  className={`dashboard-alert ${alert.level}`}
                  key={`${alert.title}-${index}`}
                  onClick={() =>
                    navigate(
                      alert.route || "/planning"
                    )
                  }
                >
                  <span>
                    {alert.level === "critique"
                      ? "!"
                      : alert.level === "attention"
                      ? "•"
                      : "i"}
                  </span>

                  <div>
                    <strong>
                      {alert.title}
                    </strong>

                    <p>
                      {alert.description}
                    </p>
                  </div>

                  <b>→</b>
                </button>
              ))}
            </div>
          ) : (
            <Empty
              title="Tout est en ordre"
              text="Aucune anomalie détectée dans ce département."
            />
          )}
        </section>
      </div>

      {/* ================================================================
          ACTIONS RAPIDES
      ================================================================= */}
      <section className="dashboard-quick-actions">
        <div>
          <p>Accès direct</p>
          <h2>Actions rapides</h2>
        </div>

        <div>
          <button
            type="button"
            onClick={() => navigate("/planning")}
          >
            ⚙ Générer un planning
          </button>

          <button
            type="button"
            onClick={() =>
              navigate("/reservations")
            }
          >
            ＋ Créer une réservation
          </button>

          <button
            type="button"
            onClick={() =>
              navigate("/seances")
            }
          >
            ◷ Gérer les séances
          </button>

          <button
            type="button"
            onClick={() =>
              navigate("/disponibilites")
            }
          >
            ◫ Disponibilités
          </button>
        </div>
      </section>
    </div>
  );
}

/*
|--------------------------------------------------------------------------
| METRIC
|--------------------------------------------------------------------------
*/
function Metric({
  label,
  value,
  detail,
  loading,
  onClick,
  icon,
}) {
  return (
    <button
      type="button"
      className="dashboard-metric-card"
      onClick={onClick}
    >
      <span className="dashboard-metric-icon">
        {icon}
      </span>

      <span>{label}</span>

      <strong>
        {loading ? (
          <Skeleton />
        ) : (
          value ?? 0
        )}
      </strong>

      <small>{detail}</small>

      <i className="dashboard-metric-arrow">
        →
      </i>
    </button>
  );
}

/*
|--------------------------------------------------------------------------
| PANEL TITLE
|--------------------------------------------------------------------------
*/
function PanelTitle({
  eyebrow,
  title,
  action,
  onClick,
}) {
  return (
    <div className="dashboard-panel-heading">
      <div>
        <p>{eyebrow}</p>
        <h2>{title}</h2>
      </div>

      {action && (
        <button
          type="button"
          onClick={onClick}
        >
          {action}
        </button>
      )}
    </div>
  );
}

/*
|--------------------------------------------------------------------------
| LOADING
|--------------------------------------------------------------------------
*/
function LoadingLines() {
  return (
    <div className="dashboard-loading-lines">
      <Skeleton />
      <Skeleton />
      <Skeleton />
    </div>
  );
}

/*
|--------------------------------------------------------------------------
| EMPTY
|--------------------------------------------------------------------------
*/
function Empty({
  title,
  text,
  action,
  onAction,
}) {
  return (
    <div className="dashboard-empty">
      <span className="dashboard-empty-icon">
        ✓
      </span>

      <strong>{title}</strong>

      <p>{text}</p>

      {action && (
        <button
          type="button"
          onClick={onAction}
        >
          {action}
        </button>
      )}
    </div>
  );
}