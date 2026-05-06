// Tracks fun stats across the full run, displayed on the stats screen.
// Call MD.stats.bump('key') or MD.stats.set('key', n) from any stage.
(function() {
  const counts = {
    emailsRead: 0,
    magazinesRead: 0,
    bedFalls: 0,
    benchFalls: 0,
    bananasRescued: 0,
    wrongWorkoutKeys: 0,
    groceriesFound: 0,
    filesGepasseerd: 0,
    mamaAanroepen: 0,   // incremented randomly as a joke counter
  };

  window.MD.stats = {
    // Add 1 to a counter
    bump(key) {
      if (key in counts) counts[key]++;
    },

    // Set a counter to a specific value
    set(key, value) {
      counts[key] = value;
    },

    // Get a single counter
    get(key) {
      return counts[key] ?? 0;
    },

    // Get all counters (for stats screen)
    all() {
      return { ...counts };
    },
  };
})();
