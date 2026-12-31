// Extra points: anything the team adds after the 13 standard points. A point is a heading with a number from 14 up ("14. Insurance"), or a line such
// as "Extra point: Insurance", and the text under it. It is taken out before the text is sorted or goes to the AI and is printed word for word after
// point 13, with the next number, in the contents and before the acceptance page. In the editor it is a section of its own: <h2>14. Insurance</h2>
(() => {
  const P = window.PS_PARSE, Z = window.PS_TIDY, K = window.PS_TEMPLATE, old = {sort: Z.sort, fromAi: Z.fromAi, compare: Z.compare, toText: Z.toText, arrange: K.arrange, read: K.read, parts: K.parts, forAi: K.forAi};
  const T = b => P.text(b.runs || []).trim(), FIRST = K.STD.length + 4, norm = s => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9%]+/g, ' ').trim();
  const NUM = /^[\s#*]*(?:(?:point|clause|section|article|item)\s+)?(\d{1,2})\s*(?:[.):]|\s[-–—])[\s*]*(\S.*)$/i, WORD = /^[\s#*•-]*(?:(?:extra|additional|new|added|another)\s+(?:point|clause|section|term|heading)|(?:please )?add (?:a |an |one )?(?:(?:extra|additional|new|\d+(?:th|st|nd|rd))\s+)?(?:point|clause|section))\s*(?:no\.?\s*)?\d*\s*[:–—-]\s*(\S.*)$/i;
  const STDS = [['1', K.ONE.head], ['2', K.MAIN.A], ['2', 'a) ' + K.MAIN.A], ['3', K.MAIN.C], ...K.STD.map(s => [s.n, s.head])].map(([n, t]) => [n, t, norm(t)]), std = t => STDS.find(x => x[2] === norm(t)), DETAIL = /^\W*(?:client(?: name)?|customer|company|e-?mail(?: address)?|phone|mobile|address|date|ref(?:erence)?(?: no\.?)?|valid(?:ity| until)?|consultant|prepared (?:by|for)|full name)\s*[:=]/i;
  const END = t => /^\W*(?:acceptance|signatures?)\W*$/i.test(t) || norm(t).startsWith(norm(K.END.text).slice(0, 60)), cap = t => t.replace(/^[a-z]/, c => c.toUpperCase());
  const head = t => t.replace(/\*\*|__/g, '').replace(/[\s:.–—-]+$/, '').trim(), title = t => !/[.!?;,]$/.test(t) && t.split(/\s+/).length < 11 && t.length < 90;
  // "Insurance: The Client keeps…", "Insurance. The Client keeps…", "Insurance" or a whole sentence -> heading and first words
  function cut(t, whole) { // whole: the line is a heading in the source, so a colon in it splits nothing
    t = t.trim(); if (whole) return [cap(head(t)), '']; const m = /^([^:.!?]{2,70}):\s+(\S.*)$/s.exec(t) || /^([^:.!?,]{2,48})(?:\.|\s[–—-])\s+(?=[A-Z])(\S.*)$/s.exec(t); if (m && m[1].split(/\s+/).length < 9) return [cap(head(m[1])), m[2]];
    return title(t) ? [cap(head(t)), ''] : ['Additional Terms', t];
  }
  const ends = t => { const m = /^\W*([A-Za-z][A-Za-z &'’]{2,34}?)\s*:/.exec(t), h = Z.headKind(t) || m && Z.headKind(m[1]); return !!h || DETAIL.test(t) || END(t); };
  // items: {t, h (a heading in the source), at}. -> [{from, to, head, rest}]
  function find(items, template) {
    const found = [], nums = items.map(x => { const m = x.t && NUM.exec(x.t); return m ? {n: +m[1], t: m[2]} : null; }), four = template ? items.findIndex(x => x.t && nums[items.indexOf(x)] && std(nums[items.indexOf(x)].t) && /^aml/i.test(nums[items.indexOf(x)].t)) : -1;
    const body = j => { while (j < items.length && items[j].t !== undefined && !items[j].t && !items[j].stop) j++; return j < items.length && !nums[j] && !(items[j].t && WORD.test(items[j].t)); }; // text of its own under the heading
    let last = null; // the last numbered line that is no extra point
    for (let i = 0; i < items.length; i++) {
      const q = nums[i], w = items[i].t && WORD.exec(items[i].t); if (!q && !w) continue;
      if (q && !w) {
        // "14." right after an own line "13." is the fourteenth line of a list or of a document with its own numbers, not an extra point
        const list = last && last.n === q.n - 1 && !std(last.t), extra = !std(q.t) && /[a-z]{2}/i.test(q.t) && (q.n >= FIRST && !list || four >= 0 && i > four && title(cut(q.t)[0]));
        if (!extra || /^\d|^(days?|weeks?|months?|years?|usd|aed|%)\b/i.test(q.t)) { last = q; continue; }
      }
      found.push({from: i, cut: cut(w ? w[1] : q.t, title(w ? w[1] : q.t) && (items[i].stop || body(i + 1)))});
    }
    // in the pasted template, a heading without a number between point 13 and the acceptance
    if (template) {
      let e = items.findIndex((x, i) => nums[i] && std(nums[i].t) && std(nums[i].t)[0] === K.STD.at(-1).n), sofar = ''; const full = norm(K.STD.at(-1).body[0]); if (e >= 0) for (let i = e + 1; i < items.length; i++) { sofar += ' ' + (items[i].t || ''); if (norm(sofar).includes(full)) { e = i; break; } }
      const stop = items.findIndex((x, i) => i > e && x.t && END(x.t)), nil = found.find(x => x.from > e); if (e >= 0) for (let i = e + 1; i < (stop < 0 ? items.length : stop) && !(nil && i >= nil.from); i++) { const t = items[i].t; if (t && title(t) && /^\W*[A-Z]/.test(t) && !std(t) && !/^\W*\[/.test(t) && !/^\s*[-•*_]/.test(t) && !/:\s*\S/.test(t)) { let j = i + 1; while (j < items.length && !items[j].t) j++; if (items[j] && j !== stop && items[j].t.length > 40) { found.push({from: i, cut: cut(t)}); i = j; } } } }
    found.sort((a, b) => a.from - b.from);
    for (const [k, f] of found.entries()) { const next = found[k + 1] ? found[k + 1].from : items.length; let j = f.from + 1; while (j < next && !(items[j].stop || items[j].t && (nums[j] && std(nums[j].t) || ends(items[j].t) && (template ? END(items[j].t) : true)))) j++; f.to = j; }
    return found;
  }
  // ---- plain text ----
  // a line that ends a sentence and the next one stay two paragraphs, as the team wrote them; other lines are the hard breaks of a mail
  const apartLines = l => l.join('\n').replace(/^\n+|\s+$/g, '').split('\n').map((x, i, a) => i && /^[*A-Z]/.test(x) && /[.;:!?]\** *$/.test(a[i - 1]) && !/\t/.test(x + a[i - 1]) ? '\n' + x : x).join('\n'); // the rows of a table stay together
  // The plain text of a mail: a bullet stands on a line of its own above its words, and the cells of a table stand one under the other. Both are put back
  const BOLD = /^(?:\*{1,2}[^*]+\*{1,2}\s*)+$/, mails = new Map();
  function mail(src) {
    if (mails.has(src)) return mails.get(src); let t = src.replace(/\r\n?/g, '\n');
    if (/^[ \t]*[-•][ \t]*$/m.test(t)) {
      const out = [], L = t.split('\n'); for (let i = 0; i < L.length; i++) {
        const m = /^([ \t]*)[-•][ \t]*$/.exec(L[i]); if (!m) { out.push(L[i]); continue; }
        let j = i + 1; while (j < L.length && !L[j].trim()) j++; if (j >= L.length || /^[ \t]*[-•][ \t]*$/.test(L[j])) continue; // an empty bullet
        const words = []; while (j < L.length && L[j].trim() && !/^[ \t]*[-•][ \t]*$/.test(L[j]) && !(words.length && /^(?:\d{1,2}|[A-Z])\. [A-Z]|^[A-Z][a-z]+ \d+: |^\*[^*]+\*\s*$/.test(L[j]))) words.push(L[j++].trim());
        out.push(' '.repeat(Math.max(0, Math.round(m[1].length / 3) - 1) * 2) + '- ' + words.join(' ')); i = j - 1;
      }
      t = out.join('\n').replace(/^( *- .*)\n\n+(?= *- )/gm, '$1\n');
    }
    if (/\*[^*\n]+\*\s*\n\s*\n\s*\*[^*\n]+\*\s*\n\s*\n\s*\*/.test(t)) {
      const ps = t.replace(/\n(?=(?:\d{1,2}|[A-Z])\. [A-Z])/g, '\n\n').split(/\n[ \t]*\n+/), one = ps.map(p => p.trim().replace(/\s*\n\s*/g, ' ')), stop = p => !p || /^(?:\d{1,2}|[A-Z])\. [A-Z]/.test(p) || /^- (?!(?:[A-Z]{3}|[$€£])?\s?\d)/.test(p) || p.length > 900, out = [];
      for (let i = 0; i < ps.length; i++) {
        let run = 0; while (i + run < ps.length && BOLD.test(one[i + run]) && !stop(one[i + run])) run++;
        let best = null; if (run > 2 || run === 2 && one[i + 2] && one[i + 2][0] === '*') for (const n of [run - 1, run]) if (n > 1 && n < 9) { let r = 1; while (i + (r + 1) * n <= ps.length && one[i + r * n][0] === '*' && !one.slice(i + r * n, i + (r + 1) * n).some(stop) && (n > 2 || !BOLD.test(one[i + r * n + 1]))) r++; if (r > 1 && (!best || r * n > best.r * best.n)) best = {r, n}; }
        if (!best) { out.push(ps[i]); continue; }
        out.push(Array.from({length: best.r}, (_, r) => one.slice(i + r * best.n, i + (r + 1) * best.n).join('\t')).join('\n')); i += best.r * best.n - 1;
      }
      t = out.join('\n\n');
    }
    if (mails.size > 40) mails.clear(); mails.set(src, t); return t;
  }
  const memo = new Map();
  function take(src) { // -> {rest, points: [{head, blocks}]}
    if (memo.has(src)) return memo.get(src); let text = src.replace(/\r\n?/g, '\n'); const template = K.holds(text) > 3;
    if (template) text = K.apart(text).split('\n').map(l => { const m = NUM.exec(l), s = m && std(m[2]); return s ? `${s[0]}. ${s[1]}` : l; }).join('\n'); // a point put in between moves the numbers of the ones after it
    const full = template && agreement(src); if (full) { const o = {rest: plain(full), points: full.points}; memo.set(src, o); return o; }
    const lines = text.split('\n'), found = find(lines.map(t => ({t: t.trim()})), template), points = found.map(f => ({head: f.cut[0], blocks: P.fromClipboard('', apartLines([f.cut[1], ...lines.slice(f.from + 1, f.to)])).filter(b => b.k !== 'break').map(b => /^h|title/.test(b.k) ? {k: 'h3', runs: b.runs} : b)}));
    const o = {rest: found.length ? lines.filter((_, i) => !found.some(f => i >= f.from && i < f.to)).join('\n') : src, points}; if (memo.size > 40) memo.clear(); memo.set(src, o); return o;
  }
  // ---- a full agreement with its own numbers, such as 16 points where 9 to 16 are the standard ones ----
  // Its overview, scope, timeline, exclusions and fees go to sections 2 and 3, the standard ones are in place, and every other point is an extra one
  const STAR = l => l.replace(/^(\s*)\*{1,2}([^*]+)\*{1,2}(?=\s|$)/, '$1$2').replace(/\*{1,2}([^*\n]+)\*{1,2}/g, '$1');
  const strong = l => l.join('\n').replace(/\*{1,2}((?:[^*\n]|\n(?!\s*\n))+?)\*{1,2}/g, (_, x) => `**${x.replace(/\s*\n\s*/g, ' ').trim()}**`).replace(/\*\*( *)\*\*/g, '$1').split('\n'); // marked words stay bold
  const own = new Map(), headless = t => t.replace(/^\W*engagement agreement\W*$/gim, '').replace(/\b(prepared for) \((client)\)/i, 'Client name').replace(/^\W*prepared by \(consultant\)\s*:.*radiantbiz.*(?:\n(?!\s*\n).*)*$/im, '').replace(/^\W*classification\s*:.*$/im, '').replace(/^(\W*subject\s*:\s*)engagement agreement\s*[-–—:]\s*/im, '$1'); // the title lines of the agreement itself
  function agreement(src) { // -> null, or {top, A, B, C, cut, points}
    if (own.has(src)) return own.get(src); let o = null; const t = mail(src);
    if (K.holds(t) > 3 && !/(?:a\)|\b2\s*\.)\s*Scope (?:&|and) Deliverables/i.test(t)) {
      const secs = [{n: 0, head: '', lines: []}]; for (const raw of t.split('\n')) { const l = STAR(raw), m = NUM.exec(l.trim()), last = secs.at(-1).n; if (m && +m[1] === last + 1 && title(m[2].trim()) && !/^\s*[-•]/.test(l)) secs.push({n: +m[1], head: head(m[2]), lines: []}); else if (secs.length > 1 && END(l.trim())) { secs.push({n: 99, head: 'Acceptance', lines: []}); break; } else secs.at(-1).lines.push(raw); }
      if (secs.length > 6) {
        o = {top: headless(secs[0].lines.map(STAR).join('\n')), A: [], B: [], C: [], cut: [], points: []}; const to = (list, name, body) => list.push(...(name ? [{k: 'h3', runs: [{t: name}]}] : []), ...body);
        for (const s of secs.slice(1)) {
          if (s.n === 99) continue; const h = s.head, body = P.fromClipboard('', apartLines(strong(s.lines))).filter(b => b.k !== 'break').map(b => /^h|title/.test(b.k) || b.k === 'p' && b.runs.every(r => r.b || !r.t.trim()) && title(T(b)) ? {k: 'h3', runs: [{t: T(b)}]} : b).map(b => b.k === 'p' && /^[A-Z]\.\s\S/.test(T(b)) && title(T(b)) ? {k: 'h3', runs: b.runs} : b), d = std(h); if (!body.length) continue;
          body.forEach((b, i) => { const n = body[i + 1]; if (b.k === 'p' && n && n.k === 'li' && /^[A-Z]/.test(T(b)) && !/:$/.test(T(b)) && title(T(b))) body[i] = {k: 'h3', runs: [{t: T(b)}]}; }); // a short line above a list is its title
          if (d && !['1', '2', '3'].includes(d[0])) { const full = norm(K.words(K.STD.find(x => x.n === d[0]))), left = join(s.lines.map(STAR)).filter(x => !full.includes(norm(x))); if (left.length) o.cut.push({name: K.NAME(d[0]), text: left.join(' ')}); continue; }
          const kind = Z.headKind(h);
          if (/exclu|not included|out of scope/i.test(h) || kind === 'exclusions') to(o.B, '', body); else if (/\b(fees?|pricing|prices|costs?|payments?|commercial proposal)\b/i.test(h) || /^(fees|payment|optional)$/.test(kind)) to(o.C, o.C.length ? cap(h) : '', body);
          else if (/^(executive )?summary$|^overview$|^introduction$/i.test(h) || kind === 'summary') to(o.A, K.SUB.summary, body); else if (/^scope\b|\bscope of\b/i.test(h) || kind === 'scope') to(o.A, K.SUB.scope, body.map(b => b.k === 'h3' ? {k: 'p', runs: [{t: T(b), b: true}]} : b)); else if (/\btimeline\b/i.test(h) || kind === 'timeline') to(o.A, K.SUB.timeline, body);
          else o.points.push({head: cap(h), blocks: body});
        }
        if (!o.A.length && !o.C.length) o = null;
      }
    }
    if (own.size > 40) own.clear(); own.set(src, o); return o;
  }
  const join = lines => lines.join('\n').split(/\n\s*\n|\n(?=\s*[-•] )/).map(x => x.replace(/^\s*[-•]\s*/, '').replace(/\s*\n\s*/g, ' ').trim()).filter(x => /[a-z]{3}/i.test(x));
  const plain = o => `${o.top}\nScope\n${K.flat(o.A)}\nNot included\n${K.flat(o.B)}\nFees\n${K.flat(o.C)}`;
  function readOwn(o, today) {
    const top = o.top, sj = /^\W*subject\s*:\s*([\s\S]*?)(?=\n\s*\n|\n\W*[A-Z][\w ]{2,20}:|$(?![\s\S]))/im.exec(top), r = old.read(top.replace(sj ? sj[0] : '\u0000', ''), today), h2 = t => ({k: 'h2', runs: [{t}]}), no = t => [{k: 'p', runs: [{t}]}];
    const f = {...r.fields}; if (sj) { const t = sj[1].replace(/\s+/g, ' ').trim(); if (t && !K.subject({title: t})) delete f.title; else if (t) f.title = t; }
    const x = K.arrange([h2(K.EDIT.A), ...(o.A.length ? o.A : no(K.BLANK.A)), h2(K.EDIT.B), ...(o.B.length ? o.B : no(K.BLANK.B)), h2(K.EDIT.C), ...(o.C.length ? o.C : [...no(K.BLANK.C), ...no(K.BLANK.D)]), ...write(o.points)]);
    return {blocks: x.blocks, fields: f, unsaid: x.unsaid, cut: o.cut, gaps: [...(o.A.length ? '' : 'A'), ...(o.B.length ? '' : 'B'), ...(o.C.length ? '' : 'CD')]};
  }
  // ---- blocks, as the editor or a Word paste holds them ----
  function gather(blocks) {
    const at = blocks.map(b => ({t: /^(h2|h3|p)$/.test(b.k) ? T(b) : '', stop: b.k === 'h2'})), found = find(at).filter(f => !(blocks[f.from].k === 'h3' && K.part(at[f.from].t)));
    return {rest: found.length ? blocks.filter((_, i) => !found.some(f => i >= f.from && i < f.to)) : blocks, points: found.map(f => ({head: f.cut[0], blocks: [...(f.cut[1] ? [{k: 'p', runs: [{t: f.cut[1]}]}] : []), ...blocks.slice(f.from + 1, f.to).filter(b => b.k !== 'break' && !(b.runs && !T(b))).map(b => b.k === 'h2' ? {...b, k: 'h3'} : b)]}))};
  }
  const write = (points, from = 0) => points.flatMap((p, i) => [{k: 'h2', runs: [{t: `${FIRST + from + i}. ${p.head}`}]}, ...p.blocks]);
  const text = p => old.toText(p.blocks.map(b => b.k === 'h3' ? {...b, k: 'p'} : b), {}).trim();
  // a section with its own heading that reads like a term of the agreement, such as "Insurance: The Client shall…", is a point and not a service
  const TERM = /\b(either party|neither party|both parties|the parties|this (agreement|engagement)|the (client|consultant) (shall|must|may|agrees?|will|undertakes?|warrants?)|shall (not|be|remain|have|pay|keep|provide))\b/i;
  function terms(blocks) {
    const secs = []; for (const b of blocks) if (b.k === 'h2' || !secs.length) secs.push([b]); else secs.at(-1).push(b);
    const own = s => { const h = s[0].k === 'h2' && T(s[0]).replace(/^\W*\d{1,2}[.)]\s*/, ''); return !!h && s.length > 1 && !K.part(h) && !Z.headKind(h) && !std(h) && !/\b(fees?|costs?|pric\w+|payments?|investment|charges|scope|services?|terms|conditions|overview|summary)\b/i.test(h) && !K.arrangeCut(h) && s.slice(1).every(b => /^(p|li)$/.test(b.k)) && TERM.test(s.slice(1).map(T).join(' ')); };
    return {rest: secs.filter(s => !own(s)).flat(), points: secs.filter(own).map(s => ({head: cap(head(T(s[0]).replace(/^\W*\d{1,2}[.)]\s*/, ''))), blocks: s.slice(1)}))};
  }
  K.arrangeCut = h => old.arrange([{k: 'h2', runs: [{t: h}]}, {k: 'p', runs: [{t: 'x9'}]}]).cut.length > 0; // a heading that one of the standard points covers

  K.arrange = blocks => { const a = gather(blocks), b = terms(a.rest), r = old.arrange(b.rest); return {...r, blocks: [...r.blocks, ...write([...b.points, ...a.points])]}; };
  K.read = (t, today) => { const o = agreement(t); if (o) return readOwn(o, today); const {rest, points} = take(t), r = old.read(rest, today); return {...r, blocks: [...r.blocks, ...write(points)]}; };
  K.parts = blocks => { const {rest, points} = gather(blocks); return {...old.parts(rest), X: points.map((p, i) => ({n: String(FIRST + i), head: p.head, body: p.blocks}))}; };
  K.forAi = t => old.forAi(take(t).rest);
  Z.sort = (src, today) => { const full = agreement(src); if (full) return readOwn(full, today); const {rest, points} = take(src); if (!points.length) return old.sort(src, today); const r = old.sort(rest, today); return {...r, blocks: [...r.blocks, ...write(points)]}; };
  Z.fromAi = (a, today, src = '') => { const {rest, points} = take(src), r = old.fromAi(a, today, rest); return points.length ? {...r, blocks: [...r.blocks, ...write(points)]} : r; };
  Z.toText = (blocks, f) => { const {rest, points} = gather(blocks); return [old.toText(rest, f), ...points.map((p, i) => `\n${FIRST + i}. ${p.head}\n${text(p)}`)].join('\n'); };
  // the points are compared as a whole: each must stand in the proposal as the text gives it
  Z.compare = (src, blocks, f, o) => {
    const a = take(src), b = gather(blocks), all = b.points.map(p => norm(p.head + ' ' + text(p))), mine = b.points.filter(p => !a.points.some(q => norm(q.head) === norm(p.head)) && norm(src).includes(norm(p.head)));
    const r = old.compare(a.rest, mine.length ? [...b.rest, ...mine.flatMap(p => [{k: 'h2', runs: [{t: p.head}]}, ...p.blocks])] : b.rest, f, o);
    for (const p of a.points) if (!all.some(x => x === norm(p.head + ' ' + text(p)))) r.push({id: 'point' + norm(p.head), text: `The extra point "${p.head}" is not in the proposal as your text gives it.`});
    return r;
  };
  Object.assign(K, {agreement, mail, FIRST, points: gather, write, take});
})();
