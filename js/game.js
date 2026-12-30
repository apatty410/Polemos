// Polemos platformer engine. Everything is drawn like a black-figure vase:
// black silhouettes on clay, incised details in clay, added white and red.
(function () {
  'use strict';
  const W = 384, H = 208, T = 16, ROWS = 13, G = 0.3, REACH = 110;
  const COL = {clay:'#C8702F', clayLt:'#D98A4A', clayDk:'#A75A25', glaze:'#1A1310', white:'#EFE3C8', red:'#A8321F'};
  const SIDE = {
    athens: {crest: COL.white, emblem: COL.white, name: 'Athenian'},
    sparta: {crest: COL.red, emblem: COL.red, name: 'Spartan'}
  };

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------- Pixel sprites (16 wide, facing right) ----------
  const BODY = [
    '....CCCCCC......',
    '..CCCCCCCCCC....',
    '.CC...kkkk.CC...',
    '.C...kkkkkkk....',
    '.....kkkkkkkk...',
    '..k..kkkkcckk...',
    '.kkk.kkkkkkk....',
    '..k...kkkkkk....',
    '..k..kkkkRRRR...',
    '..k.kkkkRSSSSR..',
    '..kkkkkRSSSSSSR.',
    '..k.kkkRSSEESSR.',
    '..k.kkkRSEEEESR.',
    '..k.kkkRSSEESSR.',
    '..k.kkkRSSSSSSR.',
    '..k.kkkkRSSSSR..',
    '..k..kkkkRRRR...',
    '..k..kkkkk......'
  ];
  const EMBLEM_SPARTA = {
    10: '..kkkkkRSSEESSR.',
    11: '..k.kkkRSESSESR.',
    12: '..k.kkkRSESSESR.',
    13: '..k.kkkRESSSSER.'
  };
  const LEGS = {
    idle: ['..k..kk..kk.....', '..k..kk..kk.....', '..k..kk..kk.....', '..k..cc..cc.....', '..k..kk..kk.....', '..k.kkk..kkk....'],
    run1: ['..k..kk.kk......', '..k.kk...kk.....', '..kkk.....kk....', '..kc.......cc...', '..k.........kk..', '..k.........kkk.'],
    run2: ['..k..kkkk.......', '..k...kkk.......', '..k...kk........', '..k...cc........', '..k...kk........', '..k..kkk........'],
    jump: ['..k..kk.kk......', '..k.kk...kk.....', '..k.kk....kk....', '..k.cc.....c....', '..k.kk..........', '..k.............']
  };
  const SHIELD = [
    '....RRRR....', '..RRkkkkRR..', '.RkkkkkkkkR.', '.RkkkEEkkkR.', 'RkkkEEEEkkkR', 'RkkEEEEEEkkR',
    'RkkEEEEEEkkR', 'RkkkEEEEkkkR', '.RkkkEEkkkR.', '.RkkkkkkkkR.', '..RRkkkkRR..', '....RRRR....'
  ];
  const HELMET = [
    '...CCCCCC...', '.CCCCCCCCCC.', 'CC.kkkkkk.CC', '..kkkkkkkk..', '..kkkcckkk..', '..kkkkkkkk..', '...kkkkkk...', '...kk..kk...'
  ];
  const OBOL = ['.www.', 'wwwww', 'wwkww', 'wwwww', '.www.'];
  const CALTROP = ['...w....', '...k....', '..kkk...', '.k.k.k..', 'k..k..k.', '........'];
  const SPEAR = ['..........kw...', 'kkkkkkkkkkkkkww', '..........kw...'];

  function paint(rows, map) {
    const h = rows.length, w = Math.max(...rows.map(r => r.length));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d');
    rows.forEach((r, y) => { for (let i = 0; i < r.length; i++) { const col = map[r[i]]; if (col) { x.fillStyle = col; x.fillRect(i, y, 1, 1); } } });
    return c;
  }

  function hopliteSprites(side) {
    const s = SIDE[side];
    const map = {k: COL.glaze, S: COL.glaze, R: COL.clay, c: COL.clay, C: s.crest, E: s.emblem};
    const body = BODY.map((r, i) => (side === 'sparta' && EMBLEM_SPARTA[i]) ? EMBLEM_SPARTA[i] : r);
    const out = {};
    for (const f in LEGS) out[f] = paint(body.concat(LEGS[f]), map);
    out.shield = paint(SHIELD, {k: COL.glaze, R: COL.clay, E: s.emblem});
    out.helmet = paint(HELMET, {k: COL.glaze, c: COL.clay, C: s.crest});
    return out;
  }

  const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  class Game {
    constructor(canvas, hooks) {
      this.cv = canvas;
      this.ctx = canvas.getContext('2d');
      this.ctx.imageSmoothingEnabled = false;
      this.h = hooks;
      this.keys = {left: false, right: false, jump: false, spear: false};
      this.jumpQueued = false; this.spearQueued = false;
      this.state = 'idle';
      this.frame = 0;
      this.spr = {athens: hopliteSprites('athens'), sparta: hopliteSprites('sparta')};
      this.obolImg = paint(OBOL, {w: COL.white, k: COL.glaze});
      this.caltropImg = paint(CALTROP, {w: COL.white, k: COL.glaze});
      this.spearImg = paint(SPEAR, {k: COL.glaze, w: COL.white});
      this.bindKeys();
      this.last = 0; this.acc = 0;
      this.drawIdle();
      requestAnimationFrame(t => this.loop(t));
    }

    bindKeys() {
      const map = {ArrowLeft:'left', KeyA:'left', ArrowRight:'right', KeyD:'right', ArrowUp:'jump', KeyW:'jump', Space:'jump', KeyZ:'jump', KeyJ:'spear', KeyF:'spear', KeyX:'spear'};
      const typing = el => el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT');
      window.addEventListener('keydown', e => {
        if (typing(e.target)) return;
        if (this.state !== 'play') return;
        if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); this.h.onPause(); return; }
        const a = map[e.code]; if (!a) return;
        e.preventDefault();
        if (!this.keys[a]) { if (a === 'jump') this.jumpQueued = true; if (a === 'spear') this.spearQueued = true; }
        this.keys[a] = true;
      });
      window.addEventListener('keyup', e => { const a = map[e.code]; if (a) this.keys[a] = false; });
      window.addEventListener('blur', () => this.clearKeys());
    }
    clearKeys() { for (const k in this.keys) this.keys[k] = false; this.jumpQueued = this.spearQueued = false; }
    touch(a, down) {
      if (down && !this.keys[a]) { if (a === 'jump') this.jumpQueued = true; if (a === 'spear') this.spearQueued = true; }
      this.keys[a] = down;
    }

    // ---------- Level generation ----------
    start(stageIndex, stats, side) {
      this.side = side; this.foe = side === 'athens' ? 'sparta' : 'athens';
      this.stats = stats; this.si = stageIndex;
      this.gen(stageIndex);
      const p = {x: 2 * T + 3, y: 0, w: 10, h: 22, vx: 0, vy: 0, face: 1, onGround: false, coyote: 0, jumpBuf: 0, canDouble: true,
        inv: 0, shields: stats.maxShields, anim: 0, spearCd: 0};
      p.y = this.segs[0].top * T - p.h; p.safe = {x: p.x, y: p.y};
      this.p = p;
      this.spears = []; this.parts = [];
      this.camX = 0; this.duel = null; this.altar = null;
      this.runStats = {defeated: 0, obols: 0};
      this.clearKeys();
      this.state = 'play';
      this.h.hud();
    }

    gen(si) {
      const R = rng(si * 9973 + 101), ri = (a, b) => a + Math.floor(R() * (b - a + 1));
      const cols = Math.min(110 + si * 14, 260);
      this.cols = cols; this.lw = cols * T;
      const tl = new Uint8Array(cols * ROWS); this.tl = tl;
      const fill = (c, top) => { for (let r = top; r < ROWS; r++) tl[r * cols + c] = 1; };
      const segs = []; let x = 0, top = 10, lastGap = 0;
      for (; x < 10; x++) fill(x, top);
      segs.push({x0: 0, x1: 9, top, start: true});
      const gapChance = Math.min(0.28 + si * 0.04, 0.55);
      while (x < cols - 16) {
        const len = ri(5, 12);
        let d = R() < 0.45 ? [-2, -1, 1, 2][ri(0, 3)] : 0;
        if (lastGap === 3 && d < 0) d = 0;
        if (lastGap === 2 && d < -1) d = -1;
        top = Math.max(6, Math.min(11, top + d));
        const x0 = x;
        for (let i = 0; i < len && x < cols - 16; i++, x++) fill(x, top);
        segs.push({x0, x1: x - 1, top});
        lastGap = 0;
        if (x < cols - 18 && R() < gapChance) { const g = (si >= 2 && R() < 0.5) ? 3 : 2; x += g; lastGap = g; }
      }
      const ex0 = x; for (; x < cols; x++) fill(x, top);
      segs.push({x0: ex0, x1: cols - 1, top, end: true});
      this.segs = segs;

      // one-way platforms and obols
      this.obols = [];
      const mid = segs.filter(s => !s.start && !s.end);
      for (const s of mid) {
        const len = s.x1 - s.x0 + 1;
        if (len >= 6 && R() < 0.4) {
          const pr = s.top - 2, px = s.x0 + 1, pw = ri(3, Math.min(5, len - 2));
          for (let i = 0; i < pw; i++) tl[pr * cols + px + i] = 2;
          for (let i = 0; i < pw; i++) this.obols.push({x: (px + i) * T + 5, y: pr * T - 12, w: 5, h: 5, got: false});
        } else if (R() < 0.5) {
          const c = s.x0 + Math.floor(len / 2);
          this.obols.push({x: c * T + 5, y: s.top * T - 14, w: 5, h: 5, got: false});
        }
      }
      // arcs of obols over gaps
      for (let i = 0; i < segs.length - 1; i++) {
        const a = segs[i], b = segs[i + 1], gap = b.x0 - a.x1 - 1;
        if (gap >= 2) {
          const top = Math.min(a.top, b.top);
          for (let k = 0; k < 3; k++) this.obols.push({x: (a.x1 + 1) * T + k * (gap * T / 3) + 6, y: top * T - 34 - (k === 1 ? 8 : 0), w: 5, h: 5, got: false});
        }
      }

      // enemies, altars, caltrops
      const cand = mid.filter(s => s.x1 - s.x0 + 1 >= 6 && s.x0 >= 16);
      for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [cand[i], cand[j]] = [cand[j], cand[i]]; }
      const nEnemies = Math.min(4 + si, 14, cand.length);
      const speed = 0.35 + Math.min(si, 10) * 0.04;
      this.enemies = [];
      for (let i = 0; i < nEnemies; i++) {
        const s = cand[i]; s.used = true;
        const minX = s.x0 * T + 14, maxX = (s.x1 + 1) * T - 24;
        this.enemies.push({x: (minX + maxX) / 2, y: s.top * T - 22, w: 10, h: 22, dir: R() < 0.5 ? -1 : 1, speed, minX, maxX,
          st: 'walk', stun: 0, vx: 0, vy: 0, anim: 0});
      }
      const free = mid.filter(s => !s.used && s.x1 - s.x0 + 1 >= 5);
      this.altars = [];
      const nAltars = Math.min(si >= 2 ? 2 : 1, free.length);
      for (let i = 0; i < nAltars; i++) {
        const s = free.splice(Math.floor(R() * free.length), 1)[0]; s.used = true;
        const c = s.x0 + Math.floor((s.x1 - s.x0) / 2);
        this.altars.push({x: c * T + 1, y: s.top * T - 14, w: 14, h: 14, used: false});
      }
      this.caltrops = [];
      if (si >= 1) {
        let n = Math.min(si + 1, 8);
        for (const s of free) {
          if (n <= 0) break;
          const len = s.x1 - s.x0 + 1;
          if (s.used || len < 7 || R() < 0.4) continue;
          const c = s.x0 + ri(2, len - 3);
          this.caltrops.push({x: c * T + 4, y: s.top * T - 6, w: 8, h: 6});
          n--;
        }
      }
      const end = segs[segs.length - 1];
      this.trophy = {x: (cols - 5) * T, y: end.top * T - 34, w: 16, h: 34};

      // background hills and temples (parallax)
      this.hills = [];
      let hy = 120;
      for (let i = 0; i < Math.ceil((this.lw * 0.35 + W) / 8) + 2; i++) {
        hy += (R() - 0.5) * 10; hy = Math.max(96, Math.min(150, hy));
        this.hills.push(hy);
      }
      this.temples = [];
      for (let tx = 120; tx < this.lw * 0.35 + W; tx += 180 + R() * 160) this.temples.push({x: tx, big: R() < 0.4});
    }

    tile(c, r) {
      if (r < 0 || r >= ROWS) return 0;
      if (c < 0 || c >= this.cols) return 1;
      return this.tl[r * this.cols + c];
    }
    solid(c, r) { return this.tile(c, r) === 1; }

    moveBody(b) {
      b.x += b.vx;
      const r0 = Math.floor(b.y / T), r1 = Math.floor((b.y + b.h - 0.01) / T);
      if (b.vx > 0) {
        const c = Math.floor((b.x + b.w - 0.01) / T);
        for (let r = r0; r <= r1; r++) if (this.solid(c, r)) { b.x = c * T - b.w; b.vx = 0; break; }
      } else if (b.vx < 0) {
        const c = Math.floor(b.x / T);
        for (let r = r0; r <= r1; r++) if (this.solid(c, r)) { b.x = (c + 1) * T; b.vx = 0; break; }
      }
      const prevBottom = b.y + b.h;
      b.y += b.vy; b.onGround = false;
      const c0 = Math.floor(b.x / T), c1 = Math.floor((b.x + b.w - 0.01) / T);
      if (b.vy > 0) {
        const r = Math.floor((b.y + b.h - 0.01) / T);
        for (let c = c0; c <= c1; c++) {
          const t = this.tile(c, r);
          if (t === 1 || (t === 2 && prevBottom <= r * T + 0.5)) { b.y = r * T - b.h; b.vy = 0; b.onGround = true; break; }
        }
      } else if (b.vy < 0) {
        const r = Math.floor(b.y / T);
        for (let c = c0; c <= c1; c++) if (this.solid(c, r)) { b.y = (r + 1) * T; b.vy = 0; break; }
      }
    }

    // ---------- Update ----------
    update() {
      this.frame++;
      const p = this.p, st = this.stats, k = this.keys;
      const ax = (k.right ? 1 : 0) - (k.left ? 1 : 0);
      p.vx += (ax * st.speed - p.vx) * (p.onGround ? 0.3 : 0.16);
      if (!ax && Math.abs(p.vx) < 0.05) p.vx = 0;
      if (ax) p.face = ax;

      if (this.jumpQueued) { p.jumpBuf = 7; this.jumpQueued = false; }
      if (p.onGround) { p.coyote = 6; p.canDouble = true; } else if (p.coyote > 0) p.coyote--;
      if (p.jumpBuf > 0) {
        if (p.coyote > 0) { p.vy = -st.jump; p.coyote = 0; p.jumpBuf = 0; this.h.sound('jump'); }
        else if (st.doubleJump && p.canDouble && p.vy > -2) { p.vy = -st.jump * 0.88; p.canDouble = false; p.jumpBuf = 0; this.h.sound('jump2'); this.puff(p.x + p.w / 2, p.y + p.h); }
        else p.jumpBuf--;
      }
      p.vy += (p.vy < 0 && !k.jump) ? G * 2.2 : G;
      if (p.vy > 7) p.vy = 7;

      if (p.spearCd > 0) p.spearCd--;
      if (this.spearQueued) {
        this.spearQueued = false;
        if (st.spear && p.spearCd <= 0) {
          this.spears.push({x: p.face > 0 ? p.x + p.w - 2 : p.x - 13, y: p.y + 9, vx: p.face * 5.5, vy: -0.7, life: 55, face: p.face});
          p.spearCd = Math.round(st.spearCooldown);
          this.h.sound('throw');
        }
      }

      p.px = p.x;
      this.moveBody(p);
      if (p.inv > 0) p.inv--;
      p.anim += Math.abs(p.vx);
      if (p.onGround) {
        const c0 = Math.floor((p.x - 6) / T), c1 = Math.floor((p.x + p.w + 6) / T), r = Math.floor((p.y + p.h + 1) / T);
        if (this.solid(c0, r) && this.solid(c1, r)) p.safe = {x: p.x, y: p.y};
      }
      if (p.y > H + 30) {
        // A fall right after taking a hit is not charged twice.
        if (p.inv <= 0) { this.hurt(); if (this.state !== 'play') return; }
        p.x = p.safe.x; p.y = p.safe.y; p.vx = p.vy = 0; p.inv = 70;
      }

      for (const e of this.enemies) {
        if (e.st === 'dead') { e.vy += G; e.y += e.vy; e.x += e.vx; continue; }
        if (e.st === 'stun') { if (--e.stun <= 0) e.st = 'walk'; }
        else {
          let sp = e.speed;
          const sameLevel = Math.abs((p.y + p.h) - (e.y + e.h)) < 20;
          if (this.si >= 3 && sameLevel && Math.abs(p.x - e.x) < 96 && Math.sign(p.x - e.x) === e.dir) sp *= 2.1;
          e.x += e.dir * sp;
          if (e.x < e.minX) { e.x = e.minX; e.dir = 1; }
          if (e.x > e.maxX) { e.x = e.maxX; e.dir = -1; }
          e.anim += sp;
        }
        // A living hoplite holds his ground: his raised spear reaches well above his head,
        // so you cannot jump over him or slip past while he is stunned.
        if (this.inReach(p, e)) {
          if (p.inv <= 0 && e.st === 'walk') { this.startDuel(e, 'melee'); return; }
          const fromLeft = (p.px + p.w / 2) < (e.x + e.w / 2);
          p.x = fromLeft ? e.x - p.w - 0.5 : e.x + e.w + 0.5;
          if ((fromLeft && p.vx > 0) || (!fromLeft && p.vx < 0)) p.vx = 0;
          if (e.st === 'walk') e.dir = fromLeft ? 1 : -1;
        }
      }

      for (const s of this.spears) {
        s.vy += 0.05; s.x += s.vx; s.y += s.vy; s.life--;
        if (this.solid(Math.floor((s.x + (s.face > 0 ? 14 : 0)) / T), Math.floor(s.y / T))) s.life = 0;
        if (s.life <= 0) continue;
        for (const e of this.enemies) {
          if (e.st === 'walk' && overlap({x: s.x, y: s.y - 2, w: 15, h: 4}, e)) {
            s.life = 0; this.startDuel(e, 'spear'); break;
          }
        }
        if (this.state !== 'play') { this.spears = this.spears.filter(x => x.life > 0); return; }
      }
      this.spears = this.spears.filter(s => s.life > 0);

      for (const o of this.obols) {
        if (!o.got && overlap(p, o)) { o.got = true; this.runStats.obols++; this.h.sound('coin'); this.h.onObol(); }
      }
      for (const c of this.caltrops) {
        if (p.inv <= 0 && overlap(p, {x: c.x + 1, y: c.y + 2, w: 6, h: 4})) {
          this.hurt(); if (this.state !== 'play') return;
          p.vy = -4.5; p.inv = 70;
        }
      }
      for (const a of this.altars) {
        if (!a.used && overlap(p, a)) { this.state = 'paused'; this.altar = a; this.clearKeys(); this.h.onTrial(); return; }
      }
      if (overlap(p, this.trophy)) {
        this.state = 'done'; this.clearKeys(); this.h.sound('fanfare'); this.h.onStageComplete(this.runStats); return;
      }

      for (const q of this.parts) { q.x += q.vx; q.y += q.vy; q.vy += 0.12; q.life--; }
      this.parts = this.parts.filter(q => q.life > 0);

      const target = p.x + p.w / 2 - W / 2 + p.face * 28;
      this.camX += (target - this.camX) * 0.1;
      this.camX = Math.max(0, Math.min(this.lw - W, this.camX));
    }

    inReach(p, e) {
      return p.x < e.x + e.w && p.x + p.w > e.x && p.y + p.h > e.y - REACH && p.y < e.y + e.h;
    }
    aliveCount() { return this.enemies ? this.enemies.filter(e => e.st !== 'dead').length : 0; }

    startDuel(e, kind) {
      this.state = 'paused';
      e.st = 'stun'; e.stun = 1e9;
      this.duel = {e, kind};
      this.clearKeys();
      this.h.onDuel(kind, SIDE[this.foe].name);
    }

    resolveDuel(ok) {
      if (!this.duel) return;
      const {e, kind} = this.duel; this.duel = null;
      if (ok) {
        e.st = 'dead'; e.vy = -3.5; e.vx = (e.x > this.p.x ? 1 : -1) * 1.2;
        this.runStats.defeated++;
        this.burst(e.x + 5, e.y + 8, COL.white);
      } else {
        e.st = 'stun'; e.stun = 75;
        if (kind === 'melee') {
          this.p.vx = (this.p.x < e.x ? -1 : 1) * 3.5; this.p.vy = -3.5;
          this.hurt();
        }
      }
    }

    resolveTrial(frac) {
      if (this.altar) { this.altar.used = true; this.altar = null; }
      if (frac >= 0.8) this.heal();
    }

    hurt() {
      const p = this.p;
      p.shields--; p.inv = 90;
      this.h.sound('hurt');
      this.burst(p.x + 5, p.y + 10, COL.red);
      this.h.hud();
      if (p.shields <= 0) { this.state = 'over'; this.clearKeys(); setTimeout(() => this.h.onDefeat(), 350); }
    }
    heal() {
      if (!this.p) return;
      if (this.p.shields < this.stats.maxShields) { this.p.shields++; this.h.sound('heal'); this.h.hud(); }
    }
    setStats(stats) {
      const grew = this.stats && stats.maxShields > this.stats.maxShields;
      this.stats = stats;
      if (this.p) {
        if (grew) this.p.shields++;
        this.p.shields = Math.min(this.p.shields, stats.maxShields);
        this.h.hud();
      }
    }
    resume() { if (this.state === 'paused') { this.state = 'play'; this.last = 0; this.acc = 0; } }
    pause() { if (this.state === 'play') { this.state = 'paused'; this.clearKeys(); } }
    stop() { this.state = 'idle'; this.drawIdle(); }

    burst(x, y, col) { for (let i = 0; i < 10; i++) this.parts.push({x, y, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 3, life: 30 + Math.random() * 15, col}); }
    puff(x, y) { for (let i = 0; i < 6; i++) this.parts.push({x, y, vx: (Math.random() - 0.5) * 2, vy: Math.random() * 0.6, life: 16, col: COL.glaze}); }

    loop(t) {
      requestAnimationFrame(tt => this.loop(tt));
      if (this.state === 'play') {
        if (!this.last) this.last = t;
        this.acc += Math.min(100, t - this.last);
        while (this.acc >= 1000 / 60) {
          this.update(); this.acc -= 1000 / 60;
          if (this.state !== 'play') { this.acc = 0; break; }
        }
      }
      this.last = t;
      if (this.tl && this.state !== 'idle') this.render();
    }

    // ---------- Rendering ----------
    blit(img, x, y, flipX, flipY) {
      const c = this.ctx; x = Math.round(x); y = Math.round(y);
      if (!flipX && !flipY) { c.drawImage(img, x, y); return; }
      c.save();
      c.translate(x + (flipX ? img.width : 0), y + (flipY ? img.height : 0));
      c.scale(flipX ? -1 : 1, flipY ? -1 : 1);
      c.drawImage(img, 0, 0);
      c.restore();
    }

    drawIdle() {
      const c = this.ctx;
      c.fillStyle = COL.clay; c.fillRect(0, 0, W, H);
      c.fillStyle = COL.glaze; c.fillRect(0, 176, W, 32);
      c.fillStyle = COL.clay; c.fillRect(0, 179, W, 1);
      for (let x = 1; x < W; x += 4) c.fillRect(x, 182, 2, 2);
      const a = this.spr.athens, s = this.spr.sparta;
      c.save(); c.scale(2, 2);
      this.blit(a.idle, 70, 64, false); this.blit(s.idle, 106, 64, true);
      c.restore();
    }

    render() {
      const c = this.ctx, cx = Math.round(this.camX), f = this.frame;
      c.fillStyle = COL.clay; c.fillRect(0, 0, W, H);

      // distant hills and temples, in a darker clay wash
      const px = cx * 0.35;
      c.fillStyle = COL.clayDk;
      const i0 = Math.floor(px / 8);
      c.beginPath(); c.moveTo(0, H);
      for (let i = i0; i < i0 + W / 8 + 2; i++) c.lineTo(Math.round(i * 8 - px), Math.round(this.hills[i] || 130));
      c.lineTo(W, H); c.closePath(); c.fill();
      for (const t of this.temples) {
        const tx = Math.round(t.x - px), hy = this.hills[Math.floor(t.x / 8)] || 130;
        if (tx < -60 || tx > W + 10) continue;
        const n = t.big ? 6 : 4, w = n * 6 + 2, ty = Math.round(hy) - 20;
        c.fillRect(tx - 2, ty - 6, w + 4, 3);
        c.beginPath(); c.moveTo(tx - 2, ty - 6); c.lineTo(tx + w / 2, ty - 13); c.lineTo(tx + w + 2, ty - 6); c.fill();
        for (let k = 0; k < n; k++) c.fillRect(tx + 1 + k * 6, ty - 3, 3, 20);
        c.fillRect(tx - 2, ty + 16, w + 4, 3);
      }

      // ground and platforms
      const c0 = Math.max(0, Math.floor(cx / T)), c1 = Math.min(this.cols - 1, c0 + Math.ceil(W / T) + 1);
      for (let col = c0; col <= c1; col++) {
        for (let r = 0; r < ROWS; r++) {
          const t = this.tl[r * this.cols + col]; if (!t) continue;
          const x = col * T - cx, y = r * T;
          if (t === 1) {
            c.fillStyle = COL.glaze; c.fillRect(x, y, T, T);
            if (this.tile(col, r - 1) !== 1) {
              c.fillStyle = COL.clay; c.fillRect(x, y + 3, T, 1);
              for (let i = 1; i < T; i += 4) c.fillRect(x + i, y + 6, 2, 2);
            } else if ((col * 7 + r * 3) % 5 === 0) { c.fillStyle = COL.clayDk; c.fillRect(x + 5, y + 8, 1, 1); }
          } else {
            c.fillStyle = COL.glaze; c.fillRect(x, y, T, 5);
            c.fillStyle = COL.clay; c.fillRect(x, y + 2, T, 1);
          }
        }
      }

      // caltrops, obols, altars, trophy
      for (const k of this.caltrops) this.blit(this.caltropImg, k.x - cx, k.y);
      for (const o of this.obols) if (!o.got) this.blit(this.obolImg, o.x - cx, o.y + Math.round(Math.sin((f + o.x) / 12) * 1.5));
      for (const a of this.altars) {
        const x = Math.round(a.x - cx), y = a.y;
        c.fillStyle = COL.glaze; c.fillRect(x - 1, y + 2, 16, 3); c.fillRect(x + 1, y + 5, 12, 9);
        c.fillStyle = COL.clay; c.fillRect(x + 3, y + 8, 8, 1); c.fillRect(x + 3, y + 8, 1, 3); c.fillRect(x + 10, y + 8, 1, 3);
        const fl = a.used ? 2 : 5 + ((f >> 3) % 3);
        c.fillStyle = COL.red; c.fillRect(x + 4, y + 2 - fl, 6, fl);
        if (!a.used) { c.fillStyle = COL.white; c.fillRect(x + 6 + ((f >> 2) % 2), y - fl + 1, 2, 2); }
      }
      {
        const t = this.trophy, x = Math.round(t.x - cx), y = t.y, foe = this.spr[this.foe];
        c.fillStyle = COL.glaze; c.fillRect(x + 7, y + 6, 2, 28); c.fillRect(x - 1, y + 12, 18, 2);
        this.blit(foe.helmet, x + 2, y - 2);
        this.blit(foe.shield, x + 2, y + 12);
      }

      // enemies
      const foe = this.spr[this.foe];
      for (const e of this.enemies) {
        if (e.y > H + 40) continue;
        const ex = e.x - 3 - cx, ey = e.y - 2;
        if (ex < -20 || ex > W + 20) continue;
        if (e.st === 'dead') { this.blit(foe.jump, ex, ey, e.dir < 0, true); continue; }
        const fr = e.st === 'stun' ? foe.idle : ((Math.floor(e.anim / 7) % 2) ? foe.run1 : foe.run2);
        this.blit(fr, ex, ey, e.dir < 0);
        { const sx = Math.round(ex + (e.dir < 0 ? 13 : 2)); c.fillStyle = COL.glaze; c.fillRect(sx, Math.round(ey) - 9, 1, 14); c.fillRect(sx - 1, Math.round(ey) - 12, 3, 3); c.fillStyle = COL.white; c.fillRect(sx, Math.round(ey) - 13, 1, 1); }
        if (e.st === 'stun' && e.stun < 1e8) {
          c.fillStyle = COL.white;
          for (let k = 0; k < 3; k++) { const a = f / 8 + k * 2.1; c.fillRect(Math.round(ex + 8 + Math.cos(a) * 6), Math.round(ey - 3 + Math.sin(a) * 2), 1, 1); }
        }
      }

      // spears
      for (const s of this.spears) this.blit(this.spearImg, s.x - cx, s.y - 1, s.face < 0);

      // player
      const p = this.p, me = this.spr[this.side];
      if (!(p.inv > 0 && (f >> 2) % 2)) {
        let fr = me.idle;
        if (!p.onGround) fr = me.jump;
        else if (Math.abs(p.vx) > 0.3) fr = (Math.floor(p.anim / 8) % 2) ? me.run1 : me.run2;
        this.blit(fr, p.x - 3 - cx, p.y - 2, p.face < 0);
      }

      for (const q of this.parts) { c.fillStyle = q.col; c.fillRect(Math.round(q.x - cx), Math.round(q.y), 2, 2); }
    }
  }

  window.PolemosGame = Game;
  window.POLEMOS_SPRITE_ROWS = {BODY, LEGS};
})();
