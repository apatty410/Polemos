// Polemos app: saving, question selection, menus, and the quiz interface.
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const rand = a => a[Math.floor(Math.random() * a.length)];
  const {NOUNS, VERBS, VOCAB, CASES, NUMBERS, NOUN_GROUPS, TENSES, VOICES, MOODS, SLOTS, VERB_GROUPS, Greek} = window;

  const RANKS = [
    [1, 'ψιλός', 'light-armed skirmisher'], [2, 'πελταστής', 'peltast'], [3, 'ὁπλίτης', 'hoplite'],
    [4, 'λοχαγός', 'company captain'], [5, 'ταξίαρχος', 'brigade commander'], [6, 'στρατηγός', 'general'],
    [8, 'πολέμαρχος', 'war leader'], [10, 'ἥρως', 'hero']
  ];
  const UNLOCKS = [[2, 'Spear throw (J or F)'], [3, '+1 shield'], [4, 'Double jump'], [5, '+1 shield'], [6, 'Spear recharges twice as fast'], [8, '+1 shield'], [10, '+1 shield']];
  const STAGES = [
    {name: 'Plataea', year: '431 BC', text: 'A Theban force slips into Plataea, an ally of Athens, by night. The war begins.'},
    {name: 'Attica', year: '431 BC', text: 'King Archidamus leads the Peloponnesian army into Attica. Pericles keeps the Athenians behind their walls.'},
    {name: 'Mytilene', year: '428–427 BC', text: 'Mytilene on Lesbos revolts from Athens. The assembly votes to destroy the city, then reverses itself the next day.'},
    {name: 'Pylos', year: '425 BC', text: 'Demosthenes fortifies a rocky headland in Messenia, deep in Spartan territory.'},
    {name: 'Sphacteria', year: '425 BC', text: 'Spartan hoplites cut off on the island of Sphacteria surrender. All Greece is stunned.'},
    {name: 'Delium', year: '424 BC', text: 'The Boeotians rout an Athenian army. Socrates is among the hoplites in the retreat.'},
    {name: 'Amphipolis', year: '422 BC', text: 'Brasidas and Cleon, the leading opponents of peace on each side, both fall in battle. A truce soon follows.'},
    {name: 'Mantinea', year: '418 BC', text: 'Sparta defeats Argos and its allies, Athens among them, in a great land battle.'},
    {name: 'Syracuse', year: '415–413 BC', text: 'The great Athenian expedition to Sicily ends in disaster.'},
    {name: 'Arginusae', year: '406 BC', text: 'Athens wins a major sea battle, then puts several of its victorious generals to death.'},
    {name: 'Aegospotami', year: '405 BC', text: 'Lysander captures the Athenian fleet at the Hellespont. Athens surrenders the next spring.'}
  ];
  const POS = {verb: 'verb', noun: 'noun', adj: 'adjective', adv: 'adverb', phrase: 'phrase', conj: 'conjunction', prep: 'preposition',
    pron: 'pronoun', part: 'particle', num: 'numeral', interj: 'interjection', ptc: 'participle'};
  const TOTALS = {n: NOUNS.reduce((a, n) => a + 10, 0), v: VERBS.reduce((a, v) => a + Object.values(v.forms).reduce((b, c) => b + c.split(',').length, 0), 0), w: VOCAB.length};

  // ---------- Save ----------
  const KEY = 'polemos-save-v1';
  let storageOK = true;
  function defaults() {
    const s = {v: 1, side: null, xp: 0, level: 1, obols: 0, best: 0, warOver: false, items: {}, stats: {answered: 0, correct: 0},
      settings: {poly: true, sound: true, music: true, musicVol: 40, domains: {nouns: true, verbs: true, vocab: true}, groups: {}, verbs: {}, tenses: {},
        voices: {act: true, mid: true, pass: true}, moods: {}, vMin: 1, vMax: 30, vDir: 'both'}};
    Object.keys(NOUN_GROUPS).forEach(k => s.settings.groups[k] = true);
    VERBS.forEach(v => s.settings.verbs[v.id] = true);
    Object.keys(TENSES).forEach(k => s.settings.tenses[k] = true);
    Object.keys(MOODS).forEach(k => s.settings.moods[k] = true);
    return s;
  }
  function merge(d, o) {
    if (!o || typeof o !== 'object') return d;
    for (const k in d) {
      if (!(k in o)) continue;
      if (k !== 'items' && d[k] && typeof d[k] === 'object' && !Array.isArray(d[k])) d[k] = merge(d[k], o[k]);
      else d[k] = o[k];
    }
    return d;
  }
  function load() {
    try {
      localStorage.setItem('polemos-test', '1'); localStorage.removeItem('polemos-test');
      const raw = localStorage.getItem(KEY);
      if (raw) return merge(defaults(), JSON.parse(raw));
    } catch (e) { storageOK = false; }
    return defaults();
  }
  let S = load();
  let saveTimer = null;
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); storageOK = true; } catch (e) { storageOK = false; } }
  function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(save, 150); }

  // ---------- Pools ----------
  let P;
  function voiceOK(v) {
    const vs = S.settings.voices;
    return v === 'mp' ? (vs.mid || vs.pass) : !!vs[v];
  }
  function buildPools() {
    const st = S.settings;
    P = {nouns: [], verbs: [], vocab: [], byId: {}, groups: [], vocabIdx: []};
    const groupMap = {};
    const add = (dom, it, gkey, gmeta) => {
      P[dom].push(it); P.byId[it.id] = it;
      if (gkey) { (groupMap[gkey] = groupMap[gkey] || Object.assign({items: []}, gmeta)).items.push(it); }
    };
    if (st.domains.nouns) NOUNS.forEach(n => {
      if (!st.groups[n.group]) return;
      n.forms.forEach((row, num) => row.split(',').forEach((cell, ci) =>
        add('nouns', {id: `n:${n.id}:${num * 5 + ci}`, dom: 'nouns', kind: 'n', noun: n, num, ci, cell}, `n|${n.id}|${num}`, {kind: 'n', noun: n, num})));
    });
    if (st.domains.verbs) VERBS.forEach(v => {
      if (!st.verbs[v.id]) return;
      for (const key in v.forms) {
        const [t, vo, m] = key.split('.');
        if (!st.tenses[t] || !st.moods[m] || !voiceOK(vo)) continue;
        v.forms[key].split(',').forEach((cell, idx) =>
          add('verbs', {id: `v:${v.id}:${key}:${idx}`, dom: 'verbs', kind: 'v', verb: v, key, idx, cell},
            m === 'inf' ? null : `v|${v.id}|${key}`, {kind: 'v', verb: v, key}));
      }
    });
    if (st.domains.vocab) VOCAB.forEach((w, i) => {
      if (w[4] >= st.vMin && w[4] <= st.vMax) { P.vocabIdx.push(i); add('vocab', {id: `w:${i}`, dom: 'vocab', kind: 'w', i}); }
    });
    P.groups = Object.values(groupMap);
  }

  // ---------- Progress, mastery, stats ----------
  const score = id => (S.items[id] ? S.items[id][0] : -1);
  function mastery() {
    const m = {n: 0, v: 0, w: 0};
    for (const id in S.items) if (S.items[id][0] >= 4) m[id[0]]++;
    return m;
  }
  function derived() {
    const m = mastery(), L = S.level;
    const fN = Math.min(1, Math.sqrt(m.n / 150)), fV = Math.min(1, Math.sqrt(m.v / 450)), fW = Math.min(1, Math.sqrt(m.w / 600));
    return {
      maxShields: 3 + Math.floor(fN * 3 + 1e-9) + [3, 5, 8, 10].filter(x => L >= x).length,
      speed: 1.8 + 0.9 * fV, jump: 5.4 + 0.9 * fV,
      spear: L >= 2, spearCooldown: (L >= 6 ? 28 : 56) * (1 - 0.35 * fW), doubleJump: L >= 4,
      xpMult: 1 + 0.5 * fW, fN, fV, fW, m
    };
  }
  const need = L => 50 + 30 * L;
  const rankFor = L => RANKS.filter(r => r[0] <= L).pop();

  function addXP(base) {
    const amt = Math.max(1, Math.round(base * derived().xpMult));
    S.xp += amt;
    while (S.xp >= need(S.level)) { S.xp -= need(S.level); S.level++; announceLevel(S.level); }
    if (game.p && game.state !== 'idle') game.setStats(derived());
    hud(); saveSoon();
    return amt;
  }
  function announceLevel(L) {
    const r = rankFor(L), un = UNLOCKS.filter(u => u[0] === L).map(u => u[1]);
    const rankChange = r[0] === L ? ` You are now a <span class="gk">${r[1]}</span>, ${r[2]}.` : '';
    toast(`Level ${L}.${rankChange}${un.length ? ' Unlocked: ' + un.join(', ') + '.' : ''}`);
    Sound.play('level');
  }

  let recent = [], retry = [], qCount = 0;
  function record(item, ok) {
    const it = S.items[item.id];
    if (!it) S.items[item.id] = [ok ? 3 : 0, 1, ok ? 1 : 0];
    else { it[0] = ok ? Math.min(5, it[0] + 1) : Math.max(0, it[0] - 2); it[1]++; if (ok) it[2]++; }
    S.stats.answered++; if (ok) S.stats.correct++;
    if (!ok) retry.push({id: item.id, due: qCount + 3});
    saveSoon();
  }

  function pickItem(domain) {
    qCount++;
    const fits = it => it && (!domain || domain === 'mixed' || it.dom === domain);
    const di = retry.findIndex(r => r.due <= qCount && fits(P.byId[r.id]));
    if (di >= 0) return P.byId[retry.splice(di, 1)[0].id];
    let doms = ['nouns', 'verbs', 'vocab'].filter(d => P[d].length);
    if (domain && domain !== 'mixed') doms = doms.filter(d => d === domain);
    if (!doms.length) return null;
    const pool = P[rand(doms)];
    let best = null, bw = -1;
    for (let i = 0; i < 24; i++) {
      const it = pool[Math.floor(Math.random() * pool.length)];
      if (recent.includes(it.id) && pool.length > 8) continue;
      const s = score(it.id);
      const w = (s < 0 ? 5 : ((6 - s) ** 2) / 2 + 0.5) * (0.5 + Math.random());
      if (w > bw) { bw = w; best = it; }
    }
    best = best || pool[Math.floor(Math.random() * pool.length)];
    recent.push(best.id); if (recent.length > 6) recent.shift();
    return best;
  }

  // ---------- Questions ----------
  const verbHead = v => `<span class="gk lemma">${v.lemma}</span><span class="gloss">${esc(v.gloss)}</span>`;
  const nounHead = n => `<span class="gk lemma">${n.art} ${n.lemma}</span><span class="gloss">${esc(n.gloss)}</span>`;
  function verbAsk(key, idx) {
    const [t, v, m] = key.split('.');
    let s = `${TENSES[t]} ${VOICES[v]} ${MOODS[m]}`;
    if (m !== 'inf') s += `, ${SLOTS[m][idx]}`;
    return cap(s);
  }
  function verbTableMini(v, key, hi) {
    const m = key.split('.')[2];
    return `<table class="mini">${v.forms[key].split(',').map((c, i) =>
      `<tr class="${i === hi ? 'hi' : ''}"><th>${SLOTS[m][i] || 'Form'}</th><td class="gk">${esc(Greek.display(c))}</td></tr>`).join('')}</table>`;
  }
  function nounTableMini(n, num, hi) {
    return `<table class="mini">${n.forms[num].split(',').map((c, i) =>
      `<tr class="${i === hi ? 'hi' : ''}"><th>${cap(CASES[i])}</th><td class="gk">${esc(Greek.display(c))}</td></tr>`).join('')}</table>`;
  }
  function vocabOptions(i, field) {
    const w = VOCAB[i];
    const range = P.vocabIdx.length >= 20 ? P.vocabIdx : VOCAB.map((_, k) => k);
    let cands = range.filter(k => k !== i && VOCAB[k][3] === w[3]);
    if (cands.length < 8) cands = range.filter(k => k !== i);
    const seen = new Set([w[field]]), out = [];
    for (let tries = 0; out.length < 3 && tries < 200; tries++) {
      const k = rand(cands);
      if (!seen.has(VOCAB[k][field])) { seen.add(VOCAB[k][field]); out.push(k); }
    }
    return out;
  }
  function makeQuestion(item) {
    if (item.kind === 'n') {
      const n = item.noun;
      return {type: 'typed', item, cell: item.cell, head: nounHead(n), ask: `${cap(CASES[item.ci])} ${NUMBERS[item.num]}`,
        table: () => nounTableMini(n, item.num, item.ci)};
    }
    if (item.kind === 'v') {
      const v = item.verb;
      return {type: 'typed', item, cell: item.cell, head: verbHead(v), ask: verbAsk(item.key, item.idx),
        table: () => verbTableMini(v, item.key, item.idx)};
    }
    const w = VOCAB[item.i];
    const dir = S.settings.vDir === 'both' ? rand(['g2e', 'e2g']) : S.settings.vDir;
    const field = dir === 'g2e' ? 2 : 0;
    const opts = [item.i, ...vocabOptions(item.i, field)].sort(() => Math.random() - 0.5);
    const tag = `<span class="pos">${POS[w[3]] || ''}, chapter ${w[4]}</span>`;
    return dir === 'g2e'
      ? {type: 'mc', item, head: `<span class="gk lemma">${esc(w[0])}</span>${w[1] ? `<span class="gk alt">${esc(w[1])}</span>` : ''}${tag}`,
        ask: 'What does it mean?', optClass: 'gloss', options: opts.map(k => ({html: esc(VOCAB[k][2]), ok: k === item.i})),
        answerHTML: `<span class="gk">${esc(w[0])}</span>: ${esc(w[2])}`}
      : {type: 'mc', item, head: `<span class="gloss big">${esc(w[2])}</span>${tag}`,
        ask: 'Which Greek word is it?', optClass: 'gk', options: opts.map(k => ({html: esc(VOCAB[k][0]), ok: k === item.i})),
        answerHTML: `<span class="gk">${esc(w[0])}</span>: ${esc(w[2])}`};
  }

  function makeTrial() {
    if (!P.groups.length) return null;
    let best = null, bw = -1;
    for (let i = 0; i < 12; i++) {
      const g = rand(P.groups);
      const avg = g.items.reduce((a, it) => a + Math.max(0, score(it.id)), 0) / g.items.length;
      const w = (6 - avg) * (0.5 + Math.random());
      if (w > bw) { bw = w; best = g; }
    }
    const g = best;
    if (g.kind === 'n') {
      return {head: nounHead(g.noun), ask: `${cap(NUMBERS[g.num])}, every case`,
        cells: g.items.map(it => ({label: cap(CASES[it.ci]), cell: it.cell, item: it}))};
    }
    const [t, v, m] = g.key.split('.');
    return {head: verbHead(g.verb), ask: cap(`${TENSES[t]} ${VOICES[v]} ${MOODS[m]}`),
      cells: g.items.map(it => ({label: SLOTS[m][it.idx], cell: it.cell, item: it}))};
  }

  // ---------- Sound ----------
  const SEQ = {
    jump: [[330, 0.09, 'square', 0.035, 660]], jump2: [[520, 0.08, 'square', 0.035, 940]],
    coin: [[988, 0.05, 'square', 0.03], [1319, 0.08, 'square', 0.03]],
    right: [[523, 0.07], [659, 0.07], [784, 0.12]], wrong: [[196, 0.2, 'sawtooth', 0.04, 130]],
    hurt: [[220, 0.15, 'sawtooth', 0.05, 90]], throw: [[620, 0.1, 'triangle', 0.06, 200]],
    heal: [[659, 0.08], [880, 0.12]], level: [[523, 0.08], [659, 0.08], [784, 0.08], [1047, 0.22]],
    fanfare: [[392, 0.1], [523, 0.1], [659, 0.1], [784, 0.28]]
  };
  const Sound = {
    ac: null,
    ctx() {
      try { this.ac = this.ac || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
      if (this.ac.state === 'suspended' && !document.hidden) this.ac.resume();
      return this.ac;
    },
    play(n) {
      if (!S.settings.sound || !SEQ[n]) return;
      try {
        const ac = this.ctx(); if (!ac) return;
        let t = ac.currentTime;
        for (const [f, d, type = 'square', vol = 0.045, slide] of SEQ[n]) {
          const o = ac.createOscillator(), g = ac.createGain();
          o.type = type; o.frequency.setValueAtTime(f, t);
          if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
          g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
          o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + 0.02);
          t += d * 0.9;
        }
      } catch (e) { /* audio unavailable */ }
    }
  };

  // ---------- Background music ----------
  // A slow, generative lyre over a soft drone, in a calm pentatonic mode on E.
  // No percussion and no sudden changes, so it stays out of the way while you think.
  const SCALE = [164.81, 196.00, 220.00, 246.94, 293.66, 329.63, 392.00, 440.00, 493.88]; // E3 G3 A3 B3 D4 E4 G4 A4 B4
  const Music = {
    on: false, n: null, timer: null, nextT: 0, idx: 5, count: 0, len: 8, rest: 0, beat: 60 / 60,
    level() { return 0.32 * (S.settings.musicVol / 100); },
    impulse(ac) {
      const len = Math.floor(ac.sampleRate * 3), buf = ac.createBuffer(2, len, ac.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
      return buf;
    },
    start() {
      if (this.on || !S.settings.music || S.settings.musicVol <= 0) return;
      const ac = Sound.ctx(); if (!ac || ac.state !== 'running') return;
      this.on = true;
      const master = ac.createGain(); master.gain.setValueAtTime(0, ac.currentTime);
      master.gain.linearRampToValueAtTime(this.level(), ac.currentTime + 4);
      master.connect(ac.destination);
      const verb = ac.createConvolver(); verb.buffer = this.impulse(ac);
      const wet = ac.createGain(); wet.gain.value = 0.45; verb.connect(wet).connect(master);
      const tone = ac.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 2400;
      tone.connect(master); tone.connect(verb);
      const droneBus = ac.createGain(); droneBus.gain.value = 0.11;
      const droneLP = ac.createBiquadFilter(); droneLP.type = 'lowpass'; droneLP.frequency.value = 500;
      droneBus.connect(droneLP).connect(master); droneLP.connect(verb);
      const lfo = ac.createOscillator(), lfoAmt = ac.createGain(); lfo.frequency.value = 0.05; lfoAmt.gain.value = 0.04;
      lfo.connect(lfoAmt).connect(droneBus.gain); lfo.start();
      const drones = [[82.41, 'triangle', 1], [123.47, 'sine', 0.7], [164.81, 'sine', 0.35]].map(([f, type, v]) => {
        const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.value = v;
        o.connect(g).connect(droneBus); o.start(); return o;
      });
      this.n = {master, tone, drones, lfo};
      this.nextT = ac.currentTime + 2; this.count = 0; this.rest = 0; this.idx = 5;
      this.timer = setInterval(() => this.schedule(), 250);
    },
    schedule() {
      const ac = Sound.ac; if (!this.n || !ac) return;
      if (this.nextT < ac.currentTime) this.nextT = ac.currentTime + 0.1;
      while (this.nextT < ac.currentTime + 1.2) this.step(this.nextT);
    },
    step(t) {
      if (this.rest > 0) { this.rest--; this.nextT += this.beat; return; }
      this.count++;
      if (this.count >= this.len) {
        // close the phrase on E, then breathe
        this.idx = Math.random() < 0.5 ? 5 : 0;
        this.pluck(SCALE[this.idx], t, 0.2);
        this.pluck(SCALE[this.idx] * 1.5, t + 0.03, 0.07);
        this.count = 0; this.len = 6 + Math.floor(Math.random() * 6); this.rest = 3 + Math.floor(Math.random() * 3);
        this.nextT += this.beat * 2; return;
      }
      const moves = [-2, -1, -1, -1, 1, 1, 1, 2, 0];
      this.idx = Math.max(0, Math.min(SCALE.length - 1, this.idx + moves[Math.floor(Math.random() * moves.length)]));
      this.pluck(SCALE[this.idx], t, 0.16 + Math.random() * 0.05);
      if (Math.random() < 0.2 && this.idx >= 2) this.pluck(SCALE[this.idx - 2], t + 0.04, 0.08);
      this.nextT += Math.random() < 0.25 ? this.beat / 2 : this.beat;
    },
    pluck(f, t, v) {
      const ac = Sound.ac, o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), g2 = ac.createGain();
      o.type = 'triangle'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 2; g2.gain.value = 0.25;
      o.connect(g); o2.connect(g2).connect(g); g.connect(this.n.tone);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
      o.start(t); o2.start(t); o.stop(t + 2.7); o2.stop(t + 2.7);
    },
    stop() {
      if (!this.on) return;
      this.on = false; clearInterval(this.timer);
      const ac = Sound.ac, n = this.n; this.n = null;
      n.master.gain.cancelScheduledValues(ac.currentTime);
      n.master.gain.setValueAtTime(n.master.gain.value, ac.currentTime);
      n.master.gain.linearRampToValueAtTime(0, ac.currentTime + 1);
      setTimeout(() => { n.drones.forEach(o => o.stop()); n.lfo.stop(); n.master.disconnect(); }, 1300);
    },
    setVolume() {
      if (S.settings.musicVol <= 0) return this.stop();
      if (!this.n) return this.start();
      this.n.master.gain.cancelScheduledValues(Sound.ac.currentTime);
      this.n.master.gain.setTargetAtTime(this.level(), Sound.ac.currentTime, 0.2);
    },
    toggle() { S.settings.music = !S.settings.music; save(); if (S.settings.music) { const ac = Sound.ctx(); if (ac) ac.resume().then(() => this.start()).catch(() => {}); } else this.stop(); }
  };
  // Browsers only allow sound after the first click or key press.
  const kick = () => { const ac = Sound.ctx(); if (ac && !Music.on) ac.resume().then(() => Music.start()).catch(() => {}); };
  document.addEventListener('pointerdown', kick); document.addEventListener('keydown', kick);

  // ---------- Shared UI pieces ----------
  let keyHandler = null;
  document.addEventListener('keydown', e => {
    const t = e.target, typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT');
    if (!typing && (e.key === 'm' || e.key === 'M') && !e.metaKey && !e.ctrlKey) {
      Music.toggle(); toast(S.settings.music ? 'Music on.' : 'Music off.'); return;
    }
    if (keyHandler) keyHandler(e);
  });

  const HELP = `<p>Type Latin letters and they become Greek. Put marks after the letter: <code>a)/</code> gives ἄ, <code>h=|</code> gives ῇ, <code>w(</code> gives ὡ. Final sigma is automatic. A Greek keyboard works too.</p>
    <table class="beta"><tr>${[['a','α'],['b','β'],['g','γ'],['d','δ'],['e','ε'],['z','ζ'],['h','η'],['q','θ'],['i','ι'],['k','κ'],['l','λ'],['m','μ']].map(p => `<td><code>${p[0]}</code> ${p[1]}</td>`).join('')}</tr>
    <tr>${[['n','ν'],['c','ξ'],['o','ο'],['p','π'],['r','ρ'],['s','σ'],['t','τ'],['u','υ'],['f','φ'],['x','χ'],['y','ψ'],['w','ω']].map(p => `<td><code>${p[0]}</code> ${p[1]}</td>`).join('')}</tr></table>
    <p><code>)</code> smooth breathing, <code>(</code> rough, <code>/</code> acute, <code>\\</code> grave, <code>=</code> circumflex, <code>|</code> iota subscript, <code>+</code> diaeresis. Pressing a mark again removes it.</p>`;
  const marksHTML = () => `<div class="marks" role="group" aria-label="Add a diacritic to the last letter">${Greek.MARK_BUTTONS.map(m =>
    `<button type="button" class="mark gk" data-k="${esc(m.k)}" title="${m.name}  (${esc(m.k)})" aria-label="${m.name}">${m.label}</button>`).join('')}</div>`;
  function wireMarks(root, getInput) {
    $$('.mark', root).forEach(b => {
      b.addEventListener('pointerdown', e => e.preventDefault());
      b.addEventListener('click', () => { const inp = getInput(); if (inp && !inp.disabled) Greek.markInput(inp, b.dataset.k); });
    });
    const h = $('.help-t', root);
    if (h) h.onclick = () => { const box = $('.help', root); box.hidden = !box.hidden; h.textContent = box.hidden ? 'Typing help' : 'Hide help'; };
  }

  function askQuestion(host, q, o) {
    const poly = S.settings.poly;
    host.innerHTML = `<div class="q">
      ${o.title ? `<p class="q-title">${o.title}</p>` : ''}
      <div class="q-head">${q.head}</div>
      <p class="q-ask">${q.ask}</p>
      ${q.type === 'typed' ? `
        <div class="answer-row"><input class="gk-input" type="text" aria-label="Your answer in Greek" placeholder="Type here">
        <button type="button" class="btn primary submit">${o.verb || 'Answer'}</button></div>
        ${marksHTML()}
        <p class="q-note">${poly ? 'Accents and breathings are graded.' : 'Only the letters are graded.'} <button type="button" class="linkbtn help-t">Typing help</button></p>
        <div class="help" hidden>${HELP}</div>`
      : `<div class="mc">${q.options.map((op, i) => `<button type="button" class="opt" data-i="${i}"><span class="key">${i + 1}</span><span class="${q.optClass}">${op.html}</span></button>`).join('')}</div>`}
      <div class="fb" aria-live="polite"></div></div>`;
    let done = false, continued = false;
    const fb = $('.fb', host);
    const cont = () => { if (!done || continued) return; continued = true; keyHandler = null; o.onContinue(); };
    const finish = (ok, user) => {
      done = true;
      const extra = o.onAnswer(ok, user) || '';
      let body;
      if (q.type === 'typed') {
        const shown = Greek.display(q.cell);
        if (ok) body = `<p class="verdict good">Correct.</p><p class="ans gk">${esc(shown)}</p>`;
        else {
          const close = poly && Greek.check(user, q.cell, false);
          body = `<p class="verdict bad">Not quite.</p>
            <p>You wrote <span class="gk">${esc(user || '(nothing)')}</span>. The form is <span class="gk strong">${esc(shown)}</span>.</p>
            ${close ? '<p class="hint">The letters are right. Check the accents, breathings, and iota subscripts.</p>' : ''}
            ${q.table ? q.table() : ''}`;
        }
      } else {
        body = ok ? `<p class="verdict good">Correct.</p><p>${q.answerHTML}</p>` : `<p class="verdict bad">Not quite.</p><p>${q.answerHTML}</p>`;
      }
      fb.innerHTML = body + extra + `<div class="btn-row"><button type="button" class="btn primary cont">Continue</button><span class="kbd-hint">or press Enter</span></div>`;
      $('.cont', fb).onclick = cont;
      setTimeout(() => { const c = $('.cont', fb); if (c) c.focus({preventScroll: true}); fb.scrollIntoView({block: 'nearest'}); }, 20);
    };
    if (q.type === 'typed') {
      const inp = $('.gk-input', host);
      Greek.attach(inp);
      wireMarks(host, () => inp);
      const submit = () => {
        if (done) return;
        if (!inp.value.trim()) { inp.focus(); return; }
        inp.disabled = true; $('.submit', host).disabled = true;
        finish(Greek.check(inp.value, q.cell, poly), inp.value);
      };
      $('.submit', host).onclick = submit;
      setTimeout(() => inp.focus({preventScroll: true}), 30);
      keyHandler = e => {
        if (e.key === 'Enter') { e.preventDefault(); done ? cont() : submit(); }
      };
    } else {
      const pick = i => {
        if (done) return;
        const btns = $$('.opt', host);
        btns.forEach((b, k) => { b.disabled = true; if (q.options[k].ok) b.classList.add('right'); });
        if (!q.options[i].ok) btns[i].classList.add('wrong');
        finish(q.options[i].ok, '');
      };
      $$('.opt', host).forEach(b => b.onclick = () => pick(+b.dataset.i));
      keyHandler = e => {
        if (!done && /^[1-4]$/.test(e.key)) { e.preventDefault(); pick(+e.key - 1); }
        else if (done && e.key === 'Enter') { e.preventDefault(); cont(); }
      };
    }
  }

  function askTrial(host, tr, o) {
    const poly = S.settings.poly;
    host.innerHTML = `<div class="q trial">
      ${o.title ? `<p class="q-title">${o.title}</p>` : ''}
      <div class="q-head">${tr.head}</div><p class="q-ask">${tr.ask}</p>
      <div class="trial-grid">${tr.cells.map((c, i) => `<label class="trow"><span class="tlab">${c.label}</span>
        <input class="gk-input t-in" data-i="${i}" type="text" aria-label="${esc(c.label)}"><span class="tres"></span></label>`).join('')}</div>
      ${marksHTML()}
      <p class="q-note">${poly ? 'Accents and breathings are graded.' : 'Only the letters are graded.'} Enter moves to the next line. <button type="button" class="linkbtn help-t">Typing help</button></p>
      <div class="help" hidden>${HELP}</div>
      <div class="btn-row"><button type="button" class="btn primary submit">${o.verb || 'Check'}</button></div>
      <div class="fb" aria-live="polite"></div></div>`;
    const ins = $$('.t-in', host);
    let last = ins[0], done = false, continued = false;
    ins.forEach(inp => { Greek.attach(inp); inp.addEventListener('focus', () => last = inp); });
    wireMarks(host, () => last);
    setTimeout(() => ins[0].focus({preventScroll: true}), 30);
    const fb = $('.fb', host);
    const cont = () => { if (!done || continued) return; continued = true; keyHandler = null; o.onContinue(); };
    const submit = () => {
      if (done) return; done = true;
      const results = tr.cells.map((c, i) => {
        const ok = Greek.check(ins[i].value, c.cell, poly);
        ins[i].disabled = true;
        const res = ins[i].parentElement.querySelector('.tres');
        res.innerHTML = ok ? '<span class="good">✓</span>' : `<span class="bad">✗</span> <span class="gk">${esc(Greek.display(c.cell))}</span>`;
        ins[i].parentElement.classList.add(ok ? 'is-good' : 'is-bad');
        return ok;
      });
      $('.submit', host).disabled = true;
      const extra = o.onAnswer(results) || '';
      fb.innerHTML = extra + `<div class="btn-row"><button type="button" class="btn primary cont">Continue</button><span class="kbd-hint">or press Enter</span></div>`;
      $('.cont', fb).onclick = cont;
      setTimeout(() => { $('.cont', fb).focus({preventScroll: true}); fb.scrollIntoView({block: 'nearest'}); }, 20);
    };
    $('.submit', host).onclick = submit;
    keyHandler = e => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      if (done) return cont();
      const i = ins.indexOf(document.activeElement);
      if (i >= 0 && i < ins.length - 1) ins[i + 1].focus(); else submit();
    };
  }

  function trialAnswer(tr, results) {
    let xp = 0;
    tr.cells.forEach((c, i) => { record(c.item, results[i]); if (results[i]) xp += S.settings.poly ? 7 : 5; });
    const n = results.filter(Boolean).length, frac = n / results.length;
    Sound.play(frac >= 0.8 ? 'right' : 'wrong');
    const gained = xp ? addXP(xp) : 0;
    return {frac, html: `<p class="verdict ${frac >= 0.8 ? 'good' : 'bad'}">${n} of ${results.length} correct.</p>${gained ? `<p class="xp">+${gained} XP</p>` : ''}`};
  }

  // ---------- Screens ----------
  const screen = $('#screen'), hudEl = $('#hud'), touchEl = $('#touch'), main = $('#main');
  function setPlaying(on) {
    hudEl.hidden = !on;
    touchEl.hidden = !(on && matchMedia('(pointer: coarse)').matches);
    $('[data-t="spear"]', touchEl).hidden = !derived().spear;
  }
  function showScreen(html, cls = 'menu') {
    keyHandler = null;
    screen.className = cls; screen.innerHTML = html; screen.hidden = false; screen.scrollTop = 0;
    setPlaying(false);
  }
  function openModal(fill) {
    keyHandler = null;
    screen.className = 'modal'; screen.innerHTML = '<div class="modal-box"></div>'; screen.hidden = false; screen.scrollTop = 0;
    touchEl.hidden = true;
    fill($('.modal-box', screen));
  }
  function closeModal() { screen.hidden = true; screen.innerHTML = ''; keyHandler = null; if (game.p && game.state !== 'idle') setPlaying(true); }
  function toast(html) {
    const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = html; t.setAttribute('role', 'status');
    main.appendChild(t); setTimeout(() => t.remove(), 4200);
  }
  function bindActs(map) { $$('[data-a]', screen).forEach(b => { const f = map[b.dataset.a]; if (f) b.onclick = () => f(b); }); }

  function vignette() {
    const c = document.createElement('canvas'); c.width = 84; c.height = 48;
    const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    x.fillStyle = '#C8702F'; x.fillRect(0, 0, 84, 48);
    x.fillStyle = '#1A1310'; x.fillRect(0, 38, 84, 10);
    x.fillStyle = '#C8702F'; x.fillRect(0, 40, 84, 1); for (let i = 1; i < 84; i += 4) x.fillRect(i, 43, 2, 2);
    x.drawImage(game.spr.athens.idle, 24, 14);
    x.save(); x.translate(60, 14); x.scale(-1, 1); x.drawImage(game.spr.sparta.idle, 0, 0); x.restore();
    return c.toDataURL();
  }

  function showMenu() {
    game.stop();
    const st = stageInfo(S.best);
    const r = rankFor(S.level);
    showScreen(`<div class="title-wrap">
      <figure class="metope"><img src="${vignette()}" alt="Two hoplites face each other, painted black on orange clay like a Greek vase."></figure>
      <div class="title-col">
        <h1 class="logo" lang="grc">ΠΟΛΕΜΟΣ</h1>
        <p class="sub">Greek declensions, verbs, and Athenaze vocabulary, fought out across the Peloponnesian War.</p>
        ${S.side ? `<p class="who"><span class="gk">${r[1]}</span> of ${S.side === 'athens' ? 'Athens' : 'Sparta'}, level ${S.level}</p>` : ''}
        <nav class="menu-list">
          <button class="btn primary" data-a="campaign">${S.side ? `Continue campaign: ${esc(st.name)}` : 'Begin the campaign'}</button>
          <button class="btn" data-a="training">Training grounds</button>
          <button class="btn" data-a="library">Library of forms</button>
          <button class="btn" data-a="hero">Character</button>
          <button class="btn" data-a="settings">Settings</button>
        </nav>
        ${storageOK ? '' : '<p class="warn">This browser is not saving progress. Use Export save in Settings to keep a copy.</p>'}
      </div></div>`, 'menu title');
    bindActs({campaign: () => S.side ? showStageIntro(S.best) : showSidePick(), training: () => showTraining('mixed'),
      library: () => showLibrary('verbs'), hero: showHero, settings: () => showSettings('menu')});
  }

  function showSidePick() {
    const img = side => {
      const c = document.createElement('canvas'); c.width = 16; c.height = 24;
      c.getContext('2d').drawImage(game.spr[side].idle, 0, 0); return c.toDataURL();
    };
    showScreen(`<div class="panel narrow">
      <h2>Choose your city</h2>
      <p>Your enemies will be the other side. You can change cities later from the character screen.</p>
      <div class="sides">
        <button class="side" data-a="athens"><img src="${img('athens')}" alt="" class="sprite"><span class="side-name">Athens</span>
          <span>Sea power, the Long Walls, and a white device on your shield.</span></button>
        <button class="side" data-a="sparta"><img src="${img('sparta')}" alt="" class="sprite"><span class="side-name">Sparta</span>
          <span>The finest infantry in Greece, and the red Λ of Lakedaimon on your shield.</span></button>
      </div>
      <button class="btn ghost" data-a="back">Back</button></div>`);
    bindActs({athens: () => { S.side = 'athens'; save(); showStageIntro(S.best); }, sparta: () => { S.side = 'sparta'; save(); showStageIntro(S.best); }, back: showMenu});
  }

  function stageInfo(si) {
    return si < STAGES.length ? STAGES[si]
      : {name: `Campaign ${si + 1}`, year: 'After 404 BC', text: 'The fighting goes on in other wars. Each campaign is longer, and the enemy is bolder.'};
  }

  function showStageIntro(si) {
    const st = stageInfo(si);
    showScreen(`<div class="panel narrow stage-card">
      <p class="year">${st.year}</p><h2>${esc(st.name)}</h2><p class="lede">${st.text}</p>
      <p class="meta">Campaign ${si + 1} of the war.${si >= 3 ? ' Enemy hoplites now charge when they see you.' : ''}</p>
      <div class="btn-row">
        ${si > 0 ? '<button class="btn" data-a="prev">Earlier campaign</button>' : ''}
        <button class="btn primary" data-a="march">March</button>
        ${si < S.best ? '<button class="btn" data-a="next">Later campaign</button>' : ''}
      </div>
      <p class="controls">Move with the arrow keys or A and D. Jump with Space, W, or Up. ${S.level >= 2 ? 'Throw your spear with J or F. ' : ''}Pause with Esc. M turns the music on or off. Enemy hoplites hold their ground: you can’t jump over them, so beat each one with a right answer. Altars hold full paradigms; get 80% right and a shield is restored. Reach the trophy to win the campaign.</p>
      <button class="btn ghost" data-a="back">Menu</button></div>`);
    bindActs({prev: () => showStageIntro(si - 1), next: () => showStageIntro(si + 1), back: showMenu, march: () => startStage(si)});
    keyHandler = e => { if (e.key === 'Enter') { e.preventDefault(); startStage(si); } };
  }

  function startStage(si) {
    keyHandler = null;
    screen.hidden = true; screen.innerHTML = '';
    setPlaying(true);
    game.start(si, derived(), S.side);
    hud();
    if (!P.nouns.length && !P.verbs.length && !P.vocab.length) toast('Nothing is turned on in Settings, so enemies will fall without a question.');
  }

  function showPause() {
    openModal(box => {
      box.innerHTML = `<div class="pause"><h2>Paused</h2><div class="menu-list">
        <button class="btn primary" data-a="resume">Resume</button>
        <button class="btn" data-a="settings">Settings</button>
        <button class="btn" data-a="quit">Quit to menu</button></div>
        <p class="meta">Experience and mastery are saved as you go. Quitting ends this campaign attempt.</p></div>`;
      bindActs({resume: resumeGame, settings: () => showSettings('pause'), quit: showMenu});
      keyHandler = e => { if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') { e.preventDefault(); resumeGame(); } };
      setTimeout(() => $('[data-a="resume"]', box).focus(), 20);
    });
    hudEl.hidden = false;
  }
  function resumeGame() { closeModal(); setPlaying(true); game.setStats(derived()); game.resume(); }

  // ---------- Game hooks ----------
  const hooks = {
    hud: () => hud(),
    sound: n => Sound.play(n),
    onPause: () => { game.pause(); showPause(); },
    onObol: () => { S.obols++; if (S.obols % 30 === 0) { game.heal(); toast('Thirty obols: a shield is restored.'); } hud(); saveSoon(); },
    onDuel: (kind, foe) => {
      const item = pickItem();
      if (!item) { game.resolveDuel(true); game.resume(); return; }
      const q = makeQuestion(item);
      const title = kind === 'spear' ? `Your spear pins a ${foe} hoplite.`
        : rand([`A ${foe} hoplite blocks your path.`, `A ${foe} hoplite lowers his spear.`, `A ${foe} hoplite charges.`]);
      let lastOk = false;
      openModal(box => askQuestion(box, q, {
        title, verb: 'Strike',
        onAnswer: ok => {
          lastOk = ok; record(item, ok); Sound.play(ok ? 'right' : 'wrong');
          if (ok) return `<p class="xp">+${addXP(q.type === 'typed' ? (S.settings.poly ? 14 : 10) : 6)} XP</p>`;
          return kind === 'melee' ? '<p class="cost">The blow lands. You lose a shield.</p>' : '<p class="cost">He shakes off the spear. Your distance kept you safe.</p>';
        },
        onContinue: () => { closeModal(); game.setStats(derived()); game.resolveDuel(lastOk); game.resume(); hud(); }
      }));
    },
    onTrial: () => {
      const tr = makeTrial();
      const god = S.side === 'sparta' ? 'Artemis Orthia' : 'Athena Polias';
      if (!tr) {
        const item = pickItem();
        if (!item) { game.resolveTrial(1); game.resume(); return; }
        const q = makeQuestion(item); let ok1 = false;
        openModal(box => askQuestion(box, q, {title: `An altar of ${god}. Answer rightly and a shield is restored.`, verb: 'Offer',
          onAnswer: ok => { ok1 = ok; record(item, ok); Sound.play(ok ? 'right' : 'wrong'); return ok ? `<p class="xp">+${addXP(12)} XP</p>` : ''; },
          onContinue: () => { closeModal(); game.resolveTrial(ok1 ? 1 : 0); game.setStats(derived()); game.resume(); }}));
        return;
      }
      let frac = 0;
      openModal(box => askTrial(box, tr, {title: `An altar of ${god}. Complete the paradigm; 80% restores a shield.`, verb: 'Offer',
        onAnswer: results => {
          const r = trialAnswer(tr, results); frac = r.frac;
          return r.html + (frac >= 0.8 ? '<p class="xp">The offering is accepted.</p>' : '<p class="cost">The offering falls short. Study the forms above.</p>');
        },
        onContinue: () => { closeModal(); game.resolveTrial(frac); game.setStats(derived()); game.resume(); }}));
    },
    onStageComplete: rs => {
      const si = game.si, st = stageInfo(si);
      S.best = Math.max(S.best, si + 1);
      const endWar = si === STAGES.length - 1 && !S.warOver;
      if (endWar) S.warOver = true;
      save();
      showScreen(`<div class="panel narrow stage-card">
        <p class="year">${st.year}</p><h2>Victory at ${esc(st.name)}</h2>
        <p class="lede">You set up a trophy, a <span class="gk">τρόπαιον</span>, where the enemy turned.</p>
        <p>Hoplites defeated: ${rs.defeated}. Obols gathered: ${rs.obols}.</p>
        ${endWar ? '<p>Athens surrendered in the spring of 404 BC, and the Long Walls came down. The war is over, but the campaigns go on as long as you want to train.</p>' : ''}
        <div class="btn-row"><button class="btn primary" data-a="next">Next campaign: ${esc(stageInfo(si + 1).name)}</button>
        <button class="btn" data-a="menu">Menu</button></div></div>`);
      bindActs({next: () => showStageIntro(si + 1), menu: showMenu});
      keyHandler = e => { if (e.key === 'Enter') { e.preventDefault(); showStageIntro(si + 1); } };
    },
    onDefeat: () => {
      const si = game.si;
      save();
      showScreen(`<div class="panel narrow stage-card">
        <p class="gk motto">ἢ τὰν ἢ ἐπὶ τᾶς</p>
        <p class="meta">“With it or on it”: the Spartan charge to come home with your shield, as Plutarch records it.</p>
        <h2>Your shields are gone</h2>
        <p>Your experience and mastery are kept. Only this campaign starts over.</p>
        <div class="btn-row"><button class="btn primary" data-a="retry">Try again</button><button class="btn" data-a="menu">Menu</button></div></div>`);
      bindActs({retry: () => startStage(si), menu: showMenu});
      keyHandler = e => { if (e.key === 'Enter') { e.preventDefault(); startStage(si); } };
    }
  };

  function hud() {
    const d = derived(), r = rankFor(S.level), p = game.p;
    const shields = p ? Array.from({length: d.maxShields}, (_, i) => `<span class="sh ${i < p.shields ? 'full' : ''}"></span>`).join('') : '';
    $('.h-shields', hudEl).innerHTML = shields;
    $('.h-shields', hudEl).setAttribute('aria-label', p ? `Shields: ${p.shields} of ${d.maxShields}` : 'Shields');
    $('.rank', hudEl).textContent = r[1];
    $('.lv', hudEl).textContent = `Lv ${S.level}`;
    $('.xpbar i', hudEl).style.width = `${Math.round(100 * S.xp / need(S.level))}%`;
    $('.obols', hudEl).textContent = `Obols ${S.obols}`;
    $('.foes', hudEl).textContent = p ? `Foes ${game.aliveCount()}` : '';
    $('.stage-name', hudEl).textContent = game.si != null ? stageInfo(game.si).name : '';
  }
  $('.pause', hudEl).onclick = () => { if (game.state === 'play') hooks.onPause(); };

  // ---------- Training ----------
  function showTraining(mode) {
    const modes = [['mixed', 'Mixed'], ['nouns', 'Declensions'], ['verbs', 'Verbs'], ['vocab', 'Vocabulary'], ['trial', 'Full paradigms']];
    showScreen(`<div class="panel training">
      <div class="ptop"><h2>Training grounds</h2><button class="btn ghost" data-a="back">Menu</button></div>
      <div class="tabs" role="tablist">${modes.map(m => `<button role="tab" class="tab ${m[0] === mode ? 'on' : ''}" aria-selected="${m[0] === mode}" data-m="${m[0]}">${m[1]}</button>`).join('')}</div>
      <p class="tstats" aria-live="polite"></p><div class="thost"></div></div>`);
    bindActs({back: showMenu});
    $$('.tab', screen).forEach(b => b.onclick = () => showTraining(b.dataset.m));
    const sess = {n: 0, ok: 0, streak: 0};
    const host = $('.thost', screen), stats = $('.tstats', screen);
    const upd = () => { stats.textContent = sess.n ? `${sess.ok} of ${sess.n} correct this session. Streak: ${sess.streak}.` : 'Every answer here counts toward your level and mastery.'; };
    const empty = () => {
      host.innerHTML = `<p class="empty">Nothing matches your settings for this mode. Turn some forms on in Settings.</p><button class="btn" data-a="settings">Open settings</button>`;
      bindActs({settings: () => showSettings('training')});
    };
    const next = () => {
      upd();
      if (mode === 'trial') {
        const tr = makeTrial(); if (!tr) return empty();
        askTrial(host, tr, {verb: 'Check', onAnswer: results => {
          const r = trialAnswer(tr, results);
          sess.n += results.length; sess.ok += results.filter(Boolean).length;
          sess.streak = r.frac === 1 ? sess.streak + 1 : 0; upd(); return r.html;
        }, onContinue: next});
        return;
      }
      const item = pickItem(mode); if (!item) return empty();
      const q = makeQuestion(item);
      askQuestion(host, q, {verb: 'Answer', onAnswer: ok => {
        record(item, ok); Sound.play(ok ? 'right' : 'wrong');
        sess.n++; if (ok) { sess.ok++; sess.streak++; } else sess.streak = 0; upd();
        return ok ? `<p class="xp">+${addXP(q.type === 'typed' ? (S.settings.poly ? 14 : 10) : 6)} XP</p>` : '';
      }, onContinue: next});
    };
    next();
  }

  // ---------- Library ----------
  function verbBlocks(v) {
    const tOrder = Object.keys(TENSES), vOrder = ['act', 'mid', 'mp', 'pass'], fin = ['ind', 'subj', 'opt', 'imp'];
    const impRow = {1: 0, 2: 1, 4: 2, 5: 3};
    let html = '';
    for (const t of tOrder) for (const vo of vOrder) {
      const k = m => `${t}.${vo}.${m}`;
      const moods = fin.filter(m => v.forms[k(m)]);
      const inf = v.forms[k('inf')], ptc = v.forms[k('ptc')];
      if (!moods.length && !inf && !ptc) continue;
      html += `<section class="pblock" id="${v.id}-${t}-${vo}"><h4>${cap(TENSES[t])} ${VOICES[vo]}</h4>`;
      if (moods.length) {
        html += `<div class="tscroll"><table class="para"><thead><tr><th></th>${moods.map(m => `<th>${cap(MOODS[m])}</th>`).join('')}</tr></thead><tbody>`;
        for (let r = 0; r < 6; r++) {
          html += `<tr><th>${SLOTS.ind[r]}</th>${moods.map(m => {
            const cells = v.forms[k(m)].split(',');
            const c = m === 'imp' ? (impRow[r] != null ? cells[impRow[r]] : '') : cells[r];
            return `<td class="gk">${c ? esc(Greek.display(c)) : ''}</td>`;
          }).join('')}</tr>`;
        }
        html += '</tbody></table></div>';
      }
      if (inf) html += `<p class="nonfinite"><span class="lab">Infinitive</span> <span class="gk">${esc(Greek.display(inf))}</span></p>`;
      if (ptc) { const c = ptc.split(','); html += `<p class="nonfinite"><span class="lab">Participle</span> <span class="gk">${esc(c[0])}, ${esc(c[1])}, ${esc(c[2])}</span> <span class="lab">genitive</span> <span class="gk">${esc(c[3])}</span></p>`; }
      html += '</section>';
    }
    return html;
  }
  function nounCard(n) {
    return `<section class="pblock"><h4><span class="gk">${n.art} ${n.lemma}</span> <span class="gloss">${esc(n.gloss)}</span></h4>
      <p class="note">${esc(n.note)}</p>
      <div class="tscroll"><table class="para"><thead><tr><th></th><th>Singular</th><th>Plural</th></tr></thead><tbody>
      ${CASES.map((c, i) => `<tr><th>${cap(c)}</th><td class="gk">${esc(Greek.display(n.forms[0].split(',')[i]))}</td><td class="gk">${esc(Greek.display(n.forms[1].split(',')[i]))}</td></tr>`).join('')}
      </tbody></table></div></section>`;
  }
  function showLibrary(tab, sel) {
    const tabs = [['verbs', 'Verbs'], ['nouns', 'Declensions'], ['vocab', 'Vocabulary']];
    let body = '';
    if (tab === 'verbs') {
      const v = VERBS.find(x => x.id === sel) || VERBS[0];
      body = `<div class="chips">${VERBS.map(x => `<button class="chip ${x.id === v.id ? 'on' : ''}" data-v="${x.id}"><span class="gk">${x.lemma}</span></button>`).join('')}</div>
        <div class="verb-intro"><h3><span class="gk">${v.lemma}</span> <span class="gloss">${esc(v.gloss)}</span></h3>
        <p class="note">${esc(VERB_GROUPS[v.group])}. ${esc(v.note)}</p>
        <p class="parts"><span class="lab">Principal parts</span> <span class="gk">${esc(v.parts)}</span></p></div>
        ${verbBlocks(v)}`;
    } else if (tab === 'nouns') {
      body = Object.entries(NOUN_GROUPS).map(([g, label]) => `<h3 class="grp">${esc(label)}</h3><div class="cards">${NOUNS.filter(n => n.group === g).map(nounCard).join('')}</div>`).join('');
    } else {
      body = `<div class="vfilter"><label>Chapter <select class="vch"><option value="0">All</option>${Array.from({length: 30}, (_, i) => `<option value="${i + 1}" ${sel == i + 1 ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></label>
        <label class="grow">Search <input class="vsearch" type="search" placeholder="Greek or English"></label></div>
        <div class="tscroll"><table class="vlist"><tbody></tbody></table></div>`;
    }
    showScreen(`<div class="panel library">
      <div class="ptop"><h2>Library of forms</h2><button class="btn ghost" data-a="back">Menu</button></div>
      <div class="tabs" role="tablist">${tabs.map(t => `<button role="tab" class="tab ${t[0] === tab ? 'on' : ''}" aria-selected="${t[0] === tab}" data-t="${t[0]}">${t[1]}</button>`).join('')}</div>
      <div class="lib-body">${body}</div></div>`);
    bindActs({back: showMenu});
    $$('.tab', screen).forEach(b => b.onclick = () => showLibrary(b.dataset.t));
    $$('.chip', screen).forEach(b => b.onclick = () => showLibrary('verbs', b.dataset.v));
    if (tab === 'vocab') {
      const tb = $('.vlist tbody', screen), ch = $('.vch', screen), q = $('.vsearch', screen);
      if (!sel) ch.value = '1';
      const draw = () => {
        const c = +ch.value, s = Greek.plain(q.value.trim());
        const rows = VOCAB.filter(w => (!c || w[4] === c) && (!s || Greek.plain(w[0]).includes(s) || Greek.plain(w[1]).includes(s) || w[2].toLowerCase().includes(s)));
        tb.innerHTML = rows.length ? rows.map(w => `<tr><td class="gk">${esc(w[0])}${w[1] ? `<br><span class="alt">${esc(w[1])}</span>` : ''}</td><td>${esc(w[2])}</td><td class="pos">${POS[w[3]] || ''}</td><td class="pos">ch. ${w[4]}</td></tr>`).join('')
          : '<tr><td>No words match.</td></tr>';
      };
      ch.onchange = draw; q.oninput = draw; draw();
    }
  }

  // ---------- Character ----------
  function showHero() {
    const d = derived(), r = rankFor(S.level), m = d.m;
    const pct = f => Math.round(f * 100);
    const acc = S.stats.answered ? Math.round(100 * S.stats.correct / S.stats.answered) : 0;
    const stat = (gk, eng, from, mastered, total, f, effect) => `<div class="stat">
      <div class="stat-top"><span class="gk stat-name">${gk}</span><span class="stat-eng">${eng}</span></div>
      <div class="bar" role="progressbar" aria-valuenow="${pct(f)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct(f)}%"></i></div>
      <p>${from}: ${mastered} of ${total} mastered. ${effect}</p></div>`;
    showScreen(`<div class="panel hero">
      <div class="ptop"><h2>Character</h2><button class="btn ghost" data-a="back">Menu</button></div>
      <p class="rankline"><span class="gk big">${r[1]}</span> ${r[2]}, level ${S.level}${S.side ? `, fighting for ${S.side === 'athens' ? 'Athens' : 'Sparta'}` : ''}.</p>
      <div class="bar xp" role="progressbar" aria-label="Experience to next level"><i style="width:${Math.round(100 * S.xp / need(S.level))}%"></i></div>
      <p class="meta">${S.xp} of ${need(S.level)} XP to level ${S.level + 1}. ${S.stats.answered} answers so far, ${acc}% correct.</p>
      <h3>What your learning gives you</h3>
      <p class="meta">A form counts as mastered once you have answered it correctly several times. Your three strengths grow with mastery, fastest at the start.</p>
      ${stat('Ῥώμη', 'strength', 'Noun forms', m.n, TOTALS.n, d.fN, `Shields: ${d.maxShields}.`)}
      ${stat('Τάχος', 'speed', 'Verb forms', m.v, TOTALS.v, d.fV, `Running and jumping: +${pct(d.fV * 0.5)}%.`)}
      ${stat('Μῆτις', 'cunning', 'Words', m.w, TOTALS.w, d.fW, `Experience bonus: +${pct(d.fW * 0.5)}%. Faster spear.`)}
      <h3>Rank rewards</h3>
      <ul class="unlocks">${UNLOCKS.map(u => `<li class="${S.level >= u[0] ? 'got' : ''}"><span class="lvl">Level ${u[0]}</span> ${u[1]}</li>`).join('')}</ul>
      ${S.side ? `<button class="btn" data-a="switch">Fight for ${S.side === 'athens' ? 'Sparta' : 'Athens'} instead</button>` : ''}
      </div>`);
    bindActs({back: showMenu, switch: () => { S.side = S.side === 'athens' ? 'sparta' : 'athens'; save(); showHero(); }});
  }

  // ---------- Settings ----------
  function showSettings(from) {
    const st = S.settings;
    const box = (path, label, checked, extra = '') => `<label class="check"><input type="checkbox" data-p="${path}" ${checked ? 'checked' : ''}><span>${label}</span>${extra}</label>`;
    showScreen(`<div class="panel settings">
      <div class="ptop"><h2>Settings</h2><button class="btn ghost" data-a="back">${from === 'pause' ? 'Back to the game' : from === 'training' ? 'Back to training' : 'Menu'}</button></div>
      <section><h3>Typing</h3>
        ${box('poly', 'Grade polytonic accents', st.poly)}
        <p class="meta">On: accents, breathings, and iota subscripts must be right. Off: only the letters are graded. Correct accents earn a little more experience.</p>
      </section>
      <section><h3>Sound</h3>
        ${box('music', 'Background music', st.music)}
        <label class="slider">Music volume <input type="range" min="0" max="100" step="5" value="${st.musicVol}" data-vol aria-label="Music volume"></label>
        <p class="meta">A quiet lyre over a low drone, slow and without percussion. Press M anywhere to turn it on or off.</p>
        ${box('sound', 'Sound effects', st.sound)}
      </section>
      <section><h3>What to practice</h3>
        <div class="checks">${box('domains.nouns', 'Declensions', st.domains.nouns)}${box('domains.verbs', 'Verbs', st.domains.verbs)}${box('domains.vocab', 'Vocabulary', st.domains.vocab)}</div>
        <p class="counts meta" aria-live="polite"></p>
      </section>
      <section><h3>Declensions</h3><div class="checks">${Object.entries(NOUN_GROUPS).map(([k, l]) => box('groups.' + k, esc(l), st.groups[k])).join('')}</div></section>
      <section><h3>Verbs</h3>
        <div class="checks">${VERBS.map(v => box('verbs.' + v.id, `<span class="gk">${v.lemma}</span> <span class="meta">${esc(VERB_GROUPS[v.group])}</span>`, st.verbs[v.id])).join('')}</div>
        <h4>Tenses</h4><div class="checks">${Object.entries(TENSES).map(([k, l]) => box('tenses.' + k, cap(l), st.tenses[k])).join('')}</div>
        <h4>Voices</h4><div class="checks">${['act', 'mid', 'pass'].map(k => box('voices.' + k, cap(VOICES[k]), st.voices[k])).join('')}</div>
        <p class="meta">Where middle and passive share forms (present, imperfect, perfect, pluperfect, future perfect), either box turns them on.</p>
        <h4>Moods and forms</h4><div class="checks">${Object.entries(MOODS).map(([k, l]) => box('moods.' + k, cap(l) + (k === 'inf' || k === 'ptc' ? 's' : ''), st.moods[k])).join('')}</div>
      </section>
      <section><h3>Vocabulary</h3>
        <div class="vrange"><label>From chapter <select data-n="vMin">${Array.from({length: 30}, (_, i) => `<option ${st.vMin === i + 1 ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></label>
        <label>to chapter <select data-n="vMax">${Array.from({length: 30}, (_, i) => `<option ${st.vMax === i + 1 ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></label>
        <label>Direction <select data-n="vDir"><option value="both" ${st.vDir === 'both' ? 'selected' : ''}>Both ways</option><option value="g2e" ${st.vDir === 'g2e' ? 'selected' : ''}>Greek to English</option><option value="e2g" ${st.vDir === 'e2g' ? 'selected' : ''}>English to Greek</option></select></label></div>
      </section>
      <section><h3>Saved progress</h3>
        <p class="meta">${storageOK ? 'Progress saves automatically in this browser.' : 'This browser is not saving progress right now.'} Export a save file to back it up or move it to another device.</p>
        <div class="btn-row"><button class="btn" data-a="export">Export save</button><button class="btn" data-a="import">Import save</button><button class="btn danger" data-a="reset">Reset all progress</button></div>
        <input type="file" class="importer" accept="application/json,.json" hidden>
        <p class="save-msg meta" aria-live="polite"></p>
      </section></div>`);
    const counts = () => {
      buildPools();
      $('.counts', screen).textContent = `In rotation: ${P.nouns.length} noun forms, ${P.verbs.length} verb forms, ${P.vocab.length} words.`;
    };
    counts();
    $$('input[type=checkbox][data-p]', screen).forEach(inp => inp.onchange = () => {
      const path = inp.dataset.p.split('.');
      let o = st; while (path.length > 1) o = o[path.shift()];
      o[path[0]] = inp.checked; save(); counts();
      if (inp.dataset.p === 'music') { if (inp.checked) Music.start(); else Music.stop(); }
    });
    $('[data-vol]', screen).oninput = e => { st.musicVol = +e.target.value; Music.setVolume(); saveSoon(); };
    $$('select[data-n]', screen).forEach(sel => sel.onchange = () => {
      const k = sel.dataset.n; st[k] = k === 'vDir' ? sel.value : +sel.value;
      if (st.vMin > st.vMax) { if (k === 'vMin') st.vMax = st.vMin; else st.vMin = st.vMax; showSettings(from); }
      save(); counts();
    });
    const msg = $('.save-msg', screen);
    let resetArmed = false;
    bindActs({
      back: () => { buildPools(); if (from === 'pause') showPause(); else if (from === 'training') showTraining('mixed'); else showMenu(); },
      export: () => {
        const blob = new Blob([JSON.stringify(S)], {type: 'application/json'});
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
        a.download = `polemos-save-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        msg.textContent = 'Save file downloaded.';
      },
      import: () => $('.importer', screen).click(),
      reset: b => {
        if (!resetArmed) { resetArmed = true; b.textContent = 'Click again to erase everything'; setTimeout(() => { resetArmed = false; b.textContent = 'Reset all progress'; }, 4000); return; }
        S = defaults(); save(); buildPools(); showSettings(from); $('.save-msg', screen).textContent = 'All progress erased.';
      }
    });
    $('.importer', screen).onchange = e => {
      const f = e.target.files[0]; if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        try {
          const o = JSON.parse(rd.result);
          if (!o || o.v !== 1 || typeof o.items !== 'object') throw new Error('bad');
          S = merge(defaults(), o); save(); buildPools(); showSettings(from);
          $('.save-msg', screen).textContent = `Save loaded: level ${S.level}, ${Object.keys(S.items).length} forms practiced.`;
        } catch (err) { msg.textContent = 'That file is not a Polemos save. Choose a file made with Export save.'; }
      };
      rd.readAsText(f);
    };
  }

  // ---------- Layout ----------
  const canvas = $('#game');
  function fit() {
    const r = main.getBoundingClientRect();
    let s = Math.min(r.width / 384, r.height / 208);
    if (s >= 2) s = Math.floor(s * 4) / 4;
    canvas.style.width = Math.floor(384 * s) + 'px';
    canvas.style.height = Math.floor(208 * s) + 'px';
  }
  $$('[data-t]', touchEl).forEach(b => {
    const a = b.dataset.t;
    const on = e => { e.preventDefault(); b.classList.add('down'); game.touch(a, true); };
    const off = e => { e.preventDefault(); b.classList.remove('down'); game.touch(a, false); };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off);
    b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off);
    b.addEventListener('contextmenu', e => e.preventDefault());
  });

  // ---------- Boot ----------
  buildPools();
  const game = new window.PolemosGame(canvas, hooks);
  fit();
  window.addEventListener('resize', fit);
  if (window.ResizeObserver) new ResizeObserver(fit).observe(main);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.state === 'play') hooks.onPause();
    if (Sound.ac) { if (document.hidden) Sound.ac.suspend(); else Sound.ac.resume(); }
    save();
  });
  showMenu();
})();
