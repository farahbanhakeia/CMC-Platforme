import {
    useCallback,
    useEffect,
    useMemo,
    useState,
} from "react";

import FullCalendar from "@fullcalendar/react";
import timeGridPlugin from "@fullcalendar/timegrid";
import dayGridPlugin from "@fullcalendar/daygrid";
import frLocale from "@fullcalendar/core/locales/fr";

import api from "../api/axios";

/* ==========================================================================
   CONFIGURATION
   ========================================================================== */

const WORK_START = "08:30:00";
const WORK_END = "18:30:00";

const WORK_START_MINUTES = 8 * 60 + 30;
const WORK_END_MINUTES = 18 * 60 + 30;

const MINUTES_PER_WORKING_DAY =
    WORK_END_MINUTES - WORK_START_MINUTES;

const WORKING_DAYS = [1, 2, 3, 4, 5, 6];

const DAYS = {
    dimanche: 0,
    lundi: 1,
    mardi: 2,
    mercredi: 3,
    jeudi: 4,
    vendredi: 5,
    samedi: 6,
};

/* ==========================================================================
   PALETTE SALLES
   ========================================================================== */

const ROOM_PALETTE_SIZE = 120;

const ROOM_COLORS = Array.from(
    { length: ROOM_PALETTE_SIZE },
    (_, index) => {
        const hue = (index * 137.508) % 360;

        return `hsl(${hue.toFixed(1)}, 68%, 43%)`;
    }
);

/* ==========================================================================
   UTILITAIRES
   ========================================================================== */

const normalizeText = (value) => {
    if (value === null || value === undefined) {
        return "";
    }

    return String(value)
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
};

const stringHash = (value) => {
    const text = String(value || "");

    let hash = 0;

    for (let i = 0; i < text.length; i++) {
        hash =
            (hash << 5) -
            hash +
            text.charCodeAt(i);

        hash |= 0;
    }

    return Math.abs(hash);
};

const getRoomColor = (roomId, roomName) => {
    const key = normalizeText(
        roomId || roomName || "salle"
    );

    return ROOM_COLORS[
        stringHash(key) % ROOM_PALETTE_SIZE
    ];
};

const getRoomBorderColor = (
    roomId,
    roomName
) => {
    const key = normalizeText(
        roomId || roomName || "salle"
    );

    const hue =
        (stringHash(key) * 137.508) % 360;

    return `hsl(${hue.toFixed(1)}, 72%, 32%)`;
};

const getReadableTextColor = (
    background
) => {
    const match = String(background || "").match(
        /hsl\(\s*([\d.]+)\s*,\s*([\d.]+)%\s*,\s*([\d.]+)%\s*\)/
    );

    if (!match) {
        return "#ffffff";
    }

    return Number(match[3]) >= 58
        ? "#172033"
        : "#ffffff";
};

const normalizeTime = (time) => {
    if (!time) {
        return "";
    }

    let value = String(time).trim();

    if (value.length >= 5) {
        value = value.slice(0, 5);
    }

    const parts = value.split(":");

    if (parts.length < 2) {
        return "";
    }

    const hours = Number(parts[0]);
    const minutes = Number(parts[1]);

    if (
        Number.isNaN(hours) ||
        Number.isNaN(minutes)
    ) {
        return "";
    }

    return (
        String(hours).padStart(2, "0") +
        ":" +
        String(minutes).padStart(2, "0")
    );
};

const timeToMinutes = (time) => {
    const normalized = normalizeTime(time);

    if (!normalized) {
        return null;
    }

    const [hours, minutes] =
        normalized.split(":").map(Number);

    if (
        Number.isNaN(hours) ||
        Number.isNaN(minutes)
    ) {
        return null;
    }

    return hours * 60 + minutes;
};

