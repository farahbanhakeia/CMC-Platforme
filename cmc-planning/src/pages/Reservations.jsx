import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import api from "../api/axios";

import ReservationsCalendar from "./Reservations/components/ReservationsCalendar";

import ReservationModal, {
  EMPTY_FORM,
} from "./Reservations/components/ReservationModal";

import ReservationFilters from "./Reservations/components/ReservationFilters";

import "./Reservations/reservations.css";

const DEFAULT_FILTERS = {
  groupe: "",
  formateur: "",
  salle: "",
};

function currentWeekRange() {
  const today = new Date();
  const mondayOffset = (today.getDay() + 6) % 7;
  const start = new Date(today);
  start.setDate(today.getDate() - mondayOffset);
  const end = new Date(start);
  end.setDate(start.getDate() + 7); // borne de fin exclusive de FullCalendar
  return { start: formatDate(start), end: formatDate(end) };
}

function formatTime(date) {
  return date.toTimeString().slice(0, 5);
}

function formatDate(date) {
  return date.toISOString().slice(0, 10);
}

const FIXED_SLOTS = new Set(["08:30-11:00", "11:00-13:30", "13:30-16:00", "16:00-18:30"]);

export default function Reservations() {
  const calendarRef = useRef(null);

  const [events, setEvents] = useState([]);
  const [formateurs, setFormateurs] = useState([]);
  const [modules, setModules] = useState([]);
  const [groupes, setGroupes] = useState([]);
  const [salles, setSalles] = useState([]);
  const [availableRooms, setAvailableRooms] = useState(null);
  const [roomsLoading, setRoomsLoading] = useState(false);

  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [calendarView, setCalendarView] = useState("week");
  const [viewMode, setViewMode] = useState("week");
  const [dateRange, setDateRange] = useState(currentWeekRange);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("create");
  const [modalError, setModalError] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);

  const loadReferenceData = useCallback(async () => {
    const [f, m, g, s] = await Promise.all([
      api.get("/formateurs"),
      api.get("/modules"),
      api.get("/groupes"),
      api.get("/salles"),
    ]);
    setFormateurs(f.data);
    setModules(m.data);
    setGroupes(g.data);
    setSalles(s.data);
  }, []);

  const loadCalendar = useCallback(async (start, end) => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams();
      if (start) params.set("start", start);
      if (end) params.set("end", end);
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.set(key, value);
      });

      const res = await api.get(`/reservations/calendar?${params.toString()}`);
      setEvents(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Impossible de charger le calendrier.");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadReferenceData().catch(console.error);
  }, [loadReferenceData]);

  useEffect(() => {
    if (dateRange.start && dateRange.end) {
      loadCalendar(dateRange.start, dateRange.end);
    }
  }, [dateRange, loadCalendar]);

  useEffect(() => {
    if (!modalOpen || !form.date || !form.heure_debut || !form.heure_fin) {
      setAvailableRooms(null);
      return;
    }

    let cancelled = false;
    setRoomsLoading(true);
    api.get("/reservations/available-rooms", {
      params: {
        date: form.date,
        heure_debut: form.heure_debut,
        heure_fin: form.heure_fin,
        excludeId: editingId || undefined,
      },
    })
      .then((response) => {
        if (!cancelled) setAvailableRooms(Array.isArray(response.data) ? response.data : []);
      })
      .catch(() => {
        if (!cancelled) setAvailableRooms(null);
      })
      .finally(() => {
        if (!cancelled) setRoomsLoading(false);
      });

    return () => { cancelled = true; };
  }, [modalOpen, form.date, form.heure_debut, form.heure_fin, editingId]);

  const handleDatesSet = (info) => {
    const nextRange = {
      start: formatDate(info.start),
      end: formatDate(info.end),
    };
    setDateRange((currentRange) => {
      if (currentRange.start === nextRange.start && currentRange.end === nextRange.end) {
        return currentRange;
      }
      return nextRange;
    });
  };

  const openCreateModal = (prefill = {}) => {
    setModalMode("create");
    setEditingId(null);
    setModalError("");
    setForm({ ...EMPTY_FORM, ...prefill });
    setModalOpen(true);
  };

  const openEditModal = (reservation) => {
    setModalMode(reservation.statut === "PROVISOIRE" ? "edit" : "view");
    setEditingId(reservation._id);
    setModalError("");
    setForm({
      _id: reservation._id,
      formateur: reservation.formateur?._id || "",
      groupe: reservation.groupe?._id || "",
      module: reservation.module?._id || "",
      salle: reservation.salle?._id || "",
      date: reservation.date,
      heure_debut: reservation.heure_debut,
      heure_fin: reservation.heure_fin,
      statut: reservation.statut || "PROVISOIRE",
      notes: reservation.notes || "",
    });
    setModalOpen(true);
  };

  const handleDateClick = (info) => {
    const clickedDate = info.date;
    const start = formatTime(clickedDate);
    openCreateModal({
      date: formatDate(clickedDate),
      ...(FIXED_SLOTS.has(`${start}-${formatTime(new Date(clickedDate.getTime() + 150 * 60 * 1000))}`)
        ? { heure_debut: start, heure_fin: formatTime(new Date(clickedDate.getTime() + 150 * 60 * 1000)) }
        : {}),
    });
  };

  const handleEventClick = (info) => {
    const props = info.event.extendedProps;
    if (props.eventType === "reservation") {
      openEditModal({
        _id: info.event.id,
        formateur: props.formateur,
        groupe: props.groupe,
        module: props.module,
        salle: props.salle,
        date: info.event.start.toISOString().slice(0, 10),
        heure_debut: formatTime(info.event.start),
        heure_fin: formatTime(info.event.end),
        notes: props.notes,
      });
    } else {
      setNotice(`Séance officielle : ${info.event.title} (${props.statut || "PLANIFIEE"})`);
      window.setTimeout(() => setNotice(""), 4000);
    }
  };

  const handleEventMove = async (info) => {
    const props = info.event.extendedProps;
    if (props.eventType !== "reservation" || props.statut !== "PROVISOIRE") {
      info.revert();
      return;
    }

    try {
      setSaving(true);
      await api.put(`/reservations/${info.event.id}`, {
        formateur: props.formateur?._id || props.formateur,
        groupe: props.groupe?._id || props.groupe,
        module: props.module?._id || props.module,
        salle: props.salle?._id || props.salle,
        date: formatDate(info.event.start),
        heure_debut: formatTime(info.event.start),
        heure_fin: formatTime(info.event.end),
        notes: props.notes,
      });
      setNotice("Réservation déplacée avec succès.");
      await loadCalendar(dateRange.start, dateRange.end);
    } catch (err) {
      setError(err.response?.data?.message || "Conflit détecté lors du déplacement.");
      info.revert();
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async () => {
    try {
      setSaving(true);
      setModalError("");

      const payload = {
        formateur: form.formateur,
        groupe: form.groupe,
        module: form.module,
        salle: form.salle,
        date: form.date,
        heure_debut: form.heure_debut,
        heure_fin: form.heure_fin,
        notes: form.notes,
      };

      if (editingId) {
        await api.put(`/reservations/${editingId}`, payload);
        setNotice("Réservation mise à jour.");
      } else {
        const response = await api.post("/reservations", payload);
        setNotice(response.data?.message || "Réservation créée et rattachée au planning.");
      }

      setModalOpen(false);
      setForm(EMPTY_FORM);
      setEditingId(null);
      await loadCalendar(dateRange.start, dateRange.end);
    } catch (err) {
      setModalError(err.response?.data?.message || "Erreur lors de l'enregistrement.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editingId || !window.confirm("Supprimer cette réservation ?")) return;

    try {
      setSaving(true);
      await api.delete(`/reservations/${editingId}`);
      setNotice("Réservation supprimée.");
      setModalOpen(false);
      setForm(EMPTY_FORM);
      setEditingId(null);
      await loadCalendar(dateRange.start, dateRange.end);
    } catch (err) {
      setModalError(err.response?.data?.message || "Impossible de supprimer.");
    } finally {
      setSaving(false);
    }
  };

  const handleIntegrate = async () => {
    if (!editingId) return;

    try {
      setSaving(true);
      setModalError("");
      const response = await api.post(`/reservations/${editingId}/integrate`);
      setNotice(response.data?.message || "Réservation validée et ajoutée au planning.");
      setModalOpen(false);
      setForm(EMPTY_FORM);
      setEditingId(null);
      await loadCalendar(dateRange.start, dateRange.end);
    } catch (err) {
      setModalError(err.response?.data?.message || "Impossible d'intégrer la réservation au planning.");
    } finally {
      setSaving(false);
    }
  };

  const handleViewChange = (view) => {
    setViewMode(view);
    if (view === "day") {
      setCalendarView("day");
      calendarRef.current?.getApi()?.changeView("timeGridDay");
    } else {
      setCalendarView("week");
      calendarRef.current?.getApi()?.changeView("timeGridWeek");
    }
  };

  const handleContextFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const contextFilterOptions = useMemo(() => {
    if (viewMode === "groupe") {
      return { field: "groupe", label: "Filtrer par groupe", options: groupes.map((g) => ({ id: g._id, label: g.nom_groupe })) };
    }
    if (viewMode === "formateur") {
      return { field: "formateur", label: "Filtrer par formateur", options: formateurs.map((f) => ({ id: f._id, label: `${f.prenom_formateur} ${f.nom_formateur}` })) };
    }
    if (viewMode === "salle") {
      return { field: "salle", label: "Filtrer par salle", options: salles.map((s) => ({ id: s._id, label: s.nom })) };
    }
    return null;
  }, [viewMode, groupes, formateurs, salles]);

  return (
    <div className="reservations-page">
      <header className="reservations-header">
        <div className="reservations-header-text">
          <p className="reservation-eyebrow">Planning</p>
          <h1>Gestion des réservations</h1>
          <p className="reservations-subtitle">
            Visualisez le planning, créez des réservations et gérez les conflits en temps réel.
          </p>
        </div>
        <div className="reservations-header-actions">
          <button
            type="button"
            className="reservation-btn-secondary"
            onClick={() => calendarRef.current?.goToToday()}
          >
            Cette semaine
          </button>
          <button type="button" className="reservation-btn-primary" onClick={() => openCreateModal()}>
            + Nouvelle réservation
          </button>
        </div>
      </header>

      {notice && (
        <div className="reservation-toast is-success" role="status">
          {notice}
          <button type="button" onClick={() => setNotice("")} aria-label="Fermer">×</button>
        </div>
      )}
      {error && (
        <div className="reservation-toast is-error" role="alert">
          {error}
          <button type="button" onClick={() => setError("")} aria-label="Fermer">×</button>
        </div>
      )}

      <section className="reservations-toolbar">
        <div className="reservations-view-tabs" role="tablist" aria-label="Modes d'affichage">
          {[
            { id: "day", label: "Vue Jour" },
            { id: "week", label: "Vue Semaine" },
            { id: "groupe", label: "Vue Groupe" },
            { id: "formateur", label: "Vue Formateur" },
            { id: "salle", label: "Vue Salle" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={viewMode === tab.id}
              className={`reservations-view-tab ${viewMode === tab.id ? "is-active" : ""}`}
              onClick={() => handleViewChange(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="reservations-stats">
          {contextFilterOptions && (
            <label className="reservations-context-filter">
              {contextFilterOptions.label}
              <select
                value={filters[contextFilterOptions.field]}
                onChange={(e) => handleContextFilterChange(contextFilterOptions.field, e.target.value)}
              >
                <option value="">Tous</option>
                {contextFilterOptions.options.map((opt) => (
                  <option key={opt.id} value={opt.id}>{opt.label}</option>
                ))}
              </select>
            </label>
          )}
          <span className="reservations-stat">
            <span className="reservations-stat-dot is-official" /> Séances officielles
          </span>
        </div>
      </section>

      <ReservationFilters
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters(DEFAULT_FILTERS)}
        groupes={groupes}
        formateurs={formateurs}
        salles={salles}
      />

      <section className="reservations-calendar-section">
        <ReservationsCalendar
          ref={calendarRef}
          events={events}
          calendarView={calendarView}
          onDateClick={handleDateClick}
          onEventClick={handleEventClick}
          onEventDrop={handleEventMove}
          onEventResize={handleEventMove}
          onDatesSet={handleDatesSet}
        />
        {loading && (
          <div className="reservations-loading">
            <div className="reservations-spinner" />
            <p>Chargement du calendrier…</p>
          </div>
        )}
      </section>

      <ReservationModal
        open={modalOpen}
        mode={modalMode}
        form={form}
        setForm={setForm}
        formateurs={formateurs}
        groupes={groupes}
        modules={modules}
        salles={availableRooms || salles}
        roomsLoading={roomsLoading}
        saving={saving}
        error={modalError}
        onClose={() => {
          setModalOpen(false);
          setModalError("");
          setForm(EMPTY_FORM);
          setEditingId(null);
        }}
        onSubmit={handleSubmit}
        onDelete={handleDelete}
        onIntegrate={handleIntegrate}
      />
    </div>
  );
}
