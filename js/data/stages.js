// Ordered stage list. Each entry maps a stable ID to a Phaser scene key.
// StageManager uses this list to know what comes next.
// Stages marked optional:true are skipped if MD.DEV_MODE is false and they're cut.
window.MD.STAGES = [
  { id: 'title',              sceneKey: 'TitleScene',         time: null,    label: 'Super Sara' },
  { id: 's0630-bed',          sceneKey: 'BedScene',           time: '06:30', label: 'Bed-balans' },
  { id: 's0700-porridge',     sceneKey: 'PorridgeScene',      time: '07:00', label: 'Pap, sap & koffie' },
  { id: 's0745-dressing',     sceneKey: 'DressingScene',      time: '07:45', label: 'Aankleden', optional: true },
  { id: 's0810-cycling',      sceneKey: 'CyclingScene',       time: '08:10', label: 'Naar school fietsen' },
  { id: 's0830-driving',      sceneKey: 'DrivingScene',       time: '08:30', label: 'Auto naar werk' },
  { id: 's0900-emails',       sceneKey: 'EmailsScene',        time: '09:00', label: 'Mailbox-marathon' },
  { id: 's1600-driving-back', sceneKey: 'DrivingBackScene',   time: '16:00', label: 'Auto terug', optional: true },
  { id: 's1630-magazines',    sceneKey: 'MagazinesScene',     time: '16:30', label: 'Volkskrant-stapel' },
  { id: 's1700-groceries',    sceneKey: 'GroceriesScene',     time: '17:00', label: 'Boodschappen' },
  { id: 's1800-dinner',       sceneKey: 'DinnerScene',        time: '18:00', label: 'Avondeten' },
  { id: 's1830-bedtime',      sceneKey: 'BedtimeScene',       time: '18:30', label: 'Kinderen naar bed', optional: true },
  { id: 's1930-workout',      sceneKey: 'WorkoutScene',       time: '19:30', label: 'Mom-in-Balance' },
  { id: 's2100-slimste-mens', sceneKey: 'SlimsteMensScene',   time: '21:00', label: 'De Slimste Mens' },
  { id: 'stats',              sceneKey: 'StatsScene',         time: null,    label: 'Statistieken' },
  { id: 'prize-reveal',       sceneKey: 'PrizeRevealScene',   time: null,    label: 'De prijs' },
];

// Returns the scene key that follows the given stage ID.
window.MD.nextStage = function(currentId) {
  const list = window.MD.STAGES;
  const idx = list.findIndex(s => s.id === currentId);
  if (idx === -1 || idx === list.length - 1) return null;
  return list[idx + 1].sceneKey;
};
