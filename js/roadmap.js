/* Ripasso Biologia — roadmap: dati, checklist e persistenza separata */
(function () {
  const App = window.App;
  const KEY = 'ripasso.roadmap.v1';
  const VERSION = 1;
  const MATERIE = ['biologia', 'chimica', 'fisica', 'biochimica', 'istologia', 'biomolecolare', 'abilita'];

  let cache = null;

  const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const hasText = (v) => typeof v === 'string' && v.trim().length > 0;
  const list = (v) => (Array.isArray(v) ? v : []);

  function sanitize(raw) {
    const out = { v: VERSION, voci: {} };
    if (!isObject(raw) || !isObject(raw.voci)) return out;
    for (const key of Object.keys(raw.voci)) {
      if (typeof key === 'string' && key.trim() && raw.voci[key] === true) out.voci[key] = true;
    }
    return out;
  }

  function load() {
    if (cache) return cache;
    cache = { v: VERSION, voci: {} };
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) cache = sanitize(JSON.parse(raw));
    } catch (e) {
      cache = { v: VERSION, voci: {} };
    }
    return cache;
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(load()));
    } catch (e) { /* quota o storage non disponibile: la UI resta coerente */ }
  }

  function data() {
    const r = window.ROADMAP;
    return isObject(r) && Array.isArray(r.anni) ? r : null;
  }

  function years() {
    const r = data();
    return r ? r.anni.filter(isObject) : [];
  }

  function exams() {
    const out = [];
    for (const anno of years()) {
      for (const sem of list(anno.semestri)) {
        if (!isObject(sem)) continue;
        for (const esame of list(sem.esami)) {
          if (isObject(esame) && hasText(esame.id)) out.push(esame);
        }
      }
    }
    return out;
  }

  function examById(id) {
    if (!hasText(id)) return null;
    return exams().find((e) => e.id === id) || null;
  }

  function contextOf(id) {
    for (const anno of years()) {
      for (const sem of list(anno.semestri)) {
        if (!isObject(sem)) continue;
        const esame = list(sem.esami).find((e) => isObject(e) && e.id === id);
        if (esame) return { anno, semestre: sem, esame };
      }
    }
    return null;
  }

  function modules(exam) {
    return exam && Array.isArray(exam.moduli) ? exam.moduli.filter(isObject) : [];
  }

  function units(exam) {
    return exam && Array.isArray(exam.unita) ? exam.unita.filter(isObject) : [];
  }

  function keyFor(examId, unitN, argName, sub) {
    return `${examId}|${unitN}|${argName}|${sub}`;
  }

  function isChecked(examId, unitN, argName, sub) {
    return !!load().voci[keyFor(examId, unitN, argName, sub)];
  }

  function setKey(key, checked) {
    if (typeof key !== 'string' || !key) return;
    const s = load();
    if (checked) s.voci[key] = true;
    else delete s.voci[key];
    save();
  }

  function countUnit(exam, unit) {
    let total = 0;
    let done = 0;
    for (const arg of list(unit.argomenti)) {
      if (!isObject(arg)) continue;
      for (const sub of list(arg.sottoargomenti)) {
        total += 1;
        if (isChecked(exam.id, unit.n, arg.nome, sub)) done += 1;
      }
    }
    return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
  }

  function unitStats(exam, unit) {
    return countUnit(exam, unit);
  }

  function stats(exam) {
    let done = 0;
    let total = 0;
    for (const unit of units(exam)) {
      const u = countUnit(exam, unit);
      done += u.done;
      total += u.total;
    }
    return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
  }

  function setUnit(exam, unit, checked) {
    const s = load();
    for (const arg of list(unit.argomenti)) {
      if (!isObject(arg)) continue;
      for (const sub of list(arg.sottoargomenti)) {
        const key = keyFor(exam.id, unit.n, arg.nome, sub);
        if (checked) s.voci[key] = true;
        else delete s.voci[key];
      }
    }
    save();
  }

  function bookGroups(exam) {
    const libri = exam && isObject(exam.libri) ? exam.libri : null;
    if (!libri) return [];
    const groups = [
      ['consigliati', 'Consigliati'],
      ['consultazione', 'Consultazione'],
      ['atlanti', 'Atlanti']
    ];
    const out = [];
    for (const [key, label] of groups) {
      const items = list(libri[key]).filter(hasText);
      if (items.length) out.push({ key, label, items });
    }
    return out;
  }

  function exportMarkdown(exam) {
    const mods = modules(exam);
    const props = list(exam.propedeutici).filter(hasText);
    const libri = isObject(exam.libri) ? exam.libri : {};
    const lines = [
      `# Syllabus ${exam.nome} — UniBa, I anno II semestre (argomenti)`,
      '',
      '> Legenda: [ ] = da studiare, [x] = fatto.',
      `> CFU: ${exam.cfu}`,
      `> Moduli: ${mods.length ? mods.map((m) => `${m.nome} · ${m.cfu} CFU`).join('; ') : 'nessuno'}`,
      `> Modalità d'esame: ${hasText(exam.verifica) ? exam.verifica.trim() : 'non indicata'}`,
      `> Propedeuticità: ${props.length ? props.join(', ') : 'nessuna'}`
    ];
    const groups = [
      ['consigliati', 'Libri consigliati'],
      ['consultazione', 'Libri di consultazione'],
      ['atlanti', 'Atlanti']
    ];
    let anyBooks = false;
    for (const [key, label] of groups) {
      const items = list(libri[key]).filter(hasText);
      if (!items.length) continue;
      anyBooks = true;
      lines.push(`> ${label}:`);
      for (const item of items) lines.push(`> - ${item}`);
    }
    if (hasText(libri.nota)) {
      anyBooks = true;
      lines.push(`> Nota sui libri: ${libri.nota.trim()}`);
    }
    if (!anyBooks) lines.push('> Libri: nessun testo indicato.');
    lines.push(`> Il consiglio: ${hasText(exam.consiglio) ? exam.consiglio.trim() : 'nessun consiglio indicato.'}`);
    for (const unit of units(exam)) {
      lines.push('', `## Unità ${unit.n} — ${unit.titolo}`, '');
      for (const arg of list(unit.argomenti)) {
        if (!isObject(arg)) continue;
        lines.push(`### ${arg.nome}`);
        for (const sub of list(arg.sottoargomenti)) {
          lines.push(`- [${isChecked(exam.id, unit.n, arg.nome, sub) ? 'x' : ' '}] ${sub}`);
        }
        lines.push('');
      }
    }
    return lines.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n';
  }

  App.roadmap = {
    KEY,
    MATERIE,
    data,
    years,
    exams,
    examById,
    contextOf,
    modules,
    units,
    keyFor,
    isChecked,
    setKey,
    unitStats,
    stats,
    setUnit,
    bookGroups,
    exportMarkdown,
    filename(exam) { return `syllabus_${exam.id}_argomenti.md`; }
  };
})();
