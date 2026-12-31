// Lays the engagement agreement out on the RadiantBiz letterhead and returns a PDF. Everything runs in the browser.
window.PS_LAYOUT = (() => {
  const W = 595.28, H = 841.89, L = 42.6, R = 560, FULL = R - L, TOP = 86, BOT = 750;
  const C = {title: '#17365d', head: '#1f497d', rule: '#4f81bd', soft: '#b8cce4', ink: '#111111', note: '#3f4a57', tint: '#e4ecf5', group: '#eaf4f2', grid: '#8ea2ba', teal: '#177e76', white: '#ffffff', deep: '#0f2a45', sub: '#1d3557', sub3: '#2b4c7e', gap: '#8a5200', gapbg: '#fdf4df', gapline: '#d9a441', line: '#d5deea'};
  const P = window.PS_PARSE, B = window.PS_BRAND, NAME = 'Engagement Agreement for DIFC Corporate Services', plain = b => P.text(b.runs).trim();

  // Company profile: wording from radiantbizdifc.com (About us and Services pages, read 29 December 2026)
  const PROFILE = {
    lead: 'RadiantBiz DIFC is the Dubai International Financial Centre arm of the RadiantBiz Group. It is a DIFC-licensed and DFSA-registered corporate service provider.',
    body: ['We advise entrepreneurs, family offices, investment companies, foundations and regulated financial firms that are entering the UAE through DIFC.',
      'Our licensed activities cover corporate services, compliance and risk management, management consultancy, executive search and employment services. That range lets us take a client from structuring through hiring and ongoing compliance, without passing them between separate vendors.'],
    quote: '“Strong businesses are built on more than ambition. They need the right structure, trusted banking relationships and a foundation that supports long-term growth.”',
    by: 'Rizwan Ansari', role: 'Founder & Chairman, RadiantBiz Group',
    services: [['Corporate service provider', 'DIFC entity formation, corporate administration and statutory compliance.'],
      ['Management consulting', 'Advice on market entry, financial infrastructure and cross-border growth.'],
      ['Compliance and risk', 'Governance, AML and regulatory frameworks that protect your licence.'],
      ['Executive search', 'Leadership recruitment aligned with DIFC and DFSA requirements.'],
      ['Employment', 'Specialist recruitment and onboarding for businesses in DIFC.'],
      ['Where the Group works', 'Dubai, with branches in London, Saudi Arabia and India.']]
  };

  let fonts;
  const bin = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const LONG = d => { if (!d) return ''; const [y, m, x] = d.split('-').map(Number), n = P.MONTHS[m - 1]; return `${String(x).padStart(2, '0')} ${n[0].toUpperCase()}${n.slice(1)} ${y}`; };

  async function build({fields: f, blocks, photos = {}, slots = false, final = false}) {
    const K = window.PS_TEMPLATE, subject = K.subject(f), part = K.parts(blocks);
    fonts = fonts || Object.fromEntries(Object.entries(window.PS_FONTS).map(([k, v]) => [k, bin(v)]));
        const doc = new PDFDocument({size: [W, H], margin: 0, autoFirstPage: false, bufferPages: true, lang: 'en', displayTitle: true, pdfVersion: '1.7',
      info: {Title: NAME + (f.client || f.company ? ': ' + (f.client || f.company) : ''), Author: 'RadiantBiz Corporate Services (DIFC) Limited', Subject: f.ref || '', Creator: 'RadiantBiz proposal system'}});
    const chunks = [], missing = new Set();
    const done = new Promise((ok, no) => { doc.on('data', c => chunks.push(c)); doc.on('end', () => ok(new Blob(chunks, {type: 'application/pdf'}))); doc.on('error', no); });
    for (const k in fonts) doc.registerFont(k, fonts[k]);

    // ---- text ----
    const cache = new Map();
    const width = (t, font, size) => { const key = font + size + t; let w = cache.get(key); if (w === undefined) cache.set(key, w = doc.font(font).fontSize(size).widthOfString(t)); return w; };
    const clean = t => {
      t = t.normalize('NFC').replace(/[\u2028\u2029]/g, '\n').replace(/\t/g, ' ').replace(/[\u0000-\u0009\u000b-\u001f\ufe0f]/g, '').replace(/\u2011/g, '-').replace(/[☐□]/g, 'o').replace(/[■▪]/g, '•').replace(/➜|➔|►|➤|→/g, '>').replace(/[✓✔☑✅]/g, 'Yes');
      const face = doc.font('sReg')._font.font; let out = '';
      for (const ch of t) { const cp = ch.codePointAt(0); if (cp === 10 || face.hasGlyphForCodePoint(cp)) out += ch; else { missing.add(ch); out += '?'; } }
      return out;
    };
    const face = (r, base) => base || (r.b ? (r.i ? 'sBoldIt' : 'sBold') : r.i ? 'sIt' : 'sReg');

    // Breaks runs into lines of words; a word is {p: [{t, font, a, w}], w, sp}
    function wrap(runs, max, size, base) {
      const words = []; let word = null;
      const push = () => { if (word) words.push(word); word = null; };
      for (const r of runs.flatMap(r => /\[/.test(r.t) ? r.t.split(/(\[[^\[\]\n]{2,80}\])/).filter(Boolean).map(t => ({...r, t, ...(t[0] === '[' && t.length > 3 ? {g: true, b: true} : {})})) : [r])) {
        const font = face(r, base);
        for (const part of clean(r.t).split(/(\n| +)/)) {
          if (!part) continue;
          if (part === '\n') { push(); words.push({nl: true}); continue; }
          if (part[0] === ' ') { if (word) { word.sp = width(' ', font, size); push(); } continue; }
          for (const bit of part.split(/(?<=[a-z]{3}[\/–—-])(?=[A-Za-z]{3})/)) {
            if (word && word.joint) push();
            word = word || {p: [], w: 0, sp: 0};
            const w = width(bit, font, size); word.p.push({t: bit, font, a: r.a, g: r.g, w}); word.w += w;
            word.joint = /[a-z][\/–—-]$/.test(bit);
          }
        }
      }
      push();
      const lines = []; let line = [], x = 0;
      const out = end => { const last = line[line.length - 1]; lines.push({words: line, w: last ? x - last.sp : 0, end}); line = []; x = 0; };
      for (const w of words) {
        if (w.nl) { out(true); continue; }
        if (x && x + w.w > max + .01) out();
        while (w.w > max) { // one unbroken string wider than the column
          const p = w.p[0]; let n = p.t.length;
          while (n > 1 && width(p.t.slice(0, n), p.font, size) > max) n--;
          if (n === p.t.length) break;
          const pw = width(p.t.slice(0, n), p.font, size);
          line = [{p: [{...p, t: p.t.slice(0, n), w: pw}], w: pw, sp: 0}]; x = pw; out();
          p.t = p.t.slice(n); p.w = width(p.t, p.font, size); w.w = w.p.reduce((a, q) => a + q.w, 0);
        }
        line.push(w); x += w.w + w.sp;
      }
      if (line.length) out(true);
      return lines;
    }
    function drawLine(line, x, base, size, color, {fit = 0, right = 0, center = 0} = {}) {
      const gaps = line.words.filter((w, i) => w.sp && i < line.words.length - 1).length;
      const extra = fit && !line.end && gaps && line.w > fit * .72 ? (fit - line.w) / gaps : 0;
      if (right) x = right - line.w; if (center) x = center - line.w / 2;
      let run = null;
      const flush = () => {
        if (!run) return;
        doc.font(run.font).fontSize(size).fillColor(run.g ? C.gap : run.a ? C.head : color).text(run.t, run.x, base, {lineBreak: false, baseline: 'alphabetic'});
        if (run.a) doc.link(run.x, base - size, x - run.x, size * 1.3, run.a);
        run = null;
      };
      line.words.forEach((w, i) => {
        const more = i < line.words.length - 1;
        w.p.forEach((p, k) => {
          if (run && (run.font !== p.font || run.a !== p.a || run.g !== p.g)) flush();
          run = run || {t: '', font: p.font, a: p.a, g: p.g, x};
          run.t += p.t; x += p.w;
          if (k === w.p.length - 1 && more && w.sp) { run.t += ' '; x += w.sp + extra; if (extra) flush(); }
        });
      });
      flush();
    }
    const say = (t, x, base, font, size, color, o = {}) => {
      t = clean(String(t)); const w = width(t, font, size) + (o.track || 0) * t.length;
      doc.font(font).fontSize(size).fillColor(color).text(t, o.right ? x - w : o.center ? x - w / 2 : x, base, {lineBreak: false, baseline: 'alphabetic', characterSpacing: o.track || 0, features: o.track ? {kern: false} : undefined});
      return w;
    };
    const para = (t, x, y, w, font, size, lead, color, o = {}) => { const ls = wrap(Array.isArray(t) ? t : [{t}], w, size, font); ls.forEach((l, i) => drawLine(l, x, y + size * .92 + i * lead, size, color, {fit: o.justify ? w : 0})); return y + ls.length * lead; };

    // ---- letterhead: same artwork, sizes, places and colours as the original page ----
    const art = (d, color) => { doc.save().scale(.024).path(d).fill(color, 'even-odd').restore(); };
    function letters(x, y, h, a, b) { const k = h / 700; doc.save().translate(x - 70 * k, y + h).scale(k); doc.path(B.R).fill(a); doc.path(B.B).fill(b); doc.restore(); }
    function letterhead() {
      art(B.teal, '#1c7f79'); art(B.navy, '#0f2a45');
      say('CORPORATE SERVICES (DIFC) LIMITED', 31.17, 56.02, 'mBold', 6.923, '#000000', {track: -.0475});
      doc.rect(47.2, 778.75, 391, 1.75).fill('#23429e'); doc.rect(438.2, 778.75, 109.8, 1.75).fill('#57409a');
      const ink = '#1e1c1c';
      say('RADIANT BIZ CORPORATE SERVICES (DIFC) LIMITED', 118.1, 792.62, 'rSemi', 6.84, ink, {track: .4934}); art(B.ar, '#201e1f');
      say('Lic Number - CL14678 Regulated By DFSA - Dubai Financial Services Authority (Under DNFBP)', 136.19, 803.92, 'ss', 6.778, ink, {track: .4186});
      for (const k of ['phone', 'mail', 'web', 'pin']) art(B[k], '#1f4396');
      say('+971 55 234 7124', 176.86, 817.85, 'rReg', 6.9, ink);
      say('info@radiantbizdifc.com', 257.03, 817.31, 'rReg', 7.092, ink, {track: -.0561});
      say('www.radiantbizdifc.com', 356.73, 817.61, 'rReg', 7.169, ink, {track: -.1174});
      say('Office 207A, Level 2, Liberty Tower DIFC, Dubai International Financial Center, UAE', 178.14, 830.55, 'rReg', 7.148, ink, {track: -.0866});
      doc.link(242, 809, 92, 11, 'mailto:info@radiantbizdifc.com'); doc.link(341, 809, 92, 11, 'https://www.radiantbizdifc.com');
    }
    const newPage = () => { doc.addPage(); doc.rect(0, 0, W, H).fill(C.white); doc.save().translate(-.72, -.66).scale(1, .9985); letters(140.16, 340.08, 161.8, '#f0f6f6', '#eff1f2'); letterhead(); doc.restore(); };

    function photo(src, x, y, w, h, clip) { doc.save(); (clip || (() => doc.rect(x, y, w, h)))(); doc.clip(); doc.image(src, x, y, {cover: [w, h], align: 'center', valign: 'center'}); doc.restore(); }
    function emptySlot(label, x, y, w, h) {
      doc.rect(x, y, w, h).fill(C.group);
      const cx = x + w / 2, cy = y + h / 2 - 8;
      doc.lineWidth(1.1).strokeColor(C.teal).roundedRect(cx - 13, cy - 9, 26, 18, 2).stroke().circle(cx - 6, cy - 3.4, 2).stroke().moveTo(cx - 10, cy + 6).lineTo(cx - 2, cy - .5).lineTo(cx + 2.5, cy + 3.4).lineTo(cx + 5.5, cy + 1).lineTo(cx + 10.5, cy + 6).stroke();
      say(label, cx, cy + 25, 'sBold', 9, C.teal, {center: true});
    }

    // ---- fine line pattern, as on certificates and share documents: used on the cover, the profile and the signature block ----
    function rosette(cx, cy, rings, op) { // each ring: radius, height of the loops, how many loops, how many lines, colour
      doc.save().lineWidth(.42);
      for (const [r, a, n, k, color] of rings) { doc.strokeColor(color, op); for (let j = 0; j < k; j++) { const ph = j / k * Math.PI * 2, m = Math.max(120, n * 14); for (let i = 0; i <= m; i++) { const t = i / m * Math.PI * 2, q = r + a * Math.sin(n * t + ph) * (.8 + .2 * Math.cos(n * t / 2)), x = cx + q * Math.cos(t), y = cy + q * Math.sin(t); i ? doc.lineTo(x, y) : doc.moveTo(x, y); } doc.stroke(); } }
      doc.restore();
    }
    function waves(x0, x1, cy, amp, k, turns, colors, op) {
      doc.save().lineWidth(.42);
      for (let j = 0; j < k; j++) {
        const u = j / (k - 1) * 2 - 1; doc.strokeColor(colors[j % colors.length], op);
        for (let i = 0; i <= 160; i++) { const t = i / 160, x = x0 + (x1 - x0) * t, y = cy + amp * (u * Math.cos(turns * Math.PI * t) + .55 * Math.sin(turns * Math.PI * t * .5 + u)); i ? doc.lineTo(x, y) : doc.moveTo(x, y); }
        doc.stroke();
      }
      doc.restore();
    }
    const small = (t, x, y, w, size, color = C.ink, font = 'sReg') => { while (width(clean(t), font, size) > w && size > 6) size -= .25; say(t, x, y, font, size, color); };

    // ---- cover ----
    function cover() {
      newPage();
      const y0 = 84, y1 = 556, h = y1 - y0;
      doc.save().rect(0, y0, W, h).clip(); doc.rect(0, y0, W, h).fill(C.deep);
      if (photos.cover) { photo(photos.cover, 0, y0, W, 262); waves(0, W, y0 + 262, 15, 9, 3, ['#2d9f95'], .9); doc.rect(0, y0 + 262, W, h).fill(C.deep); waves(0, W, y0 + 262, 11, 11, 3, ['#2d9f95', '#5f8fc4'], .8); }
      else doc.image(window.PS_COVER, 0, y0, {width: W, height: h});
      doc.restore(); doc.rect(0, y1, W, 4).fill(C.teal);
      const base = photos.cover ? y1 - (subject ? 100 : 76) : y0 + 104;
      say('ENGAGEMENT', L, base - 46, 'sBold', 44, C.white, {track: .6}); say('AGREEMENT', L, base, 'sBold', 44, C.white, {track: .6});
      if (subject) { let z = 14, ls; do { ls = wrap([{t: subject}], 430, z, 'sIt'); z -= .5; } while (ls.length > 2 && z > 9); ls.forEach((l, i) => drawLine(l, L + 1, base + (photos.cover ? 54 : 42) + i * 17, z + .5, '#dbe6f2')); }
      // who it is for, who made it, and when
      const y = y1 + 40, who = [f.client, f.company].filter(Boolean), lw = 280;
      say('Prepared for', L, y, 'sReg', 10.4, C.teal);
      if (who.length) { small(who[0], L, y + 25, lw, 20, C.title, 'sBold'); [f.client && f.position, who[1]].filter(Boolean).forEach((t, i) => small(t, L, y + 43 + i * 15, lw, 11.4, C.note)); }
      else gapNote('[Full Name of Person Inquiring]', L, y + 9, 12);
      const by = [f.consultant, f.role].filter(Boolean); if (by.length) { say('Prepared by', L, y + 92, 'sReg', 10.4, C.teal); small(by[0], L, y + 109, lw, 13, C.title, 'sBold'); if (by[1]) small(by[1], L, y + 124, lw, 10.8, C.note); }
      const rx = 358, rw = R - rx, rows = [['Reference No.', f.ref || '[ENG-YYYY-XXXX]', !f.ref], ['Date', LONG(f.date) || '[DD Month YYYY]', !f.date], ...(f.valid ? [['Valid until', LONG(f.valid)]] : [])];
      rows.forEach(([a, b, no], i) => { const ry = y - 14 + i * 44; doc.rect(rx, ry, rw, .7).fill(C.soft); say(a, rx, ry + 15, 'sReg', 10.4, C.teal); if (no) gapNote(b, rx, ry + 20, 11); else small(b, rx, ry + 31, rw, 13, C.title, 'sBold'); });
    }
    // what the notes did not give: always marked, never guessed
    // The PDF that is saved says so in plain words, without brackets
    function gapNote(t, x, y, size = S, w = 0) { if (final) { say('To be confirmed', w ? x : x + 2, y + size * 1.14, 'sIt', Math.min(size, 12), C.note); return size * 1.62; } const tw = w || width(clean(t), 'sBold', size) + 12, h = size * 1.62; doc.save().rect(x, y, tw, h).fill(C.gapbg); doc.lineWidth(.7).strokeColor(C.gapline).dash(2.2, {space: 1.8}).rect(x, y, tw, h).stroke().undash().restore(); say(t, x + 6, y + size * 1.14, 'sBold', size, C.gap); return h; }

    // ---- one page about RadiantBiz ----
    function profile() {
      newPage();
      let y = 100; say('About RadiantBiz DIFC', L, y + 18, 'sBold', 27, C.title); doc.rect(L, y + 31, 64, 3).fill(C.teal);
      y = para(PROFILE.lead, L, y + 50, FULL, 'sBold', 14.2, 19.6, C.sub) + 20;
      const px = 356, pw = R - px, lw = px - L - 26, shot = photos.team || slots, top = y;
      for (const t of PROFILE.body) y = para(t, L, y, lw, 'sReg', 11.8, 17, C.ink) + 11;
      let qy = top; if (shot) { photos.team ? photo(photos.team, px, qy, pw, 128) : emptySlot('Photo space: team or office', px, qy, pw, 128); qy += 128; }
      const qs = shot ? 12 : 14, ql = shot ? 16.4 : 20, qh = wrap([{t: PROFILE.quote}], pw - 36, qs, 'sIt').length * ql + 74, end = Math.max(y - 6, qy + qh);
      doc.save().rect(px, qy, pw, end - qy).clip(); doc.rect(px, qy, pw, end - qy).fill(C.deep); rosette(px + pw, end, [[128, 26, 14, 8, '#24588c'], [74, 22, 12, 8, '#1f7f79'], [30, 12, 8, 7, '#3d7fae']], .6); doc.restore();
      const qb = para(PROFILE.quote, px + 18, qy + 20, pw - 36, 'sIt', qs, ql, C.white); say(PROFILE.by, px + 18, qb + 22, 'sBold', 11, '#8fd3ca'); say(PROFILE.role, px + 18, qb + 36, 'sReg', 9.6, '#dbe6f2');
      y = Math.max(end, y) + 32; say('What we do', L, y + 12, 'sBold', 17, C.title); y += 28;
      const gw = (FULL - 40) / 3, gh = Math.min(118, (BOT - y) / 2 - 8);
      PROFILE.services.forEach(([a, b], i) => { const x = L + (i % 3) * (gw + 20), ty = y + Math.floor(i / 3) * (gh + 10); doc.rect(x, ty, gw, 2.2).fill(i % 2 ? C.sub3 : C.teal); say(a, x, ty + 20, 'sBold', 11.6, C.title); para(b, x, ty + 28, gw, 'sReg', 10.6, 14.4, C.ink); });
    }

    // ---- offer pages: a list of atoms, each with a height, laid out with keep-together rules ----
    // One template for every length: these sizes only tighten slightly when that saves a nearly empty last page
    var S = 10.7; let LEAD = 13.9, squeeze = 1, ids = 0; const atoms = [];
    const add = a => { atoms.push({gap: 0, h: 0, ...a, ...(a.gap ? {gap: a.gap * squeeze} : {})}); return atoms[atoms.length - 1]; };
    function textAtoms(lines, {x = L, gap, size = S, lead = LEAD, color = C.ink, mark, keep, justify = true, item}) {
      lines.forEach((l, i) => add({item, gap: i ? 0 : gap, h: lead, keepNext: keep || (lines.length > 1 && (i === 0 || i === lines.length - 2)),
        draw: y => { if (!i && mark) mark(y + size * .98); drawLine(l, x, y + size * .98, size, color, {fit: justify ? (typeof justify === 'number' ? justify : R - x) : 0}); }}));
    }

    const isNum = t => /^[\s(+-]*((USD|AED|EUR|GBP|US\$|[$€£₹])\s*)?\d[\d,.\s]*(\s*(USD|AED|EUR|GBP|%|\/-))?\)?\*?$/i.test(t) || /^(nil|free|n\/a|tbc|included|waived)\*?$/i.test(t);
    const isDash = t => /^[\s–—-]*$/.test(t);

    function tableAtoms(tb, gap) {
      const rows = tb.rows.map(r => r.map(c => ({...c}))).filter(r => r.length);
      if (!rows.length) return;
      // A header whose other cells span two rows hides a group label under its first cell
      if (rows.length > 2 && rows[1].length === 1 && rows[0].length > 1 && rows[0].filter(c => c.rs === 2).length === rows[0].length - 1) rows[0].forEach(c => c.rs = 1);
      const n = Math.max(...rows.map(r => r.reduce((a, c) => a + c.cs, 0))), busy = rows.map(() => []);
      const cells = rows.map((r, ri) => {
        let ci = 0; const row = [];
        for (const c of r) {
          while (busy[ri][ci]) ci++;
          if (ci >= n) break;
          c.c = ci; c.cs = Math.min(c.cs, n - ci); c.rs = Math.min(c.rs, rows.length - ri); c.t = plain(c); row.push(c);
          for (let a = 0; a < c.rs; a++) for (let b = 0; b < c.cs; b++) busy[ri + a][ci + b] = true;
          ci += c.cs;
        }
        return row;
      });
      const bold = r => r.every(c => !c.t || c.runs.every(x => x.b || !x.t.trim()));
      const kinds = cells.map((r, i) => {
        const full = r.filter(c => !isDash(c.t)), a = r[0] ? r[0].t : '';
        if (i === 0 && rows.length > 1 && n > 1 && full.length > 1 && !full.slice(1).some(c => isNum(c.t)) && (bold(r) || (n > 2 && full.length === n && full.every(c => c.t.length < 40)))) return 'head';
        if (/^(grand |overall )?total\b/i.test(a)) return 'total';
        if (/^sub-?\s?total\b/i.test(a)) return 'sub';
        if (n > 1 && full.length === 1 && full[0] === r[0] && (r[0].cs > 1 || r.length === 1 || bold([r[0]])) && r.reduce((s, c) => s + c.cs, 0) === busy[i].filter(Boolean).length) return 'group';
        return 'row';
      });
      let head = kinds[0] === 'head' ? 1 : 0; // a header can be two rows deep
      if (head) { const deep = Math.max(...cells[0].map(c => c.rs)); while (head < deep && head < rows.length - 1 && cells[head].length && bold(cells[head])) kinds[head++] = 'head'; }
      const numeric = [...Array(n)].map((_, c) => {
        const v = cells.flatMap((r, i) => kinds[i] === 'head' || kinds[i] === 'group' ? [] : r.filter(x => x.c === c && x.cs === 1 && !isDash(x.t)));
        return c > 0 && v.length > 0 && v.filter(x => isNum(x.t)).length / v.length > .6;
      });
      const strong = k => k !== 'row', runsOf = (c, k) => strong(k) ? c.runs.map(r => ({...r, b: r.i && k !== 'head' ? r.b : true})) : c.runs;
      let size = 10.2, pad = 7, mins, maxs;
      const measure = () => {
        mins = Array(n).fill(18); maxs = Array(n).fill(18);
        cells.forEach((r, i) => r.forEach(c => {
          if (c.cs > 1 || kinds[i] === 'group' || (/sub|total/.test(kinds[i]) && c.c === 0)) return;
          for (const l of wrap(runsOf(c, kinds[i]), 9999, size)) { maxs[c.c] = Math.max(maxs[c.c], l.w + 2 * pad + 1); for (const w of l.words) mins[c.c] = Math.max(mins[c.c], Math.min(150, w.w) + 2 * pad); }
        }));
      };
      const sum = a => a.reduce((x, y) => x + y, 0);
      measure(); while (sum(mins) > FULL && size > 6.6) { size -= .4; pad = Math.max(3.5, pad - .6); measure(); }
      let cw = Array(n).fill(0);
      if (sum(mins) >= FULL) cw = mins.map(m => m * FULL / sum(mins));
      else if (sum(maxs) <= FULL) { const flex = maxs.map((m, i) => numeric[i] ? 0 : m); cw = maxs.map((m, i) => m + (FULL - sum(maxs)) * flex[i] / (sum(flex) || 1)); }
      else { // narrow columns get their natural width, the rest share what is left by content
        let open = [...Array(n).keys()], room = FULL;
        for (let hit = true; hit && open.length > 1;) {
          hit = false;
          for (const i of open.slice()) if (maxs[i] <= room / open.length || maxs[i] - mins[i] < 1) { if (room - maxs[i] < sum(open.filter(k => k !== i).map(k => mins[k]))) continue; cw[i] = maxs[i]; room -= maxs[i]; open = open.filter(k => k !== i); hit = true; }
        }
        const base = sum(open.map(i => mins[i])), ws = sum(open.map(i => Math.sqrt(maxs[i])));
        open.forEach(i => cw[i] = mins[i] + (room - base) * Math.sqrt(maxs[i]) / ws);
      }
      const xs = [L]; cw.forEach(w => xs.push(xs[xs.length - 1] + w));
      const lead = size * 1.27, PY = 4.6;
      const heights = cells.map((r, i) => {
        r.forEach(c => {
          const k = kinds[i]; c.e = c.c + c.cs;
          if (k === 'group') c.e = n;
          if (/sub|total/.test(k) && c.c === 0) while (c.e < n && !r.some(q => q.c === c.e && !isDash(q.t))) c.e++; // a label runs across its empty neighbours
          c.lines = isDash(c.t) ? [] : wrap(runsOf(c, k), xs[c.e] - xs[c.c] - 2 * pad, size); c.hh = c.lines.length * lead + 2 * PY;
        });
        return Math.max(lead + 2 * PY, ...r.filter(c => c.rs === 1).map(c => c.hh));
      });
      cells.forEach((r, i) => r.forEach(c => { if (c.rs > 1) { const s = sum(heights.slice(i, i + c.rs)); if (c.hh > s) heights[i + c.rs - 1] += c.hh - s; } }));
      const drawRow = i => y => {
        const k = kinds[i], h = heights[i], fill = {total: C.teal, group: C.group, head: C.title, sub: '#eef3f9'}[k];
        const from = i && cells.slice(0, i).flatMap((r, a) => r.filter(c => a + c.rs > i)); // cells that reach down into this row keep their own fill
        if (fill) for (let q = 0; q < n; q++) if (!from || !from.some(c => q >= c.c && q < c.c + c.cs)) doc.rect(xs[q], y, xs[q + 1] - xs[q] + (q < n - 1 ? .3 : 0), h).fill(fill);
        let covered = 0;
        for (const c of cells[i]) {
          if (c.c < covered) continue; covered = c.e;
          const ch = sum(heights.slice(i, i + c.rs));
          if (fill && c.rs > 1) doc.rect(xs[c.c], y + h, xs[c.e] - xs[c.c], ch - h).fill(fill);
          if (!fill || k === 'sub') doc.rect(xs[c.c], y + ch - .5, xs[c.e] - xs[c.c], .6).fill(C.soft);
          const top = y + (ch - c.lines.length * lead) / 2, num = numeric[c.c] && c.cs === 1;
          c.lines.forEach((l, j) => drawLine(l, xs[c.c] + pad, top + j * lead + size * .95, size, k === 'total' || k === 'head' ? C.white : k === 'group' || k === 'sub' ? C.title : C.ink, num && k !== 'head' ? {right: xs[c.e] - pad} : num ? {center: (xs[c.c] + xs[c.e]) / 2} : {}));
        }
      };
      const id = ++ids, headH = sum(heights.slice(0, head)), drawHead = y => { for (let k = 0; k < head; k++) { drawRow(k)(y); y += heights[k]; } };
      const joined = i => cells.slice(0, i + 1).some((r, a) => r.some(c => a + c.rs - 1 > i));
      cells.forEach((r, i) => add({gap: i ? 0 : gap, h: heights[i], draw: drawRow(i), group: id, groupH: sum(heights), after: i === cells.length - 1 ? 5 : 0,
        keepNext: i < cells.length - 1 && (cells.length <= 7 || i < head + 1 || i === cells.length - 2 || kinds[i] === 'group' || joined(i) || /sub|total/.test(kinds[i + 1])), repeat: head && i >= head ? {h: headH, draw: drawHead} : null}));
    }


    // ---- the agreement, part by part ----
    const TAB = 25;
    function section(n, t, {gap = 24, size = 15, label = t} = {}) { // numbered heading across the page
      const ls = wrap([{t}], FULL - TAB - 12, size, 'sBold'), h = Math.max(TAB, ls.length * size * 1.25) + 6, id = 's' + n;
      add({k: 'h2', label, num: n, dest: id, gap, h, after: 8, keepNext: true, draw: y => { doc.addNamedDestination(id, 'XYZ', null, y - 14, null); doc.rect(L, y, TAB, TAB).fill(C.teal); say(n + '.', L + TAB / 2 + .6, y + 17.4, 'sBold', 13.4, C.white, {center: true}); ls.forEach((l, i) => drawLine(l, L + TAB + 12, y + 18 + i * size * 1.25, size, C.title)); doc.rect(L + TAB, y + TAB - .7, FULL - TAB, .7).fill(C.soft); doc.outline.addItem(n + '. ' + t); }});
    }
    const tick = (x, y, s, on) => { doc.lineWidth(.9).strokeColor(on ? C.teal : C.sub3); if (on) { doc.rect(x, y, s, s).fill(C.teal); doc.lineWidth(1.25).strokeColor(C.white).moveTo(x + s * .22, y + s * .52).lineTo(x + s * .43, y + s * .73).lineTo(x + s * .8, y + s * .27).stroke(); } else doc.rect(x, y, s, s).stroke(); };
    const cross = (x, y, s) => doc.lineWidth(1.2).strokeColor('#9b3b3b').moveTo(x, y).lineTo(x + s, y + s).moveTo(x + s, y).lineTo(x, y + s).stroke();
    const PLAINLIST = new Set([K.SUB.summary, K.SUB.needs, K.SUB.client, K.SUB.assumptions, K.SUB.next, K.SUB.timeline]);
    function flow(list, style, first = 'h2') { // the client's own text; style: scope, out or fees
      let prev = first, inScope = style === 'scope'; const counters = [];
      for (const b of list) {
        if (b.k !== 'li') counters.length = 0;
        const t = b.runs ? plain(b) : '', colon = /:$/.test(t);
        if (b.k === 'h3') { if (style === 'scope') inScope = !PLAINLIST.has(t); textAtoms(wrap([{t}], FULL, 12, 'sBold'), {gap: prev === 'h2' ? 0 : 13, size: 12, lead: 15.4, color: C.sub, keep: true, justify: false}); atoms[atoms.length - 1].after = 3; }
        else if (b.k === 'p' && K.blank(b)) add({gap: /^h/.test(prev) ? 2 : 9, h: 22, after: 3, draw: y => final ? say({[K.BLANK.C]: 'Fees: to be confirmed', [K.BLANK.D]: 'Payment terms: to be confirmed'}[t] || 'To be confirmed', L, y + 13, 'sIt', S, C.note) : gapNote(t, L, y + 1, 11.4, FULL)});
        else if (b.k === 'p' && b.runs.every(r => r.b || !r.t.trim()) && t.length < 90 && !/[.;,]$/.test(t)) { textAtoms(wrap([{t}], FULL, S, 'sBold'), {gap: /^h/.test(prev) ? 0 : 9, color: C.sub3, keep: true, justify: false}); atoms[atoms.length - 1].after = 1.5; prev = 'h4'; continue; }
        else if (b.k === 'p') {
          const note = /^\s*(\*|note\b|\(\*)/i.test(t) && b.runs.every(r => r.i || r.b || r.t.length < 3);
          const ls = wrap(b.runs, FULL, note ? 9.6 : S), last = atoms[atoms.length - 1];
          if (note && last && last.group) { last.keepNext = true; const extra = 12 + ls.length * 12.4; for (const a of atoms) if (a.group === last.group) a.groupH += extra; } // a note stays under its table
          textAtoms(ls, {gap: /^h/.test(prev) ? 0 : 7.5, keep: prev === 'h2' && ls.length < 5, ...(note ? {size: 9.6, lead: 12.4, color: C.note} : {})});
          if (colon) atoms[atoms.length - 1].keepNext = true;
        } else if (b.k === 'li') {
          const lvl = Math.min(3, b.lvl), x = L + 21 + lvl * 20;
          counters.length = lvl + 1; counters[lvl] = b.ord ? (counters[lvl] || 0) + 1 : 0;
          const num = counters[lvl], on = inScope, mark = b.ord ? y => say(num + '.', x - 6, y, 'sBold', S, C.teal, {right: true}) : y => !lvl && on ? tick(x - 19, y - 8.6, 9.6, true) : !lvl && style === 'out' ? cross(x - 17.4, y - 7, 6.4) : lvl % 2 ? doc.circle(x - 10.4, y - 3.2, 1.6).lineWidth(.7).strokeColor(C.ink).stroke() : doc.circle(x - 11, y - 3.3, 1.9).fill(C.teal);
          textAtoms(wrap(b.runs, R - x, S), {x, gap: prev === 'li' ? 4 : /^h/.test(prev) ? 0 : 4.5, mark, item: ++ids});
          if (colon) atoms[atoms.length - 1].keepNext = true;
        } else if (b.k === 'table') tableAtoms(b, /^h/.test(prev) ? 2 : 8);
        else if (b.k === 'break') add({brk: true});
        prev = b.k;
      }
    }
    // Sections 4 to 13: the heading stands beside its text, so the lines stay short and each clause is easy to find
    const SX = 186, SW = R - SX, LS = 10.3, LL = 14.1;
    function clause(s) {
      const from = atoms.length, hl = wrap([{t: s.head}], SX - L - TAB - 22, 12.6, 'sBold'), hh = Math.max(TAB, hl.length * 15.6) + 4;
      const head = y => { doc.addNamedDestination('s' + s.n, 'XYZ', null, y - 14, null); doc.rect(L, y - 1, FULL, .7).fill(C.soft); doc.rect(L, y - 1, TAB, TAB).fill(C.title); say(s.n + '.', L + TAB / 2 + .6, y + 16.2, 'sBold', 13, C.white, {center: true}); hl.forEach((l, i) => drawLine(l, L + TAB + 10, y + 15.8 + i * 15.6, 12.6, C.title)); doc.outline.addItem(s.n + '. ' + s.head); };
      let first = true; const text = (runs, o = {}) => { const x = SX + (o.in || 0), ls = wrap(runs, R - x, o.size || LS); ls.forEach((l, i) => { const top = first, lead = o.lead || LL; first = false; add({...(top ? {k: 'h2', label: s.head, num: s.n, dest: 's' + s.n} : {}), gap: top ? 20 : i ? 0 : o.gap || 7, h: lead + (top ? 5 : 0), keepNext: i === 0 && ls.length > 1 || i === ls.length - 2, draw: y => { if (top) head(y); if (!i && o.mark) o.mark(y + (top ? 5 : 0) + (o.size || LS) * .98); drawLine(l, x, y + (top ? 5 : 0) + (o.size || LS) * .98, o.size || LS, o.color || C.ink); }}); }); };
      let count = 0; const only = () => { if (first) { first = false; add({k: 'h2', label: s.head, num: s.n, dest: 's' + s.n, gap: 20, h: hh, keepNext: true, draw: head}); } };
      if (s.body.length === 0) only();
      for (const b of s.body) {
        if (b.k !== 'li') count = 0;
        if (b.k === 'table') { only(); tableAtoms(b, 10); } // an extra point holds what the team put there
        else if (b.k === 'li') { const lvl = Math.min(3, b.lvl || 0), x = 14 + lvl * 14, num = b.ord ? ++count : 0; text(b.runs, {in: x, gap: 4, mark: y => num ? say(num + '.', SX + x - 4, y, 'sBold', LS, C.teal, {right: true}) : doc.circle(SX + x - 8, y - 3.2, 1.8).fill(C.teal)}); }
        else if (b.k) { const t = plain(b); if (t) text(final && /^\[[^\]]*\]$/.test(t) ? [{t: 'To be confirmed', i: true}] : b.k === 'h3' ? [{t, b: true}] : b.runs); }
        else if (typeof b === 'string') text([{t: b}]); else if (b.b) text([{t: b.b, b: true}, {t: b.t}]);
        else if (b.lists) { atoms[atoms.length - 1].keepNext = true; kyc(b.lists); } else textAtomsNote(b.note);
      }
      const own = atoms.slice(from), all = own.reduce((a, x) => a + x.gap + x.h, 0); let sum = 0;
      for (const a of own) { if (a === own[own.length - 1]) break; sum += a.h + a.gap; if (all < 150 || sum < hh + 6) a.keepNext = true; }
      if (all - 20 < hh) own[own.length - 1].after = hh - all + 20; // a heading of several lines beside a short text
    }
    const textAtomsNote = t => { wrap([{t, i: true}], FULL, 9.8).forEach((l, i, ls) => add({gap: i ? 0 : 11, h: 13, keepNext: i < ls.length - 1, draw: y => drawLine(l, L, y + 9.6, 9.8, C.note)})); };
    // two tick lists side by side, row by row, so they can run over a page
    function kyc(lists) {
      const cw = (FULL - 16) / 2, tw = cw - 42, xs = [L, L + cw + 16], heads = lists.map(l => wrap([{t: l.head}], cw - 24, 10.6, 'sBold')), rows = Math.max(...lists.map(l => l.items.length)), hh = Math.max(...heads.map(x => x.length)) * 13.6 + 15;
      const lines = lists.map(l => l.items.map(t => wrap([{t}], tw, 9.9)));
      const top = y => xs.forEach((x, c) => { doc.rect(x, y, cw, hh).fill(C.tint); doc.rect(x, y, cw, 2.4).fill(c ? C.sub3 : C.teal); heads[c].forEach((l, i) => drawLine(l, x + 12, y + 18 + i * 13.6, 10.6, C.sub)); });
      add({gap: 12, h: hh, keepNext: true, draw: top});
      for (let r = 0; r < rows; r++) {
        const h = Math.max(...lines.map(l => l[r] ? l[r].length : 0)) * 12.9 + 11;
        add({h, keepNext: r < 1 || r >= rows - 2 && r < rows - 1, repeat: {h: hh, draw: top}, draw: y => xs.forEach((x, c) => { doc.save().rect(x, y, cw, h).fill('#f7f9fc').restore(); const it = lines[c][r]; if (!it) return; if (r) doc.rect(x + 12, y, cw - 24, .5).fill(C.line); tick(x + 12, y + 7.2, 10, false); it.forEach((l, i) => drawLine(l, x + 31, y + 15.6 + i * 12.9, 9.9, C.ink)); })});
      }
    }
    // acceptance: the wording and both signature columns always stand together
    function acceptance() {
      const E = K.END, ls = wrap([{t: part.X.length ? E.text.replace('Sections 4 through 13', 'Sections 4 through ' + (K.FIRST - 1 + part.X.length)) : E.text}], FULL, S), cw = (FULL - 18) / 2, name = f.company || f.client, h = 156;
      add({k: 'h2', label: E.head, dest: 'send', gap: 26, h: 30, after: 6, keepNext: true, draw: y => { doc.addNamedDestination('send', 'XYZ', null, y - 14, null); doc.save().rect(L, y, FULL, 28).clip(); doc.rect(L, y, FULL, 28).fill(C.deep); doc.rect(L, y + 1, FULL, 26).clip(); waves(L + 150, R, y + 14, 11, 12, 5, ['#1f7f79', '#2a5c93'], .85); doc.restore(); say(E.head, L + 12, y + 19.4, 'sBold', 15, C.white); doc.outline.addItem(E.head); }});
      textAtoms(ls, {gap: 0, keep: true}); atoms[atoms.length - 1].after = 12;
      add({h, group: ++ids, groupH: h, draw: y => [0, 1].forEach(i => {
        const x = L + i * (cw + 18), a = x + 12, b = x + cw - 12, rule = (from, yy) => doc.rect(from, yy, b - from, .7).fill(C.ink), hl = wrap([{t: i ? E.them : E.us}], cw - 24, 10.4, 'sBold');
        doc.rect(x, y, cw, h).fill(C.white); doc.rect(x, y, cw, 36).fill(C.tint); doc.lineWidth(.7).strokeColor(C.grid).rect(x, y, cw, h).stroke(); doc.rect(x, y, cw, 2.4).fill(i ? C.sub3 : C.teal);
        hl.forEach((l, j) => drawLine(l, a, y + (hl.length > 1 ? 16.5 : 22.5) + j * 12.4, 10.4, C.title));
        if (!i) { const w = say(E.sign + ' ', a, y + 98, 'sReg', 10.4, C.ink); rule(a + w, y + 99.5); const w2 = say(E.date + ' ', a, y + 136, 'sReg', 10.4, C.ink); rule(a + w2, y + 137.5); }
        else { if (name) small(name, a, y + 56, cw - 24, 11.4, C.title, 'sBold'); else if (!final) gapNote(E.name, a, y + 44, 8.6); rule(a, y + 99.5); const w = say(E.date + ' ', a, y + 136, 'sReg', 10.4, C.ink); rule(a + w, y + 137.5); say(E.when, b, y + 134.5, 'sReg', 8.6, '#98a5b5', {right: true}); }
      })});
    }
    function addressed() { // section 1
      section('1', K.ONE.head); textAtoms(wrap([{t: K.ONE.intro}], FULL, S), {gap: 0, keep: true}); atoms[atoms.length - 1].after = 7;
      const lw = Math.max(...K.ONE.fields.map(r => width(r[1], 'sBold', S))) + 26;
      K.ONE.fields.forEach(([k, label, hint], i, all) => {
        const v = k === 'company' ? [f.position, f.company].filter(Boolean).join(', ') : f[k], ls = v ? wrap([{t: v}], FULL - lw - 10, S + .3) : [], h = Math.max(1, ls.length) * LEAD + 9;
        add({h, keepNext: i < all.length - 1, draw: y => { doc.rect(L, y, lw, h).fill(C.tint); doc.rect(L, y, FULL, .6).fill(C.line); if (i === all.length - 1) doc.rect(L, y + h, FULL, .6).fill(C.line); say(label, L + 10, y + 14.6, 'sBold', S, C.title); ls.forEach((l, j) => drawLine(l, L + lw + 10, y + 14.6 + j * LEAD, S + .3, C.ink)); if (!v) { if (k === 'company' && f.client) say('Not given', L + lw + 10, y + 14.6, 'sIt', S, C.note); else gapNote(hint, L + lw + 8, y + 2.6, S); } }});
      });
    }
    function compose(k) {
      squeeze = k; S = 10.7 - (1 - k) * 4; LEAD = 13.9 * (.4 + .6 * k); atoms.length = 0;
      addressed();
      section('2', K.MAIN.A); if (photos.offer || slots) add({gap: 0, h: 128, after: 9, keepNext: true, draw: y => photos.offer ? photo(photos.offer, L, y, FULL, 128) : emptySlot('Photo space: for this service', L, y, FULL, 128)});
      flow(part.A, 'scope');
      add({k: 'sub', gap: 19, h: 21, after: 6, keepNext: true, draw: y => { say(K.MAIN.B, L, y + 14, 'sBold', 13.6, C.sub); doc.rect(L, y + 20, FULL, .7).fill(C.soft); }}); flow(part.B, 'out');
      section('3', K.MAIN.C); flow(part.C, 'fees');
      // Short lists stay whole; longer ones never leave a single item behind or carry one over
      for (let i = 0; i < atoms.length; i++) {
        if (!atoms[i].item) continue;
        let j = i; while (j < atoms.length - 1 && atoms[j + 1].item) j++;
        const run = atoms.slice(i, j + 1), names = [...new Set(run.map(a => a.item))];
        run.forEach((a, n) => { if (n < run.length - 1 && (run.length <= 6 || a.item === names[0] || a.item === names[names.length - 2])) a.keepNext = true; });
        i = j;
      }
      K.STD.forEach(clause); part.X.map(s => final && /^\[.*\]$/.test(s.head) ? {...s, head: 'Additional Terms'} : s).forEach(clause); acceptance();
    }

    // ---- where everything goes: worked out first, drawn after ----
    function plan(top) {
      const out = [], gaps = []; let y = top, page = 0;
      const next = () => { gaps.push(Math.round(BOT - y)); page++; y = TOP; };
      const extent = (list, at) => { for (const a of list) at += (at > TOP ? a.gap : 0) + a.h + (a.after || 0); return at; };
      for (let i = 0; i < atoms.length;) {
        if (atoms[i].brk) { if (i < atoms.length - 1 && y > TOP + 1) next(); i++; continue; }
        let j = i; while (atoms[j].keepNext && j < atoms.length - 1 && !atoms[j + 1].brk) j++;
        let chunk = atoms.slice(i, j + 1), end = extent(chunk, y);
        // move a whole table rather than split it, unless that would leave most of a page empty
        const at = chunk.findIndex((a, k) => a.group && (i + k === 0 || atoms[i + k - 1].group !== a.group));
        if (at >= 0 && y > TOP + 1) {
          const g = chunk[at], whole = extent(chunk.slice(0, at), y) + g.gap + g.groupH, fits = extent(chunk.slice(0, at), TOP) + g.gap + g.groupH <= BOT;
          if (whole > BOT && fits && BOT - y < (BOT - TOP) * .5) end = BOT + 1;
        }
        if (end > BOT && y > TOP + 1) next();
        if (extent(chunk, y) > BOT) chunk = [atoms[i]]; // taller than a page: let it break
        for (const a of chunk) {
          if (y > TOP + 1) y += a.gap; else if (a.repeat) { out.push({page, y, draw: a.repeat.draw}); y += a.repeat.h; }
          out.push({page, y, draw: a.draw, a}); y += a.h + (a.after || 0);
        }
        i += chunk.length;
      }
      return {out, gaps, pages: page + 1, lastY: y};
    }

    cover(); profile(); newPage();
    let y = TOP + 6;
    const tl = wrap([{t: K.TITLE}], FULL, 19, 'sBold'); tl.forEach((l, i) => drawLine(l, L, y + 16 + i * 24, 19, C.title));
    y += tl.length * 24 + 6;
    const rx = L + say('Reference No.: ', L, y + 10, 'sReg', 11, C.note); let ex = rx; if (f.ref) ex += say(f.ref, rx, y + 10, 'sBold', 11, C.ink); else { gapNote('[ENG-YYYY-XXXX]', rx, y - 2.6, 10); ex += final ? width('To be confirmed', 'sIt', 10) + 4 : width('[ENG-YYYY-XXXX]', 'sBold', 10) + 12; }
    ex += say('  |  Date: ', ex, y + 10, 'sReg', 11, C.note); if (f.date) say(LONG(f.date), ex, y + 10, 'sBold', 11, C.ink); else gapNote('[DD Month YYYY]', ex, y - 2.6, 10);
    y += 24;

    // contents, then the sections
    const rows = Math.ceil((K.STD.length + 4 + part.X.length) / 2), tocY = y, tocH = 34 + rows * 17.4 + 8;
    const fit = k => { compose(k); return {...plan(y + tocH), k}; };
    // Tighten the spacing a little when that avoids a nearly empty last page or a big hole in the middle
    const flaws = p => (p.pages > 1 && p.lastY - TOP < (BOT - TOP) * .3 ? 300 : 0) + p.gaps.reduce((a, g) => a + Math.max(0, g - 120), 0) + (1 - p.k) * 700;
    let best = fit(1);
    for (const k of [.96, .92, .88]) { if (flaws(best) <= (1 - k) * 700) break; const p = fit(k); if (flaws(p) < flaws(best)) best = p; }
    if (squeeze !== best.k) compose(best.k), Object.assign(best, plan(y + tocH));
    {
      const cw = (FULL - 24 - 34) / 2; doc.rect(L, tocY, FULL, tocH - 8).fill('#f3f7fb'); doc.rect(L, tocY, 3, tocH - 8).fill(C.teal); say('Contents', L + 14, tocY + 19, 'sBold', 12.4, C.title);
      best.out.filter(o => o.a && o.a.k === 'h2').forEach((o, i) => {
        const x = L + 14 + Math.floor(i / rows) * (cw + 32), by = tocY + 39 + (i % rows) * 17.4, pg = String(o.page + 3), pw = width(pg, 'sBold', 10.4), nw = o.a.num ? 20 : 0;
        if (nw) say(o.a.num + '.', x, by, 'sBold', 10.4, C.teal); const tw = say(o.a.label, x + nw, by, 'sReg', 10.4, C.ink); say(pg, x + cw, by, 'sBold', 10.4, C.title, {right: true});
        doc.save().lineWidth(.7).strokeColor(C.soft).dash(.7, {space: 2.6}).moveTo(x + nw + tw + 6, by - 1.5).lineTo(x + cw - pw - 6, by - 1.5).stroke().undash().restore();
        doc.goTo(x, by - 11, cw, 15, o.a.dest);
      });
    }
    let on = 0; for (const o of best.out) { while (on < o.page) { newPage(); on++; } o.draw(o.y); }
    const {gaps, lastY} = best;
    const {count: pages} = doc.bufferedPageRange();
    for (let p = 0; p < pages; p++) { doc.switchToPage(p); const w = say(String(pages), R, 769.5, 'sBold', 10, C.ink, {right: true}), w2 = say(' of ', R - w, 769.5, 'sReg', 10, C.ink, {right: true}), w3 = say(String(p + 1), R - w - w2, 769.5, 'sBold', 10, C.ink, {right: true}); say('Page ', R - w - w2 - w3, 769.5, 'sReg', 10, C.ink, {right: true});
      if (p > 1) { let t = NAME; const tail = f.ref ? '  |  ' + clean(f.ref) : '', room = 400 - width(tail, 'sReg', 9); if (width(t, 'sReg', 9) > room) { while (width(t + '…', 'sReg', 9) > room) t = t.slice(0, -1); t = t.trimEnd() + '…'; } say(t + tail, L, 769.5, 'sReg', 9, C.note); } }
    doc.end();
    return {blob: await done, pages, missing: [...missing], gaps, lastY, squeeze: best.k, flow: best.out};
  }
  return {build, LONG};
})();
