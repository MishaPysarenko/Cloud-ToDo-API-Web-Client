function nowIso() {
  return new Date().toISOString();
}

function createLogger(level = 'info') {
  const levels = { debug: 10, info: 20, warn: 30, error: 40 };
  const threshold = levels[level] ?? levels.info;

  function log(currentLevel, event, fields = {}) {
    if ((levels[currentLevel] ?? 20) < threshold) return;
    const base = {
      ts: nowIso(),
      level: currentLevel,
      event
    };
    const line = { ...base, ...fields };
    const out = Object.entries(line)
      .map(([k, v]) => `${k}=${JSON.stringify(v)}`)
      .join(' ');
    console.log(out);
  }

  return {
    debug: (event, fields) => log('debug', event, fields),
    info: (event, fields) => log('info', event, fields),
    warn: (event, fields) => log('warn', event, fields),
    error: (event, fields) => log('error', event, fields)
  };
}

module.exports = { createLogger };
