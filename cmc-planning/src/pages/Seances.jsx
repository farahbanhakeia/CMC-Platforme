import { useEffect, useState } from "react";
import FullCalendar from "@fullcalendar/react";
import timeGridPlugin from "@fullcalendar/timegrid";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";
import api from "../api/axios";

const dayMap = {
  lundi: "2026-05-11",
  mardi: "2026-05-12",
  mercredi: "2026-05-13",
  jeudi: "2026-05-14",
  vendredi: "2026-05-15",
};

export default function PlanningPage() {
  const [groupes, setGroupes] = useState([]);
  const [groupeId, setGroupeId] = useState("");
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);

  // ================== LOAD GROUPES ==================
  const fetchGroupes = async () => {
    try {
      const res = await api.get("/groupes");
      setGroupes(res.data);
    } catch (err) {
      console.error("Erreur groupes", err);
    }
  };

  // ================== GENERATE PLANNING ==================
  const generatePlanning = async () => {
    if (!groupeId) return alert("Sélectionne un groupe");

    setLoading(true);

    try {
      const res = await api.post("/planning/generate");

      // filtrer par groupe sélectionné
      const filtered = res.data.filter(
        (s) => s.groupe === groupeId || s.groupe?._id === groupeId
      );

      const formatted = filtered.map((s) => ({
        title: `Module ${s.module}`,
        start: `${dayMap[s.day]}T${s.start}`,
        end: `${dayMap[s.day]}T${s.end}`,
        extendedProps: {
          groupe: s.groupe,
          formateur: s.formateur,
          salle: s.salle,
        },
      }));

      setEvents(formatted);
    } catch (err) {
      console.error(err);
      alert("Erreur génération planning");
    } finally {
      setLoading(false);
    }
  };

  // ================== LOAD INITIAL ==================
  useEffect(() => {
    fetchGroupes();
  }, []);

  return (
    <div style={{ padding: 20 }}>
      <h2>📅 Planning Groupe</h2>

      {/* ================== SELECT GROUPE ================== */}
      <div style={{ marginBottom: 15 }}>
        <select
          value={groupeId}
          onChange={(e) => setGroupeId(e.target.value)}
          style={{ padding: 10, minWidth: 250 }}
        >
          <option value="">-- Choisir un groupe --</option>
          {groupes.map((g) => (
            <option key={g._id} value={g._id}>
              {g.nom || g.name || g.code}
            </option>
          ))}
        </select>

        <button
          onClick={generatePlanning}
          disabled={loading}
          style={{
            marginLeft: 10,
            padding: "10px 15px",
            cursor: "pointer",
          }}
        >
          {loading ? "Génération..." : "Générer planning"}
        </button>
      </div>

      {/* ================== CALENDAR ================== */}
      <FullCalendar
        plugins={[timeGridPlugin, dayGridPlugin, interactionPlugin]}
        initialView="timeGridWeek"
        headerToolbar={{
          left: "prev,next today",
          center: "title",
          right: "timeGridWeek,dayGridMonth",
        }}
        slotMinTime="08:00:00"
        slotMaxTime="18:00:00"
        allDaySlot={false}
        events={events}
        height="auto"
      />
    </div>
  );
}