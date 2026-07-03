// services/planning/defaultSlots.js

const DAYS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi"];

const MORNING = [
  { start: "08:30", end: "09:30" },
  { start: "09:30", end: "10:30" },
  { start: "10:30", end: "11:30" },
  { start: "11:30", end: "12:30" },
];

const AFTERNOON = [
  { start: "14:00", end: "15:00" },
  { start: "15:00", end: "16:00" },
  { start: "16:00", end: "17:00" },
  { start: "17:00", end: "18:00" },
];

const slots = [];

for (const day of DAYS) {
  for (const s of [...MORNING, ...AFTERNOON]) {
    slots.push({
      day,
      start: s.start,
      end: s.end,
      duration: 60, // 1h par défaut
    });
  }
}

module.exports = slots;