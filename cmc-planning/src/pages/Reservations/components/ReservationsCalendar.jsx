import { forwardRef, useImperativeHandle, useRef } from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";

import { getGroupColor } from "../../../utils/colors";
const CALENDAR_VIEWS = {
  day: "timeGridDay",
  week: "timeGridWeek",
};

const FIXED_SLOT_KEYS = new Set(["08:30-11:00", "11:00-13:30", "13:30-16:00", "16:00-18:30"]);

function formatTime(date) {
  return date.toTimeString().slice(0, 5);
}

function formatEventContent(eventInfo) {
  const props = eventInfo.event.extendedProps;
  const isProvisional = props.eventType === "reservation" && props.statut === "PROVISOIRE";

  return (
    <div className="reservation-event-content">
      <strong>{eventInfo.timeText}</strong>
      <span>{eventInfo.event.title}</span>
      {props.salle?.nom && <small>{props.salle.nom}</small>}
    </div>
  );
}

const ReservationsCalendar = forwardRef(function ReservationsCalendar(
  {
    events = [],
    calendarView = "week",
    onDateClick,
    onEventClick,
    onEventDrop,
    onEventResize,
    onDatesSet,
  },
  ref
) {
  const calendarRef = useRef(null);

  useImperativeHandle(ref, () => ({
    getApi: () => calendarRef.current?.getApi(),
    goToToday: () => calendarRef.current?.getApi()?.today(),
    goToDate: (date) => calendarRef.current?.getApi()?.gotoDate(date),
  }));

  const groupColors = {};
  let colorIndex = 0;

  events.forEach((event) => {
    const groupId = event.extendedProps?.groupe?._id || event.extendedProps?.groupe;
    if (groupId && !groupColors[groupId]) {
      groupColors[groupId] = getGroupColor(colorIndex);
      colorIndex += 1;
    }
  });

  const formattedEvents = events.map((event) => {
    const props = event.extendedProps || {};
    const groupId = props.groupe?._id || props.groupe;
    const groupColor = groupColors[groupId] || "#64748b";
    const isProvisional = props.eventType === "reservation" && props.statut === "PROVISOIRE";
    const isOfficial = props.eventType === "seance";

    let backgroundColor = groupColor;
    let borderColor = groupColor;
    let classNames = [];

    if (isProvisional) {
      backgroundColor = "#fff7ed";
      borderColor = "#f97316";
      classNames = ["reservation-event-provisional"];
    } else if (isOfficial) {
      if (props.statut === "REALISEE") {
        backgroundColor = "#237a57";
        borderColor = "#237a57";
      } else if (props.statut === "ANNULEE") {
        backgroundColor = "#94a3b8";
        borderColor = "#94a3b8";
      }
      classNames = [`planning-event-${String(props.statut || "PLANIFIEE").toLowerCase()}`];
    }

    return {
      ...event,
      backgroundColor,
      borderColor,
      textColor: isProvisional ? "#9a3412" : "#ffffff",
      classNames,
      editable: props.editable === true,
      startEditable: props.editable === true,
      durationEditable: false,
    };
  });

  return (
    <div className="reservations-calendar planning-calendar">
      <FullCalendar
        ref={calendarRef}
        plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
        initialView={CALENDAR_VIEWS[calendarView] || CALENDAR_VIEWS.week}
        firstDay={1}
        slotMinTime="08:30:00"
        slotMaxTime="18:30:00"
        slotDuration="00:30:00"
        slotLabelInterval="00:30"
        snapDuration="00:30:00"
        hiddenDays={[0]}
        allDaySlot={false}
        height="auto"
        expandRows
        nowIndicator
        selectable
        selectMirror
        headerToolbar={{
          left: "prev,next today",
          center: "title",
          right: "",
        }}
        buttonText={{
          today: "Cette semaine",
        }}
        locale="fr"
        events={formattedEvents}
        eventContent={formatEventContent}
        dateClick={onDateClick}
        eventClick={onEventClick}
        eventDrop={onEventDrop}
        eventResize={onEventResize}
        eventAllow={(dropInfo, draggedEvent) => (
          draggedEvent.extendedProps.eventType !== "reservation"
          || FIXED_SLOT_KEYS.has(`${formatTime(dropInfo.start)}-${formatTime(dropInfo.end)}`)
        )}
        datesSet={onDatesSet}
        eventDisplay="block"
        eventTimeFormat={{ hour: "2-digit", minute: "2-digit", hour12: false }}
        slotLabelFormat={{ hour: "2-digit", minute: "2-digit", hour12: false }}
      />
    </div>
  );
});

export default ReservationsCalendar;