const formatLocalDate = (date) => {
    const year = date.getFullYear();

    const month = String(
        date.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        date.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

const makeDateTime = (
    date,
    time
) => {
    const normalized =
        normalizeTime(time);

    if (!normalized) {
        return "";
    }

    return `${formatLocalDate(
        date
    )}T${normalized}:00`;
};

const formatPercent = (value) => {
    return `${Number(value || 0).toFixed(1)}%`;
};

const formatHours = (minutes) => {
    return `${(
        Number(minutes || 0) / 60
    ).toFixed(1)} h`;
};

const formatMinutes = (minutes) => {
    const value = Math.max(
        0,
        Number(minutes || 0)
    );

    const hours = Math.floor(
        value / 60
    );

    const mins = Math.round(
        value % 60
    );

    if (hours === 0) {
        return `${mins} min`;
    }

    if (mins === 0) {
        return `${hours} h`;
    }

    return `${hours} h ${mins} min`;
};

/* ==========================================================================
   SALLES
   ========================================================================== */

const getRoomName = (room) => {
    if (!room) {
        return "Salle";
    }

    if (typeof room === "string") {
        return room;
    }

    return (
        room.nom ||
        room.name ||
        room.label ||
        room.code ||
        room._id ||
        room.id ||
        "Salle"
    );
};

const getRoomId = (room) => {
    if (!room) {
        return "";
    }

    if (typeof room === "string") {
        return room;
    }

    return (
        room._id ||
        room.id ||
        room.nom ||
        room.name ||
        ""
    );
};

const getEventRoom = (item) => {
    return (
        item?.salle ||
        item?.room ||
        item?.salle_nom ||
        item?.salleNom ||
        item?.roomName ||
        item?.room_name ||
        ""
    );
};

const getEventRoomName = (item) => {
    return getRoomName(
        getEventRoom(item)
    );
};

const getEventRoomId = (item) => {
    const room = getEventRoom(item);

    if (
        typeof room === "object" &&
        room !== null
    ) {
        return getRoomId(room);
    }

    return (
        item?.salle_id ||
        item?.salleId ||
        item?.room_id ||
        item?.roomId ||
        item?.id_salle ||
        item?.idSalle ||
        room ||
        ""
    );
};

/* ==========================================================================
   JOURS
   ========================================================================== */

const getDayIndex = (value) => {
    if (
        value === null ||
        value === undefined
    ) {
        return undefined;
    }

    if (
        typeof value === "number" &&
        value >= 0 &&
        value <= 6
    ) {
        return value;
    }

    return DAYS[
        normalizeText(value)
    ];
};

/* ==========================================================================
   PÉRIODE
   ========================================================================== */

const getWorkingDaysInRange = (
    rangeStart,
    rangeEnd
) => {
    if (!rangeStart || !rangeEnd) {
        return 0;
    }

    const cursor = new Date(rangeStart);

    cursor.setHours(0, 0, 0, 0);

    const end = new Date(rangeEnd);

    end.setHours(0, 0, 0, 0);

    let count = 0;

    while (cursor < end) {
        if (
            WORKING_DAYS.includes(
                cursor.getDay()
            )
        ) {
            count++;
        }

        cursor.setDate(
            cursor.getDate() + 1
        );
    }

    return count;
};

const getAvailableMinutesForRange = (
    rangeStart,
    rangeEnd
) => {
    return (
        getWorkingDaysInRange(
            rangeStart,
            rangeEnd
        ) * MINUTES_PER_WORKING_DAY
    );
};

/* ==========================================================================
   DÉDUPLICATION
   ========================================================================== */

const makeEventKey = ({
    date,
    start,
    end,
    roomId,
    roomName,
    title,
    type,
}) => {
    return [
        normalizeText(date),
        normalizeTime(start),
        normalizeTime(end),
        normalizeText(roomId),
        normalizeText(roomName),
        normalizeText(title),
        normalizeText(type),
    ].join("|");
};

/* ==========================================================================
   EXTRACTION DES RÉSERVATIONS PROVISOIRES
   ========================================================================== */

/*
 * Certaines API renvoient :
 *
 * [
 *   {...}
 * ]
 *
 * d'autres :
 *
 * {
 *   reservations: [...]
 * }
 *
 * ou :
 *
 * {
 *   data: [...]
 * }
 *
 * On accepte les différentes structures.
 */

const extractArray = (response) => {
    if (Array.isArray(response)) {
        return response;
    }

    if (!response) {
        return [];
    }

    if (Array.isArray(response.data)) {
        return response.data;
    }

    if (Array.isArray(response.reservations)) {
        return response.reservations;
    }

    if (Array.isArray(response.data?.reservations)) {
        return response.data.reservations;
    }

    if (Array.isArray(response.items)) {
        return response.items;
    }

    if (Array.isArray(response.results)) {
        return response.results;
    }

    return [];
};

/*
 * Détermine si une réservation est provisoire.
 */

const isProvisionalReservation = (
    reservation
) => {
    const status = normalizeText(
        reservation?.statut ||
            reservation?.status ||
            reservation?.etat ||
            reservation?.state ||
            reservation?.type_reservation ||
            ""
    );

    return [
        "provisoire",
        "provisional",
        "pending",
        "en_attente",
        "attente",
        "en attente",
        "temporaire",
        "temporary",
    ].includes(status);
};

/*
 * Les séances générées peuvent être stockées
 * dans plusieurs propriétés selon le backend.
 */

const getGeneratedSessions = (
    reservation
) => {
    const possibleKeys = [
        "seances",
        "séances",
        "sessions",
        "session",
        "creneaux",
        "créneaux",
        "occurrences",
        "generatedSessions",
        "generated_sessions",
        "generatedOccurrences",
        "generated_occurrences",
        "seancesGenerees",
        "séancesGénérées",
        "seances_generées",
        "planning",
        "dates",
    ];

    for (const key of possibleKeys) {
        if (
            Array.isArray(
                reservation?.[key]
            )
        ) {
            return reservation[key];
        }
    }

    /*
     * Parfois les séances sont dans data.
     */

    if (
        reservation?.data &&
        typeof reservation.data ===
            "object"
    ) {
        for (const key of possibleKeys) {
            if (
                Array.isArray(
                    reservation.data[key]
                )
            ) {
                return reservation.data[key];
            }
        }
    }

    return [];
};

/*
 * Récupération robuste de la date d'une séance.
 */

const getSessionDate = (session, reservation) => {
    return (
        session?.date ||
        session?.jour_date ||
        session?.sessionDate ||
        session?.dateSeance ||
        session?.date_seance ||
        session?.start?.slice?.(0, 10) ||
        session?.startDate?.slice?.(0, 10) ||
        reservation?.date ||
        reservation?.date_debut ||
        reservation?.dateDebut ||
        ""
    );
};

/*
 * Récupération robuste de l'heure de début.
 */

const getSessionStart = (
    session,
    reservation
) => {
    return (
        session?.startTime ||
        session?.start_time ||
        session?.heure_debut ||
        session?.heureDebut ||
        session?.heureDebutSeance ||
        session?.start ||
        reservation?.start ||
        reservation?.heure_debut ||
        reservation?.heureDebut ||
        ""
    );
};

/*
 * Récupération robuste de l'heure de fin.
 */

const getSessionEnd = (
    session,
    reservation
) => {
    return (
        session?.endTime ||
        session?.end_time ||
        session?.heure_fin ||
        session?.heureFin ||
        session?.heureFinSeance ||
        session?.end ||
        reservation?.end ||
        reservation?.heure_fin ||
        reservation?.heureFin ||
        ""
    );
};

/*
 * Une séance peut également être entièrement
 * représentée par start/end ISO.
 */

const extractDateFromDateTime = (
    value
) => {
    if (!value) {
        return "";
    }

    const text = String(value);

    if (
        /^\d{4}-\d{2}-\d{2}/.test(text)
    ) {
        return text.slice(0, 10);
    }

    return "";
};

const extractTimeFromDateTime = (
    value
) => {
    if (!value) {
        return "";
    }

    const text = String(value);

    const match = text.match(
        /T(\d{2}:\d{2})/
    );

    if (match) {
        return match[1];
    }

    return normalizeTime(value);
};

/* ==========================================================================
   EXPANSION DU PLANNING RÉCURRENT
   ========================================================================== */

const expandPlanningEvent = (
    item,
    rangeStart,
    rangeEnd,
    existingKeys
) => {
    const dayIndex =
        getDayIndex(item?.jour) ??
        getDayIndex(item?.day) ??
        getDayIndex(
            item?.jour_semaine
        );

    if (dayIndex === undefined) {
        return [];
    }

    const startTime = normalizeTime(
        item?.start ||
            item?.heure_debut ||
            item?.startTime ||
            item?.heureDebut
    );

    const endTime = normalizeTime(
        item?.end ||
            item?.heure_fin ||
            item?.endTime ||
            item?.heureFin
    );

    if (!startTime || !endTime) {
        return [];
    }

    const result = [];

    const cursor = new Date(rangeStart);

    cursor.setHours(0, 0, 0, 0);

    const endDate = new Date(rangeEnd);

    endDate.setHours(0, 0, 0, 0);

    const roomId = String(
        getEventRoomId(item) || ""
    );

    const roomName =
        getEventRoomName(item);

    const title =
        item?.title ||
        item?.module ||
        item?.nom ||
        "Occupation";

    const roomColor = getRoomColor(
        roomId,
        roomName
    );

    const roomBorderColor =
        getRoomBorderColor(
            roomId,
            roomName
        );

    const textColor =
        getReadableTextColor(
            roomColor
        );

    while (cursor < endDate) {
        if (
            cursor.getDay() === dayIndex
        ) {
            const dateKey =
                formatLocalDate(cursor);

            const uniqueKey =
                makeEventKey({
                    date: dateKey,
                    start: startTime,
                    end: endTime,
                    roomId,
                    roomName,
                    title,
                    type: "planning",
                });

            if (
                !existingKeys.has(
                    uniqueKey
                )
            ) {
                existingKeys.add(uniqueKey);

                result.push({
                    id:
                        `planning-${item?.id || item?._id || "planning"}-${dateKey}-${startTime.replace(
                            ":",
                            ""
                        )}-${endTime.replace(
                            ":",
                            ""
                        )}`,

                    title,

                    start: makeDateTime(
                        cursor,
                        startTime
                    ),

                    end: makeDateTime(
                        cursor,
                        endTime
                    ),

                    backgroundColor:
                        roomColor,

                    borderColor:
                        roomBorderColor,

                    textColor,

                    extendedProps: {
                        type: "planning",
                        salle: roomName,
                        salleId: roomId,

                        roomColor,
                        roomBorderColor,

                        formateur:
                            item?.formateur ||
                            item?.formateur_nom ||
                            item?.formateurNom ||
                            "",

                        groupe:
                            item?.groupe ||
                            item?.groupe_nom ||
                            item?.groupeNom ||
                            "",

                        module:
                            item?.module ||
                            "",

                        originalId:
                            item?.id ||
                            item?._id ||
                            null,
                    },
                });
            }
        }

        cursor.setDate(
            cursor.getDate() + 1
        );
    }

    return result;
};

/* ==========================================================================
   CRÉATION D'UNE SÉANCE PROVISOIRE
   ========================================================================== */

const createProvisionalEvent = ({
    reservation,
    session,
    index,
    existingKeys,
}) => {
    let date = getSessionDate(
        session,
        reservation
    );

    let start = getSessionStart(
        session,
        reservation
    );

    let end = getSessionEnd(
        session,
        reservation
    );

    /*
     * Si start/end sont des dates ISO complètes,
     * on récupère automatiquement date + heure.
     */

    if (
        !date &&
        session?.start
    ) {
        date =
            extractDateFromDateTime(
                session.start
            );
    }

    if (
        !start &&
        session?.start
    ) {
        start =
            extractTimeFromDateTime(
                session.start
            );
    }

    if (
        !end &&
        session?.end
    ) {
        end =
            extractTimeFromDateTime(
                session.end
            );
    }

    /*
     * Si date est un objet Date.
     */

    if (
        date instanceof Date &&
        !Number.isNaN(date.getTime())
    ) {
        date = formatLocalDate(date);
    }

    if (!date || !start || !end) {
        return null;
    }

    date = String(date).slice(0, 10);

    start = normalizeTime(start);
    end = normalizeTime(end);

    if (!start || !end) {
        return null;
    }

    if (
        timeToMinutes(end) <=
        timeToMinutes(start)
    ) {
        return null;
    }

    const room =
        session?.salle ||
        session?.room ||
        reservation?.salle ||
        reservation?.room ||
        "";

    const roomId = String(
        session?.salle_id ||
            session?.salleId ||
            session?.room_id ||
            session?.roomId ||
            getRoomId(room) ||
            reservation?.salle_id ||
            reservation?.salleId ||
            reservation?.room_id ||
            reservation?.roomId ||
            ""
    );

    const roomName =
        getRoomName(room) !== "Salle"
            ? getRoomName(room)
            : getRoomName(
                  reservation?.salle ||
                      reservation?.room
              );

    const title =
        session?.title ||
        session?.module ||
        session?.nom ||
        reservation?.title ||
        reservation?.module ||
        reservation?.nom ||
        "Séance provisoire";

    const uniqueKey =
        makeEventKey({
            date,
            start,
            end,
            roomId,
            roomName,
            title,
            type: "reservation_provisoire",
        });

    /*
     * Ne pas afficher deux fois la même séance.
     */

    if (
        existingKeys.has(uniqueKey)
    ) {
        return null;
    }

    existingKeys.add(uniqueKey);

    const roomColor = getRoomColor(
        roomId,
        roomName
    );

    const roomBorderColor =
        getRoomBorderColor(
            roomId,
            roomName
        );

    return {
        id:
            `provisional-${reservation?.id || reservation?._id || "reservation"}-${session?.id || session?._id || index}-${date}-${start.replace(
                ":",
                ""
            )}`,

        title,

        start: `${date}T${start}:00`,

        end: `${date}T${end}:00`,

        /*
         * Orange = réservation provisoire.
         */

        backgroundColor: "#f97316",

        borderColor: "#ea580c",

        textColor: "#ffffff",

        /*
         * FullCalendar utilisera ces propriétés
         * pour afficher le style pointillé.
         */

        classNames: [
            "provisional-event",
        ],

        extendedProps: {
            type:
                "reservation_provisoire",

            isProvisional: true,

            salle: roomName,

            salleId: roomId,

            roomColor,

            roomBorderColor,

            formateur:
                session?.formateur ||
                session?.formateur_nom ||
                reservation?.formateur ||
                reservation?.formateur_nom ||
                "",

            groupe:
                session?.groupe ||
                session?.groupe_nom ||
                reservation?.groupe ||
                reservation?.groupe_nom ||
                "",

            module:
                session?.module ||
                reservation?.module ||
                "",

            reservationId:
                reservation?.id ||
                reservation?._id ||
                null,

            sessionId:
                session?.id ||
                session?._id ||
                null,
        },
    };
};

/* ==========================================================================
   INTERVALLES
   ========================================================================== */

const getWorkingIntervals = (
    event
) => {
    if (!event?.start || !event?.end) {
        return [];
    }

    const start = new Date(event.start);
    const end = new Date(event.end);

    if (
        Number.isNaN(start.getTime()) ||
        Number.isNaN(end.getTime()) ||
        end <= start
    ) {
        return [];
    }

    const result = [];

    const cursor = new Date(start);

    cursor.setHours(0, 0, 0, 0);

    const lastDay = new Date(end);

    lastDay.setHours(0, 0, 0, 0);

    while (cursor <= lastDay) {
        const day = cursor.getDay();

        if (
            WORKING_DAYS.includes(day)
        ) {
            const date =
                formatLocalDate(cursor);

            let intervalStart =
                WORK_START_MINUTES;

            let intervalEnd =
                WORK_END_MINUTES;

            if (
                date ===
                formatLocalDate(start)
            ) {
                intervalStart =
                    Math.max(
                        WORK_START_MINUTES,
                        start.getHours() *
                            60 +
                            start.getMinutes()
                    );
            }

            if (
                date ===
                formatLocalDate(end)
            ) {
                intervalEnd =
                    Math.min(
                        WORK_END_MINUTES,
                        end.getHours() *
                            60 +
                            end.getMinutes()
                    );
            }

            if (
                intervalEnd >
                intervalStart
            ) {
                result.push({
                    date,
                    start: intervalStart,
                    end: intervalEnd,
                });
            }
        }

        cursor.setDate(
            cursor.getDate() + 1
        );
    }

    return result;
};

const mergeIntervals = (
    intervals
) => {
    if (!intervals?.length) {
        return [];
    }

    const sorted = [
        ...intervals,
    ].sort(
        (a, b) =>
            a.start - b.start ||
            a.end - b.end
    );

    const merged = [
        {
            start: sorted[0].start,
            end: sorted[0].end,
        },
    ];

    for (
        let i = 1;
        i < sorted.length;
        i++
    ) {
        const current = sorted[i];

        const previous =
            merged[
                merged.length - 1
            ];

        if (
            current.start <=
            previous.end
        ) {
            previous.end = Math.max(
                previous.end,
                current.end
            );
        } else {
            merged.push({
                start: current.start,
                end: current.end,
            });
        }
    }

    return merged;
};

const calculateOccupiedMinutes = (
    eventsForRoom
) => {
    if (!eventsForRoom?.length) {
        return 0;
    }

    const intervalsByDay = new Map();

    eventsForRoom.forEach(
        (event) => {
            getWorkingIntervals(
                event
            ).forEach(
                (interval) => {
                    if (
                        !interval?.date
                    ) {
                        return;
                    }

                    if (
                        !intervalsByDay.has(
                            interval.date
                        )
                    ) {
                        intervalsByDay.set(
                            interval.date,
                            []
                        );
                    }

                    intervalsByDay
                        .get(
                            interval.date
                        )
                        .push(interval);
                }
            );
        }
    );

    let totalMinutes = 0;

    intervalsByDay.forEach(
        (intervals) => {
            mergeIntervals(
                intervals
            ).forEach(
                (interval) => {
                    totalMinutes +=
                        Math.max(
                            0,
                            interval.end -
                                interval.start
                        );
                }
            );
        }
    );

    return totalMinutes;
};

/* ==========================================================================
   COMPOSANT
   ========================================================================== */

export default function DisponibiliteSalles() {
    const [
        rawOccupations,
        setRawOccupations,
    ] = useState([]);

    const [
        provisionalReservations,
        setProvisionalReservations,
    ] = useState([]);

    const [
        salles,
        setSalles,
    ] = useState([]);

    const [
        departements,
        setDepartements,
    ] = useState([]);

    const [
        selectedDepartement,
        setSelectedDepartement,
    ] = useState("");

    const [
        selectedSalle,
        setSelectedSalle,
    ] = useState("all");

    const [
        currentRange,
        setCurrentRange,
    ] = useState(null);

    const [
        loading,
        setLoading,
    ] = useState(false);

    const [
        error,
        setError,
    ] = useState("");

    const [
        selectedEvent,
        setSelectedEvent,
    ] = useState(null);

    const [user] = useState(() => {
        try {
            return JSON.parse(
                localStorage.getItem(
                    "user"
                ) || "{}"
            );
        } catch {
            return {};
        }
    });

    /* ======================================================================
       CHARGEMENT API
       ====================================================================== */

    const loadData = useCallback(
        async (depId = "") => {
            try {
                setLoading(true);
                setError("");

                const headers =
                    user?.role === "admin" &&
                    depId
                        ? {
                              "x-departement-id":
                                  depId,
                          }
                        : {};

                const requests = [
                    api.get("/salles", {
                        headers,
                    }),

                    api.get(
                        "/disponibilite-salles/occupation",
                        {
                            headers,
                        }
                    ),

                    /*
                     * NOUVEAU :
                     * récupération des réservations.
                     */
                    api.get("/reservations", {
                        headers,
                    }),
                ];

                if (
                    user?.role === "admin"
                ) {
                    requests.push(
                        api.get(
                            "/departements"
                        )
                    );
                }

                const responses =
                    await Promise.all(
                        requests
                    );

                const roomResponse =
                    responses[0];

                const occupationResponse =
                    responses[1];

                const reservationResponse =
                    responses[2];

                const depResponse =
                    responses[3];

                setSalles(
                    Array.isArray(
                        roomResponse?.data
                    )
                        ? roomResponse.data
                        : []
                );

                setRawOccupations(
                    Array.isArray(
                        occupationResponse?.data
                    )
                        ? occupationResponse.data
                        : []
                );

                /*
                 * Récupération des réservations.
                 */

                const reservations =
                    extractArray(
                        reservationResponse?.data
                    );

                /*
                 * On garde uniquement les
                 * réservations provisoires.
                 */

                const provisoires =
                    reservations.filter(
                        isProvisionalReservation
                    );

                setProvisionalReservations(
                    provisoires
                );

                if (
                    user?.role ===
                        "admin" &&
                    depResponse
                ) {
                    setDepartements(
                        Array.isArray(
                            depResponse.data
                        )
                            ? depResponse.data
                            : []
                    );
                }
            } catch (err) {
                console.error(
                    "LOAD OCCUPATION ERROR",
                    err
                );

                setError(
                    "Impossible de charger le planning d’occupation des salles."
                );
            } finally {
                setLoading(false);
            }
        },
        [user]
    );

    useEffect(() => {
        loadData();
    }, [loadData]);

    /* ======================================================================
       DÉPARTEMENT
       ====================================================================== */

    const handleDepartementChange = async (
        event
    ) => {
        const id =
            event.target.value;

        setSelectedDepartement(id);
        setSelectedSalle("all");

        await loadData(id);
    };

    /* ======================================================================
       ÉVÉNEMENTS CALENDRIER
       ====================================================================== */

    const events = useMemo(() => {
        if (!currentRange) {
            return [];
        }

        const rangeStart = new Date(
            currentRange.start
        );

        const rangeEnd = new Date(
            currentRange.end
        );

        if (
            Number.isNaN(
                rangeStart.getTime()
            ) ||
            Number.isNaN(
                rangeEnd.getTime()
            )
        ) {
            return [];
        }

        const result = [];

        const usedKeys = new Set();

        /* ------------------------------------------------------------------
           1. OCCUPATIONS NORMALES
           ------------------------------------------------------------------ */

        rawOccupations.forEach(
            (item) => {
                const type =
                    normalizeText(
                        item?.type
                    );

                if (
                    type ===
                        "planning" ||
                    type ===
                        "planification" ||
                    item?.jour ||
                    item?.jour_semaine ||
                    item?.day
                ) {
                    const occurrences =
                        expandPlanningEvent(
                            item,
                            rangeStart,
                            rangeEnd,
                            usedKeys
                        );

                    if (
                        occurrences.length
                    ) {
                        result.push(
                            ...occurrences
                        );

                        return;
                    }
                }

                if (!item?.date) {
                    return;
                }

                const startTime =
                    normalizeTime(
                        item?.start ||
                            item?.heure_debut ||
                            item?.startTime ||
                            item?.heureDebut
                    );

                const endTime =
                    normalizeTime(
                        item?.end ||
                            item?.heure_fin ||
                            item?.endTime ||
                            item?.heureFin
                    );

                if (
                    !startTime ||
                    !endTime
                ) {
                    return;
                }

                const roomId = String(
                    getEventRoomId(
                        item
                    ) || ""
                );

                const roomName =
                    getEventRoomName(
                        item
                    );

                const title =
                    item?.title ||
                    item?.module ||
                    item?.nom ||
                    "Occupation";

                const uniqueKey =
                    makeEventKey({
                        date: item.date,
                        start: startTime,
                        end: endTime,
                        roomId,
                        roomName,
                        title,
                        type:
                            item?.type ||
                            "reservation",
                    });

                if (
                    usedKeys.has(
                        uniqueKey
                    )
                ) {
                    return;
                }

                usedKeys.add(uniqueKey);

                const roomColor =
                    getRoomColor(
                        roomId,
                        roomName
                    );

                const roomBorderColor =
                    getRoomBorderColor(
                        roomId,
                        roomName
                    );

                result.push({
                    id:
                        `reservation-${item?.id || item?._id || uniqueKey}`,

                    title,

                    start:
                        `${item.date}T${startTime}:00`,

                    end:
                        `${item.date}T${endTime}:00`,

                    backgroundColor:
                        roomColor,

                    borderColor:
                        roomBorderColor,

                    textColor:
                        getReadableTextColor(
                            roomColor
                        ),

                    extendedProps: {
                        type:
                            item?.type ||
                            "reservation",

                        isProvisional:
                            false,

                        salle:
                            roomName,

                        salleId:
                            roomId,

                        roomColor,

                        roomBorderColor,

                        formateur:
                            item?.formateur ||
                            item?.formateur_nom ||
                            item?.formateurNom ||
                            "",

                        groupe:
                            item?.groupe ||
                            item?.groupe_nom ||
                            item?.groupeNom ||
                            "",

                        module:
                            item?.module ||
                            "",
                    },
                });
            }
        );

        /* ------------------------------------------------------------------
           2. RÉSERVATIONS PROVISOIRES
           ------------------------------------------------------------------ */

        provisionalReservations.forEach(
            (reservation) => {
                const sessions =
                    getGeneratedSessions(
                        reservation
                    );

                /*
                 * Cas normal :
                 * la réservation possède plusieurs
                 * séances générées.
                 */

                if (sessions.length) {
                    sessions.forEach(
                        (
                            session,
                            index
                        ) => {
                            const event =
                                createProvisionalEvent(
                                    {
                                        reservation,
                                        session,
                                        index,
                                        existingKeys:
                                            usedKeys,
                                    }
                                );

                            if (event) {
                                result.push(
                                    event
                                );
                            }
                        }
                    );

                    return;
                }

                /*
                 * Cas où la réservation elle-même
                 * représente une séance.
                 */

                const event =
                    createProvisionalEvent(
                        {
                            reservation,
                            session:
                                reservation,
                            index: 0,
                            existingKeys:
                                usedKeys,
                        }
                    );

                if (event) {
                    result.push(event);
                }
            }
        );

        /* ------------------------------------------------------------------
           3. DÉDOUBLONNAGE FINAL
           ------------------------------------------------------------------ */

        const finalMap = new Map();

        result.forEach(
            (event) => {
                const props =
                    event.extendedProps ||
                    {};

                const key = [
                    event.start,
                    event.end,
                    normalizeText(
                        props.salleId
                    ),
                    normalizeText(
                        props.salle
                    ),
                    normalizeText(
                        event.title
                    ),
                    props.isProvisional
                        ? "provisional"
                        : "normal",
                ].join("|");

                if (
                    !finalMap.has(key)
                ) {
                    finalMap.set(
                        key,
                        event
                    );
                }
            }
        );

        return Array.from(
            finalMap.values()
        );
    }, [
        rawOccupations,
        provisionalReservations,
        currentRange,
    ]);

    /* ======================================================================
       FILTRE SALLE
       ====================================================================== */

    const filteredEvents =
        useMemo(() => {
            if (
                selectedSalle ===
                "all"
            ) {
                return events;
            }

            const selected =
                String(
                    selectedSalle
                );

            return events.filter(
                (event) => {
                    const props =
                        event.extendedProps ||
                        {};

                    return (
                        String(
                            props.salleId ||
                                ""
                        ) ===
                            selected ||
                        String(
                            props.salle ||
                                ""
                        ) === selected
                    );
                }
            );
        }, [
            events,
            selectedSalle,
        ]);

    /* ======================================================================
       STATISTIQUES
       ====================================================================== */

    const stats =
        useMemo(() => {
            if (
                !currentRange ||
                !salles.length
            ) {
                return {
                    global: 0,
                    detail: [],
                    totalOccupiedMinutes: 0,
                    totalAvailableMinutes: 0,
                    workingDays: 0,
                };
            }

            const rangeStart =
                new Date(
                    currentRange.start
                );

            const rangeEnd =
                new Date(
                    currentRange.end
                );

            const workingDays =
                getWorkingDaysInRange(
                    rangeStart,
                    rangeEnd
                );

            const availableMinutes =
                getAvailableMinutesForRange(
                    rangeStart,
                    rangeEnd
                );

            const roomMap = new Map();

            salles.forEach(
                (salle) => {
                    const roomId =
                        String(
                            getRoomId(
                                salle
                            ) || ""
                        );

                    const roomName =
                        String(
                            getRoomName(
                                salle
                            ) || ""
                        );

                    const key =
                        roomId ||
                        roomName;

                    if (!key) {
                        return;
                    }

                    roomMap.set(key, {
                        roomId,
                        roomName,
                        salle,
                        events: [],
                    });
                }
            );

            const roomNameMap =
                new Map();

            roomMap.forEach(
                (room) => {
                    roomNameMap.set(
                        normalizeText(
                            room.roomName
                        ),
                        room
                    );
                }
            );

            events.forEach(
                (event) => {
                    const props =
                        event.extendedProps ||
                        {};

                    const roomId =
                        String(
                            props.salleId ||
                                ""
                        ).trim();

                    const roomName =
                        normalizeText(
                            props.salle
                        );

                    let room =
                        roomMap.get(
                            roomId
                        );

                    if (
                        !room &&
                        roomName
                    ) {
                        room =
                            roomNameMap.get(
                                roomName
                            );
                    }

                    if (room) {
                        room.events.push(
                            event
                        );
                    }
                }
            );

            const detail =
                Array.from(
                    roomMap.values()
                ).map(
                    (room) => {
                        const occupied =
                            calculateOccupiedMinutes(
                                room.events
                            );

                        const taux =
                            availableMinutes >
                            0
                                ? (
                                      occupied /
                                      availableMinutes
                                  ) *
                                  100
                                : 0;

                        return {
                            ...room.salle,

                            nom:
                                room.roomName,

                            roomId:
                                room.roomId,

                            color:
                                getRoomColor(
                                    room.roomId,
                                    room.roomName
                                ),

                            borderColor:
                                getRoomBorderColor(
                                    room.roomId,
                                    room.roomName
                                ),

                            occupiedMinutes:
                                occupied,

                            availableMinutes,

                            occupiedHours:
                                occupied /
                                60,

                            availableHours:
                                availableMinutes /
                                60,

                            taux: Math.min(
                                Math.max(
                                    taux,
                                    0
                                ),
                                100
                            ),

                            eventCount:
                                room.events
                                    .length,
                        };
                    }
                );

            const totalAvailableMinutes =
                detail.reduce(
                    (total, room) =>
                        total +
                        room.availableMinutes,
                    0
                );

            const totalOccupiedMinutes =
                detail.reduce(
                    (total, room) =>
                        total +
                        room.occupiedMinutes,
                    0
                );

            const global =
                totalAvailableMinutes >
                0
                    ? (
                          totalOccupiedMinutes /
                          totalAvailableMinutes
                      ) *
                      100
                    : 0;

            return {
                global: Math.min(
                    Math.max(
                        global,
                        0
                    ),
                    100
                ),

                detail,

                totalOccupiedMinutes,

                totalAvailableMinutes,

                workingDays,
            };
        }, [
            currentRange,
            events,
            salles,
        ]);

    const sortedRooms =
        useMemo(
            () =>
                [
                    ...stats.detail,
                ].sort(
                    (a, b) =>
                        b.taux - a.taux
                ),
            [stats.detail]
        );

    /* ======================================================================
       META TAUX
       ====================================================================== */

    const getRateMeta = (rate) => {
        if (rate >= 80) {
            return {
                label: "Très forte",
                color: "#dc2626",
                bg: "#fef2f2",
                bar: "bg-danger",
            };
        }

        if (rate >= 60) {
            return {
                label: "Élevée",
                color: "#d97706",
                bg: "#fffbeb",
                bar: "bg-warning",
            };
        }

        if (rate >= 35) {
            return {
                label: "Modérée",
                color: "#2563eb",
                bg: "#eff6ff",
                bar: "bg-primary",
            };
        }

        return {
            label: "Faible",
            color: "#16a34a",
            bg: "#f0fdf4",
            bar: "bg-success",
        };
    };

    /* ======================================================================
       RENDER
       ====================================================================== */

    return (
        <div
            style={{
                minHeight: "100vh",
                background: "#f5f7fb",
                padding:
                    "24px 18px 40px",
            }}
        >
            <div
                style={{
                    maxWidth: "1500px",
                    margin: "0 auto",
                }}
            >
                {/* ==========================================================
                    HEADER
                ========================================================== */}

                <div
                    className="card border-0 shadow-sm mb-4"
                    style={{
                        borderRadius: "20px",
                    }}
                >
                    <div className="card-body p-4">
                        <div className="row align-items-center g-4">
                            <div className="col-lg">
                                <div className="d-flex align-items-center gap-2 mb-2">
                                    <span
                                        style={{
                                            width:
                                                "10px",
                                            height:
                                                "10px",
                                            borderRadius:
                                                "50%",
                                            background:
                                                "#2563eb",
                                        }}
                                    />

                                    <span className="text-primary fw-bold small text-uppercase">
                                        Gestion des espaces
                                    </span>
                                </div>

                                <h2
                                    className="fw-bold mb-2"
                                    style={{
                                        color:
                                            "#172033",
                                    }}
                                >
                                    Occupation des salles
                                </h2>

                                <p className="text-muted mb-0">
                                    Suivez en temps réel
                                    l'utilisation des salles,
                                    les créneaux occupés et
                                    leur disponibilité.
                                </p>
                            </div>

                            <div className="col-lg-auto">
                                <div className="d-flex flex-column flex-sm-row gap-2">
                                    {user?.role ===
                                        "admin" && (
                                        <select
                                            className="form-select"
                                            value={
                                                selectedDepartement
                                            }
                                            onChange={
                                                handleDepartementChange
                                            }
                                            style={{
                                                minWidth:
                                                    "220px",
                                                borderRadius:
                                                    "10px",
                                            }}
                                        >
                                            <option value="">
                                                Tous les départements
                                            </option>

                                            {departements.map(
                                                (
                                                    dep
                                                ) => (
                                                    <option
                                                        key={
                                                            dep._id ||
                                                            dep.id
                                                        }
                                                        value={
                                                            dep._id ||
                                                            dep.id
                                                        }
                                                    >
                                                        {
                                                            dep.nom
                                                        }
                                                    </option>
                                                )
                                            )}
                                        </select>
                                    )}

                                    <select
                                        className="form-select"
                                        value={
                                            selectedSalle
                                        }
                                        onChange={(
                                            e
                                        ) =>
                                            setSelectedSalle(
                                                e
                                                    .target
                                                    .value
                                            )
                                        }
                                        style={{
                                            minWidth:
                                                "220px",
                                            borderRadius:
                                                "10px",
                                        }}
                                    >
                                        <option value="all">
                                            Toutes les salles
                                        </option>

                                        {salles.map(
                                            (
                                                salle
                                            ) => {
                                                const id =
                                                    getRoomId(
                                                        salle
                                                    );

                                                return (
                                                    <option
                                                        key={
                                                            id
                                                        }
                                                        value={
                                                            id
                                                        }
                                                    >
                                                        {
                                                            getRoomName(
                                                                salle
                                                            )
                                                        }
                                                    </option>
                                                );
                                            }
                                        )}
                                    </select>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ==========================================================
                    ERREUR
                ========================================================== */}

                {error && (
                    <div
                        className="alert alert-danger shadow-sm border-0"
                        style={{
                            borderRadius:
                                "14px",
                        }}
                    >
                        <strong>
                            Erreur :
                        </strong>{" "}
                        {error}
                    </div>
                )}

                {/* ==========================================================
                    STATISTIQUES
                ========================================================== */}

                <div className="mb-4">
                    <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end mb-3 gap-2">
                        <div>
                            <h5
                                className="fw-bold mb-1"
                                style={{
                                    color:
                                        "#172033",
                                }}
                            >
                                Taux d’occupation
                            </h5>

                            <div className="small text-muted">
                                Calculé sur la durée réelle
                                disponible :
                                <strong className="ms-1">
                                    lundi → samedi
                                </strong>
                                {" · "}
                                <strong>
                                    08:30 → 18:30
                                </strong>
                            </div>
                        </div>

                        <div className="small text-muted">
                            {loading
                                ? "Actualisation des données..."
                                : (
                                    <>
                                        <strong>
                                            {formatHours(
                                                stats.totalOccupiedMinutes
                                            )}
                                        </strong>{" "}
                                        occupées /{" "}
                                        <strong>
                                            {formatHours(
                                                stats.totalAvailableMinutes
                                            )}
                                        </strong>{" "}
                                        disponibles
                                    </>
                                )}
                        </div>
                    </div>

                    <div className="row g-3">
                        {/* GLOBAL */}

                        <div className="col-12 col-md-6 col-xl-3">
                            <div
                                className="card border-0 shadow-sm h-100"
                                style={{
                                    borderRadius:
                                        "18px",
                                }}
                            >
                                <div className="card-body p-4">
                                    <div className="small text-muted fw-semibold mb-2">
                                        OCCUPATION GLOBALE
                                    </div>

                                    <div
                                        className="fw-bold"
                                        style={{
                                            fontSize:
                                                "34px",
                                            lineHeight: 1,
                                            color:
                                                "#172033",
                                        }}
                                    >
                                        {formatPercent(
                                            stats.global
                                        )}
                                    </div>

                                    <div
                                        className="progress mt-4"
                                        style={{
                                            height:
                                                "8px",
                                            borderRadius:
                                                "999px",
                                            background:
                                                "#e9eef5",
                                        }}
                                    >
                                        <div
                                            className="progress-bar bg-primary"
                                            style={{
                                                width:
                                                    `${Math.min(
                                                        stats.global,
                                                        100
                                                    )}%`,
                                                borderRadius:
                                                    "999px",
                                            }}
                                        />
                                    </div>

                                    <div className="small text-muted mt-3">
                                        {formatHours(
                                            stats.totalOccupiedMinutes
                                        )}{" "}
                                        occupées sur{" "}
                                        {formatHours(
                                            stats.totalAvailableMinutes
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* SALLES */}

                        {sortedRooms.map(
                            (room) => {
                                const meta =
                                    getRateMeta(
                                        room.taux
                                    );

                                return (
                                    <div
                                        className="col-12 col-sm-6 col-xl-3"
                                        key={
                                            room.roomId ||
                                            room.nom
                                        }
                                    >
                                        <div
                                            className="card border-0 shadow-sm h-100"
                                            style={{
                                                borderRadius:
                                                    "18px",
                                            }}
                                        >
                                            <div className="card-body p-4">
                                                <div className="d-flex justify-content-between align-items-start gap-2">
                                                    <div
                                                        className="d-flex align-items-center gap-2 small text-muted fw-semibold text-uppercase text-truncate"
                                                        title={
                                                            room.nom
                                                        }
                                                    >
                                                        <span
                                                            style={{
                                                                width:
                                                                    "10px",
                                                                height:
                                                                    "10px",
                                                                minWidth:
                                                                    "10px",
                                                                borderRadius:
                                                                    "50%",
                                                                background:
                                                                    room.color,
                                                            }}
                                                        />

                                                        <span className="text-truncate">
                                                            {
                                                                room.nom
                                                            }
                                                        </span>
                                                    </div>

                                                    <span
                                                        className="badge"
                                                        style={{
                                                            background:
                                                                meta.bg,
                                                            color:
                                                                meta.color,
                                                            fontWeight:
                                                                700,
                                                        }}
                                                    >
                                                        {
                                                            meta.label
                                                        }
                                                    </span>
                                                </div>

                                                <div
                                                    className="fw-bold mt-3"
                                                    style={{
                                                        fontSize:
                                                            "30px",
                                                        color:
                                                            "#172033",
                                                    }}
                                                >
                                                    {formatPercent(
                                                        room.taux
                                                    )}
                                                </div>

                                                <div className="small text-muted mt-2 mb-3">
                                                    <strong>
                                                        {formatHours(
                                                            room.occupiedMinutes
                                                        )}
                                                    </strong>{" "}
                                                    occupées sur{" "}
                                                    <strong>
                                                        {formatHours(
                                                            room.availableMinutes
                                                        )}
                                                    </strong>
                                                </div>

                                                <div
                                                    className="progress"
                                                    style={{
                                                        height:
                                                            "8px",
                                                        borderRadius:
                                                            "999px",
                                                        background:
                                                            "#e9eef5",
                                                    }}
                                                >
                                                    <div
                                                        className={`progress-bar ${meta.bar}`}
                                                        style={{
                                                            width:
                                                                `${Math.min(
                                                                    room.taux,
                                                                    100
                                                                )}%`,
                                                            borderRadius:
                                                                "999px",
                                                        }}
                                                    />
                                                </div>

                                                <div className="small text-muted mt-3">
                                                    {
                                                        room.eventCount
                                                    }{" "}
                                                    occupation
                                                    {room.eventCount >
                                                    1
                                                        ? "s"
                                                        : ""}{" "}
                                                    ·{" "}
                                                    {formatMinutes(
                                                        room.occupiedMinutes
                                                    )}{" "}
                                                    utilisées
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            }
                        )}
                    </div>
                </div>

                {/* ==========================================================
                    CALENDRIER
                ========================================================== */}

                <div
                    className="card border-0 shadow-sm overflow-hidden"
                    style={{
                        borderRadius: "20px",
                    }}
                >
                    <div className="card-body p-3 p-lg-4">
                        <div className="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3 mb-3">
                            <div>
                                <h5
                                    className="fw-bold mb-1"
                                    style={{
                                        color:
                                            "#172033",
                                    }}
                                >
                                    Planning d’occupation
                                </h5>

                                <div className="small text-muted">
                                    Chaque salle possède une
                                    couleur dédiée.
                                </div>
                            </div>

                            <div className="d-flex flex-wrap align-items-center gap-3 small text-muted">
                                <span>
                                    <span
                                        className="d-inline-block rounded-circle me-2"
                                        style={{
                                            width:
                                                "9px",
                                            height:
                                                "9px",
                                            background:
                                                "#2563eb",
                                        }}
                                    />

                                    Couleur =
                                    salle
                                </span>

                                <span>
                                    <span
                                        className="d-inline-block me-2"
                                        style={{
                                            width:
                                                "16px",
                                            height:
                                                "3px",
                                            borderTop:
                                                "2px dashed #ea580c",
                                            verticalAlign:
                                                "middle",
                                        }}
                                    />

                                    Réservation provisoire
                                </span>

                                <span>
                                    {salles.length}{" "}
                                    salle
                                    {salles.length >
                                    1
                                        ? "s"
                                        : ""}
                                </span>
                            </div>
                        </div>

                        <div className="position-relative">
                            {loading && (
                                <div
                                    className="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
                                    style={{
                                        zIndex: 50,
                                        background:
                                            "rgba(255,255,255,.72)",
                                        backdropFilter:
                                            "blur(2px)",
                                    }}
                                >
                                    <div className="d-flex flex-column align-items-center gap-2">
                                        <div className="spinner-border text-primary" />

                                        <span className="small text-muted">
                                            Chargement du planning...
                                        </span>
                                    </div>
                                </div>
                            )}

                            <style>
                                {`
                                .occupation-calendar {
                                    width: 100%;
                                }

                                .occupation-calendar .fc {
                                    --fc-border-color: #dfe5ee;
                                    --fc-page-bg-color: #ffffff;
                                    --fc-neutral-bg-color: #f8fafc;
                                    --fc-today-bg-color: rgba(37, 99, 235, .03);
                                    font-family: inherit;
                                }

                                .occupation-calendar .fc-toolbar {
                                    margin-bottom: 16px !important;
                                }

                                .occupation-calendar .fc-toolbar-title {
                                    font-size: 1.05rem;
                                    font-weight: 800;
                                    color: #172033;
                                }

                                .occupation-calendar .fc-button {
                                    border: 0 !important;
                                    border-radius: 8px !important;
                                    background: #172033 !important;
                                    color: #fff !important;
                                    font-weight: 700 !important;
                                    box-shadow: none !important;
                                    padding: 7px 11px !important;
                                }

                                .occupation-calendar .fc-button:hover {
                                    background: #263449 !important;
                                }

                                .occupation-calendar .fc-button-primary:not(:disabled).fc-button-active {
                                    background: #2563eb !important;
                                }

                                .occupation-calendar .fc-col-header-cell {
                                    background: #f8fafc;
                                }

                                .occupation-calendar .fc-col-header-cell-cushion {
                                    color: #475569;
                                    font-weight: 800;
                                    text-decoration: none;
                                    padding: 10px 4px;
                                    font-size: 12px;
                                }

                                .occupation-calendar .fc-timegrid-axis {
                                    background: #fafbfc;
                                }

                                .occupation-calendar .fc-timegrid-slot-label {
                                    color: #64748b;
                                    font-size: 11px;
                                    font-weight: 600;
                                }

                                .occupation-calendar .fc-timegrid-slot {
                                    height: 31px;
                                }

                                .occupation-calendar .fc-timegrid-event {
                                    min-height: 25px;
                                    border-radius: 6px !important;
                                }

                                .occupation-calendar .fc-event {
                                    border-width: 1px !important;
                                    overflow: hidden;
                                    cursor: pointer;
                                }

                                .occupation-calendar .fc-event-main {
                                    padding: 0 !important;
                                }

                                .occupation-calendar .fc-scrollgrid {
                                    border-radius: 12px;
                                    overflow: hidden;
                                }

                                .occupation-calendar .fc-daygrid-day-number {
                                    color: #475569;
                                    font-weight: 700;
                                    text-decoration: none;
                                }

                                .occupation-calendar .fc-timegrid-col.fc-day-today {
                                    background: rgba(37, 99, 235, .025);
                                }

                                .occupation-calendar .fc-event-title {
                                    font-weight: 700;
                                }

                                .occupation-calendar .room-color-dot {
                                    display: inline-block;
                                    width: 8px;
                                    height: 8px;
                                    min-width: 8px;
                                    border-radius: 50%;
                                    margin-right: 5px;
                                    vertical-align: middle;
                                    border: 1px solid rgba(255,255,255,.55);
                                }

                                /*
                                 * SÉANCE PROVISOIRE
                                 */

                                .occupation-calendar .provisional-event {
                                    background: #f97316 !important;
                                    border: 2px dashed #c2410c !important;
                                    box-shadow: inset 0 0 0 1px rgba(255,255,255,.18);
                                }

                                .occupation-calendar .provisional-event:hover {
                                    background: #ea580c !important;
                                }

                                .occupation-calendar .provisional-event .room-color-dot {
                                    background: #ffffff !important;
                                }

                                @media (max-width: 768px) {
                                    .occupation-calendar .fc-toolbar {
                                        flex-direction: column;
                                        gap: 10px;
                                    }

                                    .occupation-calendar .fc-toolbar-chunk {
                                        display: flex;
                                        justify-content: center;
                                    }
                                }
                                `}
                            </style>

                            <div className="occupation-calendar">
                                <FullCalendar
                                    plugins={[
                                        timeGridPlugin,
                                        dayGridPlugin,
                                    ]}
                                    locale={
                                        frLocale
                                    }
                                    initialView="timeGridWeek"
                                    firstDay={1}
                                    hiddenDays={[0]}
                                    weekends={true}
                                    slotMinTime={
                                        WORK_START
                                    }
                                    slotMaxTime={
                                        WORK_END
                                    }
                                    slotDuration="00:30:00"
                                    slotLabelInterval="01:00:00"
                                    allDaySlot={false}
                                    height="auto"
                                    expandRows={false}
                                    nowIndicator={true}
                                    editable={false}
                                    selectable={false}
                                    events={
                                        filteredEvents
                                    }
                                    slotEventOverlap={
                                        true
                                    }
                                    eventOverlap={
                                        true
                                    }
                                    eventMaxStack={
                                        10
                                    }
                                    dayMaxEvents={
                                        false
                                    }
                                    datesSet={(
                                        arg
                                    ) => {
                                        const nextStart =
                                            arg.startStr;

                                        const nextEnd =
                                            arg.endStr;

                                        setCurrentRange(
                                            (
                                                previous
                                            ) => {
                                                if (
                                                    previous &&
                                                    previous.start ===
                                                        nextStart &&
                                                    previous.end ===
                                                        nextEnd
                                                ) {
                                                    return previous;
                                                }

                                                return {
                                                    start:
                                                        nextStart,
                                                    end:
                                                        nextEnd,
                                                };
                                            }
                                        );

                                        setSelectedEvent(
                                            null
                                        );
                                    }}
                                    eventClick={(
                                        info
                                    ) => {
                                        setSelectedEvent(
                                            info.event
                                        );
                                    }}
                                    headerToolbar={{
                                        left:
                                            "prev,next today",
                                        center:
                                            "title",
                                        right:
                                            "timeGridDay,timeGridWeek,dayGridMonth",
                                    }}
                                    buttonText={{
                                        today:
                                            "Aujourd’hui",
                                        day:
                                            "Jour",
                                        week:
                                            "Semaine",
                                        month:
                                            "Mois",
                                    }}
                                    titleFormat={{
                                        year:
                                            "numeric",
                                        month:
                                            "long",
                                        day:
                                            "numeric",
                                    }}
                                    eventDisplay="block"
                                    eventTimeFormat={{
                                        hour:
                                            "2-digit",
                                        minute:
                                            "2-digit",
                                        hour12:
                                            false,
                                    }}
                                    eventContent={(
                                        arg
                                    ) => {
                                        const event =
                                            arg.event;

                                        const props =
                                            event.extendedProps ||
                                            {};

                                        const room =
                                            props.salle ||
                                            "Salle";

                                        const formateur =
                                            props.formateur ||
                                            "";

                                        const groupe =
                                            props.groupe ||
                                            "";

                                        const isProvisional =
                                            props.isProvisional ===
                                            true;

                                        const roomColor =
                                            props.roomColor ||
                                            event.backgroundColor ||
                                            "#2563eb";

                                        const start =
                                            event.start?.toLocaleTimeString(
                                                "fr-FR",
                                                {
                                                    hour:
                                                        "2-digit",
                                                    minute:
                                                        "2-digit",
                                                    hour12:
                                                        false,
                                                }
                                            ) || "";

                                        const end =
                                            event.end?.toLocaleTimeString(
                                                "fr-FR",
                                                {
                                                    hour:
                                                        "2-digit",
                                                    minute:
                                                        "2-digit",
                                                    hour12:
                                                        false,
                                                }
                                            ) || "";

                                        return (
                                            <div
                                                className="px-2 py-1 overflow-hidden"
                                                title={`${event.title} — ${room} — ${start} - ${end}`}
                                                style={{
                                                    lineHeight:
                                                        "1.15",
                                                    width:
                                                        "100%",
                                                }}
                                            >
                                                {isProvisional && (
                                                    <div
                                                        className="fw-bold text-truncate"
                                                        style={{
                                                            fontSize:
                                                                "9px",
                                                            color:
                                                                "#fff",
                                                            marginBottom:
                                                                "2px",
                                                        }}
                                                    >
                                                        PROVISOIRE
                                                    </div>
                                                )}

                                                <div
                                                    className="d-flex align-items-center text-truncate fw-bold"
                                                    style={{
                                                        fontSize:
                                                            "11px",
                                                    }}
                                                >
                                                    <span
                                                        className="room-color-dot"
                                                        style={{
                                                            background:
                                                                isProvisional
                                                                    ? "#fff"
                                                                    : roomColor,
                                                        }}
                                                    />

                                                    <span className="text-truncate">
                                                        {
                                                            event.title
                                                        }
                                                    </span>
                                                </div>

                                                <div
                                                    className="text-truncate"
                                                    style={{
                                                        fontSize:
                                                            "10px",
                                                        opacity:
                                                            ".92",
                                                    }}
                                                >
                                                    {
                                                        room
                                                    }
                                                </div>

                                                <div
                                                    style={{
                                                        fontSize:
                                                            "10px",
                                                        opacity:
                                                            ".82",
                                                    }}
                                                >
                                                    {start}
                                                    {" – "}
                                                    {end}
                                                </div>

                                                {(formateur ||
                                                    groupe) && (
                                                    <div
                                                        className="text-truncate"
                                                        style={{
                                                            fontSize:
                                                                "9px",
                                                            opacity:
                                                                ".78",
                                                        }}
                                                    >
                                                        {[
                                                            formateur,
                                                            groupe,
                                                        ]
                                                            .filter(
                                                                Boolean
                                                            )
                                                            .join(
                                                                " · "
                                                            )}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    }}
                                />
                            </div>
                        </div>

                        {/* ==================================================
                            DÉTAIL ÉVÉNEMENT
                        ================================================== */}

                        {selectedEvent && (
                            <div
                                className="mt-3 p-3"
                                style={{
                                    background:
                                        "#f8fafc",
                                    border:
                                        "1px solid #e5eaf1",
                                    borderRadius:
                                        "14px",
                                }}
                            >
                                <div className="d-flex justify-content-between align-items-start gap-3">
                                    <div>
                                        <div className="d-flex align-items-center gap-2 mb-2">
                                            <span
                                                style={{
                                                    width:
                                                        "10px",
                                                    height:
                                                        "10px",
                                                    minWidth:
                                                        "10px",
                                                    borderRadius:
                                                        "50%",
                                                    background:
                                                        selectedEvent
                                                            ?.extendedProps
                                                            ?.isProvisional
                                                            ? "#f97316"
                                                            : selectedEvent
                                                                  ?.extendedProps
                                                                  ?.roomColor ||
                                                              selectedEvent.backgroundColor ||
                                                              "#2563eb",
                                                }}
                                            />

                                            <div
                                                className="fw-bold"
                                                style={{
                                                    color:
                                                        "#172033",
                                                }}
                                            >
                                                {
                                                    selectedEvent.title
                                                }
                                            </div>

                                            {selectedEvent
                                                ?.extendedProps
                                                ?.isProvisional && (
                                                <span
                                                    className="badge"
                                                    style={{
                                                        background:
                                                            "#fff7ed",
                                                        color:
                                                            "#c2410c",
                                                        border:
                                                            "1px solid #fed7aa",
                                                    }}
                                                >
                                                    Provisoire
                                                </span>
                                            )}
                                        </div>

                                        <div className="d-flex flex-wrap gap-3 small text-muted">
                                            <span>
                                                <strong>
                                                    Salle :
                                                </strong>{" "}
                                                {
                                                    selectedEvent
                                                        ?.extendedProps
                                                        ?.salle
                                                }
                                            </span>

                                            <span>
                                                <strong>
                                                    Horaire :
                                                </strong>{" "}
                                                {selectedEvent.start?.toLocaleTimeString(
                                                    "fr-FR",
                                                    {
                                                        hour:
                                                            "2-digit",
                                                        minute:
                                                            "2-digit",
                                                        hour12:
                                                            false,
                                                    }
                                                )}
                                                {" – "}
                                                {selectedEvent.end?.toLocaleTimeString(
                                                    "fr-FR",
                                                    {
                                                        hour:
                                                            "2-digit",
                                                        minute:
                                                            "2-digit",
                                                        hour12:
                                                            false,
                                                    }
                                                )}
                                            </span>

                                            {selectedEvent
                                                ?.extendedProps
                                                ?.formateur && (
                                                <span>
                                                    <strong>
                                                        Formateur :
                                                    </strong>{" "}
                                                    {
                                                        selectedEvent
                                                            .extendedProps
                                                            .formateur
                                                    }
                                                </span>
                                            )}

                                            {selectedEvent
                                                ?.extendedProps
                                                ?.groupe && (
                                                <span>
                                                    <strong>
                                                        Groupe :
                                                    </strong>{" "}
                                                    {
                                                        selectedEvent
                                                            .extendedProps
                                                            .groupe
                                                    }
                                                </span>
                                            )}

                                            <span>
                                                <strong>
                                                    Type :
                                                </strong>{" "}
                                                {selectedEvent
                                                    ?.extendedProps
                                                    ?.isProvisional
                                                    ? "Réservation provisoire"
                                                    : "Occupation"}
                                            </span>
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        className="btn btn-sm btn-light border"
                                        onClick={() =>
                                            setSelectedEvent(
                                                null
                                            )
                                        }
                                    >
                                        Fermer
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}