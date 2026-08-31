const { DAYS, SESSION_DURATION_MINUTES } = require("./planningRules");
const TIME_SLOTS = [{ start: "08:30", end: "11:00" }, { start: "11:00", end: "13:30" }, { start: "13:30", end: "16:00" }, { start: "16:00", end: "18:30" }];
function generateWeekSlots() { return DAYS.flatMap((jour, dayIndex) => TIME_SLOTS.map((slot, slotIndex) => ({ jour, dayIndex, slotIndex, ...slot, duree: SESSION_DURATION_MINUTES }))); }
module.exports = { DAYS, TIME_SLOTS, generateWeekSlots };