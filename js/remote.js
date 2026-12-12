/* Ripasso Biologia — modalità telecomando: mappatura, input e persistenza.
   Riconosce tasti (incluse frecce, Invio, Spazio, PagSu/PagGiù e tasti media),
   rotella, tap in zona e swipe. La mappatura è per dispositivo (localStorage). */
(function () {
  const App = window.App;
  const R = (App.remote = {});

  const KEY = 'ripasso.telecomando.v1';
  const VERSION = 1;
  const DEBOUNCE = 250;
  const ACTIONS = [
    { id: 'next', label: 'Avanti', optional: false },
    { id: 'prev', label: 'Indietro', optional: false },
    { id: 'confirm', label: 'Conferma', optional: false },
    { id: 'true', label: 'Vero', optional: true },
    { id: 'false', label: 'Falso', optional: true }
  ];
  const ACTION_IDS = ACTIONS.map((a) => a.id);
  const ACTION_LABEL = {};
  for (const a of ACTIONS) ACTION_LABEL[a.id] = a.label;

  let enabled = false;
  let mapping = null;
  let learning = null;
  let last = null;
  let lastFire = { sig: '', ts: 0, handled: false };
  let opts = {};
  let touchState = null;
  let pointerState = null;

  const mod = (k, code) => ({ type: 'key', key: k, code: code == null ? k : code });
  const media = (k) => ({ type: 'key', key: k, code: '' });
  const swipe = (dir) => ({ type: 'swipe', dir });
  const wheel = (dir) => ({ type: 'wheel', dir });
  const tap = (zone) => ({ type: 'tap', zone });

  function defaults() {
    return {
      next: [mod('ArrowDown'), mod('ArrowRight'), mod('PageDown'), media('MediaTrackNext'), swipe('up'), swipe('left'), wheel('down')],
      prev: [mod('ArrowUp'), mod('ArrowLeft'), mod('PageUp'), media('MediaTrackPrevious'), swipe('down'), swipe('right'), wheel('up')],
      confirm: [mod('Enter'), mod(' ', 'Space'), media('MediaPlayPause'), tap('center')],
      true: [mod('v', 'KeyV')],
      false: [mod('f', 'KeyF')]
    };
  }
  mapping = defaults();

  function validBinding(b) {
    if (!b || typeof b !== 'object') return false;
    if (b.type === 'key') return typeof b.key === 'string' && b.key.length > 0 && b.key.length <= 50 && (b.code == null || typeof b.code === 'string');
    if (b.type === 'wheel' || b.type === 'swipe') return ['up', 'down', 'left', 'right'].includes(b.dir);
    if (b.type === 'tap') return typeof b.zone === 'string' && /^(center|(top|middle|bottom)-(left|center|right))$/.test(b.zone);
    return false;
  }

  function cleanBinding(b) {
    if (b.type === 'key') return { type: 'key', key: b.key, code: b.code || '' };
    if (b.type === 'tap') return { type: 'tap', zone: b.zone };
    return { type: b.type, dir: b.dir };
  }

  function sig(b) {
    if (b.type === 'key') return `key|${b.code || ''}|${b.key}`;
    if (b.type === 'tap') return `tap|${b.zone}`;
    return `${b.type}|${b.dir}`;
  }

  function same(a, b) {
    return sig(a) === sig(b);
  }

  function match(a, b) {
    if (!a || !b || a.type !== b.type) return false;
    if (a.type === 'key') {
      if (a.code && b.code) return a.code === b.code;
      return a.key === b.key;
    }
    if (a.type === 'tap') {
      if (a.zone === 'center' || b.zone === 'center') {
        const other = a.zone === 'center' ? b.zone : a.zone;
        return other.split('-')[1] === 'center';
      }
      return a.zone === b.zone;
    }
    return a.dir === b.dir;
  }

  function sanitizeMapping(raw) {
    if (!raw || typeof raw !== 'object') return defaults();
    const known = ACTION_IDS.some((id) => Array.isArray(raw[id]));
    if (!known) return defaults();
    const out = {};
    const used = new Set();
    for (const id of ACTION_IDS) {
      out[id] = [];
      const list = Array.isArray(raw[id]) ? raw[id] : [];
      for (const item of list) {
        if (!validBinding(item)) continue;
        const b = cleanBinding(item);
        if (used.has(sig(b))) continue;
        out[id].push(b);
        used.add(sig(b));
        if (out[id].length >= 10) break;
      }
    }
    if (['next', 'prev', 'confirm'].some((id) => !out[id].length)) return defaults();
    return out;
  }

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY));
      if (!raw || typeof raw !== 'object') return;
      enabled = !!raw.enabled;
      mapping = sanitizeMapping(raw.mapping);
    } catch (e) { /* noop */ }
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ v: VERSION, enabled, mapping })); } catch (e) { /* noop */ }
  }

  function findAction(b) {
    for (const id of ACTION_IDS) {
      if ((mapping[id] || []).some((x) => match(x, b))) return id;
    }
    return null;
  }

  function setBinding(id, b) {
    for (const action of ACTION_IDS) {
      mapping[action] = (mapping[action] || []).filter((x) => !same(x, b));
    }
    mapping[id] = [b];
    save();
  }

  const KEY_LABELS = {
    ArrowDown: '↓', ArrowUp: '↑', ArrowLeft: '←', ArrowRight: '→',
    PageDown: 'PagGiù', PageUp: 'PagSu', Enter: 'Invio', ' ': 'Spazio',
    MediaTrackNext: 'Media ▶▶', MediaTrackPrevious: 'Media ◀◀', MediaPlayPause: 'Play/Pausa',
    AudioVolumeUp: 'Volume +', AudioVolumeDown: 'Volume −'
  };
  const SWIPE_ARROW = { up: '↑', down: '↓', left: '←', right: '→' };
  const ZONE_LABELS = {
    center: 'Tap centro',
    'top-left': 'Tap alto-sx', 'top-center': 'Tap alto-centro', 'top-right': 'Tap alto-dx',
    'middle-left': 'Tap centro-sx', 'middle-center': 'Tap centro', 'middle-right': 'Tap centro-dx',
    'bottom-left': 'Tap basso-sx', 'bottom-center': 'Tap basso-centro', 'bottom-right': 'Tap basso-dx'
  };

  function keyLabel(b) {
    if (KEY_LABELS[b.key] != null) return KEY_LABELS[b.key];
    if (b.key.length === 1) return b.key.toUpperCase();
    return b.key;
  }

  function bindingLabel(b) {
    if (!b) return '—';
    if (b.type === 'key') return keyLabel(b);
    if (b.type === 'wheel') return `Rotella ${SWIPE_ARROW[b.dir]}`;
    if (b.type === 'swipe') return `Swipe ${SWIPE_ARROW[b.dir]}`;
    return ZONE_LABELS[b.zone] || `Tap ${b.zone}`;
  }

  function bindingDetail(b) {
    if (!b) return '—';
    if (b.type === 'key') {
      const code = b.code && b.code !== b.key ? ` · code "${b.code}"` : '';
      return `tasto "${b.key}"${code}`;
    }
    if (b.type === 'wheel') return `rotella ${b.dir}`;
    if (b.type === 'swipe') return `swipe ${b.dir}`;
    return `tap ${b.zone}`;
  }

  function inputRecord(kind, detail, b, note) {
    const action = b ? findAction(b) : null;
    last = { kind, detail, action, note: note || '' };
    updateProbe();
    return action;
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  }

  function updateProbe() {
    const input = document.getElementById('remote-last-input');
    if (!input) return;
    if (!last) {
      input.textContent = 'Nessun input ricevuto';
    } else {
      input.innerHTML = `<strong>${esc(last.kind)}</strong> · <code>${esc(last.detail)}</code>`;
    }
    const out = document.getElementById('remote-last-action');
    if (out) {
      if (!last) {
        out.textContent = 'Premi un tasto, muovi la rotella, fai tap o swipe.';
      } else {
        const action = last.action ? `Associato a: ${ACTION_LABEL[last.action]}` : 'Nessuna azione mappata';
        out.textContent = action + (last.note ? ` · ${last.note}` : '');
      }
    }
  }

  function isPanelOpen() {
    return !!document.querySelector('.modal.remote-modal');
  }

  function otherModalOpen() {
    return !!document.querySelector('.modal-backdrop') && !isPanelOpen();
  }

  function isInteractive(target) {
    return !!(target && target.closest && target.closest('button, a[href], input, textarea, select, label, summary, [contenteditable="true"]'));
  }

  function gestureAllowed(target) {
    if (!target || isInteractive(target)) return false;
    if (target.closest('.explanation-card, .topbar, .footer, .session-bar, .modal, .toast')) return false;
    return true;
  }

  function zoneOf(x, y) {
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    const hz = x < w / 3 ? 'left' : x > (2 * w) / 3 ? 'right' : 'center';
    const vz = y < h / 3 ? 'top' : y > (2 * h) / 3 ? 'bottom' : 'middle';
    return `${vz}-${hz}`;
  }

  function swipeOf(dx, dy) {
    if (Math.abs(dx) > Math.abs(dy)) return swipe(dx < 0 ? 'left' : 'right');
    return swipe(dy < 0 ? 'up' : 'down');
  }

  function announce(msg) {
    const el = document.getElementById('remote-status');
    if (el) el.textContent = msg;
  }

  function shouldDebounce(b) {
    const now = Date.now();
    const s = sig(b);
    if (lastFire.sig === s && now - lastFire.ts < DEBOUNCE) return true;
    lastFire = { sig: s, ts: now, handled: false };
    return false;
  }

  function fire(b, ev, fast) {
    if (!enabled || otherModalOpen() || (opts.canHandle && !opts.canHandle())) return false;
    const action = findAction(b);
    if (!action) return false;
    if (fast) {
      lastFire = { sig: sig(b), ts: Date.now(), handled: false };
    } else if (shouldDebounce(b)) {
      if (lastFire.handled && ev && ev.cancelable !== false) ev.preventDefault();
      return true;
    }
    const handled = !!(opts.dispatch && opts.dispatch(action));
    lastFire.handled = handled;
    if (handled && ev) {
      if (ev.cancelable !== false) ev.preventDefault();
      if (ev.stopPropagation) ev.stopPropagation();
    }
    return handled;
  }

  /* ---------------- Apprendimento ---------------- */
  function notify() {
    if (opts.onChange) opts.onChange();
  }

  function captureLearned(b) {
    if (!learning || learning.captured) return false;
    const id = learning.order[learning.idx];
    if (!id) return false;
    if (shouldDebounce(b)) return true;
    setBinding(id, b);
    learning.captured = b;
    last = { kind: kindOf(b), detail: bindingDetail(b), action: id, note: 'assegnato' };
    updateProbe();
    notify();
    return true;
  }

  function kindOf(b) {
    if (b.type === 'key') return 'Tasto';
    if (b.type === 'wheel') return 'Rotella';
    if (b.type === 'swipe') return 'Swipe';
    return 'Tap';
  }

  function advanceLearning(skip) {
    if (!learning) return;
    learning.idx += 1;
    learning.captured = null;
    if (learning.idx >= learning.order.length) {
      learning = null;
      if (opts.toast) opts.toast(skip ? 'Apprendimento concluso.' : 'Mappatura del telecomando salvata.');
    }
    notify();
  }

  R.learningState = () => {
    if (!learning) return null;
    const id = learning.order[learning.idx];
    return {
      id,
      label: ACTION_LABEL[id],
      index: learning.idx + 1,
      total: learning.order.length,
      captured: learning.captured,
      capturedLabel: learning.captured ? bindingLabel(learning.captured) : '',
      capturedDetail: learning.captured ? bindingDetail(learning.captured) : ''
    };
  };
  R.startLearning = (id) => {
    const order = ACTION_IDS.slice();
    let idx = order.indexOf(id);
    if (idx < 0) idx = 0;
    learning = { order, idx, captured: null };
    lastFire = { sig: '', ts: 0, handled: false };
    notify();
  };
  R.learnNext = () => advanceLearning(false);
  R.learnSkip = () => advanceLearning(true);
  R.learnRetry = () => {
    if (!learning) return;
    learning.captured = null;
    notify();
  };
  R.cancelLearning = (silent) => {
    if (!learning) return;
    learning = null;
    if (!silent) notify();
  };

  /* ---------------- Input ---------------- */
  function isModifierKey(key) {
    return ['Shift', 'Control', 'Alt', 'Meta', 'AltGraph', 'CapsLock', 'NumLock', 'ScrollLock'].includes(key);
  }

  function onKeyDown(e) {
    if (e.defaultPrevented) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (isModifierKey(e.key)) return;
    const panel = isPanelOpen();
    if (otherModalOpen()) return;

    if (learning) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        R.cancelLearning();
        return;
      }
      if (e.key === 'Tab') return;
      if (learning.captured) {
        if ((e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('.remote-wizard button')) return;
        e.preventDefault();
        return;
      }
      const b = { type: 'key', key: e.key, code: e.code || '' };
      e.preventDefault();
      e.stopPropagation();
      captureLearned(b);
      return;
    }

    if (panel) {
      if (e.key === 'Escape' || e.key === 'Tab') return;
      const nativeActivate = (e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('button, a[href], input, select, textarea');
      const b = { type: 'key', key: e.key, code: e.code || '' };
      const action = inputRecord('Tasto', bindingDetail(b), b);
      if (action && !nativeActivate) e.preventDefault();
      return;
    }

    if (!enabled) return;
    if (e.repeat) return;
    const b = { type: 'key', key: e.key, code: e.code || '' };
    if (findAction(b)) {
      fire(b, e, true);
    }
  }

  function onWheel(e) {
    if (e.ctrlKey || otherModalOpen()) return;
    const vertical = Math.abs(e.deltaY) >= Math.abs(e.deltaX);
    const b = wheel(vertical ? (e.deltaY < 0 ? 'up' : 'down') : (e.deltaX < 0 ? 'left' : 'right'));
    if (learning) {
      if (learning.captured) return;
      e.preventDefault();
      captureLearned(b);
      return;
    }
    if (isPanelOpen()) {
      inputRecord('Rotella', bindingDetail(b), b);
      if (e.target.closest && e.target.closest('#remote-probe')) e.preventDefault();
      return;
    }
    if (!enabled) return;
    if (findAction(b)) fire(b, e);
  }

  function beginTouch(target, x, y, probe) {
    if (probe) {
      touchState = { x, y, t: Date.now(), probe: true };
      return;
    }
    if (isPanelOpen()) {
      if (learning && !isInteractive(target)) {
        touchState = { x, y, t: Date.now(), learn: true };
      }
      return;
    }
    if (!enabled || (opts.canHandle && !opts.canHandle()) || !gestureAllowed(target)) return;
    touchState = { x, y, t: Date.now() };
  }

  function onTouchStart(e) {
    if (e.touches.length !== 1 || otherModalOpen()) {
      touchState = null;
      return;
    }
    const t = e.touches[0];
    const probe = !!(e.target.closest && e.target.closest('#remote-probe'));
    if (isPanelOpen() && !probe && isInteractive(e.target)) return;
    beginTouch(e.target, t.clientX, t.clientY, probe);
    if (touchState && probe && e.cancelable) e.preventDefault();
  }

  function onTouchMove(e) {
    if (!touchState || e.touches.length !== 1) return;
    const t = e.touches[0];
    if (Math.hypot(t.clientX - touchState.x, t.clientY - touchState.y) > 12) {
      if (e.cancelable) e.preventDefault();
    }
  }

  function onTouchEnd(e) {
    if (!touchState) return;
    const st = touchState;
    touchState = null;
    const t = e.changedTouches && e.changedTouches[0];
    if (!t) return;
    finishGesture(st, t.clientX, t.clientY, Date.now() - st.t, e);
  }

  function beginPointer(e) {
    if (!e.isPrimary || e.button !== 0 || e.pointerType === 'touch') return;
    if (otherModalOpen()) return;
    const probe = !!(e.target.closest && e.target.closest('#remote-probe'));
    if (isPanelOpen() && !probe && isInteractive(e.target)) return;
    if (probe) {
      pointerState = { x: e.clientX, y: e.clientY, t: Date.now(), probe: true };
      return;
    }
    if (isPanelOpen()) {
      if (learning && !isInteractive(e.target)) pointerState = { x: e.clientX, y: e.clientY, t: Date.now(), learn: true };
      return;
    }
    if (!enabled || (opts.canHandle && !opts.canHandle()) || !gestureAllowed(e.target)) return;
    pointerState = { x: e.clientX, y: e.clientY, t: Date.now() };
    if (e.cancelable) e.preventDefault();
  }

  function onPointerUp(e) {
    if (e.pointerType === 'touch') return;
    const st = pointerState;
    pointerState = null;
    if (!st) return;
    finishGesture(st, e.clientX, e.clientY, Date.now() - st.t, e);
  }

  function finishGesture(st, x, y, elapsed, ev) {
    const dx = x - st.x;
    const dy = y - st.y;
    const dist = Math.hypot(dx, dy);
    if (dist >= 40 && elapsed <= 1200) {
      const b = swipeOf(dx, dy);
      if (st.probe) { inputRecord('Swipe', bindingDetail(b), b); return; }
      if (st.learn) { captureLearned(b); return; }
      fire(b, ev);
      return;
    }
    if (dist < 14 && elapsed <= 700) {
      const b = tap(zoneOf(x, y));
      if (st.probe) { inputRecord('Tap', bindingDetail(b), b); return; }
      if (st.learn) { captureLearned(b); return; }
      fire(b, ev);
    }
  }

  function resetGesture() {
    touchState = null;
    pointerState = null;
  }

  /* ---------------- API ---------------- */
  R.enabled = () => enabled;
  R.setEnabled = (value) => {
    enabled = !!value;
    save();
    syncChrome();
    notify();
  };
  R.reset = () => {
    mapping = defaults();
    learning = null;
    save();
    notify();
  };
  R.bindings = (id) => (mapping[id] || []).slice();
  R.bindingLabel = bindingLabel;
  R.bindingDetail = bindingDetail;
  R.actionLabel = (id) => ACTION_LABEL[id] || id;
  R.actions = () => ACTIONS.map((a) => ({ id: a.id, label: a.label, optional: !!a.optional, bindings: R.bindings(a.id) }));
  R.mappingSummary = () => ACTIONS.slice(0, 3).map((a) => {
    const first = R.bindings(a.id)[0];
    return `${a.label} ${first ? bindingLabel(first) : '—'}`;
  }).join(' · ');
  R.legendData = () => ACTIONS.filter((a) => R.bindings(a.id).length).map((a) => {
    const list = R.bindings(a.id);
    return { id: a.id, label: a.label, main: bindingLabel(list[0]), extra: list.length - 1 };
  });
  R.lastInput = () => last;
  R.refreshProbe = updateProbe;
  R.onPanelClosed = () => { if (learning) { learning = null; } };

  function syncChrome() {
    document.documentElement.classList.toggle('remote-mode', enabled);
    if (document.body) document.body.classList.toggle('remote-on', enabled);
    const chip = document.getElementById('remote-chip');
    if (chip) {
      chip.hidden = !enabled;
      chip.setAttribute('aria-pressed', String(enabled));
    }
    const open = document.getElementById('remote-open');
    if (open) {
      open.classList.toggle('is-on', enabled);
      open.setAttribute('aria-pressed', String(enabled));
      open.title = enabled ? 'Telecomando attivo' : 'Telecomando';
    }
  }
  R.announce = announce;

  R.init = (callbacks) => {
    opts = callbacks || {};
    load();
    syncChrome();
    document.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('wheel', onWheel, { passive: false });
    document.addEventListener('touchstart', onTouchStart, { passive: false });
    document.addEventListener('touchmove', onTouchMove, { passive: false });
    document.addEventListener('touchend', onTouchEnd);
    document.addEventListener('touchcancel', resetGesture);
    document.addEventListener('pointerdown', beginPointer);
    document.addEventListener('pointerup', onPointerUp);
    document.addEventListener('pointercancel', resetGesture);
  };
})();
