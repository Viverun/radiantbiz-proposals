// What the AI answers is put right here before it reaches the page: names, titles, headings, tables, and what it says it left out
(() => {
  const Z = window.PS_TIDY, P = window.PS_PARSE, old = {fromAi: Z.fromAi, compare: Z.compare, toText: Z.toText};
  const s = x => (typeof x === 'string' ? x : '').trim(), bare = x => x.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(), up = t => s(t).replace(/^[a-z](?![a-z]*[A-Z])/, c => c.toUpperCase()), caps = t => up(t).replace(/(\s)([a-z])(?=[a-z]{2})/g, (_, a, b) => a + b.toUpperCase()).replace(/\b(llc|fze|fzco|difc)\b/gi, x => x.toUpperCase());
  const LITTLE = /^(and|the|for|you|your|our|will|with|are|has|have|that|this|from|she|her|his|they|them|want|wants|would|like)$/, stems = t => [...new Set((s(t).toLowerCase().match(/[a-z]{3,}|\d[\d,.]*\d|\d/g) || []).filter(w => !LITTLE.test(w)).map(w => w.replace(/,/g, '').replace(/(ations?|ings?|ed|es|s|e)$/, '').slice(0, 7)))];
  const inside = (t, has) => { const w = stems(t); return w.length ? w.filter(x => has.has(x)).length / w.length : 0; };
  const words = o => typeof o === 'string' ? o : Array.isArray(o) ? o.map(words).join('\n') : o && typeof o === 'object' ? Object.entries(o).filter(([k]) => !/^(kind|heading|type|style|numbered|columns)$/.test(k)).map(x => words(x[1])).join('\n') : '';
  const CUR = 'USD|AED|EUR|GBP|INR|SAR', head = t => { t = up(t); if (new RegExp(`^(${CUR})$`).test(t)) return `Amount (${t})`; const m = new RegExp(`^(amount|price|fee|cost)s?\\W*(${CUR})\\)?$`, 'i').exec(t); return m ? `${up(m[1].toLowerCase())} (${m[2].toUpperCase()})` : /^frequency\s*(\/|and|or)\s*notes?$/i.test(t) ? 'Notes' : t; };
  const thousands = n => String(n).replace(/\B(?=(\d{3})+$)/g, ','), entry = (t, i, col) => { t = s(t); const m = i && new RegExp(`\\((${CUR})\\)`, 'i').exec(head(col)); if (m) t = t.replace(new RegExp(`\\s*\\b${m[1]}\\b\\s*`, 'gi'), ' ').trim().replace(/^(\D*)(\d{4,})(?![\d.,])/, (_, x, n) => x + thousands(n)); return i && new RegExp('amount|price|fee|cost|' + CUR, 'i').test(col) && /^(\d{4,}|\d+k)$/i.test(t) ? thousands(/k$/i.test(t) ? parseInt(t) * 1e3 : t) : /^(one[ -](time|off)|once)$/i.test(t) ? 'One-time' : /^(a|an|each|every) (year|month|quarter)$/i.test(t) ? 'Per ' + t.split(' ')[1].toLowerCase() : up(t); };
  // "1100 usd" is written "1,100 USD", and place names get their capitals
  const neat = o => typeof o === 'string' ? o.replace(new RegExp(`\\b(\\d{4,})(?= ?(${CUR})\\b)`, 'gi'), thousands).replace(new RegExp(`(\\d ?)(${CUR})\\b|\\b(${CUR})(?= ?\\d)`, 'gi'), x => x.toUpperCase()).replace(/(?<![@.\w-])(dubai|abu dhabi|sharjah|uae|difc|adgm)(?![@\w-]|\.\w)/g, x => x.length < 5 ? x.toUpperCase() : caps(x[0].toUpperCase() + x.slice(1))) : Array.isArray(o) ? o.map(neat) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, /^(kind|type|style)$/.test(k) ? v : neat(v)])) : o;
  function table(b) {
    let rows = (Array.isArray(b.rows) ? b.rows : []).filter(r => r && Array.isArray(r.cells) && r.cells.some(s)); const groups = rows.filter(r => r.style === 'group');
    if (groups.length === 1 && rows[0] === groups[0]) rows = rows.slice(1);
    const use = b.columns.map((_, i) => i).filter(i => !i || rows.some(r => r.style !== 'group' && s(r.cells[i]))); // no empty columns
    return {...b, columns: use.map(i => head(b.columns[i])), rows: rows.map(r => ({...r, cells: r.style === 'group' ? r.cells : use.map(i => entry(r.cells[i], i, b.columns[i]))}))};
  }
  // The words before the colon stay when the notes themselves say them right before the rest ("Replacement search free within 3 months").
  // a label that the AI put before a sentence of the notes ("Invoices: Invoices are due within 14 days") goes again. A label that names a legal clause stays, as it says where the sentence belongs
  const plain = (t, src) => { const m = /^([^:.]{2,40}):\s+(.+)$/s.exec(s(t)); if (!m || src.toLowerCase().includes(m[1].toLowerCase() + ':') || /terminat|notice|confiden|liab|guarant|govern|dispute|majeure|privacy|protection/i.test(m[1])) return t; const a = bare(m[1]), b = bare(m[2]); return b.split(' ').length > 3 && !(` ${bare(src)} `.includes(` ${a} ${b} `)) && (` ${bare(src)} `.includes(` ${b} `) || b.startsWith(a + ' ')) ? m[2] : t; };
  function sections(list, src) {
    const out = [];
    for (const x of (Array.isArray(list) ? list : []).filter(Boolean)) {
      const kind = x.kind === 'other' && /^validity\b/i.test(s(x.heading)) ? 'terms' : x.kind, was = kind !== 'other' && out.find(y => y.kind === kind);
      const blocks = (Array.isArray(x.blocks) ? x.blocks : []).filter(Boolean).map(b => b.type === 'table' && Array.isArray(b.columns) ? table(b) : b.type === 'list' && Array.isArray(b.items) ? {...b, items: b.items.map(x => up(plain(x, src)))} : b);
      if (was) was.blocks.push(...blocks); else out.push({...x, kind, heading: Z.HEAD[kind] || up(x.heading), blocks});
    }
    // times that the timeline gives are not told again in the overview: the sentence goes, or its end ("…, with registration in 3 weeks")
    { const has = new Set(stems(words(out.filter(y => y.kind === 'timeline')))), TIME = /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve)(\s*(-|–|to)\s*\w+)?\s+(working |business )?(days?|weeks?|months?)\b/i, FILL = new Set(stems('process expected expect take takes taking about approximately around within over complete completed completion overall timeline timeframe estimated aim targeted target planned plan should whole work period time total all setup'));
      const told = t => TIME.test(t) && stems(t).every(w => has.has(w) || FILL.has(w)), trim = x => { if (!TIME.test(x)) return x; if (told(x)) return ''; for (const m of x.matchAll(/,?\s+(?=(?:with|within|in|over|taking|and)\s)|,\s+/gi)) if (m.index > 25 && TIME.test(x.slice(m.index + m[0].length).replace(/^and\s+/i, '').split(/,|\sand\s/)[0]) && told(x.slice(m.index))) return x.slice(0, m.index).replace(/[\s,;]+(and)?$/, '') + '.'; return x; };
      if (has.size) for (const y of out) if (y.kind === 'summary') y.blocks = y.blocks.map(b => b.type === 'paragraph' ? {...b, text: s(b.text).split(/(?<=[.!?])\s+/).map(trim).filter(Boolean).join(' ')} : b).filter(b => b.type !== 'paragraph' || s(b.text)); }
    // a section that only repeats others: deliverables that are the scope again, needs that are the summary again
    const drop = (kind, others) => { const i = out.findIndex(y => y.kind === kind); if (i < 0) return; const has = new Set(stems(words(out.filter((y, j) => j !== i && (!others || others.includes(y.kind)))))), w = stems(words(out[i])); if (w.every(q => has.has(q))) out.splice(i, 1); };
    drop('needs', ['summary']);
    // a deliverable goes only when one line of the scope says it too, figures included. "A shortlist of 5" is not said by "a shortlist in 5 weeks"
    if (!/deliver|\bhand ?over\b|you (will )?(get|receive)/i.test(src)) { const lines = words(out.filter(y => y.kind === 'scope')).split('\n').map(l => new Set(stems(l))), said = t => { const w = stems(t); return lines.some(l => inside(t, l) >= .6 && w.filter(x => /^\d/.test(x)).every(x => l.has(x))); };
      const i = out.findIndex(y => y.kind === 'deliverables'); if (i >= 0 && words(out[i]).split('\n').filter(s).every(said)) out.splice(i, 1); }
    // the requirements that the overview already tells in full: a line goes when nearly all of its words, and every figure and name in it, stand there
    { const sum = words(out.filter(y => y.kind === 'summary')), has = new Set(stems(sum)), low = sum.toLowerCase(), told = t => { t = s(t); const w = stems(t); return w.length > 2 && inside(t, has) >= .8 && (t.match(/\d[\d,.]*|(?<=\s)[A-Z][\w-]+/g) || []).every(x => low.includes(x.toLowerCase())); };
      if (sum) for (const y of out) if (y.kind === 'needs') y.blocks = y.blocks.map(b => b.type === 'list' && Array.isArray(b.items) ? {...b, items: b.items.filter(x => !told(x))} : b.type === 'paragraph' ? {...b, text: s(b.text).split(/(?<=[.!?])\s+/).filter(x => !told(x)).join(' ')} : b).filter(b => b.type === 'list' ? b.items.length : b.type !== 'paragraph' || s(b.text)); }
    // the same line in two sections stays once, and needs doesn't say again what the scope lists
    const body = k => new Set(stems(words(out.filter(y => y.kind === k)))), scope = new Set([...body('scope'), ...body('client')]), seen = new Set(), once = t => { const b = bare(s(t)); if (b.split(' ').length < 4) return true; if (seen.has(b)) return false; seen.add(b); return true; };
    for (const y of out) if (y.kind === 'needs') y.blocks = y.blocks.filter(b => !(b.type === 'paragraph' && (/^(we|our|the services?|you (have|need) to|you must|please)\b/i.test(s(b.text)) && inside(b.text, scope) >= .75 || /^you (need|want|require|would like)\b.*\b(support|help|offer|proposal|quotation)\.?$/i.test(s(b.text)) && s(b.text).split(/\s+/).length < 9)));
    for (const y of out.slice().reverse()) y.blocks = y.blocks.map(b => b.type === 'list' && Array.isArray(b.items) ? {...b, items: b.items.filter(once)} : b).filter(b => b.type === 'paragraph' ? once(b.text) : b.type !== 'list' || b.items.length);
    return out.filter(y => y.blocks.length);
  }
  // Words that stand only in a note to a colleague ("don't tell him about the waiver") must not reach the client, wherever the AI puts them
  const HUSH = /\b(don['’]?t|do not|never|internal|between us|off the record|keep (it|this)|not yet)\b/i, PLAIN = new Set(stems('tell mention say share show send write know client customer please keep never internal between record until later before not don note proposal offer formal tone yet him add put include'));
  function hush(list, text, left) {
    const flagged = [], only = new Set(left.filter(x => HUSH.test(x)).flatMap(n => { const rest = new Set(stems(text.split(n).join(' '))); return stems(n).filter(w => !rest.has(w) && !PLAIN.has(w) && !/^\d/.test(w)); }));
    if (!only.size) return flagged;
    const ok = t => { const w = stems(t), hit = w.filter(x => only.has(x)).length; if (hit && hit / w.length >= .5) return false; if (hit) flagged.push(s(t)); return true; };
    for (const y of list) y.blocks = y.blocks.map(b => b.type === 'list' && Array.isArray(b.items) ? {...b, items: b.items.filter(ok)} : b.type === 'table' && Array.isArray(b.rows) ? {...b, rows: b.rows.filter(r => ok((r.cells || []).join(' ')))} : typeof b.text === 'string' ? {...b, text: b.text.split(/(?<=[.!?])\s+/).filter(ok).join(' ')} : b)
      .filter(b => b.type === 'list' ? b.items.length : b.type === 'table' ? b.rows.length : s(b.text));
    return flagged;
  }
  // "One-time" beside a price only where the text says so
  const single = (list, text) => /\b(once(?! (we|you|the|all|it|they|a|this|that|signed|received|filing)\b)|one[ -]?time|one[ -]?off|single|fixed)\b/i.test(text) ? list : list.map(y => ({...y, blocks: y.blocks.map(b => b.type === 'table' ? table({...b, rows: b.rows.map(r => r.style === 'group' ? r : {...r, cells: r.cells.map((c, i) => i && c === 'One-time' ? '' : c)})}) : b)}));
  Z.fromAi = (a, today, src = '') => {
    a = a && typeof a === 'object' ? {...a} : {}; if (!src) return old.fromAi(a, today, src);
    // The plain reading of the text gives the details in their proper form. Where the two read a different client, the AI's stays and the list says so
    const own = Z.sort(src, today), g = own.fields, c = {...a.client}, by = {...a.prepared_by}, text = Z.clean(src).text, all = bare(text), notes = []; let other = false;
    for (const [k, f, n] of [['name', 'client', 'client'], ['company', 'company', 'client company']]) {
      const x = bare(s(c[k])), y = bare(g[f] || '');
      if (y && (!x || x.includes(y) || y.includes(x))) c[k] = !x || y.length >= x.length ? g[f] : caps(c[k]); else { if (y) { other = true; notes.push(`The ${n} may also be "${g[f]}".`); } if (x && !/[A-Z]/.test(c[k])) c[k] = caps(c[k]); }
    }
    a.client = {...c, email: g.email || c.email, phone: g.phone || c.phone};
    if (!other && g.title && g.title !== 'Proposal') a.title = g.title; else if (/\b(notes?|call|meeting|chat|minutes)\b/i.test(s(a.title))) a.title = '';
    // whoever signs a note to a colleague is not the consultant of the proposal, and a chat time is not its date
    const who = bare(s(by.name)), role = bare(s(by.role));
    if (g.consultant) a.prepared_by = {name: g.consultant, role: g.role || ''}; else if (!(role && role !== 'consultant' && all.includes(role)) && !(who && new RegExp('(prepared by|consultant)\\W+' + who.split(' ')[0], 'i').test(text))) a.prepared_by = {name: '', role: ''};
    const d = P.parseDate(s(a.date)); if (g.date) a.date = g.date; else if (d && !Z.compare(text, [], {date: d}, {ai: true, today: ''}).every(x => x.id !== '+fd' + d)) a.date = '';
    if (g.valid) a.validity = g.valid;
    a.sections = neat(single(sections(a.sections, src), text)); const secret = hush(a.sections, text, own.left); a.sections = a.sections.filter(y => y.blocks.length);
    // "Your company is X" says only what the client details already show
    const names = [c.name, c.company].map(x => bare(s(x))).filter(Boolean), idle = t => { const m = /^(?:your (?:company|name) is|you are|you represent|you are from)\s+(.+)$/i.exec(s(t)); return !!m && names.includes(bare(m[1])); };
    for (const y of a.sections) if (y.kind === 'needs') y.blocks = y.blocks.map(b => b.type === 'list' && Array.isArray(b.items) ? {...b, items: b.items.filter(t => !idle(t))} : b).filter(b => b.type !== 'list' || b.items.length);
    a.sections = a.sections.filter(y => y.blocks.length);
    // What the AI says it left out counts only where it is really gone and is a note, a greeting or a request. Anything else is a fact, and the comparison reports it as missing
    const got = new Set(stems(words(a.sections))), about = /\b(notes?|minutes) (from|of) (the |our |a )?(call|meeting|chat)\b/i, mine = [...own.left, ...own.said].map(bare);
    a.left_out = (Array.isArray(a.left_out) ? a.left_out : []).map(x => Z.clean(s(x)).text.trim()).filter(x => { if (!x || Z.headKind(x)) return false; if (about.test(x) && x.length < 120 || mine.includes(bare(x))) return true; const r = Z.sort(x, today); return !!(r.left.length || r.said.length) && !r.blocks.length && inside(x, got) < .7 || r.left.length > 0 && inside(x, got) < .7; });
    // the page adds up the fee lines itself, so a sum that the AI worked out is not shown
    const known = new Set((text.match(/\d[\d,]*/g) || []).map(x => x.replace(/,/g, ''))); a.unclear = (Array.isArray(a.unclear) ? a.unclear : []).filter(x => !(/\b(cells?|columns?)\b/i.test(s(x)) && !/\b(cells?|columns?)\b/i.test(text)) && !(/\b(add(s|ed)?( up)?|sums?|totals?|subtotals?)\b/i.test(s(x)) && (s(x).match(/\d[\d,]*\d/g) || []).some(n => !known.has(n.replace(/,/g, '')))));
    const r = old.fromAi(a, today, src); r.said.push(...r.left.filter(x => about.test(x))); r.left = r.left.filter(x => !about.test(x));
    // an instruction to a colleague that is still in the proposal
    const lines = words(a.sections).split('\n'), still = own.left.filter(x => /\b(don['’]?t|do not|never|internal|between us|off the record|keep (it|this))\b/i.test(x)).map(x => stems(x).length > 2 && lines.find(l => inside(x, new Set(stems(l))) >= .7)).filter(Boolean).concat(secret).filter((x, i, l) => l.indexOf(x) === i);
    // a sentence about the client by name, in the part that speaks to the client
    const person = s(c.name).replace(/^(mr|mrs|ms|miss|dr)\.? /i, ''), about3 = person && a.sections.filter(y => /^(summary|needs)$/.test(y.kind)).flatMap(y => words(y).split(/\n|(?<=[.!?])\s+/)).filter(l => l.includes(person) && /\b(wants?|needs?|has|have|is|would|her|his|their)\b/.test(l));
    r.notes = [...notes, ...r.notes, ...(about3 || []).slice(0, 2).map(l => `This sentence speaks about the client instead of to them: "${l.slice(0, 90)}"`), ...still.map(l => `This reads like a note to a colleague, and it is still in the proposal: "${l.slice(0, 90)}"`)];
    return r;
  };
  // The offer period also counts when only "Valid until" holds it
  Z.compare = (src, blocks, f, o = {}) => {
    // what was left out is found in the text whatever its capitals
    const whole = Z.clean(src).text; o = {...o, left: (o.left || []).flatMap(x => [x, x.replace(/^[^:.]{2,40}:\s+/, ''), ...x.replace(/^[^:.]{2,40}:\s+/, '').split(/(?<=[.!?])\s+/).filter(y => /\S\s+\S/.test(y))]).map(x => { const m = x.trim() && new RegExp(x.trim().split(/\s+/).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+'), 'i').exec(whole); return m ? m[0] : x; })};
    // a consultant kept from an earlier proposal gets a plain line; "You want us to" is said to the client, not about them
    const by = f.consultant && !bare(Z.clean(src).text).includes(bare(f.consultant)) ? f.consultant : ''; if (by) f = {...f, consultant: '', role: ''};
    blocks = blocks.map(b => b.runs ? {...b, runs: b.runs.map(x => ({...x, t: x.t.replace(/\b(You) (want|asked) us\b/gi, '$1 would like us')}))} : b);
    const r = old.compare(src, blocks, f, o); if (by && o.ai) r.push({id: '+by' + bare(by), text: `Your text names no consultant. The proposal says "Prepared by ${by}", kept from before. Change it under Details if that is wrong.`}); if (!f.valid || !(o.today || f.date) || !r.some(x => x.id[0] === '-')) return r;
    const text = Z.clean(src).text, less = text.split('\n').flatMap(l => l.split(/(?<=[.!?])\s+/)).filter(x => !(x.split(/\s+/).length < 9 && /\b(valid|good|open|offer|stands)\b/i.test(x) && Z.sort(x + '\n', f.date || o.today).fields.valid === f.valid)).join('\n'), rest = old.compare(less, blocks, f, o).map(x => x.id);
    return r.filter(x => x.id[0] !== '-' || rest.includes(x.id));
  };
  // The consultant stays under Details and is never part of the text to sort
  Z.toText = (blocks, f = {}) => old.toText(blocks, {...f, consultant: '', role: ''});
})();
