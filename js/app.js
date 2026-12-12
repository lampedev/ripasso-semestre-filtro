/* Ripasso Biologia — bootstrap, routing, interazioni */
(function () {
  const App = window.App;
  const U = App.util;
  const V = App.views;
  const $ = (s, r) => U.$(s, r);
  const $$ = (s, r) => U.$$(s, r);

  const state = (App.state = {
    session: null,
    report: null,
    configDraft: null,
    configPending: false,
    lastPath: null,
    modalOpen: false,
    lastFocus: null,
    errorExport: null,
    remoteOpen: false,
    remoteFocus: { index: 0 },
    semestre: 1,
    soloImmagini: false,
    imageOpen: null
  });

  let toastTimer = null;
  let wakeLock = null;
  let wakePending = false;

  /* ------------------------------------------------------------------ */
  /* Dati                                                                */
  /* ------------------------------------------------------------------ */
  const MATERIA_ORDER = (App.materiaOrder = [
    'biologia', 'chimica', 'fisica',
    'biochimica', 'istologia', 'biomolecolare', 'abilita'
  ]);
  const MATERIA_META = {
    biologia: { short: 'Biologia', nome: 'biologia', titolo: 'Biologia', icon: 'cell', semestre: 1 },
    chimica: { short: 'Chimica', nome: 'chimica', titolo: 'Chimica e propedeutica biochimica', icon: 'flask', semestre: 1 },
    fisica: { short: 'Fisica', nome: 'fisica', titolo: 'Fisica', icon: 'atom', semestre: 1 },
    biochimica: { short: 'Biochimica', nome: 'biochimica', titolo: 'Biochimica', icon: 'molecule', semestre: 2 },
    istologia: { short: 'Istologia', nome: 'istologia', titolo: 'Istologia ed Embriologia', icon: 'microscope', semestre: 2 },
    biomolecolare: { short: 'Biologia molecolare', nome: 'biologia molecolare', titolo: 'Biologia molecolare, Biologia e Fisica medica', icon: 'dna', semestre: 2 },
    abilita: { short: 'Abilità', nome: 'abilità', titolo: 'Abilità informatiche, linguistiche e professionali', icon: 'keyboard', semestre: 2 }
  };

  const ERROR_FILTER_KEY = 'ripasso.errori.filtri.v1';
  const ORIGINE_KEY = 'ripasso.origine.v1';
  const SEMESTRE_KEY = 'ripasso.semestre.v1';
  const IMMAGINI_KEY = 'ripasso.soloImmagini.v1';
  const PERIOD_TIPI = ['sempre', 'oggi', 'ultimi7', 'ultimi30', 'custom'];

  function defaultOrigine() {
    return { origine: U.ORIGINI.slice(), soloOriginali: false };
  }

  function sanitizeOrigine(raw) {
    const out = defaultOrigine();
    if (!raw || typeof raw !== 'object') return out;
    if (Array.isArray(raw.origine)) out.origine = U.normalizeOrigini(raw.origine);
    if (typeof raw.soloOriginali === 'boolean') out.soloOriginali = raw.soloOriginali;
    return out;
  }

  function initOrigine() {
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(ORIGINE_KEY)); } catch (e) { /* noop */ }
    state.origine = sanitizeOrigine(raw);
  }

  function saveOrigine(d) {
    state.origine = {
      origine: U.normalizeOrigini(d.origine),
      soloOriginali: !!d.soloOriginali
    };
    try { localStorage.setItem(ORIGINE_KEY, JSON.stringify(state.origine)); } catch (e) { /* noop */ }
  }

  function initSemestre() {
    let raw = '';
    try { raw = localStorage.getItem(SEMESTRE_KEY) || ''; } catch (e) { /* noop */ }
    state.semestre = raw === '2' ? 2 : 1;
  }

  function saveSemestre() {
    try { localStorage.setItem(SEMESTRE_KEY, String(state.semestre)); } catch (e) { /* noop */ }
  }

  function initSoloImmagini() {
    try { state.soloImmagini = localStorage.getItem(IMMAGINI_KEY) === '1'; } catch (e) { state.soloImmagini = false; }
  }

  function saveSoloImmagini() {
    try { localStorage.setItem(IMMAGINI_KEY, state.soloImmagini ? '1' : '0'); } catch (e) { /* noop */ }
  }

  function semestreOfMateria(id) {
    const bank = App.materie && App.materie[id];
    return bank ? bank.semestre : 1;
  }

  function allUdOf(id) {
    const bank = App.materie && App.materie[id];
    return bank ? bank.syllabus.map((u) => Number(u.ud)) : [];
  }

  function defaultErrorExport() {
    const ud = {};
    const list = App.exportMaterie ? App.exportMaterie() : MATERIA_ORDER;
    for (const id of list) ud[id] = allUdOf(id);
    return {
      materie: list.slice(),
      ud,
      periodo: { tipo: 'sempre', dal: '', al: '' },
      quali: 'almeno-una-volta'
    };
  }

  function sanitizeErrorExport(raw) {
    const out = defaultErrorExport();
    if (!raw || typeof raw !== 'object') return out;
    if (Array.isArray(raw.materie)) {
      const set = new Set(raw.materie.filter((id) => MATERIA_ORDER.includes(id)));
      out.materie = MATERIA_ORDER.filter((id) => set.has(id));
    }
    if (raw.ud && typeof raw.ud === 'object') {
      for (const id of MATERIA_ORDER) {
        if (!Array.isArray(raw.ud[id])) continue;
        const allowed = new Set(allUdOf(id));
        out.ud[id] = Array.from(new Set(raw.ud[id].filter((n) => Number.isInteger(n) && allowed.has(n)))).sort((a, b) => a - b);
      }
    }
    if (raw.periodo && typeof raw.periodo === 'object') {
      if (PERIOD_TIPI.includes(raw.periodo.tipo)) out.periodo.tipo = raw.periodo.tipo;
      out.periodo.dal = U.dateStart(raw.periodo.dal) != null ? raw.periodo.dal : '';
      out.periodo.al = U.dateEnd(raw.periodo.al) != null ? raw.periodo.al : '';
    }
    if (raw.quali === 'recuperare' || raw.quali === 'almeno-una-volta') out.quali = raw.quali;
    return out;
  }

  function initErrorExport() {
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(ERROR_FILTER_KEY)); } catch (e) { /* noop */ }
    state.errorExport = sanitizeErrorExport(raw);
  }

  function saveErrorExport() {
    try { localStorage.setItem(ERROR_FILTER_KEY, JSON.stringify(state.errorExport)); } catch (e) { /* noop */ }
  }

  function toggleErrorMateria(id) {
    if (!MATERIA_ORDER.includes(id)) return;
    const list = state.errorExport.materie;
    const i = list.indexOf(id);
    if (i >= 0) list.splice(i, 1); else list.push(id);
    state.errorExport.materie = MATERIA_ORDER.filter((x) => list.includes(x));
    saveErrorExport();
    updateErrorExportUi();
  }

  function toggleErrorUd(id, ud) {
    if (!state.errorExport.ud[id]) state.errorExport.ud[id] = [];
    const list = state.errorExport.ud[id];
    const i = list.indexOf(ud);
    if (i >= 0) list.splice(i, 1); else list.push(ud);
    list.sort((a, b) => a - b);
    saveErrorExport();
    updateErrorExportUi();
  }

  function setErrorUd(id, mode) {
    state.errorExport.ud[id] = mode === 'all' ? allUdOf(id) : [];
    saveErrorExport();
    updateErrorExportUi();
  }

  function applyErrorPreset(name) {
    const f = state.errorExport;
    if (name === 'tutto') {
      state.errorExport = defaultErrorExport();
    } else if (name === 'materia') {
      f.materie = [App.data.id];
      f.ud[App.data.id] = allUdOf(App.data.id);
      f.periodo.tipo = 'sempre';
      f.quali = 'almeno-una-volta';
    } else if (name === 'settimana') {
      f.periodo.tipo = 'ultimi7';
    } else if (name === 'oggi') {
      f.periodo.tipo = 'oggi';
    }
    saveErrorExport();
    updateErrorExportUi();
  }

  function setErrorPeriod(tipo) {
    if (!PERIOD_TIPI.includes(tipo)) return;
    const p = state.errorExport.periodo;
    p.tipo = tipo;
    if (tipo === 'custom' && !p.dal && !p.al) {
      p.dal = U.dayKeyOffset(-6);
      p.al = U.todayKey();
    }
    saveErrorExport();
    updateErrorExportUi();
  }

  function setErrorQuali(val) {
    state.errorExport.quali = val === 'recuperare' ? 'recuperare' : 'almeno-una-volta';
    saveErrorExport();
    updateErrorExportUi();
  }

  function rawBanks() {
    if (window.BANKS && typeof window.BANKS === 'object') {
      const entries = Object.entries(window.BANKS).filter(([, b]) => b && typeof b === 'object');
      if (entries.length) return entries;
    }
    // Compatibilità con la versione mono-materia: window.BANK = banca di biologia.
    if (window.BANK && typeof window.BANK === 'object') return [['biologia', window.BANK]];
    return [];
  }

  function buildBank(id, raw) {
    const bank = raw || {};
    const meta = MATERIA_META[id] || { short: id, nome: id, titolo: id, icon: 'layers' };
    const syllabus = Array.isArray(bank.syllabus) ? bank.syllabus : [];
    let questions = Array.isArray(bank.domande) ? bank.domande.slice() : [];
    let fixture = false;

    if (id === 'biologia' && !questions.length && window.FIXTURE_BANK && Array.isArray(window.FIXTURE_BANK.domande)) {
      questions = window.FIXTURE_BANK.domande.slice();
      fixture = true;
    }

    const udMap = new Map(syllabus.map((u) => [u.ud, u]));
    const argToUd = new Map();
    for (const u of syllabus) for (const a of u.argomenti) argToUd.set(a.nome, u.ud);

    const byId = new Map();
    const clean = [];
    for (let q of questions) {
      if (!q || typeof q !== 'object' || typeof q.id !== 'string' || typeof q.domanda !== 'string') continue;
      if (!['vf', 'multipla', 'completa'].includes(q.tipo)) continue;
      if (q.tipo === 'multipla' && !(Array.isArray(q.opzioni) && q.opzioni.length === 5 && Number.isInteger(q.corretta) && q.corretta >= 0 && q.corretta <= 4)) continue;
      if (q.tipo === 'vf' && typeof q.risposta !== 'boolean') continue;
      if (q.tipo === 'completa' && typeof q.risposta !== 'string') continue;
      if (q.ud == null && argToUd.has(q.argomento)) q.ud = argToUd.get(q.argomento);
      if (!udMap.has(q.ud) || !q.argomento) continue;
      if (byId.has(q.id)) continue;
      q = Object.assign({}, q, { materia: id });
      byId.set(q.id, q);
      clean.push(q);
    }

    const index = new Map();
    for (const q of clean) {
      const k = `${q.ud}||${q.argomento}`;
      if (!index.has(k)) index.set(k, []);
      index.get(k).push(q);
    }

    return {
      id,
      materia: id,
      titolo: bank.titolo || meta.titolo,
      short: meta.short,
      nome: meta.nome,
      icon: meta.icon,
      semestre: Number(bank.semestre) === 2 ? 2 : (Number(bank.semestre) === 1 ? 1 : (meta.semestre || 1)),
      generato: bank.generato || null,
      fixture,
      syllabus,
      questions: clean,
      byId,
      index,
      uds: udMap,
      ud(ud) { return udMap.get(Number(ud)) || null; },
      questionsForUD(ud) { return clean.filter((q) => q.ud === Number(ud)); },
      questionsForTopic(ud, nome) { return index.get(`${Number(ud)}||${nome}`) || []; },
      sottoargomentiOf(ud, nome) {
        const u = udMap.get(Number(ud));
        const a = u && u.argomenti.find((x) => x.nome === nome);
        return a ? a.sottoargomenti.slice() : [];
      },
      topics(ud) {
        const out = [];
        const scope = ud == null ? syllabus : [udMap.get(Number(ud))].filter(Boolean);
        for (const u of scope) {
          for (const a of u.argomenti) {
            const qs = index.get(`${u.ud}||${a.nome}`) || [];
            out.push({ ud: u.ud, nome: a.nome, count: qs.length, agg: App.store.aggregate(qs) });
          }
        }
        return out;
      }
    };
  }

  function buildData() {
    const raw = rawBanks();
    const byMateria = new Map(raw);
    const ids = MATERIA_ORDER.concat(Array.from(byMateria.keys()).filter((id) => !MATERIA_ORDER.includes(id)));

    App.materie = {};
    for (const id of ids) {
      App.materie[id] = buildBank(id, byMateria.get(id));
    }

    const allQuestions = [];
    const allById = new Map();
    for (const id of ids) {
      const bank = App.materie[id];
      for (const q of bank.questions) {
        allQuestions.push(q);
        if (!allById.has(q.id)) allById.set(q.id, q);
      }
    }
    App.all = { questions: allQuestions, byId: allById };

    App.materieOfSemestre = (sem) => ids
      .map((id) => App.materie[id])
      .filter((b) => b && b.semestre === (Number(sem) === 2 ? 2 : 1));
    App.questionsOfSemestre = (sem) => App.materieOfSemestre(sem).reduce((out, b) => out.concat(b.questions), []);
    App.exportMaterie = () => ids.filter((id) => App.materie[id] && App.materie[id].syllabus.length > 0);

    const anySyllabus = ids.some((id) => App.materie[id].syllabus.length > 0);
    if (!anySyllabus) {
      App.all.questions = [];
      App.all.byId = new Map();
    }
  }

  function availableMaterie() {
    return App.materieOfSemestre(state.semestre)
      .map((b) => b.id)
      .filter((id) => App.materie[id].questions.length > 0);
  }

  function semesterQuestionTotal(sem) {
    return App.materieOfSemestre(sem).reduce((n, b) => n + b.questions.length, 0);
  }

  function applyMateria(id) {
    const bank = App.materie[id] || App.materie[App.materia] || App.materie.biologia;
    if (!bank) return;
    App.materia = bank.id;
    App.data = bank;
    document.documentElement.dataset.materia = bank.id;
    try { localStorage.setItem('ripasso.materia', bank.id); } catch (e) { /* noop */ }
    updateChrome();
  }

  function pickMateria(sem) {
    const wanted = sem == null ? state.semestre : (Number(sem) === 2 ? 2 : 1);
    let saved = '';
    try { saved = localStorage.getItem('ripasso.materia') || ''; } catch (e) { /* noop */ }
    if (saved && App.materie[saved] && App.materie[saved].semestre === wanted && App.materie[saved].questions.length) return saved;
    const ofSem = App.materieOfSemestre(wanted);
    const available = ofSem.filter((b) => b.questions.length);
    if (available.length) return available[0].id;
    if (ofSem.length) return ofSem[0].id;
    return 'biologia';
  }

  function setSemestre(sem, opts) {
    const next = Number(sem) === 2 ? 2 : 1;
    state.semestre = next;
    saveSemestre();
    const current = App.materie[App.materia];
    const target = opts && opts.materia && App.materie[opts.materia] && App.materie[opts.materia].semestre === next
      ? opts.materia
      : null;
    if (target) applyMateria(target);
    else if (!current || current.semestre !== next) applyMateria(pickMateria(next));
    if (!opts || opts.render !== false) render();
  }

  function activateMateria(id) {
    const bank = App.materie[id];
    if (!bank || !bank.questions.length) return false;
    if (bank.semestre !== state.semestre) {
      state.semestre = bank.semestre;
      saveSemestre();
    }
    applyMateria(id);
    return true;
  }

  function updateChrome() {
    const bank = App.data;
    if (!bank) return;
    const brand = document.querySelector('.brand');
    if (brand) brand.setAttribute('aria-label', 'Ripasso Medicina — home');
    const mark = document.querySelector('.brand-mark');
    if (mark) mark.innerHTML = U.icon(bank.icon);
    const em = document.querySelector('.brand-text em');
    if (em) em.textContent = bank.nome;
    const footer = document.querySelector('.footer-brand');
    if (footer) footer.innerHTML = `<span class="footer-dot"></span><span>Ripasso Medicina <span class="footer-sep">·</span> ${U.esc(bank.short)} <span class="footer-sep">·</span> si impara richiamando</span>`;
    updateBankMeta();
  }

  function updateBankMeta() {
    const meta = document.querySelector('#bank-meta');
    if (!meta || !App.data) return;
    const bank = App.data;
    const n = bank.questions.length;
    const all = semesterQuestionTotal(bank.semestre);
    if (bank.fixture) {
      meta.innerHTML = `<span class="dev-chip">Dati di prova</span> ${n} domande finte · esegui <code>node tools/build-bank.mjs</code> per la banca reale`;
    } else if (!n) {
      meta.textContent = `Banca di ${bank.short} in preparazione${all ? ` · ${all} domande nel ${U.semestreLabel(bank.semestre)}` : ''}`;
    } else {
      const gen = bank.generato ? ' · aggiornata il ' + U.dateLong(bank.generato) : '';
      meta.textContent = `${n} domande di ${bank.short} in banca${all !== n ? ` · ${all} nel ${U.semestreLabel(bank.semestre)}` : ''}${gen}`;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Configurazione                                                      */
  /* ------------------------------------------------------------------ */
  function defaultDraft(ud, overrides) {
    const topics = App.data.topics(ud);
    const prefs = state.origine || defaultOrigine();
    const hasImages = App.data.questions.some(U.hasImmagine);
    return Object.assign({
      materia: App.materia,
      ud: ud == null ? null : Number(ud),
      argomenti: topics.map((t) => t.nome),
      sotto: null,
      modo: 'mista',
      numero: 20,
      difficolta: 'tutte',
      filtro: 'tutte',
      origine: prefs.origine.slice(),
      soloOriginali: !!prefs.soloOriginali,
      soloImmagini: hasImages ? !!state.soloImmagini : false
    }, overrides || {});
  }

  function goConfig(ud, overrides) {
    state.configDraft = defaultDraft(ud, overrides);
    state.configPending = true;
    navigate('#/configura/' + (ud == null ? 'tutte' : ud));
  }

  function refreshConfig(focusArg) {
    const main = $('#main');
    const y = window.scrollY;
    main.innerHTML = V.config(state.configDraft);
    window.scrollTo(0, y);
    if (focusArg) {
      const el = $$('[data-argomento]', main).find((x) => x.dataset.argomento === focusArg);
      if (el) el.focus({ preventScroll: true });
    }
  }

  function startMixedReview() {
    const ids = availableMaterie();
    if (ids.length < 2) {
      toast('Il ripasso misto si attiva quando almeno due materie hanno domande.', 'warn');
      return;
    }
    const prefs = state.origine || defaultOrigine();
    const cfg = {
      cross: true,
      materie: ids.slice(),
      materia: null,
      ud: null,
      modo: 'mista',
      numero: 30,
      difficolta: 'tutte',
      filtro: 'tutte',
      origine: prefs.origine.slice(),
      soloOriginali: !!prefs.soloOriginali
    };
    if (!App.session.count(cfg)) {
      toast('Nessuna domanda disponibile per il ripasso misto.', 'warn');
      return;
    }
    state.session = App.session.start(cfg);
    state.report = null;
    prepareDisplay(state.session);
    navigate('#/sessione');
  }

  function startExamQuestions() {
    const ids = availableMaterie();
    const cfg = {
      cross: true,
      materie: ids,
      materia: null,
      ud: null,
      modo: 'mista',
      numero: 30,
      difficolta: 'tutte',
      filtro: 'tutte',
      origine: ['esame', 'simulazione'],
      soloOriginali: false
    };
    const n = App.session.count(cfg);
    if (!n) {
      toast('Non ci sono ancora quesiti d’esame o simulazioni in banca.', 'warn');
      return;
    }
    cfg.numero = Math.min(30, n);
    state.session = App.session.start(cfg);
    state.report = null;
    prepareDisplay(state.session);
    navigate('#/sessione');
  }

  function quickStart(kind) {
    if (kind === 'inter') { startMixedReview(); return; }
    if (kind === 'esame') { startExamQuestions(); return; }
    if (kind === 'preparati') {
      const total = App.data.questions.filter(U.hasImmagine).length;
      if (!total) {
        toast('Questa materia non ha domande con immagine.', 'warn');
        return;
      }
      state.soloImmagini = true;
      saveSoloImmagini();
      const cfg = defaultDraft(null, {
        modo: 'mista', numero: 15, filtro: 'tutte',
        origine: U.ORIGINI.slice(), soloOriginali: false, soloImmagini: true
      });
      state.session = App.session.start(cfg);
      state.report = null;
      prepareDisplay(state.session);
      navigate('#/sessione');
      return;
    }
    const overrides = kind === 'errori'
      ? { filtro: 'sbagliate', numero: 'tutte' }
      : kind === 'mai-viste'
        ? { filtro: 'maiViste', numero: 20 }
        : { filtro: 'tutte', numero: 20, modo: 'mista' };
    const cfg = defaultDraft(null, overrides);
    if (!App.session.count(cfg)) {
      if (kind === 'errori') toast('Non ci sono ancora domande sbagliate: parti con un ripasso misto.', 'warn');
      if (kind === 'mai-viste') toast('Hai già incontrato tutte le domande: prova un ripasso misto.', 'warn');
      goConfig(null, overrides);
      return;
    }
    const s = App.session.start(cfg);
    state.session = s;
    state.report = null;
    prepareDisplay(s);
    navigate('#/sessione');
  }

  /* ------------------------------------------------------------------ */
  /* Sessione                                                            */
  /* ------------------------------------------------------------------ */
  function currentQuestion() {
    return state.session ? App.session.current(state.session) : null;
  }

  function prepareDisplay(s) {
    const q = App.session.current(s);
    s.display = q && q.tipo === 'multipla' ? App.session.optionsFor(q) : null;
    s.remoteRevealed = false;
    state.remoteFocus = { index: 0 };
  }

  function startSession() {
    const cfg = state.configDraft;
    if (!cfg) return;
    const s = App.session.start(cfg);
    if (!s.items.length) {
      toast('Nessuna domanda disponibile con questi filtri.', 'warn');
      return;
    }
    state.session = s;
    state.report = null;
    prepareDisplay(s);
    navigate('#/sessione');
  }

  function viewSession() {
    $('#main').innerHTML = V.session(state.session);
    afterSessionRender();
    paintRemoteFocus();
  }

  function answerOption(index) {
    const s = state.session;
    if (!s || s.answered) return;
    const q = App.session.current(s);
    if (!q || q.tipo !== 'multipla') return;
    const rec = App.session.answer(s, index);
    if (rec) applyAnswer(rec);
  }

  function answerVF(value) {
    const s = state.session;
    if (!s || s.answered) return;
    const q = App.session.current(s);
    if (!q || q.tipo !== 'vf') return;
    const rec = App.session.answer(s, value);
    if (rec) applyAnswer(rec);
  }

  function submitComplete() {
    const s = state.session;
    if (!s || s.answered) return;
    const q = App.session.current(s);
    if (!q || q.tipo !== 'completa') return;
    const input = $('#answer-input');
    if (!input) return;
    const rec = App.session.answer(s, input.value);
    if (!rec) {
      input.classList.remove('is-shaking');
      void input.offsetWidth;
      input.classList.add('is-shaking');
      input.focus();
      return;
    }
    applyAnswer(rec);
  }

  function preloadImage(q) {
    const im = q && q.immagine;
    if (!im || typeof im.file !== 'string' || !im.file.trim()) return;
    try {
      const img = new Image();
      img.decoding = 'async';
      img.src = im.file.trim();
    } catch (e) { /* noop */ }
  }

  // Carica in anticipo l'immagine della prossima domanda: il passaggio è immediato.
  function preloadNextImage(s) {
    if (s && s.idx + 1 < s.items.length) preloadImage(s.items[s.idx + 1]);
  }

  function applyAnswer(rec) {
    const s = state.session;
    if (!s) return;
    const q = App.session.current(s);
    const card = $('#question-card');
    if (!card || !q) return;
    preloadNextImage(s);
    card.classList.add('is-answered');
    card.classList.toggle('is-wrong', !rec.correct);
    card.classList.toggle('is-correct', rec.correct);

    if (q.tipo === 'multipla') {
      $$('.option', card).forEach((btn, i) => {
        const opt = s.display[i];
        btn.disabled = true;
        btn.setAttribute('aria-disabled', 'true');
        if (opt && opt.correct) btn.classList.add('is-correct');
        if (i === rec.choice && !rec.correct) btn.classList.add('is-wrong');
        if (rec.choice != null && i === rec.choice) btn.classList.add('is-chosen');
      });
    } else if (q.tipo === 'vf') {
      $$('.vf-btn', card).forEach((btn) => {
        const val = btn.dataset.vf === 'true';
        btn.disabled = true;
        btn.setAttribute('aria-disabled', 'true');
        if (val === q.risposta) btn.classList.add('is-correct');
        if (val === rec.choice && !rec.correct) btn.classList.add('is-wrong');
        if (val === rec.choice) btn.classList.add('is-chosen');
      });
    } else if (rec.self) {
      $$('.remote-self-btn', card).forEach((btn) => {
        btn.disabled = true;
        btn.setAttribute('aria-disabled', 'true');
        if (btn.dataset.self === (rec.choice === 'sapevo' ? 'true' : 'false')) btn.classList.add('is-chosen');
      });
    } else {
      const input = $('#answer-input');
      if (input) {
        input.disabled = true;
        input.classList.add(rec.correct ? 'is-correct' : 'is-wrong');
      }
      const submit = $('#complete-submit');
      if (submit) submit.disabled = true;
    }

    const slot = $('#feedback-slot');
    if (slot) slot.innerHTML = V.feedback(q, rec);
    const exp = $('#explanation-slot');
    if (exp && !rec.self) exp.innerHTML = V.explanation(q);

    const sc = $('#score-correct');
    if (sc) sc.textContent = String(s.correct);
    const sw = $('#score-wrong');
    if (sw) sw.textContent = String(s.answers.length - s.correct);
    const score = $('.meter-score');
    if (score) score.setAttribute('aria-label', `Risposte corrette: ${s.correct}; sbagliate: ${s.answers.length - s.correct}`);
    const fill = $('#session-fill');
    if (fill) fill.style.width = `${(s.answers.length / s.items.length) * 100}%`;
    const prog = $('#session-progress');
    if (prog) prog.setAttribute('aria-valuenow', String(s.answers.length));

    const next = $('#next-btn');
    if (next) {
      next.hidden = false;
      next.focus({ preventScroll: true });
    }
    if (App.remote && App.remote.enabled()) {
      App.remote.announce(rec.correct ? 'Risposta corretta. Conferma per continuare.' : 'Risposta registrata. Conferma per continuare.');
      paintRemoteFocus();
    }
  }

  function nextQuestion() {
    const s = state.session;
    if (!s || !s.answered) return;
    if (s.idx + 1 >= s.items.length) {
      finishSession(false);
      return;
    }
    s.idx += 1;
    s.answered = false;
    prepareDisplay(s);
    viewSession();
    window.scrollTo(0, 0);
  }

  function finishSession(endedEarly) {
    const s = state.session;
    if (!s) return;
    if (!s.answers.length) {
      state.session = null;
      toast('Sessione annullata: non hai risposto a nessuna domanda.');
      navigate('#/');
      return;
    }
    const report = App.session.report(s, endedEarly);
    const detail = App.session.detail(report, {
      telecomando: !!s.telecomando,
      repeat: !!s.custom,
      items: s.items
    });
    App.store.recordSession(detail);
    report.detail = detail;
    state.report = report;
    state.session = null;
    navigate('#/risultati');
  }

  function repeatWrong() {
    const r = state.report;
    if (!r || !r.wrongIds.length) return;
    const cfg = r.config || {};
    const s = App.session.startWithIds(r.wrongIds, {
      cross: !!cfg.cross,
      origine: cfg.origine,
      soloOriginali: cfg.soloOriginali
    });
    if (!s.items.length) {
      toast('Gli errori di questa sessione restano fuori dal filtro Origine attuale.', 'warn');
      return;
    }
    state.session = s;
    state.report = null;
    prepareDisplay(s);
    navigate('#/sessione');
  }

  function newSession() {
    const r = state.report;
    const cfg = (r && r.config) || {};
    if (cfg.cross) {
      if (cfg.materie && cfg.materie.length === 1 && App.materie[cfg.materie[0]]) activateMateria(cfg.materie[0]);
      navigate('#/');
      return;
    }
    if (cfg.materia && App.materie[cfg.materia]) activateMateria(cfg.materia);
    const ud = cfg.ud != null ? cfg.ud : null;
    goConfig(ud, { modo: 'mista', numero: 20, difficolta: 'tutte', filtro: 'tutte' });
  }

  /* ------------------------------------------------------------------ */
  /* Telecomando                                                         */
  /* ------------------------------------------------------------------ */
  function remoteNavTargets() {
    return $$('.results-actions .btn, .results-actions a.btn')
      .filter((el) => !el.disabled && !el.hidden && el.offsetParent !== null);
  }

  function paintRemoteNav() {
    $$('.is-remote-nav-focus').forEach((el) => el.classList.remove('is-remote-nav-focus'));
    if (!App.remote || !App.remote.enabled() || parsePath() !== '/risultati' || !state.report) return;
    const targets = remoteNavTargets();
    if (!targets.length) return;
    const idx = Math.max(0, Math.min(state.remoteFocus.index || 0, targets.length - 1));
    state.remoteFocus.index = idx;
    const target = targets[idx];
    target.classList.add('is-remote-nav-focus');
    if (document.activeElement !== target) target.focus({ preventScroll: true });
    App.remote.announce(`Azione ${idx + 1} di ${targets.length}: ${target.textContent.replace(/\s+/g, ' ').trim()}`);
  }

  function paintRemoteFocus() {
    $$('.is-remote-focus').forEach((el) => {
      el.classList.remove('is-remote-focus');
      el.removeAttribute('data-remote-highlight');
      el.removeAttribute('aria-current');
    });
    if (!App.remote || !App.remote.enabled() || parsePath() !== '/sessione' || !state.session) return;
    const s = state.session;
    const q = App.session.current(s);
    if (!q) return;
    let targets = [];
    if (s.answered) targets = [$('#next-btn')].filter(Boolean);
    else if (q.tipo === 'multipla') targets = $$('.option').slice(0, 5);
    else if (q.tipo === 'vf') targets = $$('.vf-btn');
    else if (q.tipo === 'completa') targets = s.remoteRevealed ? $$('.remote-self-btn') : [$('.remote-reveal-btn')].filter(Boolean);
    if (!targets.length) return;
    const idx = Math.max(0, Math.min(state.remoteFocus.index || 0, targets.length - 1));
    state.remoteFocus.index = idx;
    targets.forEach((el, i) => {
      el.classList.toggle('is-remote-focus', i === idx);
      if (i === idx) {
        el.setAttribute('data-remote-highlight', 'true');
        el.setAttribute('aria-current', 'true');
      } else {
        el.removeAttribute('data-remote-highlight');
        el.removeAttribute('aria-current');
      }
    });
  }

  function remoteSessionAction(action) {
    const s = state.session;
    if (!s) return false;
    const q = App.session.current(s);
    if (!q) return false;

    if (s.answered) {
      if (action === 'confirm') { nextQuestion(); return true; }
      if (action === 'next' || action === 'prev') {
        const step = action === 'next' ? 1 : -1;
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollBy({ top: step * Math.round(window.innerHeight * 0.7), behavior: reduce ? 'auto' : 'smooth' });
        App.remote.announce(action === 'next' ? 'Scorro la spiegazione.' : 'Scorro la spiegazione verso l’alto.');
        return true;
      }
      return false;
    }

    if (q.tipo === 'multipla') {
      if (action === 'next' || action === 'prev') {
        state.remoteFocus.index = (state.remoteFocus.index + (action === 'next' ? 1 : 4)) % 5;
        paintRemoteFocus();
        App.remote.announce(`Opzione ${String.fromCharCode(65 + state.remoteFocus.index)} evidenziata.`);
        return true;
      }
      if (action === 'confirm') { answerOption(state.remoteFocus.index); return true; }
      return false;
    }

    if (q.tipo === 'vf') {
      if (action === 'next' || action === 'prev') {
        state.remoteFocus.index = state.remoteFocus.index === 0 ? 1 : 0;
        paintRemoteFocus();
        App.remote.announce(`${state.remoteFocus.index === 0 ? 'Vero' : 'Falso'} evidenziato.`);
        return true;
      }
      if (action === 'true' || action === 'false') { answerVF(action === 'true'); return true; }
      if (action === 'confirm') { answerVF(state.remoteFocus.index === 0); return true; }
      return false;
    }

    if (!s.remoteRevealed) {
      if (action === 'confirm') {
        s.remoteRevealed = true;
        viewSession();
        App.remote.announce('Risposta mostrata. Scegli La sapevo o Non la sapevo.');
        return true;
      }
      return false;
    }
    if (action === 'next' || action === 'prev') {
      state.remoteFocus.index = state.remoteFocus.index === 0 ? 1 : 0;
      paintRemoteFocus();
      App.remote.announce(`${state.remoteFocus.index === 0 ? 'La sapevo' : 'Non la sapevo'} evidenziato.`);
      return true;
    }
    if (action === 'confirm') {
      const rec = App.session.selfAssess(s, state.remoteFocus.index === 0);
      if (rec) applyAnswer(rec);
      return !!rec;
    }
    return false;
  }

  function remoteNavAction(action) {
    const targets = remoteNavTargets();
    if (!targets.length) return false;
    if (action === 'next' || action === 'prev') {
      state.remoteFocus.index = (state.remoteFocus.index + (action === 'next' ? 1 : targets.length - 1)) % targets.length;
      paintRemoteNav();
      return true;
    }
    if (action === 'confirm') {
      const target = targets[state.remoteFocus.index] || targets[0];
      if (!target) return false;
      target.click();
      return true;
    }
    return false;
  }

  function remoteDispatch(action) {
    if (state.imageOpen) {
      if (action === 'prev') { closeImageOverlay(); return true; }
      return false;
    }
    if (!App.remote || !App.remote.enabled() || state.modalOpen) return false;
    const path = parsePath();
    if (path === '/sessione' && state.session) return remoteSessionAction(action);
    if (path === '/risultati' && state.report) return remoteNavAction(action);
    return false;
  }

  function syncRemoteLegend() {
    const page = $('.session-page');
    if (!page) return;
    const existing = $('.remote-legend', page);
    if (App.remote && App.remote.enabled()) {
      if (!existing) page.insertAdjacentHTML('beforeend', V.remoteLegend('session'));
    } else if (existing) {
      existing.remove();
    }
  }

  function onRemoteChange() {
    const path = parsePath();
    if (state.session && path === '/sessione' && !state.session.answered) {
      viewSession();
    } else if (path === '/risultati') {
      render();
    } else {
      paintRemoteFocus();
      syncRemoteLegend();
    }
    if (state.remoteOpen) refreshRemotePanel();
    syncWakeLock();
  }

  async function syncWakeLock() {
    const wanted = () => !!(App.remote && App.remote.enabled() && state.session && parsePath() === '/sessione' && document.visibilityState === 'visible');
    if (!wanted()) {
      if (wakeLock) {
        const lock = wakeLock;
        wakeLock = null;
        try { await lock.release(); } catch (e) { /* noop */ }
      }
      return;
    }
    if (wakeLock || wakePending || !navigator.wakeLock || typeof navigator.wakeLock.request !== 'function') return;
    wakePending = true;
    try {
      const lock = await navigator.wakeLock.request('screen');
      if (!wanted()) {
        try { await lock.release(); } catch (e) { /* noop */ }
      } else {
        wakeLock = lock;
        if (lock.addEventListener) lock.addEventListener('release', () => { if (wakeLock === lock) wakeLock = null; });
      }
    } catch (e) { /* noop */ }
    finally {
      wakePending = false;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Toast + modali                                                      */
  /* ------------------------------------------------------------------ */
  function toast(message, kind) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = message;
    el.className = 'toast is-visible' + (kind ? ' is-' + kind : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.className = 'toast'; }, 4200);
  }

  function openModal(inner, focusSelector, extraClass) {
    const root = $('#modal-root');
    if (!root) return;
    state.lastFocus = document.activeElement;
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal ${extraClass ? U.esc(extraClass) : ''}" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          ${inner}
        </div>
      </div>`;
    state.modalOpen = true;
    document.body.classList.add('has-modal');
    const target = (focusSelector && root.querySelector(focusSelector)) || root.querySelector('.modal-close, input, textarea, button, a[href]');
    if (target) target.focus();
  }

  function refreshRemotePanel(focusSelector) {
    if (!state.remoteOpen) return;
    const modal = $('.modal.remote-modal');
    if (!modal) return;
    const scroll = modal.scrollTop;
    modal.innerHTML = V.remotePanel();
    modal.scrollTop = scroll;
    if (focusSelector) {
      const target = $(focusSelector, modal);
      if (target) target.focus({ preventScroll: true });
    }
    if (App.remote) App.remote.refreshProbe();
  }

  function openRemotePanel() {
    if (state.modalOpen) return;
    state.remoteOpen = true;
    openModal(V.remotePanel(), '#remote-toggle', 'remote-modal');
    if (App.remote) App.remote.refreshProbe();
  }

  function closeModal() {
    const root = $('#modal-root');
    if (!root) return;
    const wasRemote = state.remoteOpen;
    if (wasRemote && App.remote) App.remote.onPanelClosed();
    state.remoteOpen = false;
    root.innerHTML = '';
    state.modalOpen = false;
    document.body.classList.remove('has-modal');
    let focusTarget = state.lastFocus;
    if (focusTarget && (focusTarget.hidden || focusTarget.offsetParent === null)) {
      focusTarget = [document.getElementById('remote-chip'), document.getElementById('remote-open')]
        .find((el) => el && !el.hidden && el.offsetParent !== null) || null;
    }
    if (focusTarget && document.contains(focusTarget)) {
      try { focusTarget.focus({ preventScroll: true }); } catch (e) { /* noop */ }
    }
    state.lastFocus = null;
    if (wasRemote && parsePath() === '/progressi') render();
  }

  function imageInfoOf(q) {
    const im = q && q.immagine;
    if (!im || typeof im !== 'object' || typeof im.file !== 'string' || !im.file.trim()) return null;
    return {
      file: im.file.trim(),
      alt: typeof im.alt === 'string' ? im.alt : '',
      credito: typeof im.credito === 'string' ? im.credito : '',
      url: typeof im.url === 'string' ? im.url : ''
    };
  }

  function questionById(id) {
    return (App.all && App.all.byId && App.all.byId.get(id)) || null;
  }

  function openImageOverlay(qid) {
    const q = questionById(qid);
    const im = imageInfoOf(q);
    const root = $('#image-root');
    if (!im || !root) return;
    state.imageOpen = { qid, lastFocus: document.activeElement };
    const credit = im.url
      ? `<a href="${U.esc(im.url)}" target="_blank" rel="noopener">${U.esc(im.credito || im.alt)}</a>`
      : U.esc(im.credito || '');
    root.innerHTML = `
      <div class="image-overlay" role="dialog" aria-modal="true" aria-label="Immagine della domanda">
        <button type="button" class="image-close" data-action="close-image" aria-label="Chiudi immagine">${U.icon('x')}</button>
        <figure class="image-overlay-figure">
          <img src="${U.esc(im.file)}" alt="${U.esc(im.alt)}" decoding="async">
          ${credit ? `<figcaption class="image-overlay-credit">${credit}</figcaption>` : ''}
        </figure>
      </div>`;
    document.body.classList.add('has-image');
    const btn = $('.image-close', root);
    if (btn) btn.focus({ preventScroll: true });
  }

  function closeImageOverlay() {
    const open = state.imageOpen;
    const root = $('#image-root');
    state.imageOpen = null;
    if (root) root.innerHTML = '';
    document.body.classList.remove('has-image');
    const target = open && open.lastFocus;
    if (target && document.contains(target)) {
      try { target.focus({ preventScroll: true }); } catch (e) { /* noop */ }
    }
  }

  function onImageError(e) {
    const img = e.target;
    if (!img || !img.matches || !img.matches('.q-image')) return;
    const media = img.closest('.question-media');
    if (media) media.classList.add('is-broken');
  }

  function openReportModal() {
    const q = currentQuestion();
    if (!q) return;
    const reasons = [
      ['errata', 'La risposta è errata'],
      ['ambigua', 'La domanda è ambigua'],
      ['refuso', 'C\'è un refuso'],
      ['altro', 'Altro']
    ];
    openModal(`
      <div class="modal-head">
        <div><p class="eyebrow">Segnala domanda</p><h2 id="modal-title">Qualcosa non torna?</h2></div>
        <button type="button" class="icon-btn modal-close" data-action="close-modal" aria-label="Chiudi">${U.icon('x')}</button>
      </div>
      <p class="modal-quote">“${U.esc(q.domanda)}”</p>
      <form id="report-form" data-qid="${U.esc(q.id)}" novalidate>
        <fieldset class="report-reasons">
          <legend>Motivo</legend>
          ${reasons.map(([v, l]) => `
            <label class="radio-card">
              <input type="radio" name="motivo" value="${v}">
              <span class="radio-dot"></span><span>${l}</span>
            </label>`).join('')}
        </fieldset>
        <label class="field-label" for="report-note">Nota <span>(facoltativa)</span></label>
        <textarea id="report-note" name="nota" rows="3" maxlength="500" placeholder="Che cosa non funziona? Aggiungi un dettaglio utile."></textarea>
        <p class="modal-error" id="report-error" role="alert" hidden>Scegli un motivo per continuare.</p>
        <div class="modal-actions">
          <button type="button" class="btn btn-ghost" data-action="close-modal">Annulla</button>
          <button type="submit" class="btn btn-primary">${U.icon('flag')} Invia segnalazione</button>
        </div>
      </form>`);
  }

  function openResetModal() {
    openModal(`
      <div class="modal-head">
        <div><p class="eyebrow">Attenzione</p><h2 id="modal-title">Reimpostare i progressi?</h2></div>
        <button type="button" class="icon-btn modal-close" data-action="close-modal" aria-label="Chiudi">${U.icon('x')}</button>
      </div>
      <p class="modal-text">Verranno azzerati tentativi, padronanza, streak e cronologia delle sessioni. Le domande segnalate resteranno disponibili.</p>
      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" data-action="close-modal">Annulla</button>
        <button type="button" class="btn btn-danger" data-action="confirm-reset">${U.icon('rotate-ccw')} Reimposta</button>
      </div>`);
  }

  function openAbandonModal(href) {
    openModal(`
      <div class="modal-head">
        <div><p class="eyebrow">Sessione in corso</p><h2 id="modal-title">Vuoi uscire?</h2></div>
        <button type="button" class="icon-btn modal-close" data-action="close-modal" aria-label="Chiudi">${U.icon('x')}</button>
      </div>
      <p class="modal-text">Le risposte già date restano salvate nei progressi, ma questa sessione non verrà conteggiata nei risultati.</p>
      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" data-action="close-modal">Continua a rispondere</button>
        <button type="button" class="btn btn-danger" data-action="abandon-session" data-href="${U.esc(href)}">Esci dalla sessione</button>
      </div>`);
  }

  function downloadJson(filename, payload) {
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  }

  function downloadText(filename, text, mime) {
    const blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  }

  function roadmapRoot(examId) {
    const esc = window.CSS && CSS.escape ? CSS.escape(examId) : String(examId).replace(/"/g, '');
    return document.querySelector(`[data-roadmap-exam="${esc}"]`);
  }

  function roadmapUpdate(examId) {
    if (!App.roadmap) return;
    const exam = App.roadmap.examById(examId);
    const root = roadmapRoot(examId);
    if (!exam || !root) return;
    const total = App.roadmap.stats(exam);
    const pctEl = root.querySelector('[data-roadmap-total-pct]');
    const countEl = root.querySelector('[data-roadmap-total-count]');
    const barEl = root.querySelector('[data-roadmap-total-bar]');
    if (pctEl) pctEl.textContent = total.pct + '%';
    if (countEl) countEl.textContent = `${total.done}/${total.total} argomenti`;
    if (barEl) barEl.style.width = total.pct + '%';
    for (const unit of App.roadmap.units(exam)) {
      const stats = App.roadmap.unitStats(exam, unit);
      const unitCount = root.querySelector(`[data-roadmap-unit-count="${unit.n}"]`);
      const unitBar = root.querySelector(`[data-roadmap-unit-bar="${unit.n}"]`);
      if (unitCount) unitCount.textContent = `${stats.done}/${stats.total}`;
      if (unitBar) unitBar.style.width = stats.pct + '%';
    }
  }

  function roadmapSetUnit(button) {
    if (!App.roadmap) return;
    const exam = App.roadmap.examById(button.dataset.exam);
    if (!exam) return;
    const unit = App.roadmap.units(exam).find((u) => Number(u.n) === Number(button.dataset.unit));
    if (!unit) return;
    const checked = button.dataset.checked === 'true';
    App.roadmap.setUnit(exam, unit, checked);
    const esc = window.CSS && CSS.escape ? CSS.escape(`${exam.id}|${unit.n}`) : `${exam.id}|${unit.n}`;
    const panel = document.querySelector(`[data-unit-panel="${esc}"]`);
    if (panel) panel.querySelectorAll('input[data-roadmap-check]').forEach((cb) => { cb.checked = checked; });
    roadmapUpdate(exam.id);
    toast(checked ? 'Unità segnata.' : 'Unità azzerata.');
  }

  function roadmapToggleAll(open) {
    $$('.roadmap-unit').forEach((el) => { el.open = open; });
  }

  function exportRoadmap(examId) {
    if (!App.roadmap) return;
    const exam = App.roadmap.examById(examId);
    if (!exam) return;
    try {
      downloadText(App.roadmap.filename(exam), App.roadmap.exportMarkdown(exam), 'text/markdown;charset=utf-8');
      toast('Checklist pronta tra i download.');
    } catch (e) {
      toast('Export non riuscito.', 'warn');
    }
  }

  function exportReports() {
    const payload = App.store.exportReports();
    if (!payload.length) { toast('Nessuna segnalazione da esportare.'); return; }
    try {
      downloadJson(`segnalazioni-ripasso-${App.data.nome}-${U.todayKey()}.json`, {
        generato: new Date().toISOString(),
        segnalazioni: payload
      });
      toast('Export JSON pronto tra i download.');
    } catch (e) {
      toast('Non riesco a preparare l\'export in questo browser.', 'warn');
    }
  }

  function errorMaterieToken(materie) {
    if (!materie.length) return 'nessuna';
    const allIds = App.exportMaterie ? App.exportMaterie() : MATERIA_ORDER;
    if (materie.length === allIds.length && allIds.every((id) => materie.includes(id))) return 'tutte';
    return materie.join('-');
  }

  function errorUdToken(materie, ud) {
    if (!materie.length) return 'nessunaud';
    let all = true;
    const union = new Set();
    for (const id of materie) {
      const full = allUdOf(id);
      const sel = (ud[id] || []).slice().sort((a, b) => a - b);
      if (full.length !== sel.length || full.some((u, i) => u !== sel[i])) all = false;
      for (const u of sel) union.add(u);
    }
    if (all) return 'tutte';
    if (!union.size) return 'nessunaud';
    return Array.from(union).sort((a, b) => a - b).map((u) => 'ud' + u).join('-');
  }

  function errorPeriodToken(p) {
    if (p.tipo === 'oggi') return 'oggi';
    if (p.tipo === 'ultimi7') return 'ultimi7giorni';
    if (p.tipo === 'ultimi30') return 'ultimi30giorni';
    if (p.tipo === 'custom') {
      if (p.dal && p.al) return `dal${p.dal}-al${p.al}`;
      if (p.dal) return `dal${p.dal}`;
      if (p.al) return `al${p.al}`;
      return 'intervallo';
    }
    return 'sempre';
  }

  function errorFilename(materie, ud, periodo) {
    return `errori-${errorMaterieToken(materie)}-${errorUdToken(materie, ud)}-${errorPeriodToken(periodo)}-${U.todayKey()}.json`;
  }

  function errorPayload(o, bundle) {
    return {
      esportato: new Date().toISOString(),
      filtro: {
        materie: o.materie.slice(),
        materieSemestre: o.materie.reduce((out, id) => { out[id] = semestreOfMateria(id); return out; }, {}),
        ud: o.ud,
        periodo: { tipo: o.periodo.tipo, dal: o.periodo.dal, al: o.periodo.al },
        quali: o.quali
      },
      totale: bundle.totale,
      perMateria: bundle.perMateria,
      errori: bundle.errori
    };
  }

  function sessionErrorFilter(rows) {
    const materie = MATERIA_ORDER.filter((id) => rows.some((r) => r.materia === id));
    const ud = {};
    for (const id of materie) {
      ud[id] = Array.from(new Set(rows.filter((r) => r.materia === id).map((r) => r.ud))).sort((a, b) => a - b);
    }
    return { ambito: 'sessione', materie, ud, periodo: { tipo: 'sempre', dal: null, al: null }, quali: 'almeno-una-volta' };
  }

  function exportErrors() {
    const panel = V.errorPanelData();
    if (!panel.bundle.totale) { toast('Nessun errore da esportare con questi filtri.', 'warn'); return; }
    try {
      downloadJson(errorFilename(panel.o.materie, panel.o.ud, panel.o.periodo), errorPayload(panel.o, panel.bundle));
      toast('Export errori pronto tra i download.');
    } catch (e) {
      toast('Non riesco a preparare l\'export in questo browser.', 'warn');
    }
  }

  function exportSessionErrors() {
    const report = state.report;
    if (!report || !report.wrongIds.length) { toast('Questa sessione non ha errori da esportare.'); return; }
    const bundle = App.store.errors({ ids: report.wrongIds, quali: 'almeno-una-volta' });
    if (!bundle.totale) { toast('Le domande sbagliate non sono più in banca.', 'warn'); return; }
    const filter = sessionErrorFilter(bundle.errori);
    try {
      downloadJson(errorFilename(filter.materie, filter.ud, filter.periodo), {
        esportato: new Date().toISOString(),
        filtro: Object.assign({}, filter, {
          materieSemestre: filter.materie.reduce((out, id) => { out[id] = semestreOfMateria(id); return out; }, {})
        }),
        totale: bundle.totale,
        perMateria: bundle.perMateria,
        errori: bundle.errori
      });
      toast('Export degli errori della sessione pronto.');
    } catch (e) {
      toast('Non riesco a preparare l\'export in questo browser.', 'warn');
    }
  }

  function sessionMateriaToken(detail) {
    const materie = detail && Array.isArray(detail.materie) ? detail.materie : [];
    if (materie.length === 1) return String(materie[0]).replace(/[^a-z0-9-]+/gi, '-').toLowerCase();
    return 'mista';
  }

  function sessionUdToken(detail) {
    const uds = detail && Array.isArray(detail.ud) ? detail.ud : [];
    const nums = Array.from(new Set(uds.map((u) => Number(u.ud)).filter((n) => Number.isInteger(n) && n > 0))).sort((a, b) => a - b);
    return nums.length ? nums.map((u) => 'ud' + u).join('-') : 'tutte';
  }

  function sessionReportFilename(detail) {
    const ts = detail && detail.fine ? Date.parse(detail.fine) : Date.now();
    return `sessione-${sessionMateriaToken(detail)}-${sessionUdToken(detail)}-${U.stampKey(Number.isFinite(ts) ? ts : Date.now())}.json`;
  }

  function exportSessionReport(id) {
    const detail = id ? App.store.sessionById(id) : (state.report && state.report.detail);
    if (!detail) {
      toast('Il dettaglio di questa sessione non è più disponibile.', 'warn');
      return;
    }
    try {
      downloadJson(sessionReportFilename(detail), App.session.resoconto(detail));
      toast('Resoconto della sessione pronto tra i download.');
    } catch (e) {
      toast('Non riesco a preparare il resoconto in questo browser.', 'warn');
    }
  }

  function exportAllSessionReports() {
    const list = App.store.sessionsDetailed();
    if (!list.length) { toast('Nessuna sessione dettagliata da esportare.'); return; }
    try {
      downloadJson(`sessioni-${U.stampKey()}.json`, {
        esportato: new Date().toISOString(),
        totale: list.length,
        sessioni: list.map((detail) => App.session.resoconto(detail))
      });
      toast(list.length === 1 ? 'Resoconto della sessione pronto.' : `${list.length} resoconti pronti tra i download.`);
    } catch (e) {
      toast('Non riesco a preparare i resoconti in questo browser.', 'warn');
    }
  }

  function updateErrorExportUi() {
    const panel = V.errorPanelData();
    const f = state.errorExport;
    const bundle = panel.bundle;
    const setText = (sel, text) => { const el = $(sel); if (el) el.textContent = text; };
    setText('#errors-count', String(bundle.totale));
    setText('#errors-count-label', bundle.totale === 1 ? 'domanda da esportare' : 'domande da esportare');
    setText('#errors-preview', V.errorPreview(bundle));
    setText('#errors-summary', V.errorSummary(panel.o));
    setText('#errors-note', V.errorNote(panel.o, bundle));
    const btn = $('#export-errors-btn');
    if (btn) btn.disabled = bundle.totale === 0;

    $$('[data-error-materia]').forEach((el) => {
      const id = el.dataset.errorMateria;
      const on = f.materie.includes(id);
      el.classList.toggle('is-on', on);
      el.setAttribute('aria-pressed', String(on));
      el.title = `${on ? 'Deseleziona' : 'Seleziona'} ${(App.materie[id] || {}).short || id}`;
      const count = el.querySelector('.chip-count');
      if (count) count.textContent = String(panel.materiaCounts[id] || 0);
    });

    $$('.error-ud-group').forEach((group) => {
      const id = group.dataset.materia;
      group.hidden = !f.materie.includes(id);
      $$('[data-error-ud]', group).forEach((el) => {
        const ud = Number(el.dataset.errorUd);
        const on = (f.ud[id] || []).includes(ud);
        el.classList.toggle('is-on', on);
        el.setAttribute('aria-pressed', String(on));
        const count = el.querySelector('.chip-count');
        if (count) count.textContent = String(((panel.udFacet[id] || {})[ud]) || 0);
      });
    });

    $$('[data-error-periodo]').forEach((el) => {
      const on = f.periodo.tipo === el.dataset.errorPeriodo;
      el.classList.toggle('is-on', on);
      el.setAttribute('aria-pressed', String(on));
    });
    const custom = $('#error-custom');
    if (custom) custom.hidden = f.periodo.tipo !== 'custom';
    if (f.periodo.tipo === 'custom') {
      const dal = $('#error-dal');
      const al = $('#error-al');
      const dv = panel.o.periodo.dal || '';
      const av = panel.o.periodo.al || '';
      if (dal && document.activeElement !== dal && dal.value !== dv) dal.value = dv;
      if (al && document.activeElement !== al && al.value !== av) al.value = av;
    }

    $$('[data-error-quali]').forEach((el) => {
      const on = f.quali === el.dataset.errorQuali;
      el.classList.toggle('is-on', on);
      el.setAttribute('aria-pressed', String(on));
    });
  }

  /* ------------------------------------------------------------------ */
  /* Tema                                                                */
  /* ------------------------------------------------------------------ */
  function applyTheme(theme, announce) {
    const t = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem('ripasso-biologia.tema', t); } catch (e) { /* noop */ }
    const btn = $('#theme-toggle');
    if (btn) {
      btn.innerHTML = U.icon(t === 'dark' ? 'sun' : 'moon');
      btn.setAttribute('aria-label', t === 'dark' ? 'Passa al tema chiaro' : 'Passa al tema scuro');
      btn.setAttribute('title', t === 'dark' ? 'Tema chiaro' : 'Tema scuro');
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'dark' ? '#0a1d1e' : '#f6f1e6');
    if (announce) toast(t === 'dark' ? 'Tema scuro attivo.' : 'Tema chiaro attivo.');
  }

  function toggleTheme() {
    applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark', false);
  }

  /* ------------------------------------------------------------------ */
  /* Routing                                                             */
  /* ------------------------------------------------------------------ */
  function parsePath() {
    const raw = (location.hash || '').replace(/^#/, '');
    const path = raw.split('?')[0].replace(/\/+$/, '');
    return path || '/';
  }

  function navigate(hash) {
    if (location.hash === hash) render();
    else location.hash = hash;
  }

  function setNav(path) {
    const isRoadmap = path === '/roadmap' || path.startsWith('/roadmap/');
    const isProgress = path === '/progressi';
    $$('.mainnav a').forEach((a) => {
      const nav = a.dataset.nav;
      const active = nav === 'progress'
        ? isProgress
        : nav === 'roadmap'
          ? isRoadmap
          : !isRoadmap && !isProgress;
      a.classList.toggle('is-active', active);
      if (active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  function render() {
    const path = parsePath();
    const main = $('#main');
    if (!main) return;
    const previous = state.lastPath;
    state.lastPath = path;
    if (previous !== path) state.remoteFocus = { index: 0 };
    if (state.imageOpen) closeImageOverlay();

    if (path !== '/sessione' && state.session) state.session = null;

    const anySyllabus = MATERIA_ORDER.some((id) => App.materie[id] && App.materie[id].syllabus.length);
    if (!anySyllabus) {
      main.innerHTML = `
        <section class="page empty-page">
          <p class="eyebrow">Banca dati</p>
          <h1>Manca il syllabus.</h1>
          <p class="lead">Esegui <code>node tools/build-bank.mjs</code> dalla cartella del progetto, poi ricarica questa pagina.</p>
        </section>`;
      setNav(path);
      return;
    }

    if (path === '/') {
      main.innerHTML = V.home();
    } else if (path.startsWith('/configura')) {
      const seg = path.split('/')[2] || 'tutte';
      const ud = seg === 'tutte' ? null : Number(seg);
      let draft = state.configDraft;
      if (!draft || draft.ud !== ud || draft.materia !== App.materia || (!state.configPending && previous && !previous.startsWith('/configura'))) {
        draft = defaultDraft(ud);
      }
      state.configDraft = draft;
      state.configPending = false;
      main.innerHTML = V.config(draft);
    } else if (path === '/sessione') {
      if (!state.session) { main.innerHTML = V.home(); setNav('/'); return; }
      main.innerHTML = V.session(state.session);
    } else if (path === '/risultati') {
      if (!state.report) { main.innerHTML = V.home(); setNav('/'); return; }
      main.innerHTML = V.results(state.report);
    } else if (path === '/progressi') {
      main.innerHTML = V.progress();
      updateErrorExportUi();
    } else if (path === '/roadmap') {
      main.innerHTML = V.roadmap();
    } else if (path.startsWith('/roadmap/')) {
      let id = '';
      try { id = decodeURIComponent(path.slice('/roadmap/'.length)); } catch (e) { id = ''; }
      main.innerHTML = App.roadmap && App.roadmap.examById(id) ? V.roadmapExam(id) : V.notFound();
    } else {
      main.innerHTML = V.notFound();
    }

    setNav(path);
    const titles = {
      '/': 'Ripassa',
      '/progressi': 'Progressi',
      '/roadmap': 'Roadmap',
      '/sessione': 'Sessione',
      '/risultati': 'Risultati'
    };
    let pageTitle = titles[path] || 'Ripasso';
    if (path.startsWith('/roadmap/')) {
      const exam = App.roadmap && App.roadmap.examById(path.slice('/roadmap/'.length));
      pageTitle = exam ? exam.nome : 'Non trovato';
    }
    const subject = App.data ? App.data.short : '';
    document.title = subject ? `${pageTitle} · ${subject} · Ripasso Medicina` : `${pageTitle} · Ripasso Medicina`;
    updateBankMeta();
    if (previous !== path) window.scrollTo(0, 0);
    if (path === '/sessione') afterSessionRender();
    paintRemoteFocus();
    if (path === '/risultati') paintRemoteNav();
    syncWakeLock();
  }

  function afterSessionRender() {
    const s = state.session;
    if (!s) return;
    const q = App.session.current(s);
    if (!q) return;
    if (s.answered) {
      const next = $('#next-btn');
      if (next) next.focus({ preventScroll: true });
      return;
    }
    const heading = $('#question-text');
    if (q.tipo === 'completa') {
      const input = $('#answer-input');
      if (input && window.matchMedia('(pointer: fine)').matches) input.focus({ preventScroll: true });
      else if (heading) heading.focus({ preventScroll: true });
    } else if (heading) {
      heading.focus({ preventScroll: true });
    }
  }

  /* ------------------------------------------------------------------ */
  /* Eventi                                                              */
  /* ------------------------------------------------------------------ */
  function onClick(e) {
    if (e.target.classList && e.target.classList.contains('modal-backdrop')) { closeModal(); return; }
    if (e.target.closest('.image-overlay')) {
      if (e.target.closest('a')) return;
      closeImageOverlay();
      return;
    }
    if (e.target.closest('[data-action="open-image"]')) { openImageOverlay(e.target.closest('[data-action="open-image"]').dataset.qid); return; }

    const anchor = e.target.closest('a[href^="#/"]');
    if (anchor && state.session) {
      e.preventDefault();
      openAbandonModal(anchor.getAttribute('href'));
      return;
    }

    const actionEl = e.target.closest('[data-action]');
    if (actionEl) {
      const action = actionEl.dataset.action;
      switch (action) {
        case 'quick': quickStart(actionEl.dataset.quick); return;
        case 'select-semestre': setSemestre(Number(actionEl.dataset.semestre)); return;
        case 'select-materia': {
          const id = actionEl.dataset.materia;
          const bank = App.materie[id];
          if (!bank || !bank.questions.length) {
            toast(`La banca di ${bank ? bank.short : id} è in preparazione.`, 'warn');
            return;
          }
          if (bank.semestre !== state.semestre) {
            state.semestre = bank.semestre;
            saveSemestre();
          }
          applyMateria(id);
          state.configDraft = null;
          const path = parsePath();
          if (path === '/' || path === '/progressi') render();
          else navigate('#/');
          return;
        }
        case 'open-image': openImageOverlay(actionEl.dataset.qid); return;
        case 'close-image': closeImageOverlay(); return;
        case 'start-session': startSession(); return;
        case 'end-session': finishSession(true); return;
        case 'next': nextQuestion(); return;
        case 'report': openReportModal(); return;
        case 'repeat-wrong': repeatWrong(); return;
        case 'new-session': newSession(); return;
        case 'new-session-all': goConfig(null, { modo: 'mista', numero: 20, difficolta: 'tutte', filtro: 'tutte' }); return;
        case 'export-reports': exportReports(); return;
        case 'export-errors': exportErrors(); return;
        case 'export-session-errors': exportSessionErrors(); return;
        case 'export-session-report': exportSessionReport(actionEl.dataset.sessionId || ''); return;
        case 'export-all-sessions': exportAllSessionReports(); return;
        case 'delete-report': {
          const ts = Number(actionEl.dataset.ts);
          App.store.removeReport(ts);
          render();
          toast('Segnalazione eliminata.');
          return;
        }
        case 'reset-progress': openResetModal(); return;
        case 'roadmap-unit': roadmapSetUnit(actionEl); return;
        case 'roadmap-expand-all': roadmapToggleAll(true); return;
        case 'roadmap-collapse-all': roadmapToggleAll(false); return;
        case 'roadmap-export': exportRoadmap(actionEl.dataset.exam); return;
        case 'confirm-reset':
          App.store.reset();
          closeModal();
          render();
          toast('Progressi reimpostati.');
          return;
        case 'close-modal': closeModal(); return;
        case 'abandon-session': {
          const href = actionEl.dataset.href || '#/';
          state.session = null;
          closeModal();
          navigate(href);
          return;
        }
        case 'remote-open': openRemotePanel(); return;
        case 'remote-toggle':
          if (App.remote) {
            App.remote.setEnabled(!App.remote.enabled());
            refreshRemotePanel('#remote-toggle');
          }
          return;
        case 'remote-learn-start':
          if (App.remote) {
            App.remote.startLearning('next');
            refreshRemotePanel('.remote-wizard');
          }
          return;
        case 'remote-learn':
          if (App.remote) {
            App.remote.startLearning(actionEl.dataset.remoteAction);
            refreshRemotePanel('.remote-wizard');
          }
          return;
        case 'remote-learn-skip':
          if (App.remote) {
            App.remote.learnSkip();
            refreshRemotePanel(App.remote.learningState() ? '.remote-wizard' : '#remote-learn-start');
          }
          return;
        case 'remote-learn-next':
          if (App.remote) {
            App.remote.learnNext();
            refreshRemotePanel(App.remote.learningState() ? '.remote-wizard' : '#remote-learn-start');
          }
          return;
        case 'remote-learn-retry':
          if (App.remote) {
            App.remote.learnRetry();
            refreshRemotePanel('.remote-wizard');
          }
          return;
        case 'remote-learn-cancel':
          if (App.remote) {
            App.remote.cancelLearning();
            refreshRemotePanel('#remote-learn-start');
          }
          return;
        case 'remote-reset':
          if (App.remote) {
            App.remote.reset();
            refreshRemotePanel('#remote-toggle');
            toast('Mappatura del telecomando ripristinata.');
          }
          return;
        case 'remote-reveal': {
          const s = state.session;
          if (s && !s.answered) {
            s.remoteRevealed = true;
            viewSession();
            if (App.remote) App.remote.announce('Risposta mostrata. Scegli La sapevo o Non la sapevo.');
          }
          return;
        }
        case 'remote-self': {
          const s = state.session;
          const q = currentQuestion();
          if (s && !s.answered && q && q.tipo === 'completa') {
            const rec = App.session.selfAssess(s, actionEl.dataset.self === 'true');
            if (rec) applyAnswer(rec);
          }
          return;
        }
        default: break;
      }
    }

    if (state.errorExport) {
      const preset = e.target.closest('[data-error-preset]');
      if (preset) { applyErrorPreset(preset.dataset.errorPreset); return; }

      const udChip = e.target.closest('[data-error-ud]');
      if (udChip) { toggleErrorUd(udChip.dataset.materia, Number(udChip.dataset.errorUd)); return; }

      const udAction = e.target.closest('[data-error-ud-action]');
      if (udAction) { setErrorUd(udAction.dataset.materia, udAction.dataset.errorUdAction); return; }

      const materiaChip = e.target.closest('[data-error-materia]');
      if (materiaChip) { toggleErrorMateria(materiaChip.dataset.errorMateria); return; }

      const periodBtn = e.target.closest('[data-error-periodo]');
      if (periodBtn) { setErrorPeriod(periodBtn.dataset.errorPeriodo); return; }

      const qualiBtn = e.target.closest('[data-error-quali]');
      if (qualiBtn) { setErrorQuali(qualiBtn.dataset.errorQuali); return; }
    }

    const chip = e.target.closest('[data-argomento]');
    if (chip && state.configDraft) {
      const name = chip.dataset.argomento;
      const list = state.configDraft.argomenti;
      const idx = list.indexOf(name);
      if (idx >= 0) list.splice(idx, 1); else list.push(name);
      if (state.configDraft.sotto && !list.includes(state.configDraft.sotto.argomento)) state.configDraft.sotto = null;
      refreshConfig(name);
      return;
    }

    const cfgBtn = e.target.closest('[data-config]');
    if (cfgBtn && state.configDraft) {
      const key = cfgBtn.dataset.config;
      if (key === 'origine') {
        const d = state.configDraft;
        const value = cfgBtn.dataset.value;
        const list = U.normalizeOrigini(d.origine);
        const i = list.indexOf(value);
        if (i >= 0) list.splice(i, 1); else list.push(value);
        d.origine = U.normalizeOrigini(list);
        if (!d.origine.includes('esame') && !d.origine.includes('simulazione')) d.soloOriginali = false;
        saveOrigine(d);
        refreshConfig();
        const chip = $(`[data-config="origine"][data-value="${value}"]`);
        if (chip) chip.focus({ preventScroll: true });
        return;
      }
      if (key === 'soloOriginali') {
        const d = state.configDraft;
        d.soloOriginali = !d.soloOriginali;
        saveOrigine(d);
        refreshConfig();
        const check = $('#origin-originali');
        if (check) check.focus({ preventScroll: true });
        return;
      }
      if (key === 'soloImmagini') {
        const d = state.configDraft;
        d.soloImmagini = !d.soloImmagini;
        state.soloImmagini = d.soloImmagini;
        saveSoloImmagini();
        refreshConfig();
        const check = $('#config-immagini');
        if (check) check.focus({ preventScroll: true });
        return;
      }
      let value = cfgBtn.dataset.value;
      if (key === 'numero') value = value === 'tutte' ? 'tutte' : Number(value);
      if (key === 'difficolta') value = value === 'tutte' ? 'tutte' : Number(value);
      state.configDraft[key] = value;
      refreshConfig();
      return;
    }

    const cfgAction = e.target.closest('[data-config-action]');
    if (cfgAction && state.configDraft) {
      const d = state.configDraft;
      if (cfgAction.dataset.configAction === 'all') d.argomenti = App.data.topics(d.ud).map((t) => t.nome);
      else { d.argomenti = []; d.sotto = null; }
      refreshConfig();
      return;
    }

    const option = e.target.closest('[data-option]');
    if (option) { answerOption(Number(option.dataset.option)); return; }

    const vf = e.target.closest('[data-vf]');
    if (vf) { answerVF(vf.dataset.vf === 'true'); return; }

    const themeBtn = e.target.closest('#theme-toggle');
    if (themeBtn) { toggleTheme(); return; }
  }

  function onSubmit(e) {
    if (e.target.id === 'complete-form') {
      e.preventDefault();
      submitComplete();
      return;
    }
    if (e.target.id === 'config-form') {
      e.preventDefault();
      return;
    }
    if (e.target.id === 'report-form') {
      e.preventDefault();
      const form = e.target;
      const motivo = (form.querySelector('input[name="motivo"]:checked') || {}).value;
      const err = $('#report-error');
      if (!motivo) {
        if (err) err.hidden = false;
        const first = form.querySelector('input[name="motivo"]');
        if (first) first.focus();
        return;
      }
      const nota = (form.querySelector('#report-note') || {}).value || '';
      const qid = form.dataset.qid;
      App.store.addReport(qid, motivo, nota);
      closeModal();
      toast('Segnalazione salvata: la trovi in Progressi.');
    }
  }

  function onChange(e) {
    if (e.target.matches && e.target.matches('input[data-roadmap-check]')) {
      const key = e.target.dataset.key || '';
      if (App.roadmap && key) {
        App.roadmap.setKey(key, e.target.checked);
        roadmapUpdate(key.split('|')[0]);
      }
      return;
    }
    if ((e.target.id === 'error-dal' || e.target.id === 'error-al') && state.errorExport) {
      const key = e.target.id === 'error-dal' ? 'dal' : 'al';
      const value = e.target.value;
      state.errorExport.periodo[key] = key === 'dal' ? (U.dateStart(value) != null ? value : '') : (U.dateEnd(value) != null ? value : '');
      saveErrorExport();
      updateErrorExportUi();
      return;
    }
    if (e.target.id === 'sotto-select' && state.configDraft) {
      const val = e.target.value;
      if (!val) state.configDraft.sotto = null;
      else {
        const i = val.indexOf('||');
        state.configDraft.sotto = { argomento: val.slice(0, i), sottoargomento: val.slice(i + 2) };
      }
      refreshConfig();
      const sel = $('#sotto-select');
      if (sel) sel.focus({ preventScroll: true });
    }
  }

  function onKeydown(e) {
    if (e.defaultPrevented) return;
    if (state.imageOpen) {
      if (e.key === 'Escape') { e.preventDefault(); closeImageOverlay(); return; }
      if (e.key === 'Tab') {
        const overlay = $('.image-overlay');
        if (!overlay) return;
        const focusables = $$('button, a[href]', overlay).filter((el) => !el.disabled && el.offsetParent !== null);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        else if (!overlay.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      }
      return;
    }
    if (state.modalOpen) {
      if (e.key === 'Escape') { e.preventDefault(); closeModal(); return; }
      if (e.key === 'Tab') {
        const modal = $('.modal');
        if (!modal) return;
        const focusables = $$('button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])', modal)
          .filter((el) => !el.disabled && el.offsetParent !== null);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        else if (!modal.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      }
      return;
    }

    if (parsePath() !== '/sessione' || !state.session) return;
    const s = state.session;
    const q = App.session.current(s);
    if (!q) return;

    const tag = (e.target.tagName || '').toLowerCase();
    const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable;
    const interactive = e.target.closest('button, a, input, textarea, select, summary');

    if (s.answered) {
      if (e.key === 'Enter' && !interactive) { e.preventDefault(); nextQuestion(); }
      return;
    }
    if (typing || interactive) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    const key = e.key;
    if (q.tipo === 'vf') {
      if (key.toLowerCase() === 'v') { e.preventDefault(); answerVF(true); }
      else if (key.toLowerCase() === 'f') { e.preventDefault(); answerVF(false); }
    } else if (q.tipo === 'multipla') {
      if (/^[1-5]$/.test(key)) { e.preventDefault(); answerOption(Number(key) - 1); }
      else if (/^[a-eA-E]$/.test(key)) { e.preventDefault(); answerOption(key.toLowerCase().charCodeAt(0) - 97); }
    }
  }

  function bind() {
    document.addEventListener('click', onClick);
    document.addEventListener('submit', onSubmit);
    document.addEventListener('change', onChange);
    document.addEventListener('keydown', onKeydown);
    document.addEventListener('error', onImageError, true);
    window.addEventListener('hashchange', render);
    document.addEventListener('visibilitychange', () => { syncWakeLock(); });
    const skip = document.getElementById('skip-link');
    if (skip) skip.addEventListener('click', (e) => {
      e.preventDefault();
      const main = $('#main');
      if (main) main.focus();
    });
  }

  /* ------------------------------------------------------------------ */
  /* Boot                                                                */
  /* ------------------------------------------------------------------ */
  function boot() {
    initOrigine();
    initSemestre();
    initSoloImmagini();
    buildData();
    applyMateria(pickMateria(state.semestre));
    initErrorExport();
    if (App.remote) {
      App.remote.init({
        dispatch: remoteDispatch,
        canHandle: () => !state.modalOpen && ((parsePath() === '/sessione' && !!state.session) || (parsePath() === '/risultati' && !!state.report)),
        onChange: onRemoteChange,
        toast
      });
    }
    if (App.store.corrupted) {
      setTimeout(() => toast('I progressi salvati non erano leggibili: riparto da zero.', 'warn'), 400);
    }
    let theme = 'light';
    try { theme = localStorage.getItem('ripasso-biologia.tema') === 'dark' ? 'dark' : 'light'; } catch (e) { /* noop */ }
    applyTheme(theme, false);
    bind();

    if (!location.hash) location.replace('#/');
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
