/* Ripasso Biologia — viste (HTML generato, nessuna dipendenza) */
(function () {
  const App = window.App;
  const U = App.util;
  const V = (App.views = {});
  const h = U.esc;

  const singleSource = (raw) => {
    const f = String(raw || '').trim();
    if (!f) return { kind: 'appunti', icon: 'info', label: 'Fonte non indicata' };
    if (f === 'extra') return { kind: 'appunti', icon: 'book', label: 'Conoscenze extra' };
    let m = /^([^,]+),\s*(capp?\.\s*.+)$/i.exec(f);
    if (m) return { kind: 'appunti', icon: 'book', label: `${m[1].trim()} · ${m[2].trim()}` };
    m = /^Esame\s+(.+?),\s*n\.?\s*(\d+)$/i.exec(f);
    if (m) return { kind: 'esame', icon: 'exam', label: `Esame del ${m[1]} · quesito ${m[2]}` };
    m = /^Simulazione\s*(.*?),\s*n\.?\s*(\d+)$/i.exec(f);
    if (m) return { kind: 'simulazione', icon: 'exam', label: `${m[1] ? 'Simulazione ' + m[1].trim() : 'Simulazione'} · quesito ${m[2]}` };
    m = /^Alpha\s*Test\s*,\s*n\.?\s*(\d+)$/i.exec(f);
    if (m) return { kind: 'alphatest', icon: 'book', label: `Alpha Test · quesito ${m[1]}` };
    m = /^Alpha\s*Test\s*,\s*(p{1,2}\.\s*\S+)$/i.exec(f);
    if (m) return { kind: 'alphatest', icon: 'book', label: `Alpha Test · ${m[1].replace(/\s+/g, ' ')}` };
    return { kind: 'appunti', icon: 'book', label: 'Appunti, ' + f };
  };

  const sourceInfo = (input, variante) => {
    const q = input && typeof input === 'object' ? input : { fonte: input, variante };
    const f = String((q && q.fonte) || '').trim();
    const variant = U.varianteOf(q);
    let info;
    if (!f) {
      info = { kind: 'appunti', icon: 'info', label: 'Fonte non indicata' };
    } else {
      const parts = f.split(';').map((p) => p.trim()).filter(Boolean);
      const infos = (parts.length ? parts : [f]).map(singleSource);
      if (infos.length === 1) {
        info = infos[0];
      } else {
        const kinds = new Set(infos.map((x) => x.kind));
        info = {
          kind: kinds.size === 1 ? infos[0].kind : 'appunti',
          icon: infos.some((x) => x.icon === 'exam') ? 'exam' : 'book',
          label: infos.map((x) => x.label).join(' + ')
        };
      }
    }
    return { kind: info.kind, icon: info.icon, label: (variant ? 'Variante · ' : '') + info.label };
  };

  const sourceLabel = (input, variante) => sourceInfo(input, variante).label;

  const sourceChip = (q) => {
    const info = sourceInfo(q);
    return `<span class="source-chip source-${info.kind}">${U.icon(info.icon)} ${h(info.label)}</span>`;
  };

  const statCard = (value, label, icon, note) => `
    <div class="stat-card">
      <div class="stat-top"><span class="stat-icon">${U.icon(icon)}</span>${note ? `<span class="stat-note">${h(note)}</span>` : ''}</div>
      <p class="stat-value">${value}</p>
      <p class="stat-label">${h(label)}</p>
    </div>`;

  const pctOf = (agg) => (agg && agg.tentativi ? agg.pct : null);
  const pctLabel = (pct) => (pct == null ? '—' : pct + '%');
  const materiaOrder = () => App.materiaOrder || Object.keys(App.materie || {});
  const shortOf = (id) => {
    const bank = App.materie && App.materie[id];
    return bank ? bank.short : id;
  };

  const originePrefs = () => {
    const prefs = App.state && App.state.origine;
    return {
      origine: prefs && Array.isArray(prefs.origine) ? U.normalizeOrigini(prefs.origine) : U.ORIGINI.slice(),
      soloOriginali: !!(prefs && prefs.soloOriginali)
    };
  };

  /* ------------------------------------------------------------------ */
  /* Roadmap — helper condivisi                                          */
  /* ------------------------------------------------------------------ */
  const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI'];
  const MONTHS = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  const roadmapData = () => (App.roadmap ? App.roadmap.data() : null);
  const romanOf = (n) => ROMAN[Number(n)] || String(n);
  const semLabel = (sem) => (sem.nome || (Number(sem.semestre) === 1 ? 'I semestre' : 'II semestre'));
  const reviewDate = (iso) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
    if (!m) return '';
    return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1] || ''} ${m[1]}`.replace(/\s+/g, ' ').trim();
  };
  const roadmapShortName = (esame) => {
    const map = {
      biochimica: 'Biochimica',
      'istologia-embriologia': 'Istologia ed Embriologia',
      'biomol-bio-fismed': 'Biologia molecolare e Fisica medica',
      abilita: 'Abilità informatiche e linguistiche'
    };
    return map[esame.id] || esame.nome.replace(/\s+—\s+.*$/, '');
  };
  const roadmapBadge = (tipo) => {
    if (tipo === 'in-itinere') return '<span class="roadmap-badge is-in-itinere">in itinere</span>';
    if (tipo === 'tirocinio') return '<span class="roadmap-badge is-tirocinio">tirocinio</span>';
    if (tipo === 'attivita') return '<span class="roadmap-badge is-attivita">attività</span>';
    if (tipo === 'tesi') return '<span class="roadmap-badge is-tesi">tesi</span>';
    return '';
  };
  const examModules = (esame) => {
    const mods = App.roadmap.modules(esame);
    if (!mods.length) return '';
    return `<ul class="exam-modules" aria-label="Moduli">${mods.map((m) => `<li class="chip chip-static">${h(m.nome)} <span class="chip-cfu">· ${h(m.cfu)} CFU</span></li>`).join('')}</ul>`;
  };
  const yearCfu = (anno) => (anno.semestri || []).reduce((n, sem) => n + (sem.esami || []).reduce((m, esame) => m + (Number(esame.cfu) || 0), 0), 0);
  const roadmapExamLink = (esame) => `#/roadmap/${encodeURIComponent(esame.id)}`;
  const roadmapExamTitle = (esame) => (App.roadmap.units(esame).length
    ? `<a href="${roadmapExamLink(esame)}">${h(esame.nome)}</a>`
    : `<span>${h(esame.nome)}</span>`);

  const roadmapHomeCard = () => {
    const rm = roadmapData();
    if (!rm) return '';
    const semesters = [];
    for (const anno of App.roadmap.years()) {
      for (const sem of anno.semestri || []) {
        if (!sem || !sem.stato) continue;
        semesters.push({ anno, sem });
      }
    }
    const current = semesters.find((x) => x.sem.stato === 'in-corso');
    const next = semesters.find((x) => x.sem.stato === 'prossimo');
    if (!current && !next) return '';
    const nextExams = next
      ? (next.sem.esami || []).filter((e) => e.tipo === 'esame')
      : [];
    const nextNames = (nextExams.length ? nextExams : (next ? next.sem.esami || [] : []))
      .map((e) => roadmapShortName(e)).join(' · ');
    return `
      <section class="home-roadmap" aria-labelledby="home-roadmap-title">
        <span class="home-roadmap-icon" aria-hidden="true">${U.icon('flag')}</span>
        <div class="home-roadmap-copy">
          <p class="eyebrow">Il tuo percorso</p>
          <h2 id="home-roadmap-title">Roadmap Medicina UniBa</h2>
          ${current ? `<p class="home-roadmap-line"><span class="roadmap-pill is-now">Sei qui</span> ${romanOf(current.anno.anno)} anno · ${h(semLabel(current.sem))}</p>` : ''}
          ${next ? `<p class="home-roadmap-line"><span class="roadmap-pill is-next">Prossimo</span> ${h(semLabel(next.sem))}: <strong>${h(nextNames)}</strong></p>` : ''}
        </div>
        <a class="btn btn-soft" href="#/roadmap">${U.icon('map')} Apri la roadmap</a>
      </section>`;
  };

  const activeMaterie = () => (App.materieOfSemestre ? App.materieOfSemestre(App.state && App.state.semestre).map((b) => b.id) : [])
    .filter((id) => App.materie[id] && App.materie[id].questions.length);

  const examQuickCount = () => {
    const ids = activeMaterie();
    if (!ids.length) return 0;
    return App.session.count({
      cross: true, materie: ids, materia: null, ud: null,
      modo: 'mista', numero: 'tutte', difficolta: 'tutte', filtro: 'tutte',
      origine: ['esame', 'simulazione'], soloOriginali: false
    });
  };

  const udIdsOf = (id) => {
    const bank = App.materie && App.materie[id];
    return bank ? bank.syllabus.map((u) => Number(u.ud)) : [];
  };

  const periodoLabel = (p) => {
    if (!p || p.tipo === 'sempre') return 'sempre';
    if (p.tipo === 'oggi') return 'oggi';
    if (p.tipo === 'ultimi7') return `ultimi 7 giorni (${U.dateShort(p.dal)} – ${U.dateShort(p.al)})`;
    if (p.tipo === 'ultimi30') return `ultimi 30 giorni (${U.dateShort(p.dal)} – ${U.dateShort(p.al)})`;
    const parts = [];
    if (p.dal) parts.push('dal ' + U.dateShort(p.dal));
    if (p.al) parts.push('al ' + U.dateShort(p.al));
    return parts.length ? parts.join(' ') : 'tutto l’intervallo';
  };

  const exportMaterie = () => (App.exportMaterie ? App.exportMaterie() : materiaOrder());

  const errorPreview = (bundle) => {
    const n = bundle.totale;
    const parts = exportMaterie().map((id) => `${shortOf(id)} ${bundle.perMateria[id] || 0}`);
    return `${n} ${n === 1 ? 'domanda' : 'domande'} · ${parts.join(' · ')}`;
  };

  const errorSummary = (o) => {
    const materie = o.materie.length ? o.materie.map(shortOf).join(', ') : 'nessuna';
    const udParts = [];
    for (const id of o.materie) {
      const sel = o.ud[id] || [];
      const all = udIdsOf(id);
      if (sel.length === all.length) continue;
      udParts.push(sel.length ? `${shortOf(id)} ${sel.map((u) => 'UD ' + u).join(', ')}` : `${shortOf(id)}: nessuna UD`);
    }
    const udText = udParts.length ? udParts.join(' · ') : 'tutte';
    const quali = o.quali === 'recuperare' ? 'ancora da recuperare' : 'sbagliate almeno una volta';
    return `Materie: ${materie} · Unità: ${udText} · Periodo: ${periodoLabel(o.periodo)} · ${quali}`;
  };

  const SEMPRE = { tipo: 'sempre', dal: null, al: null };

  const errorEmptyReason = (o) => {
    if (!o.materie.length) return 'Nessuna materia selezionata: attiva almeno una materia per esportare.';
    const udTotal = o.materie.reduce((n, id) => n + (o.ud[id] || []).length, 0);
    if (!udTotal) return 'Nessuna unità didattica selezionata: attiva almeno una UD o usa “Tutte”.';
    const samePeriodAny = App.store.errors(Object.assign({}, o, { quali: 'almeno-una-volta' })).totale;
    if (o.quali === 'recuperare' && samePeriodAny > 0) {
      return 'Nessuna domanda ancora da recuperare con questi filtri: gli ultimi tentativi sono corretti. Prova “Sbagliate almeno una volta”.';
    }
    const sameQualiAll = App.store.errors(Object.assign({}, o, { periodo: SEMPRE })).totale;
    if (sameQualiAll > 0) {
      if (o.periodo.tipo === 'custom' && o.periodo.dal && o.periodo.al && o.periodo.dal > o.periodo.al) {
        return 'L’intervallo è vuoto: la data “dal” viene dopo la data “al”.';
      }
      return 'Nel periodo scelto non ci sono risposte errate: prova “Sempre” o allarga l’intervallo.';
    }
    return 'Le materie e le unità scelte non hanno ancora errori.';
  };

  const errorNote = (o, bundle) => {
    if (!bundle.totale) return errorEmptyReason(o);
    const n = bundle.totale;
    return `Il file contiene ${n === 1 ? 'una domanda' : n + ' domande'} con le risposte errate del periodo, la soluzione, la spiegazione e la fonte.`;
  };

  // Stato e numeri del pannello export: la vista li disegna, app.js li aggiorna.
  const errorPanelData = () => {
    const src = (App.state && App.state.errorExport) || { materie: [], ud: {}, periodo: { tipo: 'sempre' }, quali: 'almeno-una-volta' };
    const materieSel = Array.isArray(src.materie) ? src.materie : [];
    const udSrc = src.ud && typeof src.ud === 'object' ? src.ud : {};
    const o = {
      materie: exportMaterie().filter((id) => materieSel.includes(id)),
      ud: {},
      periodo: U.periodRange(src.periodo),
      quali: src.quali === 'recuperare' ? 'recuperare' : 'almeno-una-volta'
    };
    for (const id of o.materie) o.ud[id] = (udSrc[id] || []).slice().sort((a, b) => a - b);
    const bundle = App.store.errors(o);
    const materiaCounts = {};
    for (const id of exportMaterie()) {
      materiaCounts[id] = App.store.errors({ materie: [id], ud: udSrc, periodo: o.periodo, quali: o.quali }).totale;
    }
    const udFacet = App.store.errors({ materie: o.materie, periodo: o.periodo, quali: o.quali }).perUd;
    return { stato: src, o, bundle, materiaCounts, udFacet };
  };

  V.errorPreview = errorPreview;
  V.errorSummary = errorSummary;
  V.errorNote = errorNote;
  V.errorPanelData = errorPanelData;

  /* ------------------------------------------------------------------ */
  /* Telecomando                                                         */
  /* ------------------------------------------------------------------ */
  const remoteOn = () => !!(App.remote && App.remote.enabled());

  const remoteLegend = (context) => {
    if (!remoteOn()) return '';
    const rows = App.remote.legendData();
    return `<div class="remote-legend ${context === 'results' ? 'is-results' : ''}" aria-label="Pulsanti del telecomando">
      <span class="remote-legend-title">${U.icon('gamepad')} Telecomando</span>
      <span class="remote-legend-items">
        ${rows.map((r) => `<span class="remote-legend-item"><span class="remote-legend-label">${h(r.label)}</span><kbd>${h(r.main)}</kbd>${r.extra ? `<span class="remote-legend-more">+${r.extra}</span>` : ''}</span>`).join('')}
      </span>
      <span class="remote-legend-hint">${context === 'results' ? 'Avanti/Indietro scelgono · Conferma attiva' : 'Conferma per procedere'}</span>
    </div>`;
  };
  V.remoteLegend = remoteLegend;

  const remoteCompleteArea = (q, s) => {
    const answered = !!s.answered;
    const rec = answered ? s.answers[s.answers.length - 1] : null;
    const variants = (Array.isArray(q.accettate) ? q.accettate : []).filter((x) => String(x).trim() && String(x).trim() !== q.risposta);
    if (!s.remoteRevealed) {
      return `<div class="remote-flashcard is-prompt">
        <p class="remote-flashcard-lead">${U.icon('gamepad')} Il telecomando non scrive: rispondi a mente, poi confronta con la soluzione.</p>
        <button type="button" class="btn btn-primary remote-reveal-btn" data-action="remote-reveal">${U.icon('eye')} Mostra risposta</button>
      </div>`;
    }
    return `<div class="remote-flashcard is-revealed">
      <div class="remote-answer">
        <p class="eyebrow">Risposta</p>
        <p class="remote-answer-text">${h(q.risposta)}</p>
        ${variants.length ? `<p class="remote-variants">Accettate anche: ${variants.map((v) => `«${h(v)}»`).join(', ')}</p>` : ''}
      </div>
      <p class="remote-self-prompt">La sapevi prima di vedere la risposta?</p>
      <div class="remote-self" role="group" aria-label="Autovalutazione">
        <button type="button" class="remote-self-btn is-good" data-action="remote-self" data-self="true" ${answered ? 'disabled' : ''} aria-pressed="${rec && rec.choice === 'sapevo'}">
          <span class="remote-self-mark">✓</span><span>La sapevo</span>
        </button>
        <button type="button" class="remote-self-btn is-bad" data-action="remote-self" data-self="false" ${answered ? 'disabled' : ''} aria-pressed="${rec && rec.choice === 'non-sapevo'}">
          <span class="remote-self-mark">✗</span><span>Non la sapevo</span>
        </button>
      </div>
      <div class="remote-reveal-explanation">${V.explanation(q)}</div>
    </div>`;
  };

  const remoteCard = () => {
    const on = remoteOn();
    return `<section class="remote-card" aria-labelledby="remote-card-title">
      <span class="remote-card-icon" aria-hidden="true">🎮</span>
      <div class="remote-card-copy">
        <p class="eyebrow">Telecomando</p>
        <h2 id="remote-card-title">${on ? 'Modalità telecomando attiva' : 'Rispondi con il clicker'}</h2>
        <p>${on
          ? `Su questo dispositivo: ${h(App.remote.mappingSummary())}. Completamento in autovalutazione.`
          : 'Clicker, page-turner o anello Bluetooth: attiva la modalità, impara i tasti e usa anche solo due pulsanti.'}</p>
      </div>
      <button type="button" class="btn ${on ? 'btn-soft' : 'btn-primary'}" data-action="remote-open">${U.icon('gamepad')} ${on ? 'Configura' : 'Impara i tasti'}</button>
    </section>`;
  };

  V.remotePanel = function () {
    const on = remoteOn();
    const rows = App.remote.actions();
    const learn = App.remote.learningState();
    const last = App.remote.lastInput();
    const lastInput = last ? `<strong>${h(last.kind)}</strong> · <code>${h(last.detail)}</code>` : 'Nessun input ricevuto';
    const lastAction = last
      ? (last.action ? `Associato a: ${h(App.remote.actionLabel(last.action))}` : 'Nessuna azione mappata') + (last.note ? ` · ${h(last.note)}` : '')
      : 'Premi un tasto, muovi la rotella, fai tap o swipe.';
    return `<div class="remote-panel" id="remote-panel">
      <div class="modal-head">
        <div><p class="eyebrow">Questo dispositivo</p><h2 id="modal-title">Telecomando</h2></div>
        <button type="button" class="icon-btn modal-close" data-action="close-modal" aria-label="Chiudi">${U.icon('x')}</button>
      </div>
      <div class="remote-switch-row">
        <div class="remote-switch-copy">
          <strong>Modalità telecomando</strong>
          <span>${on ? 'Attiva: uso i pulsanti mappati per navigare e rispondere.' : 'Spenta: restano le scorciatoie da tastiera.'}</span>
        </div>
        <button type="button" class="remote-switch ${on ? 'is-on' : ''}" id="remote-toggle" data-action="remote-toggle" role="switch" aria-checked="${on}" aria-label="Modalità telecomando">
          <span class="remote-switch-knob"></span>
        </button>
      </div>
      <p class="modal-text remote-intro">Con la modalità attiva il completamento diventa una flashcard con autovalutazione: <em>Mostra risposta</em>, poi <em>La sapevo</em> o <em>Non la sapevo</em>.</p>

      <section class="remote-map" aria-labelledby="remote-map-title">
        <div class="remote-section-head">
          <h3 id="remote-map-title">Mappatura</h3>
          ${learn ? '' : `<button type="button" class="btn btn-soft btn-sm" data-action="remote-learn-start">${U.icon('gamepad')} Impara i tasti</button>`}
        </div>
        <ul class="remote-map-list">
          ${rows.map((row) => `<li class="remote-map-row ${learn && learn.id === row.id ? 'is-learning' : ''}">
            <span class="remote-map-action">${h(row.label)}${row.optional ? '<span class="remote-optional">facoltativo</span>' : ''}</span>
            <span class="remote-map-bindings">
              ${row.bindings.length ? row.bindings.map((b) => `<span class="remote-binding">${h(App.remote.bindingLabel(b))}</span>`).join('') : '<span class="remote-unmapped">non mappato</span>'}
            </span>
            <button type="button" class="linkbtn" data-action="remote-learn" data-remote-action="${row.id}" aria-label="Impara i tasti per ${h(row.label)}">Impara</button>
          </li>`).join('')}
        </ul>

        ${learn ? `<div class="remote-wizard" role="status" tabindex="-1">
          <p class="eyebrow">Impara i tasti · ${learn.index}/${learn.total}</p>
          <p class="remote-learn-prompt">Premi il pulsante per: <strong>${h(learn.label)}</strong></p>
          ${learn.captured
            ? `<p class="remote-learn-captured">Ricevuto: <strong>${h(learn.capturedLabel)}</strong><span>${h(learn.capturedDetail)}</span></p>`
            : '<p class="remote-learn-wait">In ascolto… premi il pulsante sul telecomando.</p>'}
          <div class="remote-wizard-actions">
            <button type="button" class="btn btn-ghost btn-sm" data-action="remote-learn-cancel">Annulla</button>
            <button type="button" class="btn btn-quiet btn-sm" data-action="remote-learn-skip">Salta</button>
            ${learn.captured ? `<button type="button" class="btn btn-quiet btn-sm" data-action="remote-learn-retry">Ripeti</button>` : ''}
            ${learn.captured ? `<button type="button" class="btn btn-primary btn-sm" id="remote-learn-next" data-action="remote-learn-next">Continua</button>` : ''}
          </div>
        </div>` : ''}
      </section>

      <section class="remote-probe" id="remote-probe" aria-labelledby="remote-probe-title">
        <div class="remote-section-head">
          <h3 id="remote-probe-title">Prova</h3>
          <span class="remote-probe-hint">ultimo input ricevuto</span>
        </div>
        <p class="remote-probe-input" id="remote-last-input" aria-live="polite">${lastInput}</p>
        <p class="remote-probe-action" id="remote-last-action" aria-live="polite">${lastAction}</p>
      </section>

      <div class="modal-actions remote-actions">
        <button type="button" class="btn btn-ghost" data-action="remote-reset">${U.icon('rotate-ccw')} Ripristina predefiniti</button>
        <button type="button" class="btn btn-primary" data-action="close-modal">Chiudi</button>
      </div>
      <p class="remote-note">${on ? 'La mappatura e la modalità restano salvate su questo dispositivo.' : 'Le scorciatoie 1–5, A–E, V/F e Invio restano attive.'}</p>
    </div>`;
  };

  const CELL_ART = `
    <svg class="cell-art" viewBox="0 0 480 460" role="img" aria-label="Illustrazione di una cellula eucariotica">
      <defs>
        <linearGradient id="cyto" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" class="stop-a"></stop>
          <stop offset="1" class="stop-b"></stop>
        </linearGradient>
      </defs>
      <path class="membrane" d="M244 34C348 24 440 104 438 226c-2 120-92 200-204 198C124 422 42 340 44 218 46 98 138 44 244 34Z" fill="url(#cyto)"/>
      <g class="nucleus">
        <circle cx="184" cy="202" r="84"></circle>
        <circle cx="184" cy="202" r="60" class="nucleus-inner"></circle>
        <circle cx="168" cy="186" r="25" class="nucleolus"></circle>
        <path class="chromatin" d="M138 176c18-22 36 12 56-6s34 2 32 20c-2 18-26 8-38 20s-34 2-50-10"></path>
        <path class="chromatin" d="M152 232c16 14 32-8 48 2s28 0 36-10"></path>
      </g>
      <g class="er">
        <path d="M282 138c26 8 34 30 24 48s4 34 24 34"></path>
        <path d="M298 122c34 10 48 40 36 66s2 42 22 48"></path>
        <path d="M258 268c-20 18-16 44 4 54s40 2 48-16"></path>
        <path d="M124 298c-16 22-4 48 20 50s38-14 38-34"></path>
      </g>
      <g class="mito mito-a" transform="translate(332 254) rotate(-24)">
        <path d="M-62 0c0-30 22-52 60-52s66 24 66 52-28 52-58 52S-62 30-62 0Z"></path>
        <path class="cristae" d="M-40 0c10-18 20 18 30 0s20 18 30 0 20 18 30 0"></path>
      </g>
      <g class="mito mito-b" transform="translate(112 92) rotate(32)">
        <path d="M-34 0c0-16 12-28 32-28s36 13 36 28-16 28-36 28S-34 16-34 0Z"></path>
        <path class="cristae" d="M-20 0c6-10 12 10 18 0s12 10 18 0"></path>
      </g>
      <g class="golgi">
        <path d="M292 342c22-10 44-10 66 0"></path>
        <path d="M286 356c24-11 50-11 76 0"></path>
        <path d="M294 370c20-9 42-9 62 0"></path>
      </g>
      <g class="vesicles">
        <circle cx="390" cy="330" r="6"></circle>
        <circle cx="404" cy="300" r="4"></circle>
        <circle cx="96" cy="264" r="5"></circle>
        <circle cx="116" cy="386" r="7"></circle>
        <circle cx="312" cy="396" r="4"></circle>
      </g>
      <g class="ribosomes">
        <circle cx="300" cy="128" r="3"></circle>
        <circle cx="324" cy="142" r="3"></circle>
        <circle cx="320" cy="166" r="3"></circle>
        <circle cx="262" cy="286" r="3"></circle>
        <circle cx="276" cy="302" r="3"></circle>
      </g>
      <g class="art-annot">
        <path d="M92 160l38 24"></path>
        <text x="34" y="154">nucleo</text>
        <path d="M394 178l-30 26"></path>
        <text x="400" y="168">mitocondrio</text>
        <path d="M154 380l22-44"></path>
        <text x="86" y="400">reticolo</text>
      </g>
    </svg>`;

  const CHEM_ART = `
    <svg class="subject-art chem-art" viewBox="0 0 480 460" role="img" aria-label="Illustrazione di una beuta e di una molecola">
      <circle class="art-halo" cx="240" cy="230" r="188"></circle>
      <g class="flask">
        <path class="flask-neck" d="M172 86h76"></path>
        <path class="flask-body" d="M186 92v64L118 286c-11 20 3 46 26 46h132c23 0 37-26 26-46l-68-130V92"></path>
        <path class="flask-liquid" d="M148 272h136l20 38c4 9-3 20-13 20H141c-10 0-17-11-13-20z"></path>
        <path class="flask-shine" d="M176 116v38l-30 58"></path>
        <circle class="bubble" cx="176" cy="318" r="7"></circle>
        <circle class="bubble" cx="208" cy="292" r="4"></circle>
        <circle class="bubble" cx="230" cy="330" r="5"></circle>
      </g>
      <g class="molecule ring" transform="translate(366 132)">
        <path class="bond" d="M0-42L36-21V21L0 42L-36 21V-21Z"></path>
        <path class="bond inner" d="M0-29L25-15V15L0 29L-25 15V-15Z"></path>
        <circle class="atom" cx="0" cy="-42" r="6"></circle>
        <circle class="atom" cx="36" cy="-21" r="5"></circle>
        <circle class="atom" cx="36" cy="21" r="5"></circle>
        <circle class="atom" cx="0" cy="42" r="6"></circle>
        <circle class="atom" cx="-36" cy="21" r="5"></circle>
        <circle class="atom" cx="-36" cy="-21" r="5"></circle>
      </g>
      <g class="molecule chain" transform="translate(96 132) rotate(18)">
        <path class="bond" d="M0 0h52l26 26h48"></path>
        <circle class="atom" cx="0" cy="0" r="6"></circle>
        <circle class="atom accent" cx="52" cy="0" r="5"></circle>
        <circle class="atom" cx="78" cy="26" r="5"></circle>
        <circle class="atom accent" cx="126" cy="26" r="6"></circle>
      </g>
      <g class="art-annot">
        <path d="M286 146l-22 22"></path>
        <text x="294" y="140">molecola</text>
        <path d="M122 286l-28-24"></path>
        <text x="34" y="262">soluzione</text>
      </g>
    </svg>`;

  const PHYS_ART = `
    <svg class="subject-art phys-art" viewBox="0 0 480 460" role="img" aria-label="Illustrazione di un atomo con orbite e un'onda">
      <circle class="art-halo" cx="240" cy="218" r="186"></circle>
      <g class="atom-system">
        <ellipse class="orbit" cx="240" cy="218" rx="174" ry="64"></ellipse>
        <ellipse class="orbit" cx="240" cy="218" rx="174" ry="64" transform="rotate(60 240 218)"></ellipse>
        <ellipse class="orbit" cx="240" cy="218" rx="174" ry="64" transform="rotate(120 240 218)"></ellipse>
        <circle class="nucleus" cx="240" cy="218" r="25"></circle>
        <circle class="electron" cx="414" cy="218" r="7"></circle>
        <circle class="electron coral" cx="153" cy="64" r="6"></circle>
        <circle class="electron" cx="327" cy="370" r="5"></circle>
      </g>
      <path class="wave" d="M40 352c32-64 64 64 96 0s64 64 96 0 64 64 96 0 64 64 96 0"></path>
      <g class="vector">
        <path class="arrow" d="M96 236h74"></path>
        <path class="arrow-head" d="M164 229l12 7-12 7"></path>
        <text x="94" y="222">v</text>
      </g>
      <g class="vector second">
        <path class="arrow" d="M330 148l42-42"></path>
        <path class="arrow-head" d="M358 102l14 4-4 14"></path>
        <text x="382" y="108">a</text>
      </g>
      <g class="art-annot">
        <path d="M276 96l18 24"></path>
        <text x="284" y="90">campo</text>
        <path d="M132 388l22-14"></path>
        <text x="58" y="404">onda</text>
      </g>
    </svg>`;

  function heroArt(materia) {
    if (materia === 'chimica') {
      return { art: CHEM_ART, tags: `<span class="art-tag tag-atp">${U.icon('sparkles')} pH 7,4</span><span class="art-tag tag-rna">H₂O</span>` };
    }
    if (materia === 'fisica') {
      return { art: PHYS_ART, tags: `<span class="art-tag tag-atp">${U.icon('sparkles')} 9,8 m/s²</span><span class="art-tag tag-rna">v = Δs/Δt</span>` };
    }
    return { art: CELL_ART, tags: `<span class="art-tag tag-atp">${U.icon('sparkles')} ATP</span><span class="art-tag tag-rna">mRNA</span>` };
  }

  const currentSemestre = () => (App.state && Number(App.state.semestre) === 2 ? 2 : 1);

  const semesterCount = (sem) => (App.questionsOfSemestre ? App.questionsOfSemestre(sem).length : 0);

  function semesterPicker() {
    const sel = currentSemestre();
    return `
      <section class="semester-picker" aria-label="Filtra per semestre">
        <p class="eyebrow"><span class="eyebrow-dot"></span>Semestre</p>
        <div class="semester-seg" role="group" aria-label="Semestre da ripassare">
          ${[1, 2].map((sem) => {
            const n = semesterCount(sem);
            return `<button type="button" class="semester-btn ${sel === sem ? 'is-on' : ''}" data-action="select-semestre" data-semestre="${sem}" aria-pressed="${sel === sem}">
              <span>${h(U.semestreLabel(sem))}</span>
              <span class="semester-count">${n} ${n === 1 ? 'domanda' : 'domande'}</span>
            </button>`;
          }).join('')}
        </div>
      </section>`;
  }

  function materiaPicker() {
    const cards = (App.materieOfSemestre ? App.materieOfSemestre(currentSemestre()) : [])
      .map((bank) => {
        if (!bank) return '';
        const id = bank.id;
        const n = bank.questions.length;
        const on = id === App.materia;
        const active = n > 0;
        const agg = App.store.aggregate(bank.questions);
        const pct = pctOf(agg);
        const info = active
          ? `${n} ${n === 1 ? 'domanda' : 'domande'} · ${pct == null ? 'non iniziata' : pct + '%'}`
          : 'in preparazione';
        const origini = active ? U.origineSummary(bank.questions) : '';
        return `
        <button type="button" class="materia-card ${on ? 'is-on' : ''} ${active ? '' : 'is-disabled'}"
          data-materia="${h(id)}" ${active ? 'data-action="select-materia"' : ''} ${active ? '' : 'disabled'}
          aria-pressed="${on}" aria-label="${h(bank.short)}: ${h(info)}${origini ? ' · ' + h(origini) : ''}">
          <span class="materia-icon">${U.icon(bank.icon)}</span>
          <span class="materia-copy"><strong>${h(bank.short)}</strong><span>${h(info)}</span>${origini ? `<span class="materia-origins">${h(origini)}</span>` : ''}</span>
          <span class="materia-state">${on ? U.icon('check') : active ? U.icon('arrow-right') : ''}</span>
        </button>`;
      }).join('');
    return `
      <section class="materia-picker" aria-label="Scegli la materia">
        <div class="picker-head">
          <p class="eyebrow"><span class="eyebrow-dot"></span>Le tue materie · ${h(U.semestreLabel(currentSemestre()))}</p>
          <p class="picker-hint">Cambiano unità, sessioni e progressi.</p>
        </div>
        <div class="materia-grid">${cards}</div>
      </section>`;
  }

  function crossBanner() {
    const active = activeMaterie();
    const prefs = originePrefs();
    const cfg = {
      cross: true, materie: active, materia: null, ud: null,
      modo: 'mista', numero: 30, difficolta: 'tutte', filtro: 'tutte',
      origine: prefs.origine, soloOriginali: prefs.soloOriginali
    };
    const total = active.length ? App.session.count(cfg) : 0;
    const on = active.length >= 2 && total > 0;
    const size = Math.min(30, total);
    return `
      <section class="cross-banner ${on ? '' : 'is-off'}" aria-label="Ripasso misto tra materie">
        <span class="cross-icon">${U.icon('layers')}</span>
        <div class="cross-copy">
          <p class="eyebrow">${h(U.semestreLabel(currentSemestre()))}</p>
          <h2>Ripasso misto tra materie</h2>
          <p>${on
            ? `${size} domande pescate da ${active.map((id) => App.materie[id].short).join(', ')}.`
            : active.length < 2
              ? 'Si attiva quando almeno due materie del semestre hanno domande in banca.'
              : 'Nessuna domanda con il filtro Origine attuale: allargalo dalla configurazione.'}</p>
        </div>
        <span class="cross-count">${total} ${total === 1 ? 'domanda' : 'domande'}</span>
        <button type="button" class="btn btn-primary" data-action="quick" data-quick="inter" ${on ? '' : 'disabled'}>
          ${U.icon('play')} Avvia · ${size || 30}
        </button>
      </section>`;
  }

  /* ------------------------------------------------------------------ */
  /* Home                                                                */
  /* ------------------------------------------------------------------ */
  V.home = function () {
    const data = App.data;
    const overview = App.store.overview(data.questions);
    const total = data.questions.length;
    const semPicker = semesterPicker();
    const picker = materiaPicker();
    const cross = crossBanner();
    const semesterTotal = semesterCount(currentSemestre());
    const semesterActive = activeMaterie();

    if (!total) {
      const message = semesterActive.length
        ? `Le domande di ${h(data.short)} non sono ancora in banca. Scegli un'altra materia dal selettore qui sopra: i progressi restano separati.`
        : `Le materie del ${h(U.semestreLabel(currentSemestre()))} sono ancora in preparazione: le domande arriveranno qui.`;
      return `${semPicker}${picker}${cross}
        <section class="page empty-materia">
          <span class="empty-icon">${U.icon(data.icon)}</span>
          <p class="eyebrow">${h(data.short)}</p>
          <h1>Banca in preparazione.</h1>
          <p class="lead">${message}</p>
          <a class="btn btn-soft" href="#/progressi">${U.icon('chart')} Guarda i progressi</a>
        </section>`;
    }

    const uds = data.syllabus.map((u) => {
      const qs = data.questionsForUD(u.ud);
      const agg = App.store.aggregate(qs);
      return { u, qs, agg, pct: pctOf(agg) };
    });
    const allAgg = App.store.aggregate(data.questions);
    const art = heroArt(data.id);
    const unitCount = data.syllabus.length;
    const unitsTitle = unitCount === 1 ? 'L’unità' : unitCount === 7 ? 'Le sette unità' : `Le ${unitCount} unità`;
    const examCount = examQuickCount();
    const examSize = Math.min(30, examCount);
    const imageCount = data.questions.filter(U.hasImmagine).length;
    const sem2 = data.semestre === 2;
    const preparatiSize = Math.min(15, imageCount);

    return `${semPicker}${picker}${cross}
    <section class="hero">
      <div class="hero-copy">
        <p class="eyebrow"><span class="eyebrow-dot"></span>${sem2 ? `Libri consigliati e programma UniBa · ${h(data.nome)}` : `Il tuo quaderno di ${h(data.nome)}`}</p>
        <h1>Ripassa con <em>metodo</em>,<br>non con la memoria.</h1>
        <p class="hero-lead">${sem2
          ? 'Domande dai libri consigliati e dal programma UniBa, sessioni brevi e mirate. Gli errori tornano al momento giusto, le risposte giuste diventano memoria.'
          : 'Domande dai tuoi appunti, sessioni brevi e mirate. Gli errori tornano al momento giusto, le risposte giuste diventano memoria.'}</p>
        <div class="hero-actions">
          <button type="button" class="btn btn-primary" data-action="quick" data-quick="misto" aria-label="Ripasso misto, 20 domande">
            ${U.icon('play')}<span>Ripasso misto</span><span class="btn-badge">20</span>
          </button>
          ${imageCount ? `<button type="button" class="btn btn-soft" data-action="quick" data-quick="preparati" title="Sessione da ${preparatiSize} domande tra le ${imageCount} con immagine" aria-label="Riconosci i preparati: sessione da ${preparatiSize} domande, ${imageCount} disponibili">
            ${U.icon('microscope')}<span>Riconosci i preparati</span><span class="btn-badge">${imageCount}</span>
          </button>` : ''}
          ${examCount ? `<button type="button" class="btn btn-soft" data-action="quick" data-quick="esame" title="Quesiti d'esame e simulazioni: ${examCount} disponibili" aria-label="Quesiti d'esame: sessione mista da ${examSize} domande">
            ${U.icon('exam')}<span>Quesiti d'esame</span><span class="btn-badge">${examSize}</span>
          </button>` : ''}
          <button type="button" class="btn btn-soft" data-action="quick" data-quick="errori">
            ${U.icon('rotate-ccw')}<span>Ripeti errori</span>
          </button>
          <button type="button" class="btn btn-ghost" data-action="quick" data-quick="mai-viste">
            ${U.icon('sparkles')}<span>Domande mai viste</span>
          </button>
        </div>
        <p class="hero-hint">${U.icon('keyboard')} In sessione: <kbd>1</kbd>–<kbd>5</kbd> per le opzioni, <kbd>V</kbd>/<kbd>F</kbd> per vero o falso.</p>
      </div>
      <div class="hero-art" aria-hidden="true">
        <span class="art-orbit orbit-a"></span>
        <span class="art-orbit orbit-b"></span>
        ${art.art}
        ${art.tags}
      </div>
    </section>

    <section class="stats-strip" aria-label="Riepilogo">
      ${statCard(total, 'domande in banca', 'layers', data.short)}
      ${statCard(`${overview.viste}<span class="stat-slash">/${total}</span>`, 'domande affrontate', 'check-circle')}
      ${statCard(overview.tentativi ? overview.accuratezza + '%' : '—', 'risposte corrette', 'target')}
      ${statCard(overview.streak, overview.streak === 1 ? 'giorno di fila' : 'giorni di fila', 'flame')}
    </section>

    <p class="global-note">
      <span>${U.icon('layers')} <strong>${semesterTotal}</strong> domande nel ${h(U.semestreLabel(currentSemestre()))}</span>
      <a href="#/progressi">Riepilogo globale ${U.icon('arrow-right')}</a>
    </p>

    <section class="units">
      <div class="section-head">
        <div>
          <p class="eyebrow">Il programma</p>
          <h2>${unitsTitle}</h2>
        </div>
        <p class="section-hint">Scegli da dove ripartire. La barra indica la padronanza sui tentativi.</p>
      </div>
      <div class="ud-grid">
        ${uds.map(({ u, qs, agg, pct }) => `
          <a class="ud-card" href="#/configura/${u.ud}" style="--ud-color:var(--u${u.ud})">
            <div class="ud-top">
              <span class="ud-num">UD ${U.pad2(u.ud)}</span>
              <span class="ud-count">${qs.length} domande</span>
            </div>
            <h3>${h(u.titolo)}</h3>
            <div class="ud-bottom">
              <div class="bar" role="img" aria-label="Padronanza ${pctLabel(pct)}">
                <span style="width:${pct == null ? 0 : pct}%"></span>
              </div>
              <span class="ud-pct">${pctLabel(pct)}</span>
            </div>
          </a>`).join('')}
        <a class="ud-card ud-card-all" href="#/configura/tutte">
          <div class="ud-top">
            <span class="ud-num">TUTTE</span>
            <span class="ud-count">${total} domande</span>
          </div>
          <h3>Sessione su tutte le unità · ${h(data.short)}</h3>
          <div class="ud-bottom">
            <div class="bar" role="img" aria-label="Padronanza ${pctLabel(pctOf(allAgg))}">
              <span style="width:${pctOf(allAgg) == null ? 0 : pctOf(allAgg)}%"></span>
            </div>
            <span class="ud-pct">${pctLabel(pctOf(allAgg))}</span>
          </div>
        </a>
      </div>
    </section>

    ${roadmapHomeCard()}

    <section class="home-foot">
      <div class="foot-quote">
        <span class="quote-mark">“</span>
        <p>Ricordare non è rileggere: è <em>recuperare</em>. Ogni domanda è un piccolo sforzo che rende il ricordo più stabile.</p>
      </div>
      <a class="link-arrow" href="#/progressi">${U.icon('chart')} Guarda tutti i progressi ${U.icon('arrow-right')}</a>
    </section>`;
  };

  /* ------------------------------------------------------------------ */
  /* Configurazione sessione                                             */
  /* ------------------------------------------------------------------ */
  V.config = function (d) {
    const data = App.data;
    const scope = data.ud(d.ud);
    const topics = data.topics(d.ud);
    const selected = new Set(d.argomenti);
    const origineLabel = (id) => (id === 'appunti' && data.semestre === 2 ? 'Libri e programma' : U.ORIGINE_LABEL[id]);
    const available = App.session.count(d);
    const size = App.session.size(d);
    const originCounts = App.session.origineCounts(d);
    const origenSel = App.session.origini(d);
    const showSolo = origenSel.includes('esame') || origenSel.includes('simulazione');
    const imageCount = data.questions.filter(U.hasImmagine).length;
    const showImages = imageCount > 0;
    const originLabel = origenSel.length === U.ORIGINI.length
      ? 'Tutte'
      : origenSel.length
        ? origenSel.map((id) => origineLabel(id)).join(', ')
        : 'Nessuna';
    const groups = [];
    if (d.ud == null) {
      for (const u of data.syllabus) {
        const ts = topics.filter((t) => t.ud === u.ud);
        if (ts.length) groups.push({ label: `UD ${U.pad2(u.ud)} · ${u.titolo}`, ud: u.ud, topics: ts });
      }
    } else {
      groups.push({ label: null, ud: d.ud, topics });
    }

    const sottoOptions = [];
    for (const t of topics) {
      if (!selected.has(t.nome)) continue;
      const sub = data.sottoargomentiOf(t.ud, t.nome);
      if (sub.length) sottoOptions.push({ topic: t.nome, subs: sub });
    }
    const sottoValue = d.sotto ? `${d.sotto.argomento}||${d.sotto.sottoargomento}` : '';

    let note = '';
    if (available === 0) note = 'Nessuna domanda con questi filtri: allarga la selezione o cambia modalità.';
    else if (d.numero !== 'tutte' && available < Number(d.numero)) note = `Con questi filtri ci sono ${available} domande: la sessione sarà più corta del previsto.`;

    const summaryItems = [
      [`${d.argomenti.length}`, d.argomenti.length === 1 ? 'argomento' : 'argomenti'],
      [U.MODO_LABEL[d.modo], 'modalità'],
      [d.numero === 'tutte' ? 'tutte' : d.numero, d.numero === 'tutte' ? 'le disponibili' : 'domande'],
      [U.DIFF_LABEL[d.difficolta], 'difficoltà'],
      [U.FILTRO_LABEL[d.filtro], 'filtro'],
      [originLabel, 'origine'],
      ...(showImages ? [[d.soloImmagini ? 'Solo con immagine' : 'Tutte', 'immagini']] : [])
    ];

    return `
    <section class="page config-page">
      <a class="back-link" href="#/">${U.icon('arrow-left')} Torna alla home</a>
      <header class="page-head">
        <p class="eyebrow"><span class="eyebrow-dot"></span>${h(data.short)} · ${d.ud == null ? 'Tutte le unità' : 'Unità ' + U.pad2(d.ud)}</p>
        <h1>${d.ud == null ? 'Una sessione su misura' : h(scope.titolo)}</h1>
        <p class="lead">${d.ud == null
          ? 'Scegli gli argomenti da mescolare: la sessione pesca da tutta la banca della materia.'
          : 'Scegli gli argomenti, la modalità e il numero di domande. Puoi sempre cambiare idea.'}</p>
      </header>

      <div class="config-layout">
        <form class="config-form" id="config-form" novalidate>
          <fieldset class="field">
            <legend>
              <span>Argomenti</span>
              <span class="legend-note">${d.argomenti.length} di ${topics.length} selezionati</span>
            </legend>
            <div class="chip-groups">
              ${groups.map((g) => `
                <div class="chip-group">
                  ${g.label ? `<p class="chip-group-label">${h(g.label)}</p>` : ''}
                  <div class="chips" role="group" aria-label="Argomenti${g.label ? ' — ' + h(g.label) : ''}">
                    ${g.topics.map((t) => `
                      <button type="button" class="chip ${selected.has(t.nome) ? 'is-on' : ''}" data-argomento="${h(t.nome)}" aria-pressed="${selected.has(t.nome)}" title="${h(t.nome)} · ${t.count} domande · padronanza ${pctLabel(pctOf(t.agg))}">
                        <span class="chip-name">${h(t.nome)}</span>
                        <span class="chip-count">${t.count}</span>
                        <span class="chip-ring" style="--p:${pctOf(t.agg) == null ? 0 : pctOf(t.agg)}%"></span>
                      </button>`).join('')}
                  </div>
                </div>`).join('')}
            </div>
            <div class="field-actions">
              <button type="button" class="linkbtn" data-config-action="all">Seleziona tutti</button>
              <span class="dot-sep">·</span>
              <button type="button" class="linkbtn" data-config-action="none">Nessuno</button>
            </div>
          </fieldset>

          <fieldset class="field">
            <legend><span>Sottoargomento</span><span class="legend-note">facoltativo</span></legend>
            <div class="select-wrap">
              <select id="sotto-select" class="select" aria-label="Filtra per sottoargomento" ${sottoOptions.length ? '' : 'disabled'}>
                <option value="">Tutti i sottoargomenti</option>
                ${sottoOptions.map((g) => `<optgroup label="${h(g.topic)}">
                  ${g.subs.map((s) => `<option value="${h(g.topic + '||' + s)}" ${sottoValue === g.topic + '||' + s ? 'selected' : ''}>${h(s)}</option>`).join('')}
                </optgroup>`).join('')}
              </select>
              ${U.icon('chevron-right', 'select-chevron')}
            </div>
            <p class="field-hint">Restringe la sessione a una singola voce dell'argomento selezionato.</p>
          </fieldset>

          <fieldset class="field origin-field">
            <legend>
              <span>Origine</span>
              <span class="legend-note">${origenSel.length} di ${U.ORIGINI.length} selezionate</span>
            </legend>
            <div class="chips origin-chips" role="group" aria-label="Origine delle domande">
              ${U.ORIGINI.map((id) => {
                const on = origenSel.includes(id);
                const n = originCounts[id] || 0;
                return `<button type="button" class="chip origin-chip ${on ? 'is-on' : ''}" data-config="origine" data-value="${id}" aria-pressed="${on}" ${n ? '' : 'disabled'} title="${h(origineLabel(id))} · ${n} ${n === 1 ? 'domanda disponibile' : 'domande disponibili'}">
                  <span class="origin-name">${h(origineLabel(id))}</span>
                  <span class="chip-count">${n}</span>
                </button>`;
              }).join('')}
            </div>
            ${showSolo ? `<button type="button" class="origin-originali" id="origin-originali" data-config="soloOriginali" role="checkbox" aria-checked="${!!d.soloOriginali}">
              <span class="origin-check" aria-hidden="true">${d.soloOriginali ? U.icon('check') : ''}</span>
              <span><strong>Solo quesiti originali</strong><span class="origin-hint">esclude le varianti</span></span>
            </button>` : ''}
            <p class="field-hint">${U.icon('info')} Le domande con origine diversa restano fuori dalla sessione; i conteggi seguono gli altri filtri.</p>
          </fieldset>

          ${showImages ? `
          <fieldset class="field image-field">
            <legend><span>Immagini</span><span class="legend-note">${imageCount} disponibili</span></legend>
            <button type="button" class="origin-originali" id="config-immagini" data-config="soloImmagini" role="checkbox" aria-checked="${!!d.soloImmagini}">
              <span class="origin-check" aria-hidden="true">${d.soloImmagini ? U.icon('check') : ''}</span>
              <span><strong>Solo domande con immagine</strong><span class="origin-hint">preparati, micrografie e tavole</span></span>
            </button>
            <p class="field-hint">${U.icon('info')} Restringe la sessione alle ${imageCount} domande con immagine; vale insieme agli altri filtri.</p>
          </fieldset>` : ''}

          <div class="field-grid">
            <fieldset class="field">
              <legend><span>Modalità</span></legend>
              <div class="segmented" role="group" aria-label="Modalità">
                ${[['mista', 'Mista'], ['vf', 'Vero/Falso'], ['multipla', 'Multipla'], ['completa', 'Completamento']].map(([v, l]) => `
                  <button type="button" class="seg ${d.modo === v ? 'is-on' : ''}" data-config="modo" data-value="${v}" aria-pressed="${d.modo === v}">${l}</button>`).join('')}
              </div>
            </fieldset>
            <fieldset class="field">
              <legend><span>Numero</span></legend>
              <div class="segmented" role="group" aria-label="Numero di domande">
                ${[['10', '10'], ['20', '20'], ['40', '40'], ['tutte', 'Tutte']].map(([v, l]) => `
                  <button type="button" class="seg ${String(d.numero) === v ? 'is-on' : ''}" data-config="numero" data-value="${v}" aria-pressed="${String(d.numero) === v}">${l}</button>`).join('')}
              </div>
            </fieldset>
            <fieldset class="field">
              <legend><span>Difficoltà</span></legend>
              <div class="segmented" role="group" aria-label="Difficoltà">
                ${[['tutte', 'Tutte'], ['1', 'Base'], ['2', 'Media'], ['3', 'Avanzata']].map(([v, l]) => `
                  <button type="button" class="seg ${String(d.difficolta) === v ? 'is-on' : ''}" data-config="difficolta" data-value="${v}" aria-pressed="${String(d.difficolta) === v}">${l}</button>`).join('')}
              </div>
            </fieldset>
            <fieldset class="field">
              <legend><span>Filtro</span></legend>
              <div class="segmented" role="group" aria-label="Filtro domande">
                ${[['tutte', 'Tutte'], ['sbagliate', 'Sbagliate'], ['maiViste', 'Mai viste']].map(([v, l]) => `
                  <button type="button" class="seg ${d.filtro === v ? 'is-on' : ''}" data-config="filtro" data-value="${v}" aria-pressed="${d.filtro === v}">${l}</button>`).join('')}
              </div>
            </fieldset>
          </div>
        </form>

        <aside class="config-summary">
          <div class="summary-card">
            <p class="eyebrow">La tua sessione</p>
            <p class="summary-number"><span id="available-count">${available}</span><span class="summary-unit">domande<br>disponibili</span></p>
            <ul class="summary-list">
              ${summaryItems.map(([v, l]) => `<li><span>${h(l)}</span><strong>${h(v)}</strong></li>`).join('')}
            </ul>
            <p class="summary-note ${available === 0 ? 'is-warn' : ''}" id="config-note">${h(note)}</p>
            <button type="button" class="btn btn-primary btn-block" id="start-session" data-action="start-session" ${available === 0 ? 'disabled' : ''}>
              ${U.icon('play')} Avvia${size ? ` · ${size} ${size === 1 ? 'domanda' : 'domande'}` : ''}
            </button>
            <p class="summary-foot">${U.icon('sparkles')} Ordine e opzioni vengono mescolati a ogni sessione.</p>
          </div>
          <div class="summary-tip">
            ${U.icon('info')}
            <p>La padronanza è la percentuale di risposte corrette sui tentativi, non sulle domande viste.</p>
          </div>
        </aside>
      </div>
    </section>`;
  };

  /* ------------------------------------------------------------------ */
  /* Sessione                                                            */
  /* ------------------------------------------------------------------ */
  const imageInfo = (q) => {
    const im = q && q.immagine;
    if (!im || typeof im !== 'object' || typeof im.file !== 'string' || !im.file.trim()) return null;
    return {
      file: im.file.trim(),
      alt: typeof im.alt === 'string' ? im.alt : '',
      credito: typeof im.credito === 'string' ? im.credito : '',
      url: typeof im.url === 'string' ? im.url : ''
    };
  };

  const imageCredit = (im) => (im.url
    ? `<a href="${h(im.url)}" target="_blank" rel="noopener">${h(im.credito || im.alt)}</a>`
    : h(im.credito || im.alt));

  const questionMedia = (q, { small = false, zoom = true } = {}) => {
    const im = imageInfo(q);
    if (!im) return '';
    const img = `<img class="q-image" src="${h(im.file)}" alt="${h(im.alt)}" loading="lazy" decoding="async">`;
    const fallback = `<span class="media-fallback" role="img" aria-label="${h(im.alt)}">
      <span class="media-fallback-icon">${U.icon('image')}</span>
      <strong>${h(im.alt)}</strong>
      ${im.credito ? `<span class="media-fallback-credit">${h(im.credito)}</span>` : ''}
    </span>`;
    const media = zoom
      ? `<button type="button" class="media-zoom" data-action="open-image" data-qid="${h(q.id)}" aria-label="Apri l’immagine a schermo intero">${img}${fallback}</button>`
      : `${img}${fallback}`;
    return `<figure class="question-media${small ? ' is-small' : ''}">
      ${media}
      ${im.credito ? `<figcaption class="media-credit">${imageCredit(im)}</figcaption>` : ''}
    </figure>`;
  };

  function answerArea(q, s) {
    if (q.tipo === 'multipla') {
      return `<div class="options" role="group" aria-labelledby="question-text">
        ${(s.display || []).map((o, i) => `
          <button type="button" class="option" data-option="${i}">
            <span class="option-key">${String.fromCharCode(65 + i)}</span>
            <span class="option-text">${h(o.text)}</span>
            <span class="option-state">${U.icon('check')}</span>
          </button>`).join('')}
      </div>`;
    }
    if (q.tipo === 'vf') {
      return `<div class="vf-options" role="group" aria-labelledby="question-text">
        <button type="button" class="vf-btn vf-true" data-vf="true">
          <span class="vf-mark">${U.icon('check')}</span>
          <span class="vf-label">Vero</span>
          <kbd>V</kbd>
        </button>
        <button type="button" class="vf-btn vf-false" data-vf="false">
          <span class="vf-mark">${U.icon('x')}</span>
          <span class="vf-label">Falso</span>
          <kbd>F</kbd>
        </button>
      </div>`;
    }
    return `<form class="complete-form" id="complete-form" autocomplete="off">
      <label class="sr-only" for="answer-input">Scrivi la risposta</label>
      <div class="complete-row">
        <input class="answer-input" id="answer-input" name="risposta" type="text" placeholder="Scrivi il termine…" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="80">
        <button class="btn btn-primary" type="submit" id="complete-submit">Conferma ${U.icon('arrow-right')}</button>
      </div>
      <p class="field-hint">${U.icon('keyboard')} Premi Invio per confermare · un piccolo refuso viene tollerato</p>
    </form>`;
  }

  V.session = function (s) {
    const q = App.session.current(s);
    if (!q) return '';
    const total = s.items.length;
    const done = s.answers.length;
    const wrong = done - s.correct;
    const remote = remoteOn();
    const remoteComplete = remote && q.tipo === 'completa';
    return `
    <section class="session-page ${remote ? 'is-remote' : ''}" aria-label="Sessione di ripasso">
      <div class="session-bar">
        <button type="button" class="btn btn-ghost btn-sm" data-action="end-session">${U.icon('x')} Termina</button>
        <div class="session-meter">
          <div class="meter-copy">
            <span class="meter-step">Domanda <strong>${s.idx + 1}</strong> di ${total}</span>
            <span class="meter-score" aria-label="Risposte corrette: ${s.correct}; sbagliate: ${wrong}">${U.icon('check')}<strong id="score-correct">${s.correct}</strong><span class="meter-sep">·</span>${U.icon('x')}<strong id="score-wrong">${wrong}</strong></span>
          </div>
          <div class="progress-track" id="session-progress" role="progressbar" aria-label="Avanzamento sessione" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}">
            <span id="session-fill" style="width:${done ? (done / total) * 100 : 0}%"></span>
          </div>
        </div>
        <button type="button" class="btn btn-quiet btn-sm report-btn" data-action="report" aria-label="Segnala questa domanda">
          ${U.icon('flag')}<span class="report-label">Segnala</span>
        </button>
      </div>

      <article class="question-card ${s.answered ? 'is-answered' : ''}" data-type="${q.tipo}" data-qid="${h(q.id)}" data-materia="${h(q.materia)}" id="question-card">
        <header class="question-meta">
          ${s.config && s.config.cross ? `<span class="badge badge-materia" data-materia="${h(q.materia)}">${h(shortOf(q.materia))}</span>` : ''}
          <span class="badge badge-ud" style="--ud-color:var(--u${q.ud})">UD ${U.pad2(q.ud)}</span>
          <span class="meta-topic">${h(q.argomento)}<span class="meta-sep">·</span><span class="meta-sub">${h(q.sottoargomento)}</span></span>
          <span class="meta-type type-${q.tipo}">${U.TIPO_LABEL[q.tipo]}</span>
          ${U.difficultyDots(q.difficolta)}
        </header>

        <h2 class="q-text" id="question-text" tabindex="-1">${h(q.domanda)}</h2>

        ${questionMedia(q)}

        <div class="answer-area">${remoteComplete ? remoteCompleteArea(q, s) : answerArea(q, s)}</div>
        <div class="feedback-slot" id="feedback-slot" aria-live="polite"></div>
      </article>

      <div class="after-card">
        <div class="explanation-slot" id="explanation-slot"></div>
        <div class="session-next">
          <button type="button" class="btn btn-primary next-btn" id="next-btn" data-action="next" hidden>
            ${s.idx + 1 >= total ? 'Vedi i risultati' : 'Avanti'} ${U.icon('arrow-right')}
          </button>
        </div>
      </div>
      ${remote ? remoteLegend('session') : ''}
      <p class="sr-only" id="remote-status" aria-live="polite"></p>
    </section>`;
  };

  V.feedback = function (q, rec) {
    if (!rec) return '';
    const correct = rec.correct;
    let detail = '';
    if (rec.self) {
      detail = correct
        ? `Autovalutazione: la sapevi. Risposta: «${h(q.risposta)}».`
        : `Autovalutazione: non la sapevi. La risposta corretta è «${h(q.risposta)}».`;
    } else if (!correct) {
      if (q.tipo === 'vf') detail = `L'affermazione è ${q.risposta ? 'vera' : 'falsa'}.`;
      else if (q.tipo === 'multipla') detail = `La risposta corretta è «${h(U.answerOf(q))}».`;
      else detail = `La risposta corretta è «${h(q.risposta)}».`;
    } else if (rec.fuzzy) {
      detail = `Accettata — attenzione all'ortografia: «${h(rec.spelling || q.risposta)}».`;
    } else if (q.tipo === 'vf') {
      detail = `L'affermazione è ${q.risposta ? 'vera' : 'falsa'}.`;
    } else {
      detail = `Risposta esatta: «${h(U.answerOf(q))}».`;
    }
    return `<div class="feedback ${correct ? 'is-correct' : 'is-wrong'}" role="status">
      <span class="feedback-icon">${U.icon(correct ? 'check' : 'x')}</span>
      <div class="feedback-copy">
        <strong>${correct ? 'Esatto!' : 'Non ci siamo.'}</strong>
        <p>${detail}</p>
        ${questionMedia(q, { small: true, zoom: false })}
      </div>
    </div>`;
  };

  V.explanation = function (q) {
    return `<div class="explanation-card">
      <div class="explanation-head">
        <span class="eyebrow">Spiegazione</span>
        ${sourceChip(q)}
      </div>
      <p>${h(q.spiegazione)}</p>
    </div>`;
  };

  /* ------------------------------------------------------------------ */
  /* Risultati                                                           */
  /* ------------------------------------------------------------------ */
  V.results = function (r) {
    const pct = r.answered ? Math.round((r.correct / r.answered) * 100) : 0;
    const tone = pct >= 80 ? 'high' : pct >= 55 ? 'mid' : 'low';
    const title = pct >= 80 ? 'Sessione solida.' : pct >= 55 ? 'Buona base.' : 'C\'è da lavorare.';
    const subtitle = pct >= 80
      ? 'Continua così: richiamare è il modo giusto per fissare i concetti.'
      : pct >= 55
        ? 'Gli errori qui sotto sono il punto di partenza per la prossima sessione.'
        : 'Rileggi le spiegazioni, poi riprova solo gli errori: è lì che si impara.';

    const byTopic = new Map();
    const byType = new Map();
    const byMateria = new Map();
    const cfg = r.config || {};
    const cross = !!cfg.cross;
    const subjectLabel = cross ? 'Ripasso misto tra materie' : shortOf(cfg.materia || App.materia);
    for (const a of r.answers) {
      const tKey = cross ? `${a.q.materia}||${a.q.argomento}` : a.q.argomento;
      const t = byTopic.get(tKey) || { name: a.q.argomento, materia: a.q.materia, ud: a.q.ud, tot: 0, ok: 0 };
      t.tot += 1; if (a.correct) t.ok += 1;
      byTopic.set(tKey, t);
      const ty = byType.get(a.tipo) || { tipo: a.tipo, tot: 0, ok: 0 };
      ty.tot += 1; if (a.correct) ty.ok += 1;
      byType.set(a.tipo, ty);
      const mm = byMateria.get(a.q.materia) || { id: a.q.materia, tot: 0, ok: 0 };
      mm.tot += 1; if (a.correct) mm.ok += 1;
      byMateria.set(a.q.materia, mm);
    }
    const topicRows = Array.from(byTopic.values()).sort((a, b) => {
      const order = materiaOrder();
      const ma = order.indexOf(a.materia);
      const mb = order.indexOf(b.materia);
      if (ma !== mb) return (ma < 0 ? 99 : ma) - (mb < 0 ? 99 : mb);
      if (a.ud !== b.ud) return a.ud - b.ud;
      const pa = U.pct(a.ok, a.tot);
      const pb = U.pct(b.ok, b.tot);
      if (pa !== pb) return pa - pb;
      return a.name.localeCompare(b.name, 'it');
    });
    const typeRows = ['vf', 'multipla', 'completa'].map((t) => byType.get(t)).filter(Boolean);
    const materiaRows = materiaOrder().map((id) => byMateria.get(id)).filter(Boolean);
    const wrong = r.answers.filter((a) => !a.correct);
    const offset = 364.42 * (1 - pct / 100);

    return `
    <section class="page results-page">
      <header class="results-hero">
        <div class="ring-wrap">
          <svg class="result-ring" viewBox="0 0 140 140" role="img" aria-label="Precisione ${pct}%">
            <circle class="ring-bg" cx="70" cy="70" r="58"></circle>
            <circle class="ring-fg tone-${tone}" cx="70" cy="70" r="58" style="--target:${offset.toFixed(2)}"></circle>
          </svg>
          <div class="ring-label"><strong>${pct}<span>%</span></strong><span>precisione</span></div>
        </div>
        <div class="results-copy">
          <p class="eyebrow"><span class="eyebrow-dot"></span>Sessione conclusa · ${h(subjectLabel)}</p>
          <h1>${title}</h1>
          <p class="lead">${subtitle}</p>
          <div class="result-facts">
            <span class="result-fact"><strong>${r.correct}</strong> ${r.correct === 1 ? 'corretta' : 'corrette'}</span>
            <span class="result-fact"><strong>${wrong.length}</strong> ${wrong.length === 1 ? 'sbagliata' : 'sbagliate'}</span>
            <span class="result-fact"><strong>${r.answered}</strong> su ${r.tot} domande</span>
          </div>
          ${r.endedEarly && r.answered < r.tot ? `<p class="result-warning">${U.icon('info')} Sessione terminata in anticipo: il punteggio considera solo le domande a cui hai risposto.</p>` : ''}
        </div>
      </header>

      <div class="result-grid ${cross ? 'three' : ''}">
        ${cross ? `
        <section class="result-card">
          <div class="card-head"><h2>Per materia</h2><span class="card-hint">${materiaRows.length} ${materiaRows.length === 1 ? 'materia' : 'materie'}</span></div>
          <div class="breakdown">
            ${materiaRows.map((m) => {
              const p = U.pct(m.ok, m.tot);
              return `<div class="break-row">
                <div class="break-label"><span class="break-name">${U.icon((App.materie[m.id] || {}).icon || 'layers')} ${h(shortOf(m.id))}</span><span class="break-count">${m.ok}/${m.tot}</span></div>
                <div class="bar"><span class="tone-${U.masteryTone(p)}" style="width:${p}%"></span></div>
              </div>`;
            }).join('')}
          </div>
        </section>` : ''}
        <section class="result-card">
          <div class="card-head"><h2>Per argomento</h2><span class="card-hint">${topicRows.length} ${topicRows.length === 1 ? 'argomento' : 'argomenti'}</span></div>
          <div class="breakdown">
            ${topicRows.map((t) => {
              const p = U.pct(t.ok, t.tot);
              const wrongCount = t.tot - t.ok;
              const okWord = t.tot === 1 ? 'corretta' : 'corrette';
              const wrongWord = wrongCount === 1 ? 'sbagliata' : 'sbagliate';
              return `<div class="break-row">
                <div class="break-label"><span class="break-name">${cross ? `<span class="row-materia">${h(shortOf(t.materia))}</span> ` : ''}${h(t.name)}</span><span class="break-count"><strong>${t.ok}/${t.tot}</strong> ${okWord} · ${wrongCount} ${wrongWord}</span></div>
                <div class="bar"><span class="tone-${U.masteryTone(p)}" style="width:${p}%"></span></div>
              </div>`;
            }).join('')}
          </div>
        </section>
        <section class="result-card">
          <div class="card-head"><h2>Per tipo</h2><span class="card-hint">come hai risposto</span></div>
          <div class="breakdown">
            ${typeRows.map((ty) => {
              const p = U.pct(ty.ok, ty.tot);
              return `<div class="break-row">
                <div class="break-label"><span class="break-name">${U.icon(ty.tipo === 'vf' ? 'check-circle' : ty.tipo === 'multipla' ? 'list' : 'keyboard')} ${h(U.TIPO_LABEL[ty.tipo])}</span><span class="break-count">${ty.ok}/${ty.tot}</span></div>
                <div class="bar"><span class="tone-${U.masteryTone(p)}" style="width:${p}%"></span></div>
              </div>`;
            }).join('')}
          </div>
        </section>
      </div>

      <section class="wrong-card">
        <div class="card-head">
          <h2>Da riprendere</h2>
          <span class="card-hint">${wrong.length ? 'apri una domanda per rivedere la spiegazione' : 'nessun errore'}</span>
        </div>
        ${wrong.length ? `
          <div class="wrong-list">
            ${wrong.map((a, i) => `
              <details class="wrong-item" ${i === 0 ? 'open' : ''}>
                <summary>
                  <span class="wrong-mark">${U.icon('x')}</span>
                  <span class="wrong-question">${h(a.q.domanda)}</span>
                  <span class="wrong-chevron">${U.icon('chevron-right')}</span>
                </summary>
                <div class="wrong-body">
                  <div class="answer-compare">
                    <div><span class="mini-label">La tua risposta</span><p class="given">${h(a.given) || '—'}</p></div>
                    <div><span class="mini-label">Risposta corretta</span><p class="correct">${h(U.answerOf(a.q))}</p></div>
                  </div>
                  <p class="explanation-text">${h(a.q.spiegazione)}</p>
                  ${questionMedia(a.q, { small: true, zoom: false })}
                  <p class="source-line">${U.icon('book')} ${h(sourceLabel(a.q))}</p>
                </div>
              </details>`).join('')}
          </div>` : `
          <div class="perfect">
            <span class="perfect-icon">${U.icon('sparkles')}</span>
            <div><strong>Nessun errore in questa sessione.</strong><p>Riprova con difficoltà più alta o su tutti gli argomenti.</p></div>
          </div>`}
      </section>

      <div class="results-actions">
        <button type="button" class="btn btn-primary" data-action="repeat-wrong" ${wrong.length ? '' : 'disabled'}>${U.icon('rotate-ccw')} Ripeti solo gli errori${wrong.length ? ` (${wrong.length})` : ''}</button>
        <button type="button" class="btn btn-soft" data-action="new-session">${U.icon('layers')} Nuova sessione</button>
        ${wrong.length ? `<button type="button" class="btn btn-quiet" data-action="export-session-errors">${U.icon('download')} Esporta gli errori di questa sessione</button>` : ''}
        <button type="button" class="btn btn-quiet" data-action="export-session-report">${U.icon('download')} Esporta resoconto sessione (JSON)</button>
        <a class="btn btn-ghost" href="#/">${U.icon('home')} Home</a>
      </div>
      ${remoteLegend('results')}
      <p class="sr-only" id="remote-status" aria-live="polite"></p>
    </section>`;
  };

  /* ------------------------------------------------------------------ */
  /* Progressi                                                           */
  /* ------------------------------------------------------------------ */
  const errorCard = () => {
    const { stato: f, o, bundle, materiaCounts, udFacet } = errorPanelData();
    const periodo = f.periodo;
    const periods = [['sempre', 'Sempre'], ['oggi', 'Oggi'], ['ultimi7', 'Ultimi 7 giorni'], ['ultimi30', 'Ultimi 30 giorni'], ['custom', 'Intervallo']];
    return `
      <section class="errors-card" id="errors-card" aria-labelledby="errors-title">
        <div class="card-head errors-head">
          <div>
            <h2 id="errors-title">Esporta errori</h2>
            <p class="card-hint">Scegli materie, unità e periodo: scarichi un JSON con domanda, soluzione, spiegazione e le risposte errate del periodo.</p>
          </div>
          <span class="errors-count"><strong id="errors-count">${bundle.totale}</strong><span id="errors-count-label">${bundle.totale === 1 ? 'domanda da esportare' : 'domande da esportare'}</span></span>
        </div>

        <div class="error-presets" role="group" aria-label="Preset dei filtri">
          <span class="preset-label">${U.icon('sparkles')} Preset</span>
          <button type="button" class="preset-btn" data-error-preset="tutto">Tutto</button>
          <button type="button" class="preset-btn" data-error-preset="materia">Solo questa materia</button>
          <button type="button" class="preset-btn" data-error-preset="settimana">Ultima settimana</button>
          <button type="button" class="preset-btn" data-error-preset="oggi">Oggi</button>
        </div>

        <fieldset class="error-field error-materie">
          <legend>Materie</legend>
          <div class="chips">
            ${exportMaterie().map((id) => {
              const bank = App.materie[id];
              const on = f.materie.includes(id);
              return `<button type="button" class="chip error-chip ${on ? 'is-on' : ''}" data-error-materia="${h(id)}" aria-pressed="${on}" title="${on ? 'Deseleziona' : 'Seleziona'} ${h(shortOf(id))}">
                ${U.icon(bank ? bank.icon : 'layers')}<span>${h(shortOf(id))}</span><span class="chip-count">${materiaCounts[id] || 0}</span>
              </button>`;
            }).join('')}
          </div>
        </fieldset>

        <div class="error-ud-groups">
          ${exportMaterie().map((id) => {
            const bank = App.materie[id];
            const on = f.materie.includes(id);
            const uds = bank ? bank.syllabus : [];
            const sel = f.ud[id] || [];
            return `<fieldset class="error-field error-ud-group" data-materia="${h(id)}" ${on ? '' : 'hidden'}>
              <legend class="ud-legend">
                <span>Unità · ${h(shortOf(id))}</span>
                <span class="ud-actions">
                  <button type="button" class="linkbtn" data-error-ud-action="all" data-materia="${h(id)}">Tutte</button>
                  <span class="dot-sep">·</span>
                  <button type="button" class="linkbtn" data-error-ud-action="none" data-materia="${h(id)}">Nessuna</button>
                </span>
              </legend>
              <div class="chips">
                ${uds.length ? uds.map((u) => {
                  const active = sel.includes(Number(u.ud));
                  const count = ((udFacet[id] || {})[u.ud]) || 0;
                  return `<button type="button" class="chip error-chip ud-chip ${active ? 'is-on' : ''}" data-error-ud="${u.ud}" data-materia="${h(id)}" aria-pressed="${active}" title="${h(u.titolo)}">
                    UD ${u.ud}<span class="chip-count">${count}</span>
                  </button>`;
                }).join('') : '<span class="empty-line">Banca in preparazione: nessuna unità disponibile.</span>'}
              </div>
            </fieldset>`;
          }).join('')}
        </div>

        <div class="error-meta-grid">
          <fieldset class="error-field error-periodo">
            <legend>Periodo</legend>
            <div class="segmented" role="group" aria-label="Periodo delle risposte errate">
              ${periods.map(([v, label]) => `
                <button type="button" class="seg ${periodo.tipo === v ? 'is-on' : ''}" data-error-periodo="${v}" aria-pressed="${periodo.tipo === v}">${label}</button>`).join('')}
            </div>
            <div class="period-custom" id="error-custom" ${periodo.tipo === 'custom' ? '' : 'hidden'}>
              <label class="date-field" for="error-dal"><span>dal</span><input type="date" id="error-dal" name="error-dal" value="${h(periodo.dal || '')}"></label>
              <span class="date-sep">→</span>
              <label class="date-field" for="error-al"><span>al</span><input type="date" id="error-al" name="error-al" value="${h(periodo.al || '')}"></label>
            </div>
          </fieldset>
          <fieldset class="error-field error-quali">
            <legend>Quali domande</legend>
            <div class="segmented" role="group" aria-label="Quali domande esportare">
              <button type="button" class="seg ${f.quali !== 'recuperare' ? 'is-on' : ''}" data-error-quali="almeno-una-volta" aria-pressed="${f.quali !== 'recuperare'}">Sbagliate almeno una volta</button>
              <button type="button" class="seg ${f.quali === 'recuperare' ? 'is-on' : ''}" data-error-quali="recuperare" aria-pressed="${f.quali === 'recuperare'}">Ancora da recuperare</button>
            </div>
          </fieldset>
        </div>

        <div class="errors-preview" aria-live="polite">
          <p class="preview-line" id="errors-preview">${h(errorPreview(bundle))}</p>
          <p class="preview-summary" id="errors-summary">${h(errorSummary(o))}</p>
        </div>

        <div class="errors-foot">
          <p class="error-note" id="errors-note">${h(errorNote(o, bundle))}</p>
          <button type="button" class="btn btn-primary" id="export-errors-btn" data-action="export-errors" ${bundle.totale ? '' : 'disabled'}>${U.icon('download')} Esporta errori (JSON)</button>
        </div>
      </section>`;
  };

  const sessionScope = (s) => {
    const materie = Array.isArray(s.materie) ? s.materie : [];
    const names = materie.map(shortOf).join(', ');
    const uds = Array.isArray(s.ud)
      ? Array.from(new Set(s.ud.map((u) => Number(u.ud)).filter((n) => Number.isInteger(n) && n > 0))).sort((a, b) => a - b)
      : [];
    const fallback = s.materia && s.materia !== 'mista' ? shortOf(s.materia) : 'Ripasso misto';
    return `${names || fallback}${uds.length ? ` · UD ${uds.join(', ')}` : ''}`;
  };

  const sessionCard = () => {
    const sessions = App.store.sessionsDetailed();
    const summaries = App.store.sessionCount();
    const oldOnes = Math.max(0, summaries - sessions.length);
    const hint = sessions.length === 1
      ? 'L’ultima sessione con il dettaglio completo: punteggio, durata e resoconto per argomento.'
      : sessions.length > 1
        ? `Le ultime ${sessions.length} sessioni con il dettaglio completo: punteggio, durata e resoconto per argomento.`
        : 'Qui trovi il resoconto delle sessioni concluse: punteggio, durata e dettaglio per argomento.';
    return `
      <section class="sessions-card" id="sessions-card" aria-labelledby="sessions-title">
        <div class="card-head sessions-head">
          <div>
            <h2 id="sessions-title">Sessioni recenti</h2>
            <p class="card-hint">${hint}</p>
          </div>
          <button type="button" class="btn btn-soft btn-sm" data-action="export-all-sessions" ${sessions.length ? '' : 'disabled'}>${U.icon('download')} Esporta tutte</button>
        </div>
        ${sessions.length ? `
          <div class="session-list">
            ${sessions.map((s) => {
              const pct = U.pct(s.corrette, s.tot);
              const when = Date.parse(s.fine);
              const title = (Array.isArray(s.ud) ? s.ud : []).map((u) => `${shortOf(u.materia)} UD ${u.ud}${u.titolo ? ': ' + u.titolo : ''}`).join(' · ');
              const filter = U.FILTRO_LABEL[s.filtro] || s.filtro || 'Tutte';
              const modo = U.MODO_LABEL[s.modalita] || s.modalita || 'Mista';
              return `<article class="session-row" data-session-id="${h(s.id)}">
                <div class="session-when">
                  <strong>${h(Number.isFinite(when) ? U.dateTime(when) : '')}</strong>
                  <span>${h(U.durationLabel(s.durataSec))}</span>
                </div>
                <div class="session-scope" ${title ? `title="${h(title)}"` : ''}>
                  <strong>${h(sessionScope(s))}</strong>
                  <span>${h(modo)} · ${h(filter)}${s.telecomando ? ' · 🎮 Telecomando' : ''}</span>
                </div>
                <div class="session-score">
                  <strong>${s.corrette}/${s.tot}</strong>
                  <span>${pct}%</span>
                </div>
                <button type="button" class="btn btn-quiet btn-sm session-export" data-action="export-session-report" data-session-id="${h(s.id)}">${U.icon('download')} Esporta</button>
              </article>`;
            }).join('')}
          </div>` : `
          <div class="empty-sessions">
            ${U.icon('layers')}
            <p>${oldOnes
              ? `${oldOnes} ${oldOnes === 1 ? 'sessione precedente non ha' : 'sessioni precedenti non hanno'} il dettaglio esportabile: il resoconto viene salvato dalle nuove sessioni.`
              : 'Concludi una sessione per ritrovare qui il suo resoconto, con punteggio, durata e dettaglio per argomento.'}</p>
          </div>`}
      </section>`;
  };

  V.progress = function () {
    const data = App.data;
    const overview = App.store.overview(data.questions);
    const global = App.store.overview(App.all.questions);
    const uds = data.syllabus.map((u) => {
      const qs = data.questionsForUD(u.ud);
      const agg = App.store.aggregate(qs);
      const topics = data.topics(u.ud).map((t) => {
        const a = App.store.aggregate(data.questionsForTopic(u.ud, t.nome));
        return { name: t.nome, n: a.n, pct: pctOf(a), attempts: a.tentativi, seen: a.viste };
      });
      return { u, agg, pct: pctOf(agg), topics };
    });
    const perMateria = materiaOrder().map((id) => {
      const bank = App.materie[id];
      const agg = App.store.aggregate(bank.questions);
      return {
        id,
        bank,
        n: bank.questions.length,
        viste: agg.viste,
        pct: pctOf(agg),
        origini: U.origineSummary(bank.questions)
      };
    });
    const reports = App.store.reports();
    const motivoLabel = { errata: 'Errore nella domanda', ambigua: 'Ambigua', refuso: 'Refuso', altro: 'Altro' };

    return `
    <section class="page progress-page">
      <header class="page-head progress-head">
        <div>
          <p class="eyebrow"><span class="eyebrow-dot"></span>Panoramica · ${h(data.short)}</p>
          <h1>I tuoi progressi</h1>
          <p class="lead">La memoria cresce quando recuperi: ecco dove sei, materia per materia e argomento per argomento.</p>
        </div>
        <button type="button" class="btn btn-soft" data-action="new-session-all">${U.icon('play')} Nuova sessione · ${h(data.short)}</button>
      </header>

      <section class="stats-strip" aria-label="Riepilogo ${h(data.short)}">
        ${statCard(`${overview.viste}<span class="stat-slash">/${data.questions.length}</span>`, 'domande affrontate', 'check-circle')}
        ${statCard(overview.tentativi ? overview.accuratezza + '%' : '—', 'risposte corrette', 'target', `${overview.corrette}/${overview.tentativi} tentativi`)}
        ${statCard(App.store.sessionCount(data.id), 'sessioni concluse', 'layers')}
        ${statCard(overview.streak, overview.streak === 1 ? 'giorno di fila' : 'giorni di fila', 'flame')}
      </section>

      <section class="global-card" aria-label="Riepilogo globale">
        <div class="card-head">
          <div>
            <h2>Tutte le materie</h2>
            <p class="card-hint">Riepilogo globale, indipendente dalla materia selezionata.</p>
          </div>
          <span class="global-total">${global.viste}/${App.all.questions.length} affrontate · ${global.tentativi ? global.accuratezza + '%' : '—'} · ${global.sessioni} ${global.sessioni === 1 ? 'sessione' : 'sessioni'}</span>
        </div>
        <div class="materia-rows">
          ${[1, 2].map((sem) => {
            const rows = perMateria.filter((m) => m.bank.semestre === sem);
            const n = rows.reduce((sum, m) => sum + m.n, 0);
            return `
            <p class="materia-semestre-head" data-semestre="${sem}">
              <span>${h(U.semestreLabel(sem))}</span>
              <span>${rows.length} ${rows.length === 1 ? 'materia' : 'materie'} · ${n} ${n === 1 ? 'domanda' : 'domande'}</span>
            </p>
            ${rows.map((m) => `
            <div class="materia-row ${m.id === data.id ? 'is-current' : ''} ${m.n ? '' : 'is-off'}" data-materia="${h(m.id)}">
              <span class="mrow-icon">${U.icon(m.bank.icon)}</span>
              <span class="mrow-name"><strong>${h(m.bank.short)}</strong><span>${m.n ? `${m.n} domande` : 'in preparazione'}</span>${m.origini ? `<span class="mrow-origins">${h(m.origini)}</span>` : ''}</span>
              <span class="mrow-count">${m.n ? `${m.viste}/${m.n} affrontate` : '—'}</span>
              <span class="mrow-bar"><span class="bar"><span class="tone-${m.pct == null ? 'empty' : U.masteryTone(m.pct)}" style="width:${m.pct == null ? 0 : m.pct}%"></span></span></span>
              <span class="mrow-pct">${pctLabel(m.pct)}</span>
              <button type="button" class="btn btn-quiet btn-sm" data-action="select-materia" data-materia="${h(m.id)}" ${m.n ? '' : 'disabled'}>
                ${m.id === data.id ? 'In corso' : 'Apri'}
              </button>
            </div>`).join('')}`;
          }).join('')}
        </div>
      </section>

      <section class="mastery-card">
        <div class="card-head mastery-head">
          <div><h2>Padronanza · ${h(data.short)}</h2><p class="card-hint">Apri un'unità per vedere i singoli argomenti.</p></div>
          <div class="mastery-legend"><span class="legend-dot low"></span> da rivedere <span class="legend-dot mid"></span> in crescita <span class="legend-dot high"></span> solido</div>
        </div>
        <div class="ud-progress-list">
          ${uds.length ? uds.map(({ u, agg, pct, topics }) => `
            <details class="progress-ud" ${agg.viste > 0 ? 'open' : ''}>
              <summary>
                <span class="pud-num" style="--ud-color:var(--u${u.ud})">${U.pad2(u.ud)}</span>
                <span class="pud-title">${h(u.titolo)}<span class="pud-sub">${agg.viste}/${agg.n} domande affrontate</span></span>
                <span class="pud-bar"><span class="bar"><span class="tone-${pct == null ? 'empty' : U.masteryTone(pct)}" style="width:${pct == null ? 0 : pct}%"></span></span></span>
                <span class="pud-pct">${pctLabel(pct)}</span>
                <span class="pud-chevron">${U.icon('chevron-right')}</span>
              </summary>
              <div class="pud-body">
                ${topics.length ? topics.map((t) => `
                  <div class="progress-topic">
                    <span class="pt-name">${h(t.name)}</span>
                    <span class="pt-count">${t.n} ${t.n === 1 ? 'domanda' : 'domande'}</span>
                    <span class="pt-bar"><span class="bar"><span class="tone-${t.pct == null ? 'empty' : U.masteryTone(t.pct)}" style="width:${t.pct == null ? 0 : t.pct}%"></span></span></span>
                    <span class="pt-pct">${pctLabel(t.pct)}</span>
                  </div>`).join('') : `<p class="empty-line">Nessuna domanda in banca per questa unità.</p>`}
              </div>
            </details>`).join('') : `<p class="empty-line">Banca di ${h(data.short)} in preparazione.</p>`}
        </div>
      </section>

      ${remoteCard()}

      ${errorCard()}

      ${sessionCard()}

      <section class="reports-card">
        <div class="card-head reports-head">
          <div>
            <h2>Domande segnalate</h2>
            <p class="card-hint">${reports.length ? `${reports.length} ${reports.length === 1 ? 'segnalazione' : 'segnalazioni'} da controllare` : 'Nessuna segnalazione: la banca sembra pulita.'}</p>
          </div>
          <button type="button" class="btn btn-soft btn-sm" data-action="export-reports" ${reports.length ? '' : 'disabled'}>${U.icon('download')} Esporta JSON</button>
        </div>
        ${reports.length ? `
          <div class="reports-list">
            ${reports.map((r) => {
              const q = App.all.byId.get(r.id);
              return `<article class="report-item">
                <div class="report-main">
                  <span class="report-badge">${h(motivoLabel[r.motivo] || r.motivo)}</span>
                  <p class="report-q">${q ? h(q.domanda) : `Domanda ${h(r.id)}`}</p>
                  <p class="report-meta">${q ? `${h(shortOf(q.materia))} · UD ${U.pad2(q.ud)} · ${h(q.argomento)} · ` : ''}${U.dateLong(r.ts)}${r.nota ? ` · “${h(r.nota)}”` : ''}</p>
                </div>
                <button type="button" class="icon-btn delete-report" data-action="delete-report" data-ts="${r.ts}" aria-label="Elimina segnalazione">${U.icon('trash')}</button>
              </article>`;
            }).join('')}
          </div>` : `
          <div class="empty-reports">
            ${U.icon('flag')}
            <p>Durante una sessione puoi segnalare una domanda: la troverai qui, pronta da esportare per la correzione.</p>
          </div>`}
      </section>

      <section class="reset-card">
        <div>
          <h2>Riparti da zero</h2>
          <p>Azzeri tentativi, padronanza, streak e cronologia delle sessioni di tutte le materie. Le domande segnalate restano.</p>
        </div>
        <button type="button" class="btn btn-danger" data-action="reset-progress">${U.icon('rotate-ccw')} Reimposta progressi</button>
      </section>
    </section>`;
  };

  /* ------------------------------------------------------------------ */
  /* Roadmap — panoramica                                                */
  /* ------------------------------------------------------------------ */
  const roadmapExamCard = (esame, sem) => {
    const units = App.roadmap.units(esame);
    const stats = units.length ? App.roadmap.stats(esame) : null;
    const isCurrent = sem.stato === 'in-corso';
    const isNext = sem.stato === 'prossimo';
    const bank = esame.materiaApp ? App.materie[esame.materiaApp] : null;
    const canTrain = (isCurrent || isNext) && bank && bank.questions.length > 0;
    const waiting = isNext && bank && !bank.questions.length;
    return `
      <li class="roadmap-exam" data-exam="${h(esame.id)}">
        <div class="roadmap-exam-main">
          <div class="roadmap-exam-title">
            <h4>${roadmapExamTitle(esame)}</h4>
            <span class="roadmap-cfu">${h(esame.cfu)} CFU</span>
            ${roadmapBadge(esame.tipo)}
          </div>
          ${examModules(esame)}
          ${esame.nota ? `<p class="roadmap-exam-note">${h(esame.nota)}</p>` : ''}
        </div>
        ${canTrain ? `
          <div class="roadmap-exam-side">
            <button type="button" class="btn btn-primary btn-sm" data-action="select-materia" data-materia="${h(esame.materiaApp)}" data-roadmap-cta="${h(esame.id)}">
              ${U.icon('play')} Allenati
            </button>
          </div>` : waiting ? `
          <div class="roadmap-exam-side">
            <span class="roadmap-train-note">Quiz in preparazione</span>
          </div>` : ''}
        ${isNext && stats ? `
          <div class="roadmap-exam-progress">
            <div class="roadmap-progress-line">
              <span data-roadmap-overview-count="${h(esame.id)}">${stats.done}/${stats.total} argomenti</span>
              <strong>${stats.pct}%</strong>
            </div>
            <div class="bar" role="img" aria-label="Avanzamento ${stats.pct}%">
              <span data-roadmap-overview-bar="${h(esame.id)}" style="width:${stats.pct}%"></span>
            </div>
            <a class="link-arrow" href="${roadmapExamLink(esame)}">Programma e libri ${U.icon('arrow-right')}</a>
          </div>` : ''}
      </li>`;
  };

  const roadmapSemester = (sem, anno) => {
    const pill = sem.stato === 'in-corso'
      ? '<span class="roadmap-pill is-now">Sei qui</span>'
      : sem.stato === 'prossimo'
        ? '<span class="roadmap-pill is-next">Prossimo</span>'
        : '';
    const cls = sem.stato === 'in-corso' ? 'is-current' : sem.stato === 'prossimo' ? 'is-next' : '';
    return `
      <section class="roadmap-sem ${cls}" data-semester="${h(anno.anno)}-${h(sem.semestre)}" aria-label="${h(semLabel(sem))}, ${h(anno.aa)}">
        <div class="roadmap-sem-head">
          <div>
            <h3>${h(semLabel(sem))}</h3>
            <p class="roadmap-period">${h(sem.periodo || '')}</p>
          </div>
          ${pill}
        </div>
        ${sem.nota ? `<p class="roadmap-sem-note">${h(sem.nota)}</p>` : ''}
        <ul class="roadmap-exam-list">
          ${(sem.esami || []).map((e) => roadmapExamCard(e, sem)).join('')}
        </ul>
      </section>`;
  };

  V.roadmap = function () {
    const rm = roadmapData();
    if (!rm) {
      return `<section class="page empty-page">
        <p class="eyebrow">Roadmap</p>
        <h1>Roadmap non disponibile.</h1>
        <p class="lead">Esegui <code>node tools/build-roadmap.mjs</code> e ricarica la pagina.</p>
      </section>`;
    }
    const years = App.roadmap.years();
    const semCount = years.reduce((n, a) => n + (a.semestri || []).length, 0);
    const examCount = App.roadmap.exams().length;
    const updated = reviewDate(rm.aggiornato);
    return `
      <section class="page roadmap-page">
        <header class="roadmap-head">
          <p class="eyebrow"><span class="eyebrow-dot"></span>Percorso di laurea · Bari</p>
          <h1>${h(rm.titolo)}</h1>
          <p class="lead roadmap-lead">${h(rm.sottotitolo || '')}</p>
          <div class="roadmap-meta">
            <span class="roadmap-meta-item">Coorte <strong>${h(rm.coorte || '—')}</strong></span>
            <span class="roadmap-meta-item">${updated ? `Aggiornata il <strong>${h(updated)}</strong>` : 'Data di aggiornamento non indicata'}</span>
            <span class="roadmap-meta-item">${years.length} anni · ${semCount} semestri · ${examCount} esami</span>
          </div>
        </header>

        <ol class="roadmap-timeline">
          ${years.map((anno) => `
            <li class="roadmap-year" data-year="${h(anno.anno)}">
              <details class="roadmap-year-details" ${Number(anno.anno) === 1 ? 'open' : ''}>
                <summary class="roadmap-year-summary">
                  <span class="roadmap-year-num" aria-hidden="true">${romanOf(anno.anno)}</span>
                  <span class="roadmap-year-copy">
                    <strong role="heading" aria-level="2">${romanOf(anno.anno)} anno</strong>
                    <span>a.a. ${h(anno.aa)}</span>
                  </span>
                  <span class="roadmap-year-cfu">${yearCfu(anno)} CFU</span>
                  <span class="roadmap-chevron" aria-hidden="true">${U.icon('chevron-down')}</span>
                </summary>
                <div class="roadmap-year-body">
                  ${(anno.semestri || []).map((sem) => roadmapSemester(sem, anno)).join('')}
                </div>
              </details>
            </li>`).join('')}
        </ol>

        <div class="roadmap-panels">
          <section class="roadmap-panel" aria-labelledby="roadmap-proped-title">
            <h2 id="roadmap-proped-title">Propedeuticità</h2>
            <ul class="roadmap-proped">
              ${(rm.propedeuticita || []).map((p) => `
                <li><strong>Per ${h(p.esame)}</strong> serve: ${(p.richiede || []).map((r) => h(r)).join(', ')}</li>`).join('')}
            </ul>
          </section>
          <section class="roadmap-panel" aria-labelledby="roadmap-rules-title">
            <h2 id="roadmap-rules-title">Regole utili</h2>
            <ul class="roadmap-rules">
              ${(rm.regole || []).map((r) => `<li>${h(r)}</li>`).join('')}
            </ul>
          </section>
          <section class="roadmap-panel roadmap-panel-wide" aria-labelledby="roadmap-sources-title">
            <h2 id="roadmap-sources-title">Note e fonti</h2>
            <ul class="roadmap-notes">
              ${(rm.note || []).map((n) => `<li>${h(n)}</li>`).join('')}
            </ul>
            <ul class="roadmap-sources">
              ${(rm.fonti || []).map((f) => `
                <li><a href="${h(f.url)}" target="_blank" rel="noopener">${h(f.label)} ${U.icon('arrow-right')}</a></li>`).join('')}
            </ul>
          </section>
        </div>
      </section>`;
  };

  /* ------------------------------------------------------------------ */
  /* Roadmap — dettaglio esame                                           */
  /* ------------------------------------------------------------------ */
  const roadmapUnit = (esame, unit) => {
    const stats = App.roadmap.unitStats(esame, unit);
    return `
      <details class="roadmap-unit" open data-unit-panel="${h(esame.id)}|${h(unit.n)}">
        <summary class="roadmap-unit-summary">
          <span class="roadmap-unit-title" role="heading" aria-level="2">Unità ${h(unit.n)} — ${h(unit.titolo)}</span>
          <span class="roadmap-unit-count" data-roadmap-unit-count="${h(unit.n)}">${stats.done}/${stats.total}</span>
          <span class="bar" role="img" aria-label="Avanzamento unità ${stats.pct}%">
            <span data-roadmap-unit-bar="${h(unit.n)}" style="width:${stats.pct}%"></span>
          </span>
          <span class="roadmap-chevron" aria-hidden="true">${U.icon('chevron-down')}</span>
        </summary>
        <div class="roadmap-unit-body">
          <div class="roadmap-unit-actions">
            <button type="button" class="btn btn-soft btn-sm" data-action="roadmap-unit" data-exam="${h(esame.id)}" data-unit="${h(unit.n)}" data-checked="true">${U.icon('check')} Segna tutta l'unità</button>
            <button type="button" class="btn btn-ghost btn-sm" data-action="roadmap-unit" data-exam="${h(esame.id)}" data-unit="${h(unit.n)}" data-checked="false">${U.icon('rotate-ccw')} Azzera unità</button>
          </div>
          ${(unit.argomenti || []).map((arg) => `
            <section class="roadmap-topic">
              <h3>${h(arg.nome)}</h3>
              <ul class="roadmap-checklist">
                ${(arg.sottoargomenti || []).map((sub) => {
                  const key = App.roadmap.keyFor(esame.id, unit.n, arg.nome, sub);
                  const checked = App.roadmap.isChecked(esame.id, unit.n, arg.nome, sub);
                  return `<li><label class="roadmap-check"><input type="checkbox" data-roadmap-check data-key="${h(key)}"${checked ? ' checked' : ''}><span>${h(sub)}</span></label></li>`;
                }).join('')}
              </ul>
            </section>`).join('')}
        </div>
      </details>`;
  };

  V.roadmapExam = function (id) {
    if (!App.roadmap) return V.notFound();
    const ctx = App.roadmap.contextOf(id);
    if (!ctx) return V.notFound();
    const { anno, semestre, esame } = ctx;
    const stats = App.roadmap.stats(esame);
    const groups = App.roadmap.bookGroups(esame);
    const libri = esame.libri && typeof esame.libri === 'object' ? esame.libri : {};
    const mods = App.roadmap.modules(esame);
    const propedeutici = Array.isArray(esame.propedeutici) ? esame.propedeutici : [];
    const propedeuticoPer = Array.isArray(esame.propedeuticoPer) ? esame.propedeuticoPer : [];
    const bank = esame.materiaApp ? App.materie[esame.materiaApp] : null;
    const trainBlock = bank ? (bank.questions.length
      ? `<button type="button" class="btn btn-primary" data-action="select-materia" data-materia="${h(esame.materiaApp)}">${U.icon('play')} Allenati su questo esame</button>`
      : `<span class="roadmap-train-note">Quiz in preparazione</span>`) : '';
    return `
      <section class="page roadmap-detail" data-roadmap-exam="${h(esame.id)}">
        <a class="link-arrow roadmap-back" href="#/roadmap">${U.icon('arrow-left')} Roadmap</a>
        <header class="roadmap-head roadmap-detail-head">
          <p class="eyebrow"><span class="eyebrow-dot"></span>${romanOf(anno.anno)} anno · ${h(semLabel(semestre))} · a.a. ${h(anno.aa)}</p>
          <h1>${h(esame.nome)}</h1>
          <div class="roadmap-detail-meta">
            <span class="chip chip-static">${h(esame.cfu)} CFU</span>
            <span class="chip chip-static">${esame.ssd ? `SSD ${h(esame.ssd)}` : 'SSD non indicato'}</span>
            ${roadmapBadge(esame.tipo)}
          </div>
        </header>

        <section class="roadmap-total roadmap-total-top" aria-labelledby="roadmap-progress-title">
          <div class="roadmap-progress-head">
            <div>
              <p class="eyebrow">Checklist</p>
              <h2 id="roadmap-progress-title">Avanzamento</h2>
            </div>
            <span data-roadmap-total-count>${stats.done}/${stats.total} argomenti</span>
          </div>
          <div class="roadmap-total-row">
            <strong data-roadmap-total-pct>${stats.pct}%</strong>
          </div>
          <div class="bar" role="img" aria-label="Avanzamento totale ${stats.pct}%">
            <span data-roadmap-total-bar style="width:${stats.pct}%"></span>
          </div>
          <div class="roadmap-actions roadmap-top-actions">
            <button type="button" class="btn btn-soft btn-sm" data-action="roadmap-expand-all">${U.icon('list')} Espandi tutto</button>
            <button type="button" class="btn btn-ghost btn-sm" data-action="roadmap-collapse-all">${U.icon('chevron-down')} Comprimi tutto</button>
            <button type="button" class="btn btn-primary btn-sm" data-action="roadmap-export" data-exam="${h(esame.id)}">${U.icon('download')} Esporta checklist (.md)</button>
          </div>
        </section>

        <div class="roadmap-detail-grid">
          <div class="roadmap-detail-col">
            <section class="roadmap-card" aria-labelledby="roadmap-exam-facts">
              <h2 id="roadmap-exam-facts">L'esame</h2>
              <dl class="roadmap-facts">
                <div><dt>CFU</dt><dd>${h(esame.cfu)}</dd></div>
                <div><dt>SSD</dt><dd>${esame.ssd ? h(esame.ssd) : 'Non indicato'}</dd></div>
                <div><dt>Moduli</dt><dd>${mods.length ? `${mods.length} · ${mods.reduce((n, m) => n + (Number(m.cfu) || 0), 0)} CFU` : 'Nessun modulo indicato'}</dd></div>
                <div class="roadmap-fact-wide"><dt>Modalità d'esame</dt><dd>${esame.verifica ? h(esame.verifica) : 'Non indicata'}</dd></div>
              </dl>
              ${examModules(esame)}
            </section>

            <section class="roadmap-card" aria-labelledby="roadmap-props">
              <h2 id="roadmap-props">Propedeuticità</h2>
              <div class="roadmap-prop-block">
                <h3>Per questo esame serve</h3>
                ${propedeutici.length ? `<ul>${propedeutici.map((p) => `<li>${h(p)}</li>`).join('')}</ul>` : '<p class="roadmap-muted">Nessuna propedeuticità indicata.</p>'}
              </div>
              <div class="roadmap-prop-block">
                <h3>Questo esame serve per</h3>
                ${propedeuticoPer.length ? `<ul>${propedeuticoPer.map((p) => `<li>${h(p)}</li>`).join('')}</ul>` : '<p class="roadmap-muted">Nessun esame successivo indicato.</p>'}
              </div>
            </section>

            ${esame.consiglio ? `
              <section class="roadmap-advice" aria-labelledby="roadmap-advice-title">
                <span class="roadmap-advice-icon" aria-hidden="true">${U.icon('sparkles')}</span>
                <div>
                  <h2 id="roadmap-advice-title">Il consiglio</h2>
                  <p>${h(esame.consiglio)}</p>
                </div>
              </section>` : ''}

            ${groups.length || libri.nota ? `
              <section class="roadmap-card" aria-labelledby="roadmap-books">
                <h2 id="roadmap-books">Libri</h2>
                ${groups.map((g) => `
                  <div class="roadmap-book-group">
                    <h3>${h(g.label)}</h3>
                    <ul>${g.items.map((b) => `<li>${h(b)}</li>`).join('')}</ul>
                  </div>`).join('')}
                ${libri.nota ? `<p class="roadmap-book-note"><strong>Nota.</strong> ${h(libri.nota)}</p>` : ''}
              </section>` : ''}
          </div>

          <div class="roadmap-detail-col">
            <section class="roadmap-syllabus" aria-labelledby="roadmap-syllabus-title">
              <div class="roadmap-syllabus-head">
                <div>
                  <p class="eyebrow">Programma</p>
                  <h2 id="roadmap-syllabus-title">Syllabus</h2>
                  <p class="roadmap-muted">${stats.total} voci da spuntare</p>
                </div>
              </div>
              <div class="roadmap-units">
                ${App.roadmap.units(esame).map((unit) => roadmapUnit(esame, unit)).join('')}
              </div>
            </section>
          </div>
        </div>

        ${trainBlock ? `
          <section class="roadmap-train" aria-label="Allenamento su questo esame">
            <div>
              <p class="eyebrow">Quiz dell'app</p>
              <h2>${bank && bank.questions.length ? `Ripassa ${h(bank.short)}` : `Banca di ${bank ? h(bank.short) : 'questa materia'} in preparazione`}</h2>
            </div>
            ${trainBlock}
          </section>` : ''}
      </section>`;
  };

  V.notFound = function () {
    return `<section class="page empty-page">
      <p class="eyebrow">Pagina non trovata</p>
      <h1>Qui non c'è niente da ripassare.</h1>
      <p class="lead">Torna alla home e scegli un'unità.</p>
      <a class="btn btn-primary" href="#/">${U.icon('home')} Torna alla home</a>
    </section>`;
  };

  V.sourceLabel = sourceLabel;
  V.sourceChip = sourceChip;
  V.sourceInfo = sourceInfo;
  V.pctLabel = pctLabel;
})();
