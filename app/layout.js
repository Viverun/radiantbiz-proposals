// Lays the engagement agreement out on the RadiantBiz letterhead and returns a PDF. Everything runs in the browser.
window.PS_LAYOUT = (() => {
  const W = 595.28, H = 841.89, L = 42.6, R = 560, FULL = R - L, TOP = 86, BOT = 750;
  const C = {title: '#17365d', head: '#1f497d', rule: '#4f81bd', soft: '#b8cce4', ink: '#111111', note: '#3f4a57', tint: '#e4ecf5', group: '#eaf4f2', grid: '#8ea2ba', teal: '#177e76', white: '#ffffff', deep: '#0f2a45', sub: '#1d3557', sub3: '#2b4c7e', gap: '#8a5200', gapbg: '#fdf4df', gapline: '#d9a441', line: '#d5deea'};
  const P = window.PS_PARSE, B = window.PS_BRAND, NAME = 'Engagement Agreement for DIFC Corporate Services', plain = b => P.text(b.runs).trim();

  // About RadiantBiz: wording from radiantbizdifc.com (Home, About us and Leadership pages, read 1 January 2027)
  const PROFILE = {
    lead: 'RadiantBiz DIFC is the Dubai International Financial Centre arm of the RadiantBiz Group. It is a DIFC-licensed and DFSA-registered corporate service provider.',
    left: ['We advise entrepreneurs, family offices, investment companies, foundations and regulated financial firms that are entering the UAE through DIFC.',
      'Our range lets us take a client from structuring through hiring and ongoing compliance, without passing them between separate vendors.'],
    right: ['RadiantBiz started from a 100 sq ft office in Dubai and grew by doing what most setup firms avoided. Alongside each license, it took responsibility for the corporate bank account. Clients came for company formation and stayed because their accounts were opened, and their compliance was handled.'],
    stats: [['10,000+', 'sq ft of office space'], ['150+', 'Group professionals'], ['4', 'Countries with offices'], ['164+', 'Countries served']],
    quote: '“Strong businesses are built on more than ambition. They need the right structure, trusted banking relationships and a foundation that supports long-term growth.”',
    by: 'Rizwan Ansari', role: 'Founder & Chairman, RadiantBiz Group',
    bio: 'Over 21 years of professional experience, including senior roles at Standard Chartered, Barclays, Dubai Islamic Bank, ADCB, Mashreq Bank and National Bank of Abu Dhabi.',
    services: [['Corporate service provider', 'DIFC entity formation, corporate administration and statutory compliance.', 'Entity formation, ROC filings, banking and operational setup'],
      ['Management consulting', 'Strategic advisory for market entry, financial infrastructure and cross-border growth.', 'Regulatory business plans, banking advisory, operational restructuring'],
      ['Compliance and risk management', 'Governance-led regulatory frameworks to protect your DIFC operations.', 'DFSA approvals, AML and risk frameworks, compliance monitoring'],
      ['Executive search', 'Specialist leadership recruitment aligned with DIFC and DFSA requirements.', 'C-suite and board search, key control roles, leadership due diligence'],
      ['Employment', 'Specialist talent acquisition and onboarding support for businesses in DIFC.', 'Professional recruitment, candidate screening, DIFC onboarding']]
  };
  const CARD = { // the cover: facts from the foot of radiantbizdifc.com and its About us page
    line: 'A DIFC-licensed and DFSA-registered corporate service provider',
    facts: [['Licensed in DIFC', 'CL14678', 'License No.'], ['Registered with DFSA', 'F013369', 'Reference No.'], ['The Group', '150+', 'Professionals'], ['Offices in', '4 countries', 'UAE, UK, KSA and India']]
  };
  const GLOBAL = {
    label: 'Our Global Presence', head: 'Rooted in Dubai. Connected Globally.',
    text: 'With offices in the UAE, United Kingdom, India and Saudi Arabia, RadiantBiz combines local expertise with international reach, helping businesses establish, structure and expand across global markets.',
    offices: [['fuae', 'United Arab Emirates', 'UAE Headquarters'], ['fuk', 'London', 'United Kingdom'], ['fksa', 'Saudi Arabia', 'KSA Office'], ['find', 'India', 'India Office']],
    line: 'One advisory group. Multiple markets. A connected approach to international business growth.',
    markets: 'International Markets We Support', about: 'Our advisory network supports company formation and corporate structuring across key business jurisdictions.',
    list: [['ae', 'UAE'], ['sa', 'Saudi Arabia'], ['om', 'Oman'], ['qa', 'Qatar'], ['sg', 'Singapore'], ['hk', 'Hong Kong'], ['my', 'Malaysia (Labuan)'], ['gb', 'United Kingdom'], ['vg', 'British Virgin Islands'], ['sc', 'Seychelles'], ['ky', 'Cayman Islands'], ['mu', 'Mauritius']]
  };
  const LEADERS = {
    label: 'Leadership', head: 'Backed with Strong Leadership',
    text: 'Rizwan leads a team of specialist consultants who handle each part of an engagement, from regulatory filings to bank account applications. Every client still gets a one-on-one relationship with senior leadership, supported by measurable systems and structured processes. The result is regulatory alignment, consistent execution, and businesses built to last across a wide range of industries.',
    people: [['rizwan', 'Rizwan Ansari', 'Founder'], ['aamir', 'Ahmad Aamir', 'Director'], ['salman', 'Salman Ansari', 'Senior Executive Officer (SEO)'], ['samira', 'Samira Ebrahimi', 'Business Consultant']],
    quote: '“Our leadership is built to help ambitious enterprises thrive in the DIFC—combining regulatory precision, strategic foresight, and seamless execution to deliver lasting institutional value.”',
    by: 'Rizwan Ansari', role: 'Founder', stats: [['8k+', 'Successful Partnerships'], ['21+', 'Years of Experience']]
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
    const even = (list, w, size, font = 'sReg') => { while (list.some(t => width(clean(t), font, size) > w) && size > 6) size -= .1; return size; }; // one size for a row of labels
    const small = (t, x, y, w, size, color = C.ink, font = 'sReg') => { while (width(clean(t), font, size) > w && size > 6) size -= .25; say(t, x, y, font, size, color); };

    // ---- cover ----
    function cover() {
      newPage();
      const y0 = 84, y1 = 486, h = y1 - y0, own = photos.cover, ph = 196;
      doc.save().rect(0, y0, W, h).clip(); doc.rect(0, y0, W, h).fill(C.deep);
      if (own) { photo(own, 0, y0, W, ph); doc.rect(0, y0 + ph, W, h).fill(C.deep); waves(0, W, y0 + ph, 11, 11, 3, ['#2d9f95', '#5f8fc4'], .8); }
      else { const pw = W * 1.17, pih = pw * 1269 / 1600; doc.image(window.PS_COVER, W - pw + 6, y1 - pih, {width: pw}); }
      doc.restore(); doc.rect(0, y1 + 3, W, 60).fill(C.white); doc.rect(0, y1, W, 4).fill(C.teal);
      // the title runs across the page, the line about RadiantBiz and the services stand beside the picture
      const base = own ? y0 + ph + 60 : y0 + 54, title = 'ENGAGEMENT AGREEMENT'; let tz = 46; while (width(title, 'sBold', tz) + title.length * .4 > FULL) tz -= .25;
      say(title, L - 1, base, 'sBold', tz, C.white, {track: .4}); doc.rect(L, base + 13, 64, 3).fill(own ? '#2d9f95' : '#7fd3cb');
      let y = base + 34, two = 0; if (subject) { let q = 15, ls; do { ls = wrap([{t: subject}], FULL, q, 'sIt'); q -= .5; } while (ls.length > 1 && q > 11.5); ls.slice(0, 2).forEach((l, i) => drawLine(l, L, y + i * 18, q + .5, C.white)); two = ls.length > 1; y += Math.min(2, ls.length) * 17.5; }
      if (!two) { say(CARD.line, L, y, 'sReg', 11.6, '#e3f4f1'); y += 18; }
      const names = PROFILE.services.map(x => x[0]);
      if (own) { const cw = FULL / 3; names.forEach((t, i) => { const x = L + (i % 3) * cw, v = y + 12 + Math.floor(i / 3) * 21; doc.rect(x, v - 6.4, 5, 5).fill(MINT); say(t, x + 13, v, 'sReg', 10.8, C.white); }); }
      else { const pw = 186, rh = 23.4, hh = 31 + names.length * rh; y = Math.max(y + 4, 211); doc.save().rect(L, y, pw, hh).fillOpacity(.62).fill('#0b4a55').restore(); doc.rect(L, y, 3, hh).fill('#7fd3cb'); say('What we do', L + 15, y + 20, 'sBold', 12, '#bfeae4');
        names.forEach((t, i) => { const v = y + 28 + i * rh; doc.save().rect(L + 15, v, pw - 27, .5).fillOpacity(.35).fill(C.white).restore(); small(t, L + 15, v + 15.6, pw - 27, 11, C.white); }); }
      // who it is for, who made it, and when: two columns on the same four lines, and every place is shown, filled or not
      const rx = 366, lw = 300, rw = R - rx, top = y1 + 10, rh = 45.5, job = [f.position, f.company].filter(Boolean).join(', '), cell = (row, x, w, label, v, hint, zv = 13, none) => {
        const cy = top + row * rh; if (row) doc.rect(x, cy, w, .7).fill(C.soft); say(label, x, cy + 15, 'sReg', 10, C.teal);
        if (v) small(v, x, cy + 33, w - 4, zv, C.title, 'sBold'); else if (none) say(none, x, cy + 32, 'sIt', 11, C.note); else gapNote(hint, x, cy + 18.5, 10.6); };
      cell(0, L, lw, 'Prepared for', f.client || (f.company && !f.client ? f.company : ''), '[Full Name of Person Inquiring]', 18); cell(0, rx, rw, 'Reference No.', f.ref, '[ENG-YYYY-XXXX]');
      cell(1, L, lw, 'Title / Company', f.client || !f.company ? job : f.position, '[Title / Company, if applicable]', 13, f.client || f.company ? 'Not given' : ''); cell(1, rx, rw, 'Date', LONG(f.date), '[DD Month YYYY]');
      cell(2, L, 178, 'Email', f.email, '[Email Address]', 12); cell(2, L + 178, lw - 178, 'Phone', f.phone, '[Phone No.]', 12); cell(2, rx, rw, 'Valid until', LONG(f.valid), '[DD Month YYYY]');
      const by = [f.consultant, f.role].filter(Boolean).join(', '); cell(3, L, lw, 'Prepared by', by || (final ? 'RadiantBiz Corporate Services (DIFC) Limited' : ''), '[Consultant Name, Role]'); cell(3, rx, rw, 'Contact', 'info@radiantbizdifc.com', '', 12);
      // RadiantBiz in four facts
      const sy = 686, sh = 66, cw = FULL / 4, z = even(CARD.facts.map(x => x[1]), cw - 20, 13, 'sBold'), zs = even(CARD.facts.map(x => x[2]), cw - 20, 9.6); doc.rect(L, sy, FULL, sh).fill(SAGE); doc.rect(L, sy, FULL, 2.4).fill(C.teal);
      CARD.facts.forEach(([a, b, c], i) => { const x = L + i * cw; if (i) doc.rect(x, sy + 16, .7, sh - 30).fill('#c5d6d3'); say(a, x + 12, sy + 20, 'sReg', 9.6, C.teal); say(b, x + 12, sy + 38, 'sBold', z, C.title); say(c, x + 12, sy + 52.5, 'sReg', zs, C.note); });
    }
    // what the notes did not give: always marked, never guessed
    // The PDF that is saved says so in plain words, without brackets
    function gapNote(t, x, y, size = S, w = 0) { if (final) { say('To be confirmed', w ? x : x + 2, y + size * 1.14, 'sIt', Math.min(size, 12), C.note); return size * 1.62; } const tw = w || width(clean(t), 'sBold', size) + 12, h = size * 1.62; doc.save().rect(x, y, tw, h).fill(C.gapbg); doc.lineWidth(.7).strokeColor(C.gapline).dash(2.2, {space: 1.8}).rect(x, y, tw, h).stroke().undash().restore(); say(t, x + 6, y + size * 1.14, 'sBold', size, C.gap); return h; }

    // ---- pages about RadiantBiz: each is a stack of blocks, and the space left over is shared out between them, so a page always reaches its foot ----
    const PIC = window.PS_PICS, tall = (t, w, font, size, lead) => wrap([{t}], w, size, font).length * lead, SAGE = '#eef3f2', LIGHT = '#dbe6f2', MINT = '#8fd3ca';
    function stack(top, blocks, most = 30) { // [height, draw, gap above, how much of the spare height the block itself may take]
      const used = blocks.reduce((a, b) => a + b[0] + (b[2] || 0), top), grow = blocks.reduce((a, b) => a + (b[3] || 0), 0); if (window.PS_DEBUG) console.log('spare', Math.round(BOT - used)); let spare = Math.max(0, BOT - used); const g = Math.min(spare, grow); spare -= g;
      const n = blocks.filter(b => b[2]).length, each = Math.min(most, spare / (n || 1)); let y = top;
      for (const [h, draw, gap = 0, own = 0] of blocks) { y = Math.round(y + gap + (gap ? each : 0)); const e = grow ? g * own / grow : 0; draw(y, h + e); y += h + e; }
      return y;
    }
    const label = (t, x, y) => { doc.save().translate(x + 4, y - 3.4).rotate(45).rect(-3, -3, 6, 6).fill(C.teal).restore(); say(t, x + 14, y, 'mSemi', 9.4, C.teal); };
    const headline = (t, x, y, w, size = 25) => { while (width(t, 'sBold', size) > w) size -= .5; say(t, x, y, 'sBold', size, C.title); doc.rect(x, y + 13, 64, 3).fill(C.teal); };
    function figures(list, x, y, w, h) { const cw = w / list.length; doc.rect(x, y, w, h).fill(SAGE); list.forEach(([a, b], i) => { const cx = x + i * cw; if (i) doc.rect(cx, y + 12, .7, h - 24).fill('#c5d6d3'); say(a, cx + cw / 2, y + h / 2 + 1, 'sBold', 21, C.teal, {center: true}); say(b, cx + cw / 2, y + h / 2 + 17, 'sReg', 10, C.note, {center: true}); }); }
    function profile() {
      newPage();
      const gut = 26, cw = (FULL - gut) / 2, bs = 10.8, bl = 15, col = (a, x, y, w) => a.reduce((q, t) => para(t, x, q, w, 'sReg', bs, bl, C.ink) + 8, y), colH = a => a.reduce((q, t) => q + tall(t, cw, 'sReg', bs, bl) + 8, -8);
      const px = 168, qx = L + px + 4, qw = R - qx - 18, qs = 13.8, ql = 19.4, bh = tall(PROFILE.quote, qw, 'sIt', qs, ql), th = tall(PROFILE.bio, qw, 'sReg', 9.6, 13.4), fh = 15 + bh + 46 + 10 + th + 14, sw = 188, rows = PROFILE.services.length;
      stack(88, [
        [34, y => headline('About RadiantBiz DIFC', L, y + 21, FULL, 27)],
        [tall(PROFILE.lead, FULL, 'sBold', 13.6, 18.8), y => para(PROFILE.lead, L, y, FULL, 'sBold', 13.6, 18.8, C.sub), 14],
        [Math.max(colH(PROFILE.left), colH(PROFILE.right)), y => { col(PROFILE.left, L, y, cw); col(PROFILE.right, L + cw + gut, y, cw); }, 12],
        [48, (y, h) => figures(PROFILE.stats, L, y, FULL, h), 14, 10],
        // the founder: photo, quote, name and title in one block
        [fh, (y, h) => {
          doc.save().rect(L, y, FULL, h).clip(); doc.rect(L, y, FULL, h).fill('#14304c'); rosette(R, y + h, [[150, 30, 14, 8, '#2a6096'], [88, 26, 12, 8, '#1f7f79'], [36, 14, 8, 7, '#3d7fae']], .38);
          doc.image(PIC.founder, L, y, {cover: [px, h], align: 'center', valign: 'top'}); const g = doc.linearGradient(L + px - 34, 0, L + px, 0); g.stop(0, '#14304c', 0).stop(1, '#14304c', 1); doc.rect(L + px - 34, y, 34.5, h).fill(g); doc.restore(); doc.rect(L, y + h - 3, FULL, 3).fill(C.teal);
          let q = y + (h - fh) / 2 + 15; q = para(PROFILE.quote, qx, q, qw, 'sIt', qs, ql, C.white); say(PROFILE.by, qx, q + 20, 'sBold', 13, MINT); say(PROFILE.role, qx, q + 35, 'sReg', 10, LIGHT); doc.rect(qx, q + 46, 40, .9).fill('#3f8f8a'); para(PROFILE.bio, qx, q + 56, qw, 'sReg', 9.6, 13.4, LIGHT);
        }, 14, 14],
        [16, y => say('What we do', L, y + 13, 'sBold', 16, C.title), 14],
        [rows * 28.5, (y, h) => PROFILE.services.forEach(([a, b, c], i) => { const rh = h / rows, ty = y + i * rh, m = ty + rh / 2; doc.rect(L, ty, FULL, .7).fill(C.soft); doc.rect(L, ty, 46, 1.8).fill(i % 2 ? C.sub3 : C.teal); small(a, L, m + 4, sw - 10, 11.2, C.title, 'sBold'); small(b, L + sw, m - 1.5, FULL - sw, 10.4, C.ink); small(c, L + sw, m + 11.5, FULL - sw, 9.6, C.teal); }), 6, 26]
      ], 14);
    }
    function map(x, y, w) { // land as dots, with a pin on every market in the list and on every office
      const M = window.PS_MAP, d = w / M.cols, dot = d * .37; doc.fillColor('#b9d3cf');
      M.rows.forEach((r, j) => { const bits = [...r].reduce((a, c) => a * 36n + BigInt(parseInt(c, 36)), 0n).toString(2).slice(1); for (let i = 0; i < bits.length; i++) if (bits[i] === '1') doc.circle(x + (i + .5) * d, y + (j + .5) * d, dot); }); doc.fill();
      const home = ['ae', 'sa', 'gb', 'in']; for (const [k, [a, b]] of Object.entries(M.pins)) { const big = home.includes(k), px = x + a * d, py = y + b * d; if (big) doc.circle(px, py, 5.6).fillOpacity(.22).fill(C.teal).fillOpacity(1); doc.circle(px, py, big ? 3 : 2.3).lineWidth(.7).fillAndStroke(big ? C.teal : C.title, C.white); }
    }
    function world() {
      newPage(); doc.addNamedDestination('world', 'XYZ', null, 72, null); doc.outline.addItem(GLOBAL.label);
      const M = window.PS_MAP, mw = FULL - 92, mh = mw / M.cols * M.rows.length, gap = 10, ow = (FULL - 28 - gap * 3) / 4, zo = even(GLOBAL.offices.map(x => x[1]), ow - 16, 11, 'sBold'), cw = (FULL - gap * 3) / 4, rows = Math.ceil(GLOBAL.list.length / 4);
      stack(88, [
        [10, y => label(GLOBAL.label, L, y + 9)],
        [32, y => headline(GLOBAL.head, L, y + 18, FULL, 25), 10],
        [tall(GLOBAL.text, FULL, 'sReg', 11.4, 16.4), y => para(GLOBAL.text, L, y, FULL, 'sReg', 11.4, 16.4, C.ink), 10],
        [134, (y, h) => { doc.rect(L, y, FULL, h).fill(SAGE); GLOBAL.offices.forEach(([k, a, b], i) => { const x = L + 14 + i * (ow + gap), oh = h - 28; doc.rect(x, y + 14, ow, oh).fill(C.white); doc.rect(x, y + 14, ow, 2.2).fill(C.teal); doc.image(PIC[k], x + 10, y + 14 + (oh - 106) / 2 + 14, {fit: [54, 50]}); say(a, x + 10, y + h - 14 - 27, 'sBold', zo, C.title); say(b, x + 10, y + h - 14 - 12, 'sReg', 9.8, C.teal); }); }, 14, 16],
        [22, y => { doc.rect(L, y, 2.4, 22).fill('#d9a441'); small(GLOBAL.line, L + 12, y + 14.6, FULL - 14, 11.6, C.sub, 'sBold'); }, 12],
        [16, y => say(GLOBAL.markets, L, y + 13, 'sBold', 16, C.title), 18],
        [14, y => say(GLOBAL.about, L, y + 10, 'sReg', 11, C.ink), 5],
        [mh + 16, (y, h) => { doc.rect(L, y, FULL, h).fill('#f6faf9'); map(L + 46, y + (h - mh) / 2, mw); }, 8],
        [rows * 24 + (rows - 1) * 7, (y, h) => GLOBAL.list.forEach(([k, a], i) => { const bh = (h - (rows - 1) * 7) / rows, x = L + i % 4 * (cw + gap), by = y + Math.floor(i / 4) * (bh + 7); doc.lineWidth(.7).rect(x, by, cw, bh).fillAndStroke(C.white, '#cfdedb'); doc.image(PIC[k], x + 8, by + bh / 2 - 6.6, {width: 17.4}); small(a, x + 31, by + bh / 2 + 3.7, cw - 35, 10.4, C.ink); }), 10, 14]
      ], 12);
    }
    function leadership() {
      newPage(); doc.addNamedDestination('leaders', 'XYZ', null, 72, null); doc.outline.addItem(LEADERS.label);
      const gap = 13, cw = (FULL - gap * 3) / 4, ph = cw * 605 / 520, zr = even(LEADERS.people.map(x => x[2]), cw - 14, 9.8), qw = 292, qs = 12.4, ql = 17, qh = tall(LEADERS.quote, qw, 'sIt', qs, ql) + 38;
      const end = stack(88, [
        [10, y => label(LEADERS.label, L, y + 9)],
        [32, y => headline(LEADERS.head, L, y + 18, FULL, 25), 10],
        [tall(LEADERS.text, FULL, 'sReg', 11.4, 16.4), y => para(LEADERS.text, L, y, FULL, 'sReg', 11.4, 16.4, C.ink), 10],
        [ph + 48, y => LEADERS.people.forEach(([k, a, b], i) => { const x = L + i * (cw + gap); doc.rect(x, y, cw, ph + 48).fill(SAGE); doc.image(PIC[k], x, y, {width: cw}); doc.rect(x, y + ph, cw, 2.4).fill(C.teal); small(a, x + 8, y + ph + 21, cw - 14, 12.2, C.title, 'sBold'); say(b, x + 8, y + ph + 36, 'sReg', zr, C.note); }), 16]
      ], 0), y = end + 18, h = BOT + 4 - y;
      // the whole team, the founder's words and the two figures, on a band across the page
      doc.save().rect(0, y, W, h).clip(); doc.rect(0, y, W, h).fill('#1f7a74'); rosette(W, y + h, [[190, 34, 16, 8, '#5fb3ab'], [112, 28, 14, 8, '#8fd3ca'], [50, 16, 10, 7, '#5fb3ab']], .28); doc.restore();
      const fh = Math.min(FULL * 597 / 1500, h - qh - 20 - 36), low = y + 20 + fh, foot = y + h - low; photo(photos.team || PIC.team, L, y + 20, FULL, fh);
      const q = para(LEADERS.quote, L, low + (foot - qh) / 2 - 1, qw, 'sIt', qs, ql, C.white); say(LEADERS.by, L, q + 20, 'sBold', 14, C.white); say(LEADERS.role, L, q + 35, 'sReg', 10.4, '#bfe6e0');
      const sx = L + qw + 32, sw = (R - sx - 18) / 2, z = even(LEADERS.stats.map(x => x[1]), sw, 10.4), sy = low + (foot - 60) / 2; LEADERS.stats.forEach(([a, b], i) => { const u = sx + i * (sw + 18); doc.rect(u, sy, sw, 1).fill(MINT); say(a, u, sy + 37, 'sBold', 32, C.white); say(b, u, sy + 55, 'sReg', z, '#e3f4f1'); });
    }

    // ---- offer pages: a list of atoms, each with a height, laid out with keep-together rules ----
    // One template for every length: these sizes only tighten slightly when that saves a nearly empty last page
    var S = 10.7; let LEAD = 13.9, squeeze = 1, ids = 0; const atoms = [];
    let fresh = false, sec = null; const add = a => { atoms.push({gap: 0, h: 0, fresh, sec, ...a, ...(a.gap ? {gap: a.gap * squeeze} : {})}); fresh = false; return atoms[atoms.length - 1]; };
    const STOP = /[.!?][”"’)\]]*\s+(?=[“"‘(\[]?[A-Z0-9])/g, SHORT = /\b(?:no|mr|mrs|ms|dr|st|art|sec|vs|e\.g|i\.e|etc|ltd|inc|co|approx|incl|excl)\.\s*$/i;
    function sentences(runs, most) { // -> the same words as several lists of runs, each at most so many characters where the sentences allow it
      const t = runs.map(q => q.t).join(''), ends = []; for (const m of t.matchAll(STOP)) if (!SHORT.test(t.slice(0, m.index + 1))) ends.push(m.index + m[0].length);
      const cuts = [0]; let last = 0; for (const e of [...ends, t.length]) { if (e - cuts.at(-1) > most && last > cuts.at(-1)) cuts.push(last); last = e; } cuts.push(t.length);
      return cuts.slice(1).map((to, i) => { const from = cuts[i]; let at = 0; return runs.map(q => { const a = at; at += q.t.length; return {...q, t: q.t.slice(Math.max(0, from - a), Math.max(0, to - a))}; }).filter(q => q.t); });
    }
    const chars = (w, size, lines) => Math.floor(lines * w / (size * .5)), long = (runs, w, size, lead) => { const n = wrap(runs, w, size).length; return n * lead > (BOT - TOP) * .82 ? sentences(runs, chars(w, size, 16)) : [runs]; };
    function textAtoms(lines, {x = L, gap, size = S, lead = LEAD, color = C.ink, mark, keep, justify = true, item}) {
      lines.forEach((l, i) => add({item, line: lead, para: i > 0, hard: keep, gap: i ? 0 : gap, h: lead, keepNext: keep || (lines.length > 1 && (i === 0 || i === lines.length - 2)),
        draw: y => { if (!i && mark) mark(y + size * .98); drawLine(l, x, y + size * .98, size, color, {fit: justify ? (typeof justify === 'number' ? justify : R - x) : 0}); }}));
    }

    const isNum = t => /^[\s(+-]*((USD|AED|EUR|GBP|US\$|[$€£₹])\s*)?\d[\d,.\s]*(\s*(USD|AED|EUR|GBP|%|\/-))?\)?\*?$/i.test(t) || /^(nil|free|n\/a|tbc|included|waived)\*?$/i.test(t);
    const isDash = t => /^[\s–—-]*$/.test(t);

    function tableAtoms(tb, gap) {
      const rows = tb.rows.map(r => r.map(c => ({...c, runs: /^\s*\|/.test(plain(c)) ? c.runs.map((x, i) => i ? x : {...x, t: x.t.replace(/^\s*\|\s*/, '')}) : c.runs}))).filter(r => r.length);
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
        if (i === 0 && rows.length > 1 && n > 1 && full.length > 1 && !full.slice(1).some(c => isNum(c.t)) && (bold(r) || (n === 2 && full.length === 2 && full.every(c => c.t.length < 40) && !/:$/.test(a) && /^(no\.?|feature|item|step|phase|stage|service|document|requirement|description|topic|area|package|fee|cost|milestone)s?\b/i.test(a) && a.split(/\s+/).length < 4) || (n > 2 && full.length === n && full.every(c => c.t.length < 40)))) return 'head';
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
        for (let c = 1; c < n; c++) { // a long column title takes two lines, so the words of the first column get the room
          let data = 18, two = 18; cells.forEach((r, i) => r.forEach(x => { if (x.c !== c || x.cs > 1 || kinds[i] === 'group') return; const l = wrap(runsOf(x, kinds[i]), 9999, size), most = Math.max(0, ...l.map(q => q.w)); if (kinds[i] !== 'head') { data = Math.max(data, most + 2 * pad + 1); return; } let w = most; for (let t = most * .5; t < most; t += 4) if (wrap(runsOf(x, 'head'), t, size).length < 3 && t + 2 * pad + 1 >= mins[c]) { w = t; break; } two = Math.max(two, w + 2 * pad + 1); }));
          maxs[c] = Math.max(mins[c], Math.min(maxs[c], Math.max(data, two)));
        }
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
      // a row taller than a page goes on in a second row, cut where a sentence ends
      const huge = cells.findIndex((r, i) => heights[i] > (BOT - TOP) * .6 && r.every(c => c.rs === 1));
      if (huge >= 0) {
        const halves = rows[huge].map(c => {
          const t = plain(c); if (c.lines.length * lead < (BOT - TOP) * .3) return [c.runs, []];
          let q = sentences(c.runs, t.length / 2); if (q.length < 2) { const m = t.indexOf(' ', t.length / 2) + 1 || t.length; let at = 0; const part = (from, to) => { at = 0; return c.runs.map(x => { const a = at; at += x.t.length; return {...x, t: x.t.slice(Math.max(0, from - a), Math.max(0, to - a))}; }).filter(x => x.t); }; q = [part(0, m), part(m, t.length)]; }
          return [q[0], q.slice(1).flat()];
        });
        const fresh2 = k => rows[huge].map((c, i) => ({runs: halves[i][k], cs: c.cs, rs: 1}));
        return tableAtoms({rows: [...rows.slice(0, huge), fresh2(0), fresh2(1), ...rows.slice(huge + 1)]}, gap);
      }
      const plainRows = cells.every(r => r.every(c => c.rs === 1)), drawRow = i => (y, e = 0) => {
        const k = kinds[i], h = heights[i] + e, fill = {total: C.teal, group: C.group, head: C.title, sub: '#eef3f9'}[k];
        const from = i && cells.slice(0, i).flatMap((r, a) => r.filter(c => a + c.rs > i)); // cells that reach down into this row keep their own fill
        if (fill) for (let q = 0; q < n; q++) if (!from || !from.some(c => q >= c.c && q < c.c + c.cs)) doc.rect(xs[q], y, xs[q + 1] - xs[q] + (q < n - 1 ? .3 : 0), h).fill(fill);
        let covered = 0;
        for (const c of cells[i]) {
          if (c.c < covered) continue; covered = c.e;
          const ch = sum(heights.slice(i, i + c.rs)) + e;
          if (fill && c.rs > 1) doc.rect(xs[c.c], y + h, xs[c.e] - xs[c.c], ch - h).fill(fill);
          if (!fill || k === 'sub') doc.rect(xs[c.c], y + ch - .5, xs[c.e] - xs[c.c], .6).fill(C.soft);
          const top = y + (ch - c.lines.length * lead) / 2, num = numeric[c.c] && c.cs === 1;
          c.lines.forEach((l, j) => drawLine(l, xs[c.c] + pad, top + j * lead + size * .95, size, k === 'total' || k === 'head' ? C.white : k === 'group' || k === 'sub' ? C.title : C.ink, num && k !== 'head' ? {right: xs[c.e] - pad} : num ? {center: (xs[c.c] + xs[c.e]) / 2} : {}));
        }
      };
      const id = ++ids, headH = sum(heights.slice(0, head)), drawHead = y => { for (let k = 0; k < head; k++) { drawRow(k)(y); y += heights[k]; } };
      const joined = i => cells.slice(0, i + 1).some((r, a) => r.some(c => a + c.rs - 1 > i));
      cells.forEach((r, i) => add({gap: i ? 0 : gap, h: heights[i], draw: drawRow(i), grow: plainRows ? 3.4 : 0, group: id, groupH: sum(heights), after: i === cells.length - 1 ? 5 : 0, hard: i < head || kinds[i] === 'group' || joined(i),
        keepNext: i < cells.length - 1 && (cells.length <= 7 || i < head + 1 || i === cells.length - 2 || kinds[i] === 'group' || joined(i) || /sub|total/.test(kinds[i + 1])), repeat: head && i >= head ? {h: headH, draw: drawHead} : null}));
    }


    // ---- the agreement, part by part ----
    const TAB = 25;
    function section(n, t, {gap = 24, size = 15, label = t} = {}) { // numbered heading across the page
      const ls = wrap([{t}], FULL - TAB - 12, size, 'sBold'), h = Math.max(TAB, ls.length * size * 1.25) + 6, id = 's' + n;
      const again = wrap([{t: t + ' (continued)'}], FULL - TAB - 12, size, 'sBold').slice(0, 1);
      sec = {n, rep: {h: TAB + 14, draw: y => { doc.rect(L, y, TAB, TAB).fill(C.teal); say(n + '.', L + TAB / 2 + .6, y + 17.4, 'sBold', 13.4, C.white, {center: true}); drawLine(again[0], L + TAB + 12, y + 18, size, C.title); doc.rect(L + TAB, y + TAB - .7, FULL - TAB, .7).fill(C.soft); }}};
      add({k: 'h2', hard: true, label, num: n, dest: id, gap, h, after: 8, keepNext: true, draw: y => { doc.addNamedDestination(id, 'XYZ', null, y - 14, null); doc.rect(L, y, TAB, TAB).fill(C.teal); say(n + '.', L + TAB / 2 + .6, y + 17.4, 'sBold', 13.4, C.white, {center: true}); ls.forEach((l, i) => drawLine(l, L + TAB + 12, y + 18 + i * size * 1.25, size, C.title)); doc.rect(L + TAB, y + TAB - .7, FULL - TAB, .7).fill(C.soft); doc.outline.addItem(n + '. ' + t); }});
    }
    const tick = (x, y, s, on) => { doc.lineWidth(.9).strokeColor(on ? C.teal : C.sub3); if (on) { doc.rect(x, y, s, s).fill(C.teal); doc.lineWidth(1.25).strokeColor(C.white).moveTo(x + s * .22, y + s * .52).lineTo(x + s * .43, y + s * .73).lineTo(x + s * .8, y + s * .27).stroke(); } else doc.rect(x, y, s, s).stroke(); };
    const cross = (x, y, s) => doc.lineWidth(1.2).strokeColor('#9b3b3b').moveTo(x, y).lineTo(x + s, y + s).moveTo(x + s, y).lineTo(x, y + s).stroke();
    const PLAINLIST = new Set([K.SUB.summary, K.SUB.needs, K.SUB.client, K.SUB.assumptions, K.SUB.next, K.SUB.timeline]);
    function flow(list, style, first = 'h2') { // the client's own text; style: scope, out or fees
      let prev = first, before = '', inScope = style === 'scope'; const counters = [];
      for (let at = 0; at < list.length; at++) {
        const b = list[at]; if (b.k !== 'li') counters.length = 0;
        // short points stand in two columns, read down, so a list uses the width of the page
        if (b.k === 'li' && prev !== 'li') {
          let to = at; while (to < list.length && list[to].k === 'li') to++;
          const run = list.slice(at, to), cw = (FULL - 18) / 2, tw = cw - 21, sets = run.length > 3 && run.length < 17 && run.every(q => !q.lvl && !q.ord && !/:$/.test(plain(q))) ? run.map(q => wrap(q.runs, tw, S)) : [];
          if (sets.length && sets.every(q => q.length < 2)) {
            const on = inScope, rows = Math.ceil(sets.length / 2); for (let i = 0; i < rows; i++) {
              const pair = [sets[i], sets[i + rows]].filter(Boolean), last = i === rows - 1;
              add({item: ++ids, gap: i ? 4 : /^h/.test(prev) ? 0 : 4.5, h: Math.max(...pair.map(q => q.length)) * LEAD, keepNext: !last, draw: y => pair.forEach((q, c) => {
                const x = L + 21 + c * (cw + 18), m = y + S * .98; on ? tick(x - 19, m - 8.6, 9.6, true) : style === 'out' ? cross(x - 17.4, m - 7, 6.4) : doc.circle(x - 11, m - 3.3, 1.9).fill(C.teal); q.forEach((l, k) => drawLine(l, x, m + k * LEAD, S, C.ink)); })});
            }
            prev = 'li'; before = ''; at = to - 1; continue;
          }
        }
        const t = b.runs ? plain(b) : '', colon = /:$/.test(t);
        if (b.k === 'h3') { if (style === 'scope') inScope = !PLAINLIST.has(t); textAtoms(wrap([{t}], FULL, 12, 'sBold'), {gap: prev === 'h2' ? 0 : 13, size: 12, lead: 15.4, color: C.sub, keep: true, justify: false}); atoms[atoms.length - 1].after = 3; }
        else if (b.k === 'p' && K.blank(b)) add({gap: /^h/.test(prev) ? 2 : 9, h: 22, after: 3, draw: y => final ? say({[K.BLANK.C]: 'Fees: to be confirmed', [K.BLANK.D]: 'Payment terms: to be confirmed'}[t] || 'To be confirmed', L, y + 13, 'sIt', S, C.note) : gapNote(t, L, y + 1, 11.4, FULL)});
        else if (b.k === 'p' && b.runs.every(r => r.b || !r.t.trim()) && t.length < 90 && !/[.;,]$/.test(t)) { textAtoms(wrap([{t}], FULL, S, 'sBold'), {gap: /^h/.test(prev) ? 0 : 9, color: C.sub3, keep: true, justify: false}); atoms[atoms.length - 1].after = 1.5; prev = 'h4'; continue; }
        else if (b.k === 'p') {
          const note = /^\s*(\*|note\b|\(\*)/i.test(t) && b.runs.every(r => r.i || r.b || r.t.length < 3);
          if (!note) { const parts = long(b.runs, FULL, S, LEAD); if (parts.length > 1) { parts.forEach((q, i) => textAtoms(wrap(q, FULL, S), {gap: i ? 4 : /^h/.test(prev) ? 0 : 7.5})); prev = 'p'; before = t; continue; } }
          const ls = wrap(b.runs, FULL, note ? 9.6 : S), last = atoms[atoms.length - 1];
          if (note && last && last.group) { last.keepNext = true; const extra = 12 + ls.length * 12.4; for (const a of atoms) if (a.group === last.group) a.groupH += extra; } // a note stays under its table
          textAtoms(ls, {gap: /^h/.test(prev) ? 0 : 7.5, keep: prev === 'h2' && ls.length < 5, ...(note ? {size: 9.6, lead: 12.4, color: C.note} : {})});
          if (colon) atoms[atoms.length - 1].keepNext = true;
        } else if (b.k === 'li') {
          const lvl = Math.min(3, b.lvl), x = L + 21 + lvl * 20;
          counters.length = lvl + 1; counters[lvl] = b.ord ? (counters[lvl] || 0) + 1 : 0;
          const num = counters[lvl], on = inScope, mark = b.ord ? y => say(num + '.', x - 6, y, 'sBold', S, C.teal, {right: true}) : y => !lvl && on ? tick(x - 19, y - 8.6, 9.6, true) : !lvl && style === 'out' ? cross(x - 17.4, y - 7, 6.4) : lvl % 2 ? doc.circle(x - 10.4, y - 3.2, 1.6).lineWidth(.7).strokeColor(C.ink).stroke() : doc.circle(x - 11, y - 3.3, 1.9).fill(C.teal);
          const it = ++ids; long(b.runs, R - x, S, LEAD).forEach((q, i) => textAtoms(wrap(q, R - x, S), {x, gap: i ? 4 : prev === 'li' ? 4 : /^h/.test(prev) ? 0 : 4.5, mark: i ? null : mark, item: it}));
          if (colon) atoms[atoms.length - 1].keepNext = true;
        } else if (b.k === 'table') { if (prev === 'p' && atoms.length && before.length < 70 && !/[.;!?]$/.test(before)) atoms[atoms.length - 1].keepNext = true; tableAtoms(b, /^h/.test(prev) ? 2 : 8); } // a short line above a table is its title
        else if (b.k === 'break') { if (atoms.length) { atoms[atoms.length - 1].keepNext = false; fresh = true; } continue; } // the New page button
        prev = b.k; before = t;
      }
    }
    // Sections 4 to 13: the heading stands beside its text, so the lines stay short and each clause is easy to find
    const SX = 186, SW = R - SX; let LS = 10.3, LL = 14.1;
    function clause(s) {
      const from = atoms.length, hl = wrap([{t: s.head}], SX - L - TAB - 22, 12.6, 'sBold'), hh = Math.max(TAB, hl.length * 15.6) + 4;
      const head = y => { doc.addNamedDestination('s' + s.n, 'XYZ', null, y - 14, null); doc.rect(L, y - 1, FULL, .7).fill(C.soft); doc.rect(L, y - 1, TAB, TAB).fill(C.title); say(s.n + '.', L + TAB / 2 + .6, y + 16.2, 'sBold', 13, C.white, {center: true}); hl.forEach((l, i) => drawLine(l, L + TAB + 10, y + 15.8 + i * 15.6, 12.6, C.title)); doc.outline.addItem(s.n + '. ' + s.head); };
      const ha = wrap([{t: s.head + ' (continued)'}], SX - L - TAB - 22, 12.6, 'sBold');
      sec = {n: s.n, rep: {h: Math.max(TAB, ha.length * 15.6) + 12, side: true, draw: y => { doc.rect(L, y - 1, FULL, .7).fill(C.soft); doc.rect(L, y - 1, TAB, TAB).fill(C.title); say(s.n + '.', L + TAB / 2 + .6, y + 16.2, 'sBold', 13, C.white, {center: true}); ha.forEach((l, i) => drawLine(l, L + TAB + 10, y + 15.8 + i * 15.6, 12.6, C.title)); }}};
      let first = true; const text = (whole, o = {}) => long(whole, R - SX - (o.in || 0), LS, LL).forEach((runs, part) => { if (part) o = {...o, mark: null, gap: 4}; const x = SX + (o.in || 0), ls = wrap(runs, R - x, o.size || LS); ls.forEach((l, i) => { const top = first, lead = o.lead || LL; first = false; add({line: lead, para: i > 0, side: true, ...(top ? {k: 'h2', label: s.head, num: s.n, dest: 's' + s.n} : {}), gap: top ? 20 : i ? 0 : o.gap || 7, h: lead + (top ? 5 : 0), keepNext: i === 0 && ls.length > 1 || i === ls.length - 2, draw: y => { if (top) head(y); if (!i && o.mark) o.mark(y + (top ? 5 : 0) + (o.size || LS) * .98); drawLine(l, x, y + (top ? 5 : 0) + (o.size || LS) * .98, o.size || LS, o.color || C.ink); }}); }); });
      let count = 0; const only = () => { if (first) { first = false; add({k: 'h2', label: s.head, num: s.n, dest: 's' + s.n, gap: 20, h: hh, keepNext: true, draw: head}); } };
      if (s.body.length === 0) only();
      for (const b of s.body) {
        if (b.k !== 'li') count = 0;
        if (b.k === 'table') { only(); const so = atoms.slice(from).reduce((a, x) => a + x.gap + x.h, 0) - 20; tableAtoms(b, Math.max(10, hh + 18 - so)); if (atoms[atoms.length - 1].group) atoms[atoms.length - 1].after = 8; } // an extra point holds what the team put there
        else if (b.k === 'li') { const lvl = Math.min(3, b.lvl || 0), x = 14 + lvl * 14, num = b.ord ? ++count : 0; text(b.runs, {in: x, gap: 4, mark: y => num ? say(num + '.', SX + x - 4, y, 'sBold', LS, C.teal, {right: true}) : doc.circle(SX + x - 8, y - 3.2, 1.8).fill(C.teal)}); }
        else if (b.k) { const t = plain(b); if (t) text(final && /^\[[^\]]*\]$/.test(t) ? [{t: 'To be confirmed', i: true}] : b.k === 'h3' ? [{t, b: true}] : b.runs, b.k === 'h3' ? {gap: 10} : {}); const e = atoms[atoms.length - 1]; if (b.k === 'h3' || /:$/.test(t)) { e.keepNext = true; if (b.k === 'h3') e.hard = true; } }
        else if (typeof b === 'string') text([{t: b}]); else if (b.b) text([{t: b.b, b: true}, {t: b.t}]);
        else if (b.lists) { atoms[atoms.length - 1].keepNext = true; kyc(b.lists); } else textAtomsNote(b.note);
      }
      const own = atoms.slice(from); own.forEach(a => a.clause = s.n); const all = own.reduce((a, x) => a + x.gap + x.h, 0); let sum = 0;
      for (const a of own) { if (a === own[own.length - 1]) break; sum += a.h + a.gap; if (all < 150 || sum < hh + 6) a.keepNext = true; }
      if (all - 20 < hh) own[own.length - 1].after = hh - all + 20; // a heading of several lines beside a short text
    }
    const textAtomsNote = t => { wrap([{t, i: true}], FULL, 9.8).forEach((l, i, ls) => add({note: true, gap: i ? 0 : 11, h: 13, keepNext: i < ls.length - 1, draw: y => drawLine(l, L, y + 9.6, 9.8, C.note)})); };
    // two tick lists side by side, row by row, so they can run over a page
    function kyc(lists) {
      const cw = (FULL - 16) / 2, tw = cw - 42, xs = [L, L + cw + 16], heads = lists.map(l => wrap([{t: l.head}], cw - 24, 10.6, 'sBold')), rows = Math.max(...lists.map(l => l.items.length)), hh = Math.max(...heads.map(x => x.length)) * 13.6 + 15;
      const lines = lists.map(l => l.items.map(t => wrap([{t}], tw, 9.9)));
      const top = y => xs.forEach((x, c) => { doc.rect(x, y, cw, hh).fill(C.tint); doc.rect(x, y, cw, 2.4).fill(c ? C.sub3 : C.teal); heads[c].forEach((l, i) => drawLine(l, x + 12, y + 18 + i * 13.6, 10.6, C.sub)); });
      add({gap: 12, h: hh, keepNext: true, draw: top});
      for (let r = 0; r < rows; r++) {
        const h = Math.max(...lines.map(l => l[r] ? l[r].length : 0)) * 12.9 + 11;
        add({h, kyc: true, grow: 5, keepNext: r < 1 || r >= rows - 2 && r < rows - 1, repeat: {h: hh, draw: top}, draw: (y0, e = 0) => xs.forEach((x, c) => { doc.save().rect(x, y0, cw, h + e + .3).fill('#f7f9fc').restore(); const y = y0 + e / 2, it = lines[c][r]; if (!it) return; if (r) doc.rect(x + 12, y0, cw - 24, .5).fill(C.line); tick(x + 12, y + 7.2, 10, false); it.forEach((l, i) => drawLine(l, x + 31, y + 15.6 + i * 12.9, 9.9, C.ink)); })});
      }
    }
    // acceptance: the wording and both signature columns always stand together
    function acceptance() {
      const E = K.END, ls = wrap([{t: part.X.length ? E.text.replace('Sections 4 through 13', 'Sections 4 through ' + (K.FIRST - 1 + part.X.length)) : E.text}], FULL, S), cw = (FULL - 18) / 2, name = f.company || f.client, h = 156; sec = {n: 'end'};
      add({k: 'h2', label: E.head, dest: 'send', gap: 26, h: 30, after: 6, keepNext: true, draw: y => { doc.addNamedDestination('send', 'XYZ', null, y - 14, null); doc.save().rect(L, y, FULL, 28).clip(); doc.rect(L, y, FULL, 28).fill(C.deep); doc.rect(L, y + 1, FULL, 26).clip(); waves(L + 150, R, y + 14, 11, 12, 5, ['#1f7f79', '#2a5c93'], .85); doc.restore(); say(E.head, L + 12, y + 19.4, 'sBold', 15, C.white); doc.outline.addItem(E.head); }});
      textAtoms(ls, {gap: 0, keep: true}); atoms[atoms.length - 1].after = 12;
      add({h, group: ++ids, groupH: h, grow: 64, draw: (y, e = 0) => [0, 1].forEach(i => { const h = 156 + e, s1 = e * .55;
        const x = L + i * (cw + 18), a = x + 12, b = x + cw - 12, rule = (from, yy) => doc.rect(from, yy, b - from, .7).fill(C.ink), hl = wrap([{t: i ? E.them : E.us}], cw - 24, 10.4, 'sBold');
        doc.rect(x, y, cw, h).fill(C.white); doc.rect(x, y, cw, 36).fill(C.tint); doc.lineWidth(.7).strokeColor(C.grid).rect(x, y, cw, h).stroke(); doc.rect(x, y, cw, 2.4).fill(i ? C.sub3 : C.teal);
        hl.forEach((l, j) => drawLine(l, a, y + (hl.length > 1 ? 16.5 : 22.5) + j * 12.4, 10.4, C.title));
        if (!i) { const w = say(E.sign + ' ', a, y + 98 + s1, 'sReg', 10.4, C.ink); rule(a + w, y + 99.5 + s1); const w2 = say(E.date + ' ', a, y + 136 + e, 'sReg', 10.4, C.ink); rule(a + w2, y + 137.5 + e); }
        else { if (name) small(name, a, y + 56, cw - 24, 11.4, C.title, 'sBold'); else if (!final) gapNote(E.name, a, y + 44, 8.6); rule(a, y + 99.5 + s1); const w = say(E.date + ' ', a, y + 136 + e, 'sReg', 10.4, C.ink); rule(a + w, y + 137.5 + e); say(E.when, b, y + 134.5 + e, 'sReg', 8.6, '#98a5b5', {right: true}); }
      })});
    }
    function addressed() { // section 1
      section('1', K.ONE.head); textAtoms(wrap([{t: K.ONE.intro}], FULL, S), {gap: 0, keep: true}); atoms[atoms.length - 1].after = 7;
      const lw = Math.max(...K.ONE.fields.map(r => width(r[1], 'sBold', S))) + 26;
      K.ONE.fields.forEach(([k, label, hint], i, all) => {
        const v = k === 'company' ? [f.position, f.company].filter(Boolean).join(', ') : f[k], ls = v ? wrap([{t: v}], FULL - lw - 10, S + .3) : [], h = Math.max(1, ls.length) * LEAD + 9;
        add({h, grow: 6, keepNext: i < all.length - 1, draw: (y, e = 0) => { const h1 = h; { const h = h1 + e; doc.rect(L, y, lw, h).fill(C.tint); doc.rect(L, y, FULL, .6).fill(C.line); if (i === all.length - 1) doc.rect(L, y + h, FULL, .6).fill(C.line); } y += e / 2; if (0) doc.rect(L, y + h, FULL, .6).fill(C.line); say(label, L + 10, y + 14.6, 'sBold', S, C.title); ls.forEach((l, j) => drawLine(l, L + lw + 10, y + 14.6 + j * LEAD, S + .3, C.ink)); if (!v) { if (k === 'company' && f.client) say('Not given', L + lw + 10, y + 14.6, 'sIt', S, C.note); else gapNote(hint, L + lw + 8, y + 2.6, S); } }});
      });
    }
    function compose(k) {
      squeeze = k; S = 10.7 - (1 - k) * 5; LEAD = 13.9 * (.4 + .6 * k); LS = 10.3 - (1 - k) * 5; LL = 14.1 * (.4 + .6 * k); atoms.length = 0;
      addressed();
      section('2', K.MAIN.A); if (photos.offer || slots) add({gap: 0, h: 128, after: 9, draw: y => photos.offer ? photo(photos.offer, L, y, FULL, 128) : emptySlot('Photo space: for this service', L, y, FULL, 128)});
      flow(part.A, 'scope');
      add({k: 'sub', hard: true, gap: 19, h: 21, after: 6, keepNext: true, draw: y => { say(K.MAIN.B, L, y + 14, 'sBold', 13.6, C.sub); doc.rect(L, y + 20, FULL, .7).fill(C.soft); }}); flow(part.B, 'out');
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
    // All page breaks are chosen together, so that the blank space at the foot of the pages is small and even, and what is left goes between the paragraphs.
    // A numbered section is never torn: heading and text go to the next page together. Only a section taller than a page runs on, between two paragraphs, under its own heading again.
    const room = a => a.gap ? a.k === 'h2' || a.k === 'sub' ? a.gap * 1.1 + 4 : a.gap * .85 + 1 : 0, more = a => a.grow || (a.line ? a.line * .17 : 0), less = a => (a.gap || 0) * .22 + (a.line ? a.line * .035 : 0);
    const PH = BOT - TOP, high = (l, first = true) => l.reduce((t, x) => t + x.gap + x.h + (x.after || 0), 0) - (first ? l[0].gap : 0) - (l[l.length - 1].after || 0);
    function plan(toc) { // toc: the ways the contents list can stand, each with its height and how far it may grow
      const units = [];
      for (let i = 0; i < atoms.length;) {
        let j = i; while (j < atoms.length - 1 && atoms[j + 1].sec === atoms[i].sec && !atoms[j + 1].fresh) j++;
        const part = atoms.slice(i, j + 1); i = j + 1;
        if (high(part) - part.reduce((t, x) => t + less(x), 0) + less(part[0]) <= PH - (part[0].fresh && part[0].k !== 'h2' && part[0].sec.rep ? part[0].sec.rep.h : 0)) { units.push(part); continue; }
        for (let q = 0; q < part.length;) { // taller than a page: whole paragraphs, short lists and tables with their titles
          let e = q; while (e < part.length - 1 && (part[e].keepNext || part[e + 1].para)) e++;
          const chunk = part.slice(q, e + 1); q = e + 1;
          if (high(chunk) <= PH - 50) { units.push(chunk); continue; }
          for (let v = 0; v < chunk.length;) { let z = v; while (z < chunk.length - 1 && (chunk[z].hard || chunk[z + 1].para)) z++; const c = chunk.slice(v, z + 1); v = z + 1; if (high(c) <= PH - 50) units.push(c); else c.forEach(a => units.push([a])); }
        }
      }
      const n = units.length, heads = units.map(u => { const a = u[0], r = a.k !== 'h2' && a.sec.rep; if (!r) return 0; return r.side && a.side ? 0 : r.h; });
      const sum = (u, g) => u.reduce((t, x) => t + g(x), 0), U = units.map((u, i) => ({h: sum(u, x => x.gap + x.h + (x.after || 0)), cap: sum(u, x => room(x) + more(x)), low: sum(u, less), g: u[0].gap, gc: room(u[0]), gl: (u[0].gap || 0) * .22, rep: (u[0].repeat ? u[0].repeat.h : 0) + heads[i], end: u[u.length - 1].after || 0, sec: u[0].sec}));
      const torn = i => { const a = units[i][units[i].length - 1], b = units[i + 1][0]; if (a.sec !== b.sec || b.fresh) return 0;
        let up = 0, down = 0; for (let k = i; k >= 0 && U[k].sec === a.sec; k--) up += U[k].h; for (let k = i + 1; k < n && U[k].sec === a.sec; k++) down += U[k].h;
        return 30 + (up < 110 ? 300 : 0) + (down < 90 ? 300 : 0) + (b.group && a.group === b.group ? 90 : b.kyc ? 130 : b.note && a.kyc ? 70 : a.item && b.item ? 14 : b.k === 'sub' ? -14 : 0); };
      const side = (i, j) => { // what is left on a page that holds the units i to j
        let h = 0, cap = 0, low = 0; for (let k = i; k <= j; k++) { h += U[k].h; cap += U[k].cap; low += U[k].low; }
        if (i) { h += U[i].rep - U[i].g; cap -= U[i].gc; low -= U[i].gl; return {s: BOT - TOP - h + U[j].end, cap, low}; }
        let best = null; for (const t of toc) { const s = BOT - t.y - t.h - h + U[j].end, c = cap + t.grow, o = {s, cap: c, low, toc: t}; o.cost = price(o); if (!best || o.cost < best.cost) best = o; } return best;
      };
      // where the next section can't start on a page and spacing alone can't fill it, a RadiantBiz band closes the page
      const band = ({s, cap}) => s > cap + 24 && s - cap * .5 > 74 ? Math.min(250, s - cap * .5 - 14) : 0;
      const price = p => { const {s, cap, low} = p, b = band(p), q = Math.max(0, s - (b ? b + 14 : 0)), over = Math.max(0, q - cap); return 26 + (b ? 64 : 0) + (s < -low ? 1000 + (-s - low) * 9 : s < 0 ? 24 * (s / low) ** 2 : 0) + 34 * Math.min(1, q / (cap || 1)) ** 2 + (over / 6) ** 2; };
      const best = Array(n + 1).fill(Infinity), from = Array(n + 1).fill(0); best[0] = 0;
      for (let i = 0; i < n; i++) {
        if (best[i] === Infinity) continue;
        for (let j = i; j < n; j++) {
          if (j > i && units[j][0].fresh) break;
          const p = side(i, j); if (p.s < -p.low && j > i) break;
          const cost = best[i] + price(p) + (j < n - 1 ? torn(j) : 0);
          if (cost < best[j + 1]) { best[j + 1] = cost; from[j + 1] = i; }
        }
      }
      const cuts = []; for (let e = n; e > 0; e = from[e]) cuts.unshift([from[e], e - 1]);
      const out = [], gaps = [], fs = []; let bands = 0, y = 0, list = toc[0], stretch = 0;
      cuts.forEach(([i, j], page) => {
        const p = side(i, j), {cap, low, toc: t} = p, b = band(p), s = p.s - (b ? b + 14 : 0), f = s < 0 ? Math.max(-1, s / (low || 1)) : cap > 0 ? Math.min(1, s / cap) : 0; let first = page > 0; y = TOP; fs.push(+f.toFixed(2));
        if (t) { list = t; stretch = t.grow * Math.max(0, f); y = t.y + t.h + stretch; }
        for (const a of units.slice(i, j + 1).flat()) {
          if (first) {
            const c = a.k !== 'h2' && a.sec.rep; if (c) { out.push({page, y, draw: c.draw}); y += c.side && a.side ? 0 : c.h; }
            if (a.repeat) { out.push({page, y, draw: a.repeat.draw}); y += a.repeat.h; }
          } else y += a.gap + (f < 0 ? a.gap * .22 : room(a)) * f;
          first = false; const e = f < 0 ? (a.line || 0) * .035 * f : more(a) * f; out.push({page, y, draw: a.draw, a, e}); y += a.h + e + (a.after || 0);
        }
        y -= units[j][units[j].length - 1].after || 0; if (b) { const k = bands++; y = BOT - b; out.push({page, y, draw: y => closing(y, b, k)}); y += b; } gaps.push(Math.round(BOT - y));
      });
      gaps.pop(); return {out, gaps, fs, pages: cuts.length, lastY: y, cost: best[n], list, stretch};
    }

    function closing(y, h, k) {
      const pw = 226, x = R - pw, iw = Math.max(480, Math.min(560, h * 2.6)), ih = iw * 1269 / 1600, t = k % 2 ? CARD.line + '.' : GLOBAL.line, z = h > 120 ? 14.5 : 12, tw = FULL - pw - 40, th = tall(t, tw, 'sBold', z, z * 1.42);
      doc.save().rect(L, y, FULL, h).clip(); doc.rect(L, y, FULL, h).fill(C.deep); waves(L, x + 20, y + h - 16, 15, 11, 3, ['#1f7f79', '#2a5c93'], .8);
      doc.save().rect(x, y, pw, h).clip(); doc.image(window.PS_COVER, R - iw * .985, y - Math.max(0, Math.min(ih - h, ih * .455)), {width: iw}); doc.restore(); doc.rect(L, y, FULL, 2.4).fill(C.teal);
      const m = y + (h - th) / 2 - (h > 100 ? 6 : 0); if (h > 100) doc.rect(L + 18, m - 12, 46, 2.4).fill(MINT); para(t, L + 18, m, tw, 'sBold', z, z * 1.42, C.white); doc.restore();
    }

    cover(); profile(); newPage();
    let y = TOP + 6;
    const tl = wrap([{t: K.TITLE}], FULL, 19, 'sBold'); tl.forEach((l, i) => drawLine(l, L, y + 16 + i * 24, 19, C.title));
    y += tl.length * 24 + 6;
    const rx = L + say('Reference No.: ', L, y + 10, 'sReg', 11, C.note); let ex = rx; if (f.ref) ex += say(f.ref, rx, y + 10, 'sBold', 11, C.ink); else { gapNote('[ENG-YYYY-XXXX]', rx, y - 2.6, 10); ex += final ? width('To be confirmed', 'sIt', 10) + 4 : width('[ENG-YYYY-XXXX]', 'sBold', 10) + 12; }
    ex += say('  |  Date: ', ex, y + 10, 'sReg', 11, C.note); if (f.date) say(LONG(f.date), ex, y + 10, 'sBold', 11, C.ink); else gapNote('[DD Month YYYY]', ex, y - 2.6, 10);
    y += 24;

    // contents, then the sections
    const count = K.STD.length + 6 + part.X.length, ways = [2, 1].map(cols => { const rows = Math.ceil(count / cols); return {cols, rows, y, h: 34 + rows * 17.4 + 8, grow: rows * (cols > 1 ? 5 : 8)}; }), tocY = y;
    const fit = k => { compose(k); return {...plan(ways), k}; };
    // The type may be a touch smaller or larger where that fills the pages better
    let best = null; for (const k of [1, 1.02, 1.04, 1.06, 1.08, 1.1, .98, .96, .94, .92]) { if (best && best.cost < best.pages * 38) break; const p = fit(k); p.cost += (k - 1) ** 2 * 3600; if (!best || p.cost < best.cost - .5) best = p; }
    if (squeeze !== best.k) compose(best.k), Object.assign(best, plan(ways));
    {
      const {cols, rows} = best.list, tocH = best.list.h + best.stretch, row = 17.4 + best.stretch / rows, cw = cols > 1 ? (FULL - 24 - 34) / 2 : FULL - 30; doc.rect(L, tocY, FULL, tocH - 8).fill('#f3f7fb'); doc.rect(L, tocY, 3, tocH - 8).fill(C.teal); say('Contents', L + 14, tocY + 19, 'sBold', 12.4, C.title);
      [...best.out.filter(o => o.a && o.a.k === 'h2'), {page: best.pages, a: {label: GLOBAL.label, dest: 'world'}}, {page: best.pages + 1, a: {label: LEADERS.label, dest: 'leaders'}}].forEach((o, i) => {
        const x = L + 14 + Math.floor(i / rows) * (cw + 32), by = tocY + 39 + (row - 17.4) / 2 + (i % rows) * row, pg = String(o.page + 3), pw = width(pg, 'sBold', 10.4), nw = o.a.num ? 20 : 0;
        if (nw) say(o.a.num + '.', x, by, 'sBold', 10.4, C.teal); const most = cw - pw - nw - 10; let lb = clean(o.a.label), lz = 10.4; if (width(lb, 'sReg', lz) > most) lb = lb.replace(/\s*\([^()]*\)\s*$/, ''); while (width(lb, 'sReg', lz) > most && lz > 9.2) lz -= .2; if (width(lb, 'sReg', lz) > most) { while (width(lb + '…', 'sReg', lz) > most) lb = lb.slice(0, -1).trimEnd(); lb += '…'; } const tw = say(lb, x + nw, by, 'sReg', lz, C.ink); say(pg, x + cw, by, 'sBold', 10.4, C.title, {right: true});
        doc.save().lineWidth(.7).strokeColor(C.soft).dash(.7, {space: 2.6}).moveTo(x + nw + tw + 6, by - 1.5).lineTo(x + cw - pw - 6, by - 1.5).stroke().undash().restore();
        doc.goTo(x, by - 11, cw, 15, o.a.dest);
      });
    }
    let on = 0; for (const o of best.out) { while (on < o.page) { newPage(); on++; } o.draw(o.y, o.e); }
    world(); leadership();
    const {gaps, lastY} = best;
    const {count: pages} = doc.bufferedPageRange();
    for (let p = 0; p < pages; p++) { doc.switchToPage(p); const w = say(String(pages), R, 769.5, 'sBold', 10, C.ink, {right: true}), w2 = say(' of ', R - w, 769.5, 'sReg', 10, C.ink, {right: true}), w3 = say(String(p + 1), R - w - w2, 769.5, 'sBold', 10, C.ink, {right: true}); say('Page ', R - w - w2 - w3, 769.5, 'sReg', 10, C.ink, {right: true});
      if (p > 1) { let t = NAME; const tail = f.ref ? '  |  ' + clean(f.ref) : '', room = 400 - width(tail, 'sReg', 9); if (width(t, 'sReg', 9) > room) { while (width(t + '…', 'sReg', 9) > room) t = t.slice(0, -1); t = t.trimEnd() + '…'; } say(t + tail, L, 769.5, 'sReg', 9, C.note); } }
    doc.end();
    return {blob: await done, pages, missing: [...missing], gaps, fs: best.fs, lastY, squeeze: best.k, flow: best.out};
  }
  return {build, LONG};
})();
