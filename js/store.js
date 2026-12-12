/* Ripasso Biologia — persistenza dei progressi in localStorage, robusta a dati corrotti */
(function () {
  const App = window.App;
  const U = App.util;
  const KEY = 'ripasso-biologia.progresso.v1';
  const VERSION = 1;
  const MOTIVI = ['errata', 'ambigua', 'refuso', 'altro'];

  const blank = () => ({ v: VERSION, risposte: {}, giorni: {}, segnalazioni: [], sessioni: [] });
  const isObj = (x) => x != null && typeof x === 'object' && !Array.isArray(x);
  const isInt = (x) => typeof x === 'number' && Number.isFinite(x) && x >= 0;
  const str = (x, max) => (typeof x === 'string' ? x.slice(0, max || 500) : '');
  const TIPI = ['vf', 'multipla', 'completa'];
  const MODALITA = ['mista', 'vf', 'multipla', 'completa'];
  const FILTRI = ['tutte', 'sbagliate', 'mai-viste', 'ripeti-errori', 'misto'];
  const DETAIL_KEYS = ['id', 'inizio', 'fine', 'durataSec', 'materie', 'ud', 'argomenti', 'sottoargomento', 'modalita', 'difficolta', 'filtro', 'origine', 'soloOriginali', 'telecomando', 'domande'];

  const isoDate = (x) => {
    const ts = typeof x === 'string' ? Date.parse(x) : NaN;
    return Number.isFinite(ts) ? new Date(ts).toISOString() : null;
  };

  function cleanQuestionDetail(raw) {
    if (!isObj(raw)) return null;
    const id = str(raw.id, 120);
    if (!id || !isInt(raw.ud) || !TIPI.includes(raw.tipo)) return null;
    const esito = raw.esito === 'corretta' ? 'corretta' : raw.esito === 'errata' ? 'errata' : null;
    if (!esito) return null;
    const out = {
      id,
      materia: str(raw.materia, 30),
      ud: Math.floor(raw.ud),
      argomento: str(raw.argomento, 200),
      sottoargomento: str(raw.sottoargomento, 200),
      tipo: raw.tipo,
      origine: U.ORIGINI.includes(raw.origine) ? raw.origine : 'appunti',
      variante: raw.variante === true,
      esito,
      rispostaData: str(raw.rispostaData, 300),
      rispostaCorretta: str(raw.rispostaCorretta, 300)
    };
    if (isInt(raw.tempoSec)) out.tempoSec = Math.min(Math.floor(raw.tempoSec), 86400);
    return out;
  }

  function cleanSessionDetail(raw) {
    if (!isObj(raw) || !Array.isArray(raw.domande) || !raw.domande.length) return null;
    const id = str(raw.id, 120);
    const inizio = isoDate(raw.inizio);
    const fine = isoDate(raw.fine);
    if (!id || !inizio || !fine) return null;
    const domande = raw.domande.slice(0, 500).map(cleanQuestionDetail).filter(Boolean);
    if (!domande.length) return null;
    const materie = Array.isArray(raw.materie)
      ? Array.from(new Set(raw.materie.filter((x) => typeof x === 'string' && x).map((x) => x.slice(0, 30))))
      : [];
    const ud = Array.isArray(raw.ud) ? raw.ud.filter((u) => isObj(u) && isInt(u.ud) && u.ud > 0)
      .slice(0, 50)
      .map((u) => ({ materia: str(u.materia, 30), ud: Math.floor(u.ud), titolo: str(u.titolo, 200) })) : [];
    const argomenti = Array.isArray(raw.argomenti)
      ? Array.from(new Set(raw.argomenti.filter((x) => typeof x === 'string' && x).map((x) => x.slice(0, 200))))
      : [];
    const difficolta = raw.difficolta === 'tutte' ? 'tutte'
      : [1, 2, 3].includes(Number(raw.difficolta)) ? Number(raw.difficolta) : 'tutte';
    const out = {
      id,
      inizio,
      fine,
      durataSec: isInt(raw.durataSec) ? Math.min(Math.floor(raw.durataSec), 86400) : 0,
      materie,
      ud,
      argomenti,
      modalita: MODALITA.includes(raw.modalita) ? raw.modalita : 'mista',
      difficolta,
      filtro: FILTRI.includes(raw.filtro) ? raw.filtro : 'tutte',
      origine: Array.isArray(raw.origine) ? U.normalizeOrigini(raw.origine) : U.ORIGINI.slice(),
      soloOriginali: raw.soloOriginali === true,
      telecomando: raw.telecomando === true,
      domande
    };
    if (typeof raw.sottoargomento === 'string' && raw.sottoargomento.trim()) out.sottoargomento = raw.sottoargomento.slice(0, 200);
    return out;
  }

  function stripDetail(entry) {
    for (const key of DETAIL_KEYS) delete entry[key];
  }

  // Le più recenti restano dettagliate; oltre le 50 il record resta riepilogo.
  function trimSessionDetails(list) {
    let detailed = 0;
    for (const entry of list) {
      if (!Array.isArray(entry.domande)) continue;
      detailed += 1;
      if (detailed > 50) stripDetail(entry);
    }
  }

  function cleanSession(raw) {
    if (!isObj(raw) || !isInt(raw.ts) || !isInt(raw.tot) || !isInt(raw.corrette)) return null;
    const detail = cleanSessionDetail(raw);
    const domande = detail ? detail.domande : [];
    const tot = detail ? domande.length : Math.min(raw.tot, 1000);
    const corrette = detail
      ? domande.filter((d) => d.esito === 'corretta').length
      : Math.min(raw.corrette, tot);
    const out = {
      ts: raw.ts,
      tot,
      corrette,
      materia: typeof raw.materia === 'string' ? raw.materia.slice(0, 20) : ''
    };
    if (detail) Object.assign(out, detail);
    return out;
  }

  let p = blank();
  let corrupted = false;

  function sanitize(raw) {
    const out = blank();
    if (!isObj(raw)) return null;
    if (isObj(raw.risposte)) {
      for (const [id, r] of Object.entries(raw.risposte)) {
        if (!id || !isObj(r)) continue;
        const tentativi = Math.min(isInt(r.tentativi) ? Math.floor(r.tentativi) : 0, 100000);
        const corrette = Math.min(isInt(r.corrette) ? Math.floor(r.corrette) : 0, tentativi);
        const rec = {
          tentativi,
          corrette,
          ultimoEsito: r.ultimoEsito === 'errata' ? 'errata' : r.ultimoEsito === 'corretta' ? 'corretta' : null,
          ultimoTs: isInt(r.ultimoTs) ? r.ultimoTs : 0
        };
        // Formato precedente all'export errori: il campo può mancare del tutto.
        if (Array.isArray(r.risposteErrate)) {
          const errate = r.risposteErrate
            .filter((x) => isObj(x) && typeof x.risposta === 'string' && x.risposta.trim())
            .slice(-5)
            .map((x) => ({ ts: isInt(x.ts) ? x.ts : rec.ultimoTs, risposta: str(x.risposta.trim(), 300) }));
          if (errate.length) rec.risposteErrate = errate;
        }
        out.risposte[id] = rec;
      }
    }
    if (isObj(raw.giorni)) {
      for (const [day, n] of Object.entries(raw.giorni)) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !isInt(n) || n <= 0) continue;
        out.giorni[day] = Math.min(Math.floor(n), 10000);
      }
    }
    if (Array.isArray(raw.segnalazioni)) {
      out.segnalazioni = raw.segnalazioni
        .filter((r) => isObj(r) && typeof r.id === 'string' && MOTIVI.includes(r.motivo))
        .slice(0, 300)
        .map((r) => ({
          id: r.id,
          motivo: r.motivo,
          nota: str(r.nota, 500),
          ts: isInt(r.ts) ? r.ts : Date.now()
        }));
    }
    if (Array.isArray(raw.sessioni)) {
      out.sessioni = raw.sessioni
        .slice(0, 80)
        .map(cleanSession)
        .filter(Boolean);
      trimSessionDetails(out.sessioni);
    }
    return out;
  }

  function periodBounds(periodo) {
    const range = U.periodRange(periodo);
    if (range.tipo === 'sempre') return null;
    const start = range.dal ? U.dateStart(range.dal) : null;
    const end = range.al ? U.dateEnd(range.al) : null;
    if (start == null && end == null) return null;
    return { start, end };
  }

  function errorsFor(opts) {
    const o = opts || {};
    const quali = o.quali === 'recuperare' ? 'recuperare' : 'almeno-una-volta';
    const ids = Array.isArray(o.ids) ? new Set(o.ids) : null;
    const materie = Array.isArray(o.materie) ? new Set(o.materie) : null;
    const udSel = o.ud && typeof o.ud === 'object' ? o.ud : null;
    const bounds = periodBounds(o.periodo);
    const inPeriod = (ts) => !!bounds && (bounds.start == null || ts >= bounds.start) && (bounds.end == null || ts <= bounds.end);
    const rows = [];
    for (const q of (App.all && App.all.questions) || []) {
      if (materie && !materie.has(q.materia)) continue;
      if (ids && !ids.has(q.id)) continue;
      const r = p.risposte[q.id];
      if (!r || !r.tentativi) continue;
      const errori = r.tentativi - r.corrette;
      if (errori <= 0) continue;
      if (quali === 'recuperare' && r.ultimoEsito !== 'errata') continue;
      if (udSel && Object.prototype.hasOwnProperty.call(udSel, q.materia)) {
        const uds = Array.isArray(udSel[q.materia]) ? udSel[q.materia] : [];
        if (!uds.includes(q.ud)) continue;
      }

      const history = Array.isArray(r.risposteErrate) ? r.risposteErrate : [];
      let risposteDate = [];
      let erroriNelPeriodo;
      if (!bounds) {
        erroriNelPeriodo = errori;
        risposteDate = history.map((x) => ({ data: new Date(x.ts).toISOString(), risposta: x.risposta }));
      } else if (history.length) {
        const dentro = history.filter((x) => inPeriod(x.ts));
        if (!dentro.length) continue;
        erroriNelPeriodo = dentro.length;
        risposteDate = dentro.map((x) => ({ data: new Date(x.ts).toISOString(), risposta: x.risposta }));
      } else {
        // Record precedente allo storico risposte: l'unica data utile è l'ultimo tentativo.
        if (r.ultimoEsito !== 'errata' || !inPeriod(r.ultimoTs)) continue;
        erroriNelPeriodo = 1;
      }

      const bank = App.materie && App.materie[q.materia];
      const ud = bank ? bank.ud(q.ud) : null;
      const row = {
        materia: q.materia,
        ud: q.ud,
        udTitolo: ud ? ud.titolo : '',
        argomento: q.argomento,
        sottoargomento: q.sottoargomento || '',
        id: q.id,
        tipo: q.tipo,
        difficolta: q.difficolta == null ? null : q.difficolta,
        domanda: q.domanda,
        rispostaCorretta: U.answerOf(q),
        risposteDate,
        tentativi: r.tentativi,
        errori,
        erroriNelPeriodo,
        ultimoEsito: r.ultimoEsito,
        ultimoTentativo: new Date(r.ultimoTs).toISOString(),
        spiegazione: q.spiegazione || '',
        fonte: q.fonte || '',
        origine: U.origineOf(q),
        variante: U.varianteOf(q),
        semestre: bank ? bank.semestre : null
      };
      if (q.immagine && typeof q.immagine === 'object' && typeof q.immagine.file === 'string' && q.immagine.file) {
        row.immagine = {
          file: q.immagine.file,
          url: typeof q.immagine.url === 'string' ? q.immagine.url : '',
          credito: typeof q.immagine.credito === 'string' ? q.immagine.credito : ''
        };
      }
      if (q.tipo === 'multipla') row.opzioni = q.opzioni.slice();
      if (q.tipo === 'completa') row.accettate = Array.isArray(q.accettate) ? q.accettate.slice() : [];
      rows.push(row);
    }
    const order = (App.materiaOrder || []).reduce((m, id, i) => { m[id] = i; return m; }, {});
    rows.sort((a, b) => {
      const ma = order[a.materia] == null ? 99 : order[a.materia];
      const mb = order[b.materia] == null ? 99 : order[b.materia];
      if (ma !== mb) return ma - mb;
      if (a.ud !== b.ud) return a.ud - b.ud;
      const arg = String(a.argomento).localeCompare(String(b.argomento), 'it');
      if (arg) return arg;
      if (a.errori !== b.errori) return b.errori - a.errori;
      return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    });
    const perMateria = {};
    const perUd = {};
    for (const row of rows) {
      perMateria[row.materia] = (perMateria[row.materia] || 0) + 1;
      if (!perUd[row.materia]) perUd[row.materia] = {};
      perUd[row.materia][row.ud] = (perUd[row.materia][row.ud] || 0) + 1;
    }
    return { totale: rows.length, perMateria, perUd, errori: rows };
  }

  const S = (App.store = {
    MOTIVI,
    get corrupted() { return corrupted; },

    load() {
      try {
        const raw = localStorage.getItem(KEY);
        if (!raw) return p;
        const parsed = JSON.parse(raw);
        const clean = sanitize(parsed);
        if (!clean) { corrupted = true; p = blank(); return p; }
        p = clean;
        return p;
      } catch (e) {
        corrupted = true;
        p = blank();
        return p;
      }
    },

    save() {
      try {
        localStorage.setItem(KEY, JSON.stringify(p));
        return true;
      } catch (e) {
        return false;
      }
    },

    entry(id) {
      return p.risposte[id] || null;
    },

    seen(q) {
      const r = p.risposte[q.id];
      return !!r && r.tentativi > 0;
    },

    isWrong(q) {
      const r = p.risposte[q.id];
      return !!r && r.ultimoEsito === 'errata';
    },

    errors(opts) {
      return errorsFor(opts);
    },

    recordAnswer(q, correct, given) {
      const r = p.risposte[q.id] || { tentativi: 0, corrette: 0, ultimoEsito: null, ultimoTs: 0 };
      r.tentativi += 1;
      if (correct) r.corrette += 1;
      r.ultimoEsito = correct ? 'corretta' : 'errata';
      r.ultimoTs = Date.now();
      if (!correct && typeof given === 'string' && given.trim()) {
        const errate = Array.isArray(r.risposteErrate) ? r.risposteErrate : [];
        errate.push({ ts: r.ultimoTs, risposta: given.trim().slice(0, 300) });
        r.risposteErrate = errate.slice(-5);
      }
      p.risposte[q.id] = r;
      const day = U.todayKey();
      p.giorni[day] = (p.giorni[day] || 0) + 1;
      S.save();
      return r;
    },

    aggregate(questions) {
      let tentativi = 0;
      let corrette = 0;
      let viste = 0;
      for (const q of questions || []) {
        const r = p.risposte[q.id];
        if (!r || !r.tentativi) continue;
        viste += 1;
        tentativi += r.tentativi;
        corrette += r.corrette;
      }
      return {
        n: (questions || []).length,
        viste,
        tentativi,
        corrette,
        pct: tentativi ? Math.round((corrette / tentativi) * 100) : 0
      };
    },

    overview(questions) {
      let scope = null;
      if (Array.isArray(questions)) {
        scope = new Set(questions.map((q) => q && q.id).filter(Boolean));
      }
      let tentativi = 0;
      let corrette = 0;
      let viste = 0;
      const known = (App.all && App.all.byId) || (App.data && App.data.byId);
      for (const [id, r] of Object.entries(p.risposte)) {
        if (!r || !r.tentativi) continue;
        if (scope) {
          if (!scope.has(id)) continue;
        } else if (known && !known.has(id)) continue;
        viste += 1;
        tentativi += r.tentativi;
        corrette += r.corrette;
      }
      return {
        n: scope ? scope.size : (App.all ? App.all.questions.length : viste),
        viste,
        tentativi,
        corrette,
        accuratezza: tentativi ? Math.round((corrette / tentativi) * 100) : 0,
        streak: S.streak(),
        sessioni: p.sessioni.length,
        segnalazioni: p.segnalazioni.length
      };
    },

    sessionCount(materia) {
      if (!materia) return p.sessioni.length;
      // Le sessioni salvate prima del multi-materia non hanno il campo: erano tutte di biologia.
      return p.sessioni.filter((s) => s.materia === materia || (materia === 'biologia' && !s.materia)).length;
    },

    streak() {
      const days = Object.keys(p.giorni).filter((d) => p.giorni[d] > 0).sort().reverse();
      if (!days.length) return 0;
      const today = U.todayKey();
      const yesterday = U.dayKeyOffset(-1);
      if (days[0] !== today && days[0] !== yesterday) return 0;
      let count = 0;
      let cursor = days[0];
      const seen = new Set(days);
      while (seen.has(cursor)) {
        count += 1;
        const [y, m, d] = cursor.split('-').map(Number);
        const prev = new Date(y, m - 1, d - 1, 12);
        cursor = U.todayKey(prev);
      }
      return count;
    },

    recordSession(record) {
      const r = record || {};
      const detail = cleanSessionDetail(r);
      const domande = detail ? detail.domande : [];
      const tot = detail ? domande.length : Math.max(0, Math.floor(r.tot || 0));
      const corrette = detail
        ? domande.filter((d) => d.esito === 'corretta').length
        : Math.min(Math.max(0, Math.floor(r.corrette || 0)), tot);
      const materie = detail ? detail.materie : [];
      const fallbackMateria = typeof r.materia === 'string' ? r.materia.slice(0, 20) : '';
      const materia = detail
        ? (materie.length > 1 ? 'mista' : (materie[0] || fallbackMateria))
        : fallbackMateria;
      const entry = {
        ts: detail ? Date.parse(detail.fine) : Date.now(),
        tot,
        corrette,
        materia: materia.slice(0, 20)
      };
      if (detail) Object.assign(entry, detail);
      p.sessioni.unshift(entry);
      if (p.sessioni.length > 80) p.sessioni.length = 80;
      trimSessionDetails(p.sessioni);
      S.save();
      return entry;
    },

    sessionsDetailed() {
      return p.sessioni.filter((s) => Array.isArray(s.domande) && s.domande.length > 0);
    },

    sessionById(id) {
      if (!id) return null;
      return p.sessioni.find((s) => s.id === id) || null;
    },

    addReport(id, motivo, nota) {
      if (!id || !MOTIVI.includes(motivo)) return false;
      p.segnalazioni = p.segnalazioni.filter((r) => !(r.id === id && r.motivo === motivo && Date.now() - r.ts < 1500));
      p.segnalazioni.unshift({ id, motivo, nota: str(nota, 500), ts: Date.now() });
      if (p.segnalazioni.length > 300) p.segnalazioni.length = 300;
      S.save();
      return true;
    },

    removeReport(ts) {
      p.segnalazioni = p.segnalazioni.filter((r) => r.ts !== ts);
      S.save();
    },

    reports() {
      return p.segnalazioni.slice();
    },

    exportReports() {
      return p.segnalazioni.map((r) => {
        const q = App.all && App.all.byId ? App.all.byId.get(r.id) : null;
        return {
          id: r.id,
          motivo: r.motivo,
          nota: r.nota,
          segnalataIl: new Date(r.ts).toISOString(),
          domanda: q ? q.domanda : null,
          tipo: q ? q.tipo : null,
          materia: q ? q.materia : null,
          ud: q ? q.ud : null,
          argomento: q ? q.argomento : null,
          sottoargomento: q ? q.sottoargomento : null,
          rispostaCorretta: q ? U.answerOf(q) : null,
          spiegazione: q ? q.spiegazione : null,
          fonte: q ? q.fonte : null
        };
      });
    },

    reset() {
      const reports = p.segnalazioni.slice();
      p = blank();
      p.segnalazioni = reports;
      corrupted = false;
      S.save();
    }
  });

  S.load();
})();
