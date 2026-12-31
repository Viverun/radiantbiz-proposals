// Fee tables that mix one-time and recurring prices. A total that adds them together says nothing the client can use, so it is
// split: one-time fees, yearly fees, and what the first year costs. Only totals that agree with their lines are split.
// Where the text gives no total, the page adds the lines up itself, and only when each line can safely be added.
(() => {
  const P = window.PS_PARSE, Z = window.PS_TIDY, K = window.PS_TEMPLATE, T = c => P.text(c.runs).trim(), old = {sums: Z.sums, compare: Z.compare, toText: Z.toText, arrange: K.arrange, read: K.read};
  const EVERY = {yearly: /\b(annual(ly)?|yearly|p\.\s?a\b|(per|an?|each|every)\s+(year|annum|yr))|\/\s?(year|yr)\b/i, quarterly: /\b(quarterly|(per|an?|each|every)\s+quarter)\b|\/\s?quarter\b/i, monthly: /\b(monthly|(per|an?|each|every)\s+(month|mo))\b|\/\s?(month|mo)\b/i};
  const ODD = /\b(semi-?annual|half-?yearly|bi-?annual|biennial|twice|weekly|daily|(per|an?|each|every)\s+(week|day|hour)|every\s+(two|three|other|\d+))/i, ONCE = /\b(one[- ]?(time|off)|once|single|upfront)\b/i, TAX = /\b(vat|tax)\b(?!\s+(returns?|registration|filings?|advi[cs]\w*|compliance|services?|consult\w*|support|residen\w*|certificate|planning|group|de-?registration|and\b))/i;
  const ANYTOTAL = /^(grand |overall |sub-?\s?)?total\b|\b(in total|all in|altogether)\b/i, PLAIN = /^(the )?((grand|overall|full) )?(total|sum)( (fees?|costs?|amount|price|due|payable|investment))?$|^(in total|all in|altogether)$/i, YEAR1 = /^total\b.*\b(first year|year (1|one)|1st year)\b/i;
  const NAMES = {once: 'one-time', monthly: 'monthly', quarterly: 'quarterly', yearly: 'yearly'}, KINDS = Object.keys(NAMES), PART = /^Subtotal, (one-time|monthly|quarterly|yearly) fees$/;
  const FULL = {year: 'Total, first year', month: 'Total, first month', quarter: 'Total, first quarter', each: 'Total, one payment of each fee'}, isFull = t => Object.values(FULL).includes(t);
  // lines that can't simply be added: a choice between prices, a price for one unit, money that counts toward another fee
  const CHOICE = /\b(options?|optional|packages?|plans?|tiers?|basic|standard|premium|either|or|alternativ\w*|instead|if|when needed|on request|deposit|advance|retainer|instal?ments?|balance|credited|deduct\w*|refund\w*|estimat\w*|from|up to|between|extra|additional|add-?ons?|(at )?actuals?|approx\w*|(plus|\+|excl\w*\.?|before) (vat|tax)|(day|hourly|daily) rate|\d+\s*%)\b|%|\+\s*(vat|tax)\b/i, UNIT = /\b(each|apiece|per (?!year|annum|month|quarter|yr|mo\b)[a-z]+)\b/i, FREE = /^(included|free|nil|waived|no charge|n\/a|-|–|—)?$/i, PER = {once: 'Total', monthly: 'Total per month', quarterly: 'Total per quarter', yearly: 'Total per year'};
  const made = new Set(); // the totals this page worked out, so that they are never taken for figures of the text
  const near = (a, b) => Math.abs(a - b) < .011, show = v => { const [i, d] = v.toFixed(Math.abs(v % 1) > .004 ? 2 : 0).split('.'); return i.replace(/\B(?=(\d{3})+$)/g, ',') + (d ? '.' + d : ''); };
  const one = t => { const a = Z.amounts(t, true); return a.length === 1 && a[0].raw.length >= t.replace(/[*\s]/g, '').length - 2 ? a[0] : null; };

  function look(b) { // the prices of a table, and how often each is paid; null when that can't be told
    if (b.k !== 'table' || b.rows.length < 3) return null;
    const head = b.rows[0].map(T), n = head.length; if (/^(milestone|step|phase|stage|when|instal?ment|payment)\b/i.test(head[0] || '')) return null;
    let col = -1; for (let i = n - 1; i > 0 && col < 0; i--) { const v = b.rows.slice(1).filter(r => r.length === n && T(r[i])); if (v.length > 1 && v.filter(r => one(T(r[i]))).length / v.length > .7) col = i; }
    if (col < 0) return null;
    const freq = head.findIndex((h, i) => i && i !== col && /^(frequency|how often|billing|paid|period)/i.test(h)), items = [], totals = [], curs = new Set(); let odd = false, tax = false;
    b.rows.forEach((r, i) => {
      if (!i || r.length !== n) return; const name = T(r[0]), a = one(T(r[col]));
      if (!a) { if (T(r[col]) && /\d/.test(T(r[col])) && !PART.test(name)) odd = true; return; }
      if (PART.test(name)) return; if (ANYTOTAL.test(name) || isFull(name)) { totals.push({i, name, v: a.v}); return; }
      if (a.cur) curs.add(a.cur); if (TAX.test(name)) tax = true;
      const f = freq > 0 ? T(r[freq]) : '', rest = [name, ...r.filter((_, j) => j && j !== col && j !== freq).map(T)].join(' '), of = t => ODD.test(t) ? 'odd' : KINDS.find(k => EVERY[k] && EVERY[k].test(t)) || (ONCE.test(t) ? 'once' : '');
      const said = f ? of(f) || 'once' : of(rest); if (said === 'odd') odd = true;
      items.push({i, name, kind: said || 'once', said: !!said, v: /\b(discount|less|rebate)\b/i.test(name) ? -Math.abs(a.v) : a.v});
    });
    const sum = {}; for (const x of items) sum[x.kind] = (sum[x.kind] || 0) + x.v;
    const kinds = KINDS.filter(k => k in sum), plain = items.reduce((s, x) => s + x.v, 0), year = (sum.once || 0) + (sum.yearly || 0) + 12 * (sum.monthly || 0) + 4 * (sum.quarterly || 0);
    return {col, freq, items, totals, sum, kinds, plain, year, mixed: kinds.length > 1, clear: !odd && !tax && curs.size < 2};
  }
  const whole = (x, v) => { // the name of a total, by what it covers
    if (near(v, x.year) || near(v, x.plain) && !x.kinds.some(k => /^(monthly|quarterly)$/.test(k))) return FULL.year;
    return !near(v, x.plain) ? '' : x.kinds.includes('monthly') && x.kinds.includes('quarterly') ? FULL.each : x.kinds.includes('monthly') ? FULL.month : FULL.quarter;
  };
  const cell = (c, t, b) => ({...c, cs: 1, rs: 1, runs: t ? [{t, ...(b ? {b: true} : {})}] : []});

  function addable(b, x) {
    if (!x.clear || x.totals.length || x.items.length < 2 || x.items.some(q => q.v <= 0 && !/\b(discount|less|rebate)\b/i.test(q.name))) return false; const n = b.rows[0].length;
    return b.rows.every((r, i) => { const ts = r.map(T); if (PART.test(ts[0])) return false; if (r.length !== n) return !CHOICE.test(ts.join(' ')); if (!i) return !/\b(per|each|unit)\b/i.test(ts[x.col]) && !CHOICE.test(ts[x.col]);
      return (one(ts[x.col]) || FREE.test(ts[x.col])) && !ts.some((t, j) => j !== x.col && (CHOICE.test(t) || UNIT.test(t) && !Z.amounts(t, true).length)); });
  }
  // the total of the lines, as the last row
  function add(b, x) {
    const last = b.rows[x.items.at(-1).i], raw = T(last[x.col]), cur = (/^\s*([^\d\s]+\s?)?/.exec(raw) || [''])[0], after = (/\d(\s*[A-Za-z]{3})$/.exec(raw) || [])[1] || '', v = x.mixed ? x.year : x.plain;
    if (!(v > 0)) return b; made.add(show(v)); return {...b, rows: [...b.rows, last.map((c, j) => cell(c, j === 0 ? x.mixed ? FULL.year : PER[x.kinds[0]] : j === x.col ? cur + show(v) + after : '', true))]};
  }
  // -> the blocks with their totals split, and the prices whose frequency the text doesn't give
  function split(blocks) {
    const unsaid = []; let choice = false;
    // a total covers all fees, so none is added where another price stands beside the table or in a second table
    const alone = at => { if (blocks.filter(q => look(q)).length > 1) return false; const head = q => /^h/.test(q.k) && !/^note/i.test(P.text(q.runs)); let i = at, j = at + 1; while (i > 0 && !head(blocks[i - 1])) i--; while (j < blocks.length && !head(blocks[j])) j++;
      return !blocks.slice(i, j).some(q => q.runs && (/\d\s*%/.test(P.text(q.runs)) || /\b(vat|tax)\b/i.test(P.text(q.runs)) || Z.amounts(P.text(q.runs), true).length)); };
    const out = blocks.map((b, at0) => {
      if (b.runs) { if (/^h/.test(b.k)) choice = CHOICE.test(P.text(b.runs)); return b; }
      let x = look(b); if (x && !choice && addable(b, x) && alone(at0)) { b = add(b, x); x = look(b); } if (!x || !x.mixed || !x.clear || x.totals.length !== 1) return b;
      const t = x.totals[0], name = whole(x, t.v); if (!name || !(PLAIN.test(t.name.replace(/[:.]$/, '')) || YEAR1.test(t.name) || isFull(t.name)) || x.items.some(q => q.i > t.i)) return b;
      const row = b.rows[t.i], cur = (/^\s*([^\d\s]+\s?)?/.exec(T(row[x.col])) || [''])[0], after = (/\d(\s*[A-Za-z]{3})$/.exec(T(row[x.col])) || [])[1] || '';
      const fill = new Set(x.items.filter(q => !q.said).map(q => q.i)); x.items.filter(q => !q.said).forEach(q => unsaid.push(q.name));
      const rows = b.rows.map((r, i) => x.freq > 0 && fill.has(i) ? r.map((c, j) => j === x.freq ? cell(c, 'One-time') : c) : r).filter(r => !PART.test(T(r[0])));
      const at = rows.indexOf(row), parts = x.kinds.map(k => row.map((c, j) => cell(c, j === 0 ? `Subtotal, ${NAMES[k]} fees` : j === x.col ? cur + show(x.sum[k]) + after : '', true)));
      rows.splice(at, 1, ...parts, row.map((c, j) => j ? c : cell(c, name, true))); return {...b, rows};
    });
    return {blocks: out, unsaid};
  }
  // the same table as the text gives it, for the comparison and for sorting again
  const own = r => { const t = T(r[0]); return (isFull(t) || Object.values(PER).includes(t)) && r.some((c, j) => { const a = j && one(T(c)); return a && made.has(show(a.v)); }); };
  const join = blocks => blocks.map(b => b.k !== 'table' || !b.rows.some(r => PART.test(T(r[0])) || own(r)) ? b : {...b, rows: b.rows.filter(r => !PART.test(T(r[0])) && !own(r)).map(r => isFull(T(r[0])) ? r.map((c, j) => j ? c : cell(c, 'Total', true)) : r)});

  K.arrange = blocks => { const r = old.arrange(blocks), s = split(r.blocks); return {...r, blocks: s.blocks, unsaid: s.unsaid}; };
  K.read = (t, today) => { const r = old.read(t, today), s = split(r.blocks); return {...r, blocks: s.blocks, unsaid: s.unsaid}; };
  Z.compare = (src, blocks, f, o) => old.compare(src, join(blocks), f, o);
  Z.toText = (blocks, f) => old.toText(join(blocks), f);
  Z.sums = blocks => {
    const out = [], rest = blocks.map(b => {
      const x = look(b); if (!x) return b; const mine = b.rows.filter(r => PART.test(T(r[0])));
      if (!mine.length) { if (x.mixed && x.totals.some(t => PLAIN.test(t.name.replace(/[:.]$/, '')))) out.push('The total adds one-time and recurring fees together. Say in the table what it covers, such as the first year.'.replace('recurring', x.kinds.length === 2 && x.kinds[0] === 'once' ? NAMES[x.kinds[1]] : 'recurring')); return b; }
      const says = (name, v, sum) => out.push(`The ${name} add up to ${show(sum)}, but the table says ${show(v)}.`);
      for (const r of mine) { const k = KINDS.find(q => NAMES[q] === PART.exec(T(r[0]))[1]), a = one(T(r[x.col])), sum = x.sum[k] || 0; if (a && !near(a.v, sum)) says(NAMES[k] + ' fees', a.v, sum); }
      for (const k of x.kinds) if (!mine.some(r => T(r[0]) === `Subtotal, ${NAMES[k]} fees`)) out.push(`The table has ${NAMES[k]} fees, but no subtotal for them.`);
      for (const t of x.totals) if (isFull(t.name) && whole(x, t.v) !== t.name) says('lines above "' + t.name + '"', t.v, t.name === FULL.year && !near(t.v, x.year) ? x.year : x.plain);
      return {...b, rows: b.rows.filter(r => !PART.test(T(r[0])) && !isFull(T(r[0])))};
    });
    return [...out, ...old.sums(rest)];
  };
})();
