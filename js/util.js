/* Ripasso Biologia — utilità condivise (nessun modulo ES: file:// friendly) */
(function () {
  const App = (window.App = window.App || {});
  const U = (App.util = {});

  U.$ = (sel, root) => (root || document).querySelector(sel);
  U.$$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  U.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ESC[c]);

  // Normalizzazione per il confronto delle risposte aperte.
  // Pedici/apici Unicode e separatore decimale (virgola o punto) diventano equivalenti.
  const SUP = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-', '⁺': '+', '⁼': '=' };
  const SUB = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' };
  U.norm = (s) => String(s == null ? '' : s)
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺⁼]/g, (c) => SUP[c] || c)
    .replace(/[₀₁₂₃₄₅₆₇₈₉]/g, (c) => SUB[c] || c)
    .toLowerCase()
    .replace(/[’']/g, ' ')
    .replace(/(\d)[.,](\d)/g, '$1 $2')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  U.levenshtein = (a, b) => {
    a = String(a); b = String(b);
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    let prev = new Array(b.length + 1);
    let curr = new Array(b.length + 1);
    for (let j = 0; j <= b.length; j++) prev[j] = j;
    for (let i = 1; i <= a.length; i++) {
      curr[0] = i;
      for (let j = 1; j <= b.length; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
      }
      const tmp = prev; prev = curr; curr = tmp;
    }
    return prev[b.length];
  };

  U.shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  U.pct = (part, total) => (total > 0 ? Math.round((part / total) * 100) : 0);
  U.pad2 = (n) => String(n).padStart(2, '0');

  U.todayKey = (d) => {
    const x = d || new Date();
    return `${x.getFullYear()}-${U.pad2(x.getMonth() + 1)}-${U.pad2(x.getDate())}`;
  };

  U.dayKeyOffset = (offset) => {
    const x = new Date();
    x.setHours(12, 0, 0, 0);
    x.setDate(x.getDate() + offset);
    return U.todayKey(x);
  };

  const DATE_KEY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
  const dateParts = (key) => {
    const m = DATE_KEY_RE.exec(String(key || ''));
    if (!m) return null;
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    const probe = new Date(y, mo - 1, d, 12, 0, 0, 0);
    if (probe.getFullYear() !== y || probe.getMonth() !== mo - 1 || probe.getDate() !== d) return null;
    return { y, mo, d };
  };

  // Inizio/fine della giornata indicata, nel fuso locale del browser.
  U.dateStart = (key) => {
    const p = dateParts(key);
    return p ? new Date(p.y, p.mo - 1, p.d, 0, 0, 0, 0).getTime() : null;
  };
  U.dateEnd = (key) => {
    const p = dateParts(key);
    return p ? new Date(p.y, p.mo - 1, p.d, 23, 59, 59, 999).getTime() : null;
  };
  U.dateShort = (key) => {
    const start = U.dateStart(key);
    if (start == null) return '';
    try {
      return new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(start));
    } catch (e) { return key; }
  };

  // Converte i filtri del pannello errori in un intervallo concreto (date locali).
  U.periodRange = (periodo) => {
    const tipo = periodo && periodo.tipo;
    if (tipo === 'oggi') return { tipo: 'oggi', dal: U.todayKey(), al: U.todayKey() };
    if (tipo === 'ultimi7') return { tipo: 'ultimi7', dal: U.dayKeyOffset(-6), al: U.todayKey() };
    if (tipo === 'ultimi30') return { tipo: 'ultimi30', dal: U.dayKeyOffset(-29), al: U.todayKey() };
    if (tipo === 'custom') {
      return {
        tipo: 'custom',
        dal: U.dateStart(periodo.dal) != null ? periodo.dal : null,
        al: U.dateEnd(periodo.al) != null ? periodo.al : null
      };
    }
    return { tipo: 'sempre', dal: null, al: null };
  };

  U.dateLong = (ts) => {
    try {
      return new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(ts));
    } catch (e) { return ''; }
  };

  U.dateTime = (ts) => {
    try {
      return new Intl.DateTimeFormat('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(ts));
    } catch (e) { return ''; }
  };

  // Timestamp locale compatto per i nomi file: AAAA-MM-GG-HHMM.
  U.stampKey = (ts) => {
    const x = ts == null ? new Date() : new Date(ts);
    return `${U.todayKey(x)}-${U.pad2(x.getHours())}${U.pad2(x.getMinutes())}`;
  };

  // Durata leggibile usata sia a schermo sia nel resoconto esportato.
  U.durationLabel = (sec) => {
    const total = Math.max(0, Math.round(Number(sec) || 0));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    if (h) return `${h} h ${U.pad2(m)} min ${U.pad2(s)} s`;
    if (m) return `${m} min ${s} s`;
    return `${s} s`;
  };

  U.TIPO_LABEL = { vf: 'Vero o falso', multipla: 'Scelta multipla', completa: 'Completamento' };
  U.MODO_LABEL = { mista: 'Mista', vf: 'Solo vero/falso', multipla: 'Solo multipla', completa: 'Solo completamento' };
  U.FILTRO_LABEL = { tutte: 'Tutte', sbagliate: 'Solo sbagliate', maiViste: 'Mai viste', 'mai-viste': 'Mai viste', 'ripeti-errori': 'Ripeti errori', misto: 'Ripasso misto' };
  U.DIFF_LABEL = { tutte: 'Tutte', 1: 'Base', 2: 'Media', 3: 'Avanzata' };
  U.SEMESTRE_LABEL = { 1: 'Semestre filtro', 2: 'II semestre' };
  U.semestreLabel = (n) => U.SEMESTRE_LABEL[Number(n) === 2 ? 2 : 1];

  // Origine delle domande: le voci degli appunti non hanno il campo `origine`.
  U.ORIGINI = ['appunti', 'esame', 'simulazione', 'alphatest'];
  U.ORIGINE_LABEL = { appunti: 'Appunti', esame: 'Esami ufficiali', simulazione: 'Simulazioni', alphatest: 'Alpha Test' };
  U.ORIGINE_SHORT = { appunti: 'appunti', esame: 'esami', simulazione: 'simulazioni', alphatest: 'Alpha Test' };
  U.origineOf = (q) => (q && U.ORIGINI.includes(q.origine) ? q.origine : 'appunti');
  U.varianteOf = (q) => !!(q && q.variante === true);
  U.normalizeOrigini = (raw) => {
    if (!Array.isArray(raw)) return U.ORIGINI.slice();
    return U.ORIGINI.filter((id) => raw.includes(id));
  };
  // Riga compatta per la panoramica di materia: "34 appunti · 2 esami · 2 Alpha Test".
  // Con una sola origine il conteggio non aggiunge informazione (II semestre: solo libri).
  U.origineSummary = (questions) => {
    const counts = { appunti: 0, esame: 0, simulazione: 0, alphatest: 0 };
    for (const q of questions || []) counts[U.origineOf(q)] += 1;
    const presenti = U.ORIGINI.filter((id) => counts[id] > 0);
    if (presenti.length < 2) return '';
    return presenti.map((id) => `${counts[id]} ${U.ORIGINE_SHORT[id]}`).join(' · ');
  };

  // Vero se la domanda ha un'immagine utilizzabile (file relativo ad app/).
  U.hasImmagine = (q) => {
    const im = q && q.immagine;
    return !!(im && typeof im === 'object' && typeof im.file === 'string' && im.file.trim());
  };

  U.answerOf = (q) => {
    if (!q) return '';
    if (q.tipo === 'vf') return q.risposta ? 'Vero' : 'Falso';
    if (q.tipo === 'multipla') return Array.isArray(q.opzioni) ? q.opzioni[q.corretta] : '';
    return q.risposta || '';
  };

  U.masteryTone = (pct) => (pct >= 75 ? 'high' : pct >= 40 ? 'mid' : 'low');

  U.difficultyDots = (n) => {
    let out = '<span class="difficulty" aria-label="Difficoltà ' + n + ' su 3" title="Difficoltà ' + n + ' su 3">';
    for (let i = 1; i <= 3; i++) out += `<i class="${i <= n ? 'on' : ''}"></i>`;
    return out + '</span>';
  };

  const ICONS = {
    'arrow-right': '<path d="M5 12h14M13 6l6 6-6 6"/>',
    'arrow-left': '<path d="M19 12H5M11 18l-6-6 6-6"/>',
    'chevron-right': '<path d="M9 6l6 6-6 6"/>',
    'chevron-down': '<path d="M6 9l6 6 6-6"/>',
    map: '<path d="M9 4L4 6v14l5-2 6 2 5-2V4l-5 2-6-2z"/><path d="M9 4v14M15 6v14"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    x: '<path d="M18 6L6 18M6 6l12 12"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    flame: '<path d="M12 22c4 0 7-2.7 7-6.5 0-2.4-1.2-4.4-3.2-6.1-.4 1.2-1.1 2-2 2.4.2-2.9-1.2-5.6-4-7.3.2 3.5-4.8 5.7-4.8 11 0 3.8 3 6.5 7 6.5z"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20"/>',
    flag: '<path d="M5 22V3M5 4h11l-2 4 2 4H5"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M7 7l1 14h8l1-14"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 6.7"/><path d="M20 5v6h-6"/>',
    play: '<path d="M7 4.5l12 7.5-12 7.5z"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    sparkles: '<path d="M12 3l1.7 4.6L18 9l-4.3 1.4L12 15l-1.7-4.6L6 9l4.3-1.4z"/><path d="M18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8z"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    cell: '<path d="M12 21c5 0 9-4 9-9s-4-9-9-9-9 4-9 9 4 9 9 9z"/><circle cx="12" cy="12" r="3.5"/><path d="M8 5c1.5 1.5 2 3.5 2 5M16 19c-1.5-1.5-2-3.5-2-5M19 8c-2 .5-3.5 1.5-4.5 3M5 16c2-.5 3.5-1.5 4.5-3"/>',
    flask: '<path d="M9 3h6M10 3v6.2L4.8 18a2.2 2.2 0 0 0 1.9 3.2h10.6a2.2 2.2 0 0 0 1.9-3.2L14 9.2V3"/><path d="M7.4 15.2h9.2"/>',
    atom: '<circle cx="12" cy="12" r="1.9"/><ellipse cx="12" cy="12" rx="9.2" ry="4"/><ellipse cx="12" cy="12" rx="9.2" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9.2" ry="4" transform="rotate(120 12 12)"/>',
    dna: '<path d="M7 3c0 6 10 12 10 18M17 3c0 6-10 12-10 18"/><path d="M8 6h8M8 18h8M10 10h4M10 14h4"/>',
    molecule: '<circle cx="12" cy="12" r="3"/><circle cx="5" cy="5" r="2"/><circle cx="19" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><path d="M6.5 6.5l3 3M17.5 6.5l-3 3M6.5 17.5l3-3M17.5 17.5l-3-3"/>',
    microscope: '<path d="M9 4h5l1 8H8z"/><path d="M10 12l-3 5h9l-2-5"/><path d="M5 21h14"/><path d="M14 7l4 4"/><circle cx="18" cy="13" r="2"/>',
    mito: '<path d="M4 13c0-4 3-7 7-7 3 0 5 1.5 6 3.5 2 .5 3 2 3 4 0 3-2.5 5.5-6 5.5H9c-3 0-5-2-5-6z"/><path d="M7 14c1-2 2.5 1 3.5-1s2.5 1 3.5-1"/>',
    'rotate-ccw': '<path d="M4 13a8 8 0 1 0 2.3-6.7"/><path d="M4 5v6h6"/>',
    home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    alert: '<path d="M12 3L2.5 20h19z"/><path d="M12 9v5M12 17h.01"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    filter: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    'check-circle': '<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',
    'x-circle': '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
    keyboard: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
    exam: '<path d="M9 4h6v3H9z"/><path d="M8 5H6.5A1.5 1.5 0 0 0 5 6.5v13A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-13A1.5 1.5 0 0 0 17.5 5H16"/><path d="M9 13l2 2 4-4"/>',
    gamepad: '<path d="M7 7h10a5 5 0 0 1 4.9 6l-1 3.8a3 3 0 0 1-5.2 1.3L14 16h-4l-1.7 2.1a3 3 0 0 1-5.2-1.3L2.1 13A5 5 0 0 1 7 7z"/><path d="M7 11h4M9 9v4M15.5 10.5h.01M18 13h.01"/>',
    eye: '<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.8"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 16l-5-5L5 20"/>',
    loader: '<path d="M12 3a9 9 0 1 1-6.4 2.6"/>'
  };

  U.icon = (name, cls) => {
    const body = ICONS[name] || ICONS.info;
    return `<svg class="icon${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
  };
})();
