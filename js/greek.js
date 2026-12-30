// Greek typing and answer checking.
// Typing uses Beta Code: letters convert as you type, and the marks ) ( / \ = | +
// attach to the letter before them in any order.
(function () {
  'use strict';
  const BETA = {a:'α',b:'β',g:'γ',d:'δ',e:'ε',z:'ζ',h:'η',q:'θ',i:'ι',k:'κ',l:'λ',m:'μ',n:'ν',
    c:'ξ',o:'ο',p:'π',r:'ρ',s:'σ',t:'τ',u:'υ',f:'φ',x:'χ',y:'ψ',w:'ω',j:'ς'};
  const MARK = {')':'\u0313','(':'\u0314','/':'\u0301','\\':'\u0300','=':'\u0342','|':'\u0345','+':'\u0308'};
  const CAT = {'\u0313':'b','\u0314':'b','\u0301':'a','\u0300':'a','\u0342':'a','\u0345':'i','\u0308':'d'};
  const ORDER = {d:0, b:1, a:2, i:3};
  const isComb = ch => { const c = ch.codePointAt(0); return c >= 0x300 && c <= 0x36F; };
  const isGreekBase = ch => /[\u0370-\u03FF]/.test(ch);

  // Add, replace, or toggle one diacritic on the last Greek letter of str.
  function applyMark(str, mark) {
    const d = str.normalize('NFD');
    let i = d.length - 1;
    while (i >= 0 && isComb(d[i])) i--;
    if (i < 0 || !isGreekBase(d[i])) return str;
    let marks = d.slice(i + 1).split('').filter(m => CAT[m]);
    const cat = CAT[mark];
    if (marks.includes(mark)) marks = marks.filter(m => m !== mark);
    else { marks = marks.filter(m => CAT[m] !== cat); marks.push(mark); }
    marks.sort((x, y) => ORDER[CAT[x]] - ORDER[CAT[y]]);
    return (d.slice(0, i) + d[i] + marks.join('')).normalize('NFC');
  }

  function fixSigma(s) {
    return s.replace(/σ(?![\p{L}\p{M}])/gu, 'ς').replace(/ς(?=\p{L})/gu, 'σ');
  }

  function transform(text) {
    let out = '';
    for (const ch of text) {
      const low = ch.toLowerCase();
      if (BETA[low]) out += BETA[low];
      else if (MARK[ch]) out = applyMark(out, MARK[ch]);
      else out += ch;
    }
    return fixSigma(out.normalize('NFC'));
  }

  // Wire a text input so Latin keystrokes become Greek.
  function attach(input) {
    input.setAttribute('autocomplete', 'off');
    input.setAttribute('autocapitalize', 'off');
    input.setAttribute('autocorrect', 'off');
    input.setAttribute('spellcheck', 'false');
    input.setAttribute('lang', 'grc');
    input.addEventListener('input', () => {
      const pos = input.selectionStart ?? input.value.length;
      const before = transform(input.value.slice(0, pos));
      const after = input.value.slice(pos);
      const next = fixSigma(before + after);
      if (next !== input.value) {
        input.value = next;
        const p = Math.min(before.length, next.length);
        try { input.setSelectionRange(p, p); } catch (e) {}
      }
    });
  }

  // Apply a diacritic button press to an input at its caret.
  function markInput(input, markChar) {
    const pos = input.selectionStart ?? input.value.length;
    const before = applyMark(input.value.slice(0, pos), MARK[markChar]);
    input.value = fixSigma(before + input.value.slice(pos));
    try { input.setSelectionRange(before.length, before.length); } catch (e) {}
    input.focus();
  }

  function norm(s, poly) {
    let t = String(s).normalize('NFD').toLowerCase().replace(/\u0300/g, '\u0301');
    t = t.replace(/[\u2019\u02BC\u1FBD\u1FBF']/g, '').trim().replace(/\s+/g, ' ');
    if (!poly) t = t.replace(/[\u0300-\u036F]/g, '');
    return fixSigma(t.normalize('NFC'));
  }

  function alternatives(cell) {
    const out = [];
    for (const raw of cell.split('/')) {
      const a = raw.trim();
      if (a.includes('(ν)')) { out.push(a.split('(ν)').join('ν'), a.split('(ν)').join('')); }
      else out.push(a);
    }
    return out;
  }

  function check(user, cell, poly) {
    const u = norm(user, poly);
    if (!u) return false;
    return alternatives(cell).some(a => norm(a, poly) === u);
  }

  const display = cell => cell.split('/').map(s => s.trim()).join(' / ');
  const plain = s => s.normalize('NFD').replace(/[\u0300-\u036F]/g, '').normalize('NFC').toLowerCase();

  window.Greek = {transform, attach, markInput, applyMark, check, norm, display, plain, alternatives,
    MARK_BUTTONS: [
      {k:')', label:'ἀ', name:'smooth breathing'},
      {k:'(', label:'ἁ', name:'rough breathing'},
      {k:'/', label:'ά', name:'acute accent'},
      {k:'\\', label:'ὰ', name:'grave accent'},
      {k:'=', label:'ᾶ', name:'circumflex'},
      {k:'|', label:'ᾳ', name:'iota subscript'},
      {k:'+', label:'ϊ', name:'diaeresis'}
    ]};
})();
