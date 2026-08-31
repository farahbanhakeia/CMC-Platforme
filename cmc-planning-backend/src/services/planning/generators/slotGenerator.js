const { DAYS, TIME_SLOTS, generateWeekSlots } = require("../constants/weekSlots");
function generateSlots() { return generateWeekSlots(); }
module.exports = { generateSlots, DAYS, SLOTS: TIME_SLOTS };