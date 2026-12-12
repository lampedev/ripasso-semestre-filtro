/* Ripasso Biologia — costruzione e svolgimento delle sessioni */
(function () {
  const App = window.App;
  const U = App.util;
  const S = (App.session = {});

  function origineList(cfg) {
    return U.normalizeOrigini(cfg && cfg.origine);
  }

  // "Solo quesiti originali" ha effetto solo con Esami o Simulazioni selezionati:
  // quando il filtro non è visibile, la scelta salvata non altera i risultati.
  function soloOriginaliOn(cfg) {
    if (!cfg || !cfg.soloOriginali) return false;
    const list = origineList(cfg);
    return list.includes('esame') || list.includes('simulazione');
  }

  function origineOk(q, cfg) {
    if (!origineList(cfg).includes(U.origineOf(q))) return false;
    if (soloOriginaliOn(cfg) && q.variante === true) return false;
    return true;
  }

  function matches(q, cfg) {
    if (!cfg) return false;
    if (Array.isArray(cfg.materie) && cfg.materie.length && !cfg.materie.includes(q.materia)) return false;
    if (cfg.materia && q.materia !== cfg.materia) return false;
    if (cfg.ud != null && q.ud !== cfg.ud) return false;
    if (Array.isArray(cfg.argomenti) && cfg.argomenti.length) {
      if (!cfg.argomenti.includes(q.argomento)) return false;
    } else if (Array.isArray(cfg.argomenti)) {
      return false; // nessun argomento selezionato = nessuna domanda
    }
    if (cfg.sotto && (q.argomento !== cfg.sotto.argomento || q.sottoargomento !== cfg.sotto.sottoargomento)) return false;
    if (cfg.modo && cfg.modo !== 'mista' && q.tipo !== cfg.modo) return false;
    if (cfg.difficolta !== 'tutte' && cfg.difficolta != null && q.difficolta !== Number(cfg.difficolta)) return false;
    if (cfg.filtro === 'sbagliate' && !App.store.isWrong(q)) return false;
    if (cfg.filtro === 'maiViste' && App.store.seen(q)) return false;
    if (cfg.soloImmagini && !U.hasImmagine(q)) return false;
    if (!origineOk(q, cfg)) return false;
    return true;
  }

  function scopeFor(cfg) {
    if (cfg && Array.isArray(cfg.materie) && cfg.materie.length) {
      const out = [];
      for (const id of cfg.materie) {
        const bank = App.materie && App.materie[id];
        if (bank) for (const q of bank.questions) out.push(q);
      }
      return out;
    }
    if (cfg && cfg.materia && App.materie && App.materie[cfg.materia]) return App.materie[cfg.materia].questions;
    return App.data.questions;
  }

  S.matches = matches;
  S.scope = scopeFor;
  S.pool = (cfg) => scopeFor(cfg).filter((q) => matches(q, cfg));
  S.count = (cfg) => S.pool(cfg).length;
  S.ORIGINI = U.ORIGINI;
  S.origini = origineList;
  S.soloOriginali = soloOriginaliOn;
  S.origineOk = origineOk;

  // Conteggi per ciascuna origine nell'ambito corrente, ignorando il filtro
  // origine ma rispettando tutti gli altri (tipo, difficoltà, viste, ...).
  S.origineCounts = (cfg) => {
    const base = Object.assign({}, cfg, {
      origine: U.ORIGINI.slice(),
      soloOriginali: soloOriginaliOn(cfg)
    });
    const counts = { appunti: 0, esame: 0, simulazione: 0, alphatest: 0 };
    for (const q of scopeFor(base)) {
      if (matches(q, base)) counts[U.origineOf(q)] += 1;
    }
    return counts;
  };

  S.size = (cfg) => {
    const n = S.count(cfg);
    if (cfg.numero === 'tutte') return n;
    return Math.min(Number(cfg.numero) || 0, n);
  };

  S.make = (items, cfg) => ({
    items: items.slice(),
    idx: 0,
    answers: [],
    answered: false,
    display: null,
    correct: 0,
    startedAt: Date.now(),
    config: cfg ? JSON.parse(JSON.stringify(cfg)) : null,
    custom: !!(cfg && cfg.custom),
    telecomando: !!(App.remote && App.remote.enabled())
  });

  S.start = (cfg) => {
    const pool = U.shuffle(S.pool(cfg));
    const n = cfg.numero === 'tutte' ? pool.length : Math.min(Number(cfg.numero) || 0, pool.length);
    return S.make(pool.slice(0, n), cfg);
  };

  S.startWithIds = (ids, opts) => {
    const seen = new Set();
    const items = [];
    const globalById = (App.all && App.all.byId) || App.data.byId;
    const origine = origineList(opts);
    const solo = soloOriginaliOn(opts);
    const originCfg = { origine, soloOriginali: solo };
    for (const id of ids || []) {
      if (seen.has(id)) continue;
      const q = globalById.get(id);
      if (!q || !origineOk(q, originCfg)) continue;
      seen.add(id);
      items.push(q);
    }
    const materie = Array.from(new Set(items.map((q) => q.materia)));
    const cross = !!opts && opts.cross && materie.length > 1;
    const base = { numero: 'tutte', modo: 'mista', filtro: 'tutte', custom: true, origine: origine.slice(), soloOriginali: solo };
    const cfg = cross
      ? Object.assign(base, { cross: true, materie, materia: null })
      : Object.assign(base, { materia: materie[0] || App.materia });
    return S.make(U.shuffle(items), cfg);
  };

  S.current = (s) => (s && s.items[s.idx]) || null;

  S.optionsFor = (q) => {
    if (!q || q.tipo !== 'multipla') return null;
    return U.shuffle(q.opzioni.map((text, i) => ({ text, correct: i === q.corretta })));
  };

  S.checkCompleta = (q, raw) => {
    const input = U.norm(raw);
    if (!input) return { correct: false, empty: true, fuzzy: false };
    const canonical = String(q.risposta || '').trim();
    const candidates = [canonical, ...(Array.isArray(q.accettate) ? q.accettate : [])]
      .map((x) => String(x || '').trim())
      .filter(Boolean);
    for (const c of candidates) {
      if (U.norm(c) === input) return { correct: true, fuzzy: false, matched: c };
    }
    for (const c of candidates) {
      const target = U.norm(c);
      const len = target.length;
      const max = len >= 10 ? 2 : len >= 5 ? 1 : 0;
      if (max && U.levenshtein(input, target) <= max) {
        return { correct: true, fuzzy: true, matched: c, spelling: canonical };
      }
    }
    return { correct: false, fuzzy: false };
  };

  S.answer = (s, given) => {
    if (!s || s.answered) return null;
    const q = S.current(s);
    if (!q) return null;
    let correct = false;
    let givenText = '';
    let fuzzy = false;
    let spelling = '';

    if (q.tipo === 'vf') {
      correct = Boolean(given) === Boolean(q.risposta);
      givenText = given ? 'Vero' : 'Falso';
    } else if (q.tipo === 'multipla') {
      const opt = s.display && s.display[given];
      if (!opt) return null;
      correct = !!opt.correct;
      givenText = opt.text;
    } else {
      const raw = String(given == null ? '' : given);
      const check = S.checkCompleta(q, raw);
      if (check.empty) return null;
      correct = check.correct;
      fuzzy = !!check.fuzzy;
      spelling = check.spelling || '';
      givenText = raw.trim();
    }

    const rec = { qid: q.id, tipo: q.tipo, correct, given: givenText, fuzzy, spelling, choice: given, ts: Date.now() };
    s.answers.push(rec);
    s.answered = true;
    if (correct) s.correct += 1;
    App.store.recordAnswer(q, correct, givenText);
    return rec;
  };

  // Completamento in modalità telecomando: autovalutazione stile flashcard.
  // L'esito entra nei progressi; se negativo il testo dell'autovalutazione
  // finisce anche nello storico degli errori.
  S.selfAssess = (s, knew) => {
    if (!s || s.answered) return null;
    const q = S.current(s);
    if (!q || q.tipo !== 'completa') return null;
    const correct = !!knew;
    const given = correct ? 'autovalutazione: la sapevo' : 'autovalutazione: non la sapevo';
    const rec = {
      qid: q.id, tipo: q.tipo, correct, given,
      fuzzy: false, spelling: '', choice: correct ? 'sapevo' : 'non-sapevo',
      ts: Date.now(), self: true
    };
    s.answers.push(rec);
    s.answered = true;
    if (correct) s.correct += 1;
    App.store.recordAnswer(q, correct, given);
    return rec;
  };

  S.report = (s, endedEarly) => {
    const globalById = (App.all && App.all.byId) || App.data.byId;
    const answers = s.answers.map((a) => Object.assign({}, a, { q: globalById.get(a.qid) })).filter((a) => a.q);
    const correct = answers.filter((a) => a.correct).length;
    return {
      answers,
      tot: s.items.length,
      answered: answers.length,
      correct,
      pct: answers.length ? Math.round((correct / answers.length) * 100) : 0,
      startedAt: s.startedAt,
      endedAt: Date.now(),
      config: s.config,
      endedEarly: !!endedEarly,
      wrongIds: answers.filter((a) => !a.correct).map((a) => a.qid)
    };
  };

  const materiaRank = (id) => {
    const i = (App.materiaOrder || []).indexOf(id);
    return i < 0 ? 99 : i;
  };

  const semestreOf = (id) => {
    const bank = App.materie && App.materie[id];
    return bank ? bank.semestre : null;
  };

  const imageExport = (q) => {
    const im = q && q.immagine;
    if (!im || typeof im !== 'object' || typeof im.file !== 'string' || !im.file) return null;
    return {
      file: im.file,
      url: typeof im.url === 'string' ? im.url : '',
      credito: typeof im.credito === 'string' ? im.credito : ''
    };
  };

  // Record dettagliato della sessione conclusa. Conta solo le domande
  // effettivamente risposte, così anche "Termina" in anticipo resta coerente.
  S.detail = (report, opts) => {
    const cfg = (report && report.config) || {};
    const answers = (report && report.answers) || [];
    const options = opts || {};
    const scopeItems = Array.isArray(options.items) && options.items.length ? options.items : answers.map((a) => a.q);
    const materie = [];
    const argomenti = [];
    const udMap = new Map();
    for (const q of scopeItems) {
      if (!q) continue;
      if (!materie.includes(q.materia)) materie.push(q.materia);
      if (!argomenti.includes(q.argomento)) argomenti.push(q.argomento);
      const key = `${q.materia}||${q.ud}`;
      if (!udMap.has(key)) {
        const bank = App.materie && App.materie[q.materia];
        const ud = bank && bank.ud(q.ud);
        udMap.set(key, { materia: q.materia, ud: q.ud, titolo: ud ? ud.titolo : '' });
      }
    }
    materie.sort((a, b) => materiaRank(a) - materiaRank(b) || a.localeCompare(b, 'it'));
    argomenti.sort((a, b) => a.localeCompare(b, 'it'));
    const ud = Array.from(udMap.values()).sort((a, b) => materiaRank(a.materia) - materiaRank(b.materia) || a.ud - b.ud);

    let filtro = 'tutte';
    if (options.repeat) filtro = 'ripeti-errori';
    else if (cfg.cross) filtro = 'misto';
    else if (cfg.filtro === 'sbagliate') filtro = 'sbagliate';
    else if (cfg.filtro === 'maiViste') filtro = 'mai-viste';

    const domande = answers.map((a, i) => {
      const prev = i ? (answers[i - 1].ts || report.startedAt) : report.startedAt;
      return {
        id: a.q.id,
        materia: a.q.materia,
        ud: a.q.ud,
        argomento: a.q.argomento,
        sottoargomento: a.q.sottoargomento || '',
        tipo: a.q.tipo,
        origine: U.origineOf(a.q),
        variante: U.varianteOf(a.q),
        esito: a.correct ? 'corretta' : 'errata',
        rispostaData: a.given == null ? '' : String(a.given),
        rispostaCorretta: U.answerOf(a.q),
        tempoSec: Math.max(0, Math.round(((a.ts || report.endedAt) - prev) / 1000))
      };
    });

    const record = {
      id: `sess-${report.startedAt.toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      inizio: new Date(report.startedAt).toISOString(),
      fine: new Date(report.endedAt).toISOString(),
      durataSec: Math.max(0, Math.round((report.endedAt - report.startedAt) / 1000)),
      materie,
      ud,
      argomenti,
      modalita: ['mista', 'vf', 'multipla', 'completa'].includes(cfg.modo) ? cfg.modo : 'mista',
      difficolta: cfg.difficolta == null ? 'tutte' : cfg.difficolta,
      filtro,
      origine: origineList(cfg),
      soloOriginali: soloOriginaliOn(cfg),
      telecomando: !!options.telecomando || !!options.remote,
      domande
    };
    if (cfg.sotto && cfg.sotto.sottoargomento) record.sottoargomento = cfg.sotto.sottoargomento;
    return record;
  };

  const emptyTypeRow = () => ({ domande: 0, corrette: 0, sbagliate: 0 });
  const bump = (row, correct) => {
    row.domande += 1;
    if (correct) row.corrette += 1;
    else row.sbagliate += 1;
  };

  // Costruisce il file "resoconto sessione": totali, argomenti (con
  // sottoargomenti), tipi, UD e domande. Le percentuali sono intere.
  S.resoconto = (record) => {
    const detail = record || {};
    const stored = Array.isArray(detail.domande) ? detail.domande : [];
    const byId = (App.all && App.all.byId) || (App.data && App.data.byId) || new Map();
    const domande = stored.map((d, i) => {
      const q = byId.get(d.id) || null;
      const im = imageExport(q);
      const row = {
        n: i + 1,
        id: d.id,
        semestre: semestreOf(d.materia),
        argomento: d.argomento || (q ? q.argomento : ''),
        sottoargomento: d.sottoargomento || (q ? q.sottoargomento : '') || '',
        tipo: d.tipo || (q ? q.tipo : ''),
        origine: q ? U.origineOf(q) : U.origineOf(d),
        variante: q ? U.varianteOf(q) : !!d.variante,
        domanda: q ? q.domanda : '',
        esito: d.esito === 'corretta' ? 'corretta' : 'errata',
        rispostaData: d.rispostaData == null ? '' : String(d.rispostaData),
        rispostaCorretta: d.rispostaCorretta || (q ? U.answerOf(q) : ''),
        spiegazione: q ? (q.spiegazione || '') : '',
        fonte: q ? (q.fonte || '') : ''
      };
      if (im) row.immagine = im;
      return row;
    });
    const totaleDomande = domande.length;
    const totaleCorrette = domande.filter((d) => d.esito === 'corretta').length;

    const topics = new Map();
    const types = { vf: emptyTypeRow(), multipla: emptyTypeRow(), completa: emptyTypeRow() };
    const origins = { appunti: emptyTypeRow(), esame: emptyTypeRow(), simulazione: emptyTypeRow(), alphatest: emptyTypeRow() };
    const units = new Map();
    for (let i = 0; i < stored.length; i += 1) {
      const d = stored[i];
      const correct = d.esito === 'corretta';
      const key = `${d.materia}||${d.ud}||${d.argomento}`;
      let topic = topics.get(key);
      if (!topic) {
        topic = { materia: d.materia, ud: d.ud, argomento: d.argomento, domande: 0, corrette: 0, sbagliate: 0, sotto: new Map() };
        topics.set(key, topic);
      }
      bump(topic, correct);
      const subName = d.sottoargomento || '';
      let sub = topic.sotto.get(subName);
      if (!sub) { sub = { sottoargomento: subName, domande: 0, corrette: 0, sbagliate: 0 }; topic.sotto.set(subName, sub); }
      bump(sub, correct);

      if (types[d.tipo]) bump(types[d.tipo], correct);
      const origine = domande[i].origine;
      if (origins[origine]) bump(origins[origine], correct);

      const uKey = `${d.materia}||${d.ud}`;
      let unit = units.get(uKey);
      if (!unit) { unit = { materia: d.materia, ud: d.ud, domande: 0, corrette: 0, sbagliate: 0 }; units.set(uKey, unit); }
      bump(unit, correct);
    }

    const perArgomento = Array.from(topics.values()).map((t) => ({
      materia: t.materia,
      ud: t.ud,
      argomento: t.argomento,
      domande: t.domande,
      corrette: t.corrette,
      sbagliate: t.sbagliate,
      percentuale: U.pct(t.corrette, t.domande),
      perSottoargomento: Array.from(t.sotto.values())
        .sort((a, b) => U.pct(a.corrette, a.domande) - U.pct(b.corrette, b.domande) || a.sottoargomento.localeCompare(b.sottoargomento, 'it'))
        .map((s) => ({ sottoargomento: s.sottoargomento, domande: s.domande, corrette: s.corrette, sbagliate: s.sbagliate }))
    })).sort((a, b) => materiaRank(a.materia) - materiaRank(b.materia) || a.ud - b.ud || (a.percentuale - b.percentuale) || a.argomento.localeCompare(b.argomento, 'it'));

    const perTipo = {};
    for (const key of ['vf', 'multipla', 'completa']) perTipo[key] = types[key];
    const perOrigine = {};
    for (const key of U.ORIGINI) perOrigine[key] = origins[key];

    const perUd = Array.from(units.values())
      .sort((a, b) => materiaRank(a.materia) - materiaRank(b.materia) || a.ud - b.ud)
      .map((u) => ({ materia: u.materia, ud: u.ud, domande: u.domande, corrette: u.corrette, sbagliate: u.sbagliate, percentuale: U.pct(u.corrette, u.domande) }));

    let durataSec = Number(detail.durataSec);
    if (!Number.isFinite(durataSec)) {
      const start = Date.parse(detail.inizio);
      const end = Date.parse(detail.fine);
      durataSec = Number.isFinite(start) && Number.isFinite(end) ? Math.max(0, Math.round((end - start) / 1000)) : 0;
    }

    const udList = Array.isArray(detail.ud) && detail.ud.length
      ? detail.ud.map((u) => ({ materia: u.materia, ud: u.ud, titolo: u.titolo || '' }))
      : perUd.map((u) => {
        const bank = App.materie && App.materie[u.materia];
        const info = bank && bank.ud(u.ud);
        return { materia: u.materia, ud: u.ud, titolo: info ? info.titolo : '' };
      });
    const materie = Array.isArray(detail.materie) && detail.materie.length
      ? detail.materie.slice()
      : Array.from(new Set(stored.map((d) => d.materia)));

    return {
      sessione: {
        id: detail.id || '',
        inizio: detail.inizio || '',
        fine: detail.fine || '',
        durata: U.durationLabel(durataSec),
        materie,
        materieSemestre: materie.reduce((out, id) => { out[id] = semestreOf(id); return out; }, {}),
        ud: udList,
        modalita: detail.modalita || 'mista',
        filtro: detail.filtro || 'tutte',
        difficolta: detail.difficolta == null ? 'tutte' : detail.difficolta,
        origine: Array.isArray(detail.origine) ? U.normalizeOrigini(detail.origine) : U.ORIGINI.slice(),
        soloOriginali: detail.soloOriginali === true,
        telecomando: !!detail.telecomando
      },
      totale: {
        domande: totaleDomande,
        corrette: totaleCorrette,
        sbagliate: totaleDomande - totaleCorrette,
        percentuale: U.pct(totaleCorrette, totaleDomande)
      },
      perArgomento,
      perTipo,
      perOrigine,
      perUd,
      domande
    };
  };
})();
