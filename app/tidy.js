// Turns rough content (notes, chat messages, one long paragraph) into the template's sections, lists and tables by fixed rules,
// turns the AI's answer into the same blocks, and compares either result with the text that was pasted. Nothing here changes a figure.
window.PS_TIDY = (() => {
  const P = window.PS_PARSE, T = b => P.text(b.runs || []);
  const words = 'two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
  const tens = {thirty: 30, forty: 40, fifty: 50, sixty: 60, ninety: 90};

  // kind, heading, a line that is only a heading, words that place a sentence. The order is the template's order.
  const KINDS = [
    ['summary', 'Executive summary', /^(executive )?summary|overview|introduction|intro|objectives?|purpose|background|about (the )?(project|proposal|client)$/, null],
    ['needs', 'Understanding your needs', /^(client('s)? )?(needs|requirements?|situation)|what (the )?client (wants|needs)|current situation|understanding( your needs)?$/, /\b(needs?|wants?|looking (for|to)|would like|requires?|plans? to|currently|at the moment)\b/i],
    ['scope', 'Scope of services', /^our (proposal|offer|work)|(our )?(scope( of (work|services?))?|services?( included| offered| we (offer|provide))?|inclusions?|included|work included|what we (will )?(do|provide)|what('s| is) included)$/, /\b(we will|we'll|we can|we do|we handle|we take care|includ(es?|ing|ed)|(we|they) (do|handle|manage)|set ?up|registration|prepar(e|ation)|support|assist|submit|filing|application|scope|services?)\b/i],
    ['deliverables', 'Deliverables', /^deliverables?|what (you|the client) (will )?(get|receive)s?$/, /\b(deliverables?|you (will )?(get|receive))\b/i],
    ['timeline', 'Timeline', /^(project )?(time ?line|schedule|duration|time ?frame|phases?|milestones?|steps and dates|how long)$/, /\b(\d+|two|three|four|five|six|seven|eight|nine|ten|twelve)\s*(-|to|–)?\s*\d*\s*(working |business )?(days?|weeks?|months?)\b|\b(weeks?|phase|month) \d|\btime ?line\b|\bstart(s|ing)?( date)?:? (on|in|by|from|\d)/i],
    ['fees', 'Investment summary & fee schedule', /^(our |professional |the )?(fees?|costs?|pricing|prices?|charges?|quotation|quote|budget|investment|money|amounts?)( (schedule|structure|breakdown|summary|details|are|is))?( (and|&) (fees?|costs?|pricing)( schedule)?)?|(fee schedule|costs?|pricing) (and|&) (fees?|costs?|pricing)$/, null],
    ['optional', 'Optional services', /^optional( services?| extras?| items?)?|add-? ?ons?|extras?$/, /\b(optional(ly)?|on request|if (needed|required))\b/i],
    ['payment', 'Payment schedule', /^(payment|payments)( (terms|schedule|plan|details|conditions))?|instal?lments?$/, /\b(advance|up ?front|instal?lments?|payable|pay(ment)?s?|invoiced?|balance|deposit|rest|now|before (we )?start|on (completion|signing|approval)|after)\b/i],
    ['client', 'Client responsibilities', /^(documents?|docs|papers?|paperwork)( (we |i )?(needed|needs?|required|to (provide|prepare|send)))?( from (you|(the )?client))?|client('s)? (responsibilit(y|ies)|to (provide|send|do))|(what )?we need( from (you|(the )?client))?|(needed|required) from (you|(the )?client)$/, /\b(passports?|proof of address|please (send|provide|share)|(client|you) (must|should|will need to|has to|have to|to) (provide|send|share|give|sign)|we (will )?need (from|your|the|a|copies|passport))\b/i],
    ['assumptions', 'Assumptions', /^assumptions?$/, /\b(we assume|assum(es?|ing|ption))\b/i],
    ['exclusions', 'Not included', /^(not included|exclusions?|excluded|out of scope|does not include|what('s| is) not included|not covered)$/, /\b(not includ(ed|e|ing)|exclud(es?|ed|ing)|not cover(ed)?|out of scope|(is|are) extra)\b|\b(we|our (fees?|price|offer|work)|this|it)\s+(don['’]?t|do not|does(n['’]t| not)|won['’]t|will not|can['’]?t|cannot|can not)\s+(do|offer|provide|handle|cover|include|give|prepare|arrange|help|assist|act|advise)\b|^(not (doing|handling|offering|providing|covering)|without|no (tax|legal|audit|visa))\b/i],
    ['terms', 'Terms and conditions', /^(general )?(terms( (and|&|n) conditions)?|t ?& ?c'?s?|conditions|rules|notes?|validity|confidentiality|other (points|terms|notes))$/, /\b(valid(ity)? |confidential|refund|cancel|terminat|notice|liab|guarantee)/i],
    ['next', 'Next steps', /^next steps?|(how )?to (proceed|start|go ahead)$/, /\b(next steps?|once (you |the client )?(sign|approve|confirm)|to (proceed|go ahead))\b|^to start\b/i]
  ];
  const RANK = Object.fromEntries(KINDS.map((k, i) => [k[0], i])), HEAD = Object.fromEntries(KINDS.map(k => [k[0], k[1]]));
  const whole = re => new RegExp('^(?:' + re.source.replace(/^\^|\$$/g, '') + ')$', 'i');
  const LINE = KINDS.map(k => [k[0], whole(k[2])]);
  const headKind = s => { const t = s.toLowerCase().replace(/^\W*\d{0,2}[.)]?\s*/, '').replace(/[\s:.\-–—*_]+$/, '').replace(/’/g, "'").trim(); const h = t.length < 48 && LINE.find(([, re]) => re.test(t)); return h ? h[0] : ''; };

  const CUR = 'USD|AED|EUR|GBP|INR|SAR|US\\$|Rs\\.?|dhs?\\.?|dirhams?|dollars?|euros?|pounds?|[$€£₹]';
  const MONEY = new RegExp(`(?<![\\w.,/])(?:(${CUR})\\s*)?(\\d{1,3}(?:,\\d{2,3})+|\\d+)(\\.\\d{1,2})?(?:\\s*(k|K|thousand)\\b)?(?:\\s*(${CUR})(?![A-Za-z]))?(\\s*\\/-)?`, 'gi');
  const code = s => !s ? '' : /^(us\$|usd|dollar)/i.test(s) ? 'USD' : /^(aed|dh|dirham)/i.test(s) ? 'AED' : /^(₹|inr|rs)/i.test(s) ? 'INR' : /^(€|eur)/i.test(s) ? 'EUR' : /^(£|gbp|pound)/i.test(s) ? 'GBP' : s.toUpperCase();
  const UNIT = /^\s*[-–]?\s*(%|percent|days?|weeks?|months?|years?|hours?|hrs?|minutes?|pages?|people|persons?|owners?|shareholders?|directors?|partners?|companies|copies|visas?\b(?! (fee|cost))|employees|staff|banks?|sessions?|meetings?|rounds?|am|pm|st|nd|rd|th|x\b|working|business|calendar|names?|documents?|properties|options?)\b|^\s*%/i;
  // Every figure in a line that can be a price. Loose: a bare number counts too (used only where the text is about fees)
  function amounts(s, loose) {
    const out = []; let m; MONEY.lastIndex = 0;
    while ((m = MONEY.exec(s))) {
      const cur = code(m[1] || m[5]), end = m.index + m[0].length, after = s.slice(end), before = s.slice(0, m.index);
      const v = +(m[2].replace(/,/g, '') + (m[3] || '')) * (m[4] ? 1000 : 1);
      if (!cur && (!loose || UNIT.test(after) || /^[-–/.]\d/.test(after) || /\b(year|phase|step|stage|week|month|day|no\.?|section|month|option)\s*$/i.test(before) || /[-–+]$/.test(before) && /\d[-–]$/.test(before) || v < 20 || v >= 2020 && v <= 2035 && /^\d{4}$/.test(m[2] + (m[4] || '')))) continue;
      out.push({at: m.index, end, raw: m[0], cur, v, dec: m[3] || ''});
    }
    return out;
  }
  const money = (v, dec) => { const [i, d] = v.toFixed(dec && !/^\.0+$/.test(dec) ? 2 : 0).split('.'); return i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (d ? '.' + d : ''); };

  const ACR = /\b(difc|dfsa|adgm|uae|llc|usd|aed|eur|gbp|spv|kyc|vat|ubo|aml|csp|cv|id|cfo|ceo|hr|fzco|fze|dmcc|gcc|poa|nda|ksa|dnfbp)\b/g;
  const up = s => { s = s.trim().replace(ACR, x => x.toUpperCase()).replace(/\b(dubai|abu dhabi|sharjah|london|singapore|india)\b/g, x => x.replace(/\b[a-z]/g, y => y.toUpperCase())).replace(/\bi\b(?!\.)/g, 'I'); return s.replace(/^([("'“]?)([a-z])(?![a-z]*[A-Z])/, (_, a, b) => a + b.toUpperCase()); };
  const SMALL = /^(a|an|and|the|of|for|in|on|at|to|or|by|with|from)$/;
  const titled = s => up(s).split(/\s+/).map((w, i) => i && SMALL.test(w.toLowerCase()) ? w.toLowerCase() : /^[a-z]/.test(w) ? w[0].toUpperCase() + w.slice(1) : w).join(' ');
  const dot = s => /[.!?:;…)]$/.test(s) || s.split(/\s+/).length < 5 ? s : s + '.';
  const label = s => { const m = /^([A-Z][^:.!?]{1,38}):\s+(\S.*)$/s.exec(s); return m && m[1].split(' ').length <= 5 && !/^https?$/i.test(m[1]) ? [{t: m[1] + ':', b: true}, {t: ' ' + m[2]}] : [{t: s}]; };
  const caps = s => sentences(s).map(up).join(' ');
  const p = s => ({k: 'p', runs: label(dot(caps(s)))}), li = (s, o = {}) => ({k: 'li', lvl: o.lvl || 0, ...(o.ord ? {ord: true} : {}), runs: label(caps(s).replace(/\s*[;,]$/, ''))});
  const cell = (t, b, cs = 1) => ({runs: t ? [{t, ...(b ? {b: true} : {})}] : [], cs, rs: 1});

  // ---- reading the text ----
  const CHAT = [/^\u200e?\[\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4},?\s+\d{1,2}[:.]\d{2}(?:[:.]\d{2})?\s*(?:[ap]\.?m\.?)?\]\s*([^:]{1,40}):\s*/i, /^\u200e?\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4},?\s+\d{1,2}[:.]\d{2}(?:[:.]\d{2})?\s*(?:[ap]\.?m\.?)?\s*[-–]\s*(?:([^:]{1,40}):\s*)?/i];
  const CHATTER = /^(hi|hello|hey|dear|good (morning|afternoon|evening)|salam|thanks|thank you|thx|regards|best regards|kind regards|best|cheers|ok|okay|noted|pls|please)\b[^.\d:]{0,28}[,.!]*$/i;
  const DROP = /(end-to-end encrypted|<?(media|image|video|document|audio) omitted>?|this message was (deleted|edited)|^missed (voice|video) call)/i;
  const BUL = /^\s*(?:[•●▪◦○‣·*]|[-–](?=\s)|→|✓|✔)\s*/;
  function clean(src) {
    let chat = 0; const names = new Set();
    const lines = src.replace(/\r\n?|\u2028|\u2029/g, '\n').replace(/[\u00a0\u202f]/g, ' ').split('\n').map(l => {
      for (const re of CHAT) { const m = re.exec(l); if (m) { chat++; if (m[1]) names.add(m[1].trim()); return l.slice(m[0].length); } }
      return l;
    }).filter(l => !DROP.test(l));
    return {text: lines.join('\n'), chat, names: [...names]};
  }
  function toLines(src, chat) {
    const raw = src.split('\n'), max = Math.max(...raw.map(l => l.trim().length)), out = [], wrapped = !chat && max < 130 && raw.filter((l, i) => l.trim().length >= max - 16 && (raw[i + 1] || '').trim() && !BUL.test(raw[i + 1])).length >= 3; // long lines that carry on, not a list of long bullets
    let gap = true;
    for (const [i, r] of raw.entries()) {
      const cells = r.includes('\t') || / \| /.test(r) ? r.trim().replace(/^\||\|$/g, '').split(/\s*\t+\s*|\s+\|\s+/).map(x => x.trim()) : [];
      if (cells.length > 1 && !/^[\s•●▪*-]*\t/.test(r) && !BUL.test(cells[0] + ' ') && (cells.length > 2 || !/^\d{1,2}[.)]?$/.test(cells[0]))) { if (cells.every(x => /^:?-+:?$/.test(x))) continue; const q = out[out.length - 1]; if (q && q.cells && !gap) q.cells.push(cells); else out.push({t: cells.join(' '), cells: [cells], gap, len: 0}); gap = false; continue; }
      { const q = out[out.length - 1], n = raw[i + 1] || ''; if (q && q.cells && !gap && r.trim() && n.includes('\t') && !r.includes('\t') && !/:\s*$|^\s*\d/.test(r)) { q.cells.push([r.trim()]); continue; } }
      const hash = /^\s*#{1,6}\s+\S/.test(r);
      const t = r.trim().replace(/\t/g, ' ').replace(/\*\*|__/g, '').replace(/^#{1,6}\s+/, '').replace(/ {2,}/g, ' ');
      if (!t) { gap = true; continue; }
      const last = out[out.length - 1], bullet = BUL.test(t), num = /^(\d{1,2})[.)]\s+/.exec(t);
      // hard line breaks from mail or PDF: the line above ran to the full width and this one carries on
      if (last && !gap && !bullet && !num && last.len > 58 && wrapped && last.len >= max - 16 && !/[.:!?]$/.test(last.t) && !headKind(t) && !/^[a-z][a-z' ]{2,28}:(\s|$)/i.test(t)) { last.t += ' ' + t; last.len = t.length; continue; }
      out.push({t: t.replace(BUL, '').replace(/^\d{1,2}[.)]\s+|^\d{1,2}(\.\d{1,2})+[.)]?\s+(?=[A-Z])/, ''), li: bullet, ord: !!num, gap, len: t.length, ...(hash ? {hash} : {})}); gap = false;
    }
    for (const l of out) if (l.cells) { if (l.cells.length < 2) delete l.cells; else { const w = l.cells[0], paid = w.findIndex((x, i) => i && amounts(x, false).length); if (paid > 0) l.cells.unshift(w.map((_, i) => i === 0 ? 'Cost component' : i === paid ? 'Amount' : FREQ.test(w[i]) ? 'Frequency' : '')); const n = Math.max(...l.cells.map(x => x.length)), ac = l.cells[0].reduce((a, h, i) => i && /amount|fee|price|cost|total|usd|aed/i.test(h) ? i : a, 0); for (const c of l.cells) { const j = c.length < n && ac ? c.findIndex((x, i) => i && i < ac && /\d/.test(x) && amounts(x, true).length === 1) : -1; if (j > 0) c.splice(j, 0, ...Array(ac - j).fill('')); } l.table = {k: 'table', rows: l.cells.map((c, i) => c.length === 1 && i ? [cell(c[0], 1, n)] : [...Array(n)].map((_, j) => cell(c[j] || '', !i || TOTAL.test(c[0]))))}; } }
    return out.filter(l => l.t);
  }
  const ABBR = /\b(Mr|Mrs|Ms|Dr|St|No|Ref|approx|incl|excl|e\.g|i\.e|etc|vs|Ltd|Inc|Co|Tel|Rs|Dhs)\.$/i;
  function sentences(s) {
    const out = []; let cur = '';
    for (const part of s.split(/(?<=[.!?;])\s+/)) { cur += (cur ? ' ' : '') + part; if (!ABBR.test(cur)) { out.push(cur.replace(/;$/, '')); cur = ''; } }
    if (cur) out.push(cur); return out;
  }

  // ---- client details ----
  const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, PHONE = /(?<![\d,.])(?:\+|00)\d[\d ().-]{6,17}\d|(?<![\d,.])0\d[\d -]{7,12}\d/;
  const NAMEW = "[A-Z][\\w'’-]*\\.?", CO = "(?:LLC|L\\.L\\.C|Ltd|Limited|Holdings?|Group|FZE|FZCO|FZ|Inc|Studios?|Trading|Ventures|Capital|Partners|Investments?|Consult(?:ing|ancy)|Solutions|Industries|Enterprises|Company|Foundation|Properties|Technologies|Logistics)";
  const FIELD = /^(client|client name|name|customer|prepared for|attention|attn|contact(?: person)?|company|company name|e-?mail(?: id)?|phone|phone no|mobile|tel|telephone|contact (?:no|number)|number|consultant|prepared by|date|proposal date|ref|reference|ref no|validity|valid|valid (?:for|until|till)|title|subject|service)\s*(?:[:=]|\s[-–]\s)\s*(\S.*)$/i;
  function details(lines, f, today) {
    const left = [];
    const take = (k, v) => { if (v && !f[k]) f[k] = v.trim().replace(/[,;.]+$/, ''); };
    const who = v => { // "Omar Siddiq, Blue Harbour Trading LLC" or "Omar from Blue Harbour"
      v = v.replace(EMAIL, '').replace(PHONE, '').replace(/\b(e-?mail|phone|mobile|tel|contact)( (is|no|number))?\s*[:.-]?\s*(?=[,;]|$)/gi, '').replace(/[\s,;]+$/, '');
      const m = /^(.*?)(?:\s*[,(]\s*|\s+(?:from|of|at|@|with)\s+)(.+?)\)?$/i.exec(v);
      const co = new RegExp(`\\b${CO}\\b`, 'i');
      if (/\([^)]*\)\s+\S/.test(v) && co.test(v) && !/,/.test(v)) { take('company', titled(v)); return; } // "Lumen Arc Holdings (DIFC) Ltd"
      if (m) { let a = m[1], b = m[2].split(/[,;]/)[0].replace(/^(the|company)\s+/i, ''); if (/^contact\b/i.test(b) || co.test(a) && !co.test(b)) [a, b] = [b.replace(/^contact( person)?( is)?:?\s+/i, ''), a]; take('client', titled(a)); take('company', titled(b)); } else if (co.test(v)) take('company', titled(v)); else take('client', titled(v));
    };
    for (const l of lines) {
      if (l.table || l.head) { left.push(l); continue; }
      const fresh = /^(?:hi,? )?(?:we have a |a )?new (?:lead|client|customer|enquiry|inquiry)\s*(?:is|[,:–-])\s*([A-Z].*)$/i.exec(l.t); if (fresh && /^[A-Z]/.test(fresh[1]) && fresh[1].split(' ').length < 9) { if (/,|\b(from|of|at)\b/.test(fresh[1]) || new RegExp(`\\b${CO}\\b`).test(fresh[1])) who(fresh[1]); else take('company', titled(fresh[1])); continue; }
      const m = FIELD.exec(l.t), mails = l.t.match(EMAIL), tel = PHONE.exec(l.t);
      if (mails) take('email', mails[0]); if (tel && !amounts(tel[0]).length) take('phone', tel[0]);
      if (m && !(m[1].toLowerCase() === 'service' && m[2].split(',').length > 1)) {
        const k = m[1].toLowerCase(), v = m[2];
        if (/^(client|customer|prepared for|att|contact( person)?$|name)/.test(k)) who(v);
        else if (/^company/.test(k)) take('company', titled(v));
        else if (/mail|phone|mobile|tel|number|contact (no|number)/.test(k)) { if (!mails && !tel) take(/mail/.test(k) ? 'email' : 'phone', v); }
        else if (/consultant|prepared by/.test(k)) { const [n, ...r] = v.split(/\s*[,|(]\s*/); take('consultant', titled(n)); if (r.length) take('role', up(r.join(', ').replace(/\)$/, ''))); }
        else if (/date/.test(k)) { const d = P.parseDate(v); if (d) take('date', d); else left.push(l); }
        else if (/^ref/.test(k)) take('ref', v);
        else if (/^valid/.test(k)) left.push({...l, t: 'Valid ' + (/^(for|until|till)\b/i.test(v) ? v : /^\d+ /.test(v) && !P.parseDate(v) ? 'for ' + v : 'until ' + v), kind: 'terms'});
        else if (/title|subject|service/.test(k)) take('title', /proposal|quotation|offer/i.test(v) ? titled(v) : 'Proposal for ' + titled(v));
        continue;
      }
      // a line that only holds details: "omar@x.com", "+971 50 …", "Mr. Omar Siddiq, Blue Harbour Trading LLC"
      const rest = l.t.replace(EMAIL, '').replace(PHONE, '').replace(/\b(e-?mail|phone|mobile|tel|contact|person|number|and|is|his|her|their|the|on|at|or|client)\b/gi, '').replace(/[\s,;:|/().-]+/g, ' ').trim();
      if ((mails || tel) && rest.split(' ').filter(Boolean).length <= 5) {
        if (rest && !f.client && /^[A-Z]/.test(rest)) who(l.t.replace(/^\s*(the )?(client( contact)?|contact( person)?)( is|'s name is)?\s*[:-]?\s*/i, '')); 
        if (!rest || f.client && rest.toLowerCase().split(' ').every(w => (f.client + ' ' + (f.company || '')).toLowerCase().includes(w.replace(/\.$/, '')) || /^(from|of|with|name)$/.test(w))) continue;
      }
      left.push(l);
    }
    const all = left.map(l => l.t).join('\n');
    let m;
    if (!f.client && (m = new RegExp(`\\b(?:Mr|Mrs|Ms|Miss|Dr|Eng|Sheikha?)\\.?\\s+${NAMEW}(?:[ ]+${NAMEW}){0,3}`).exec(all))) take('client', m[0]);
    if (!f.client && (m = new RegExp(`\\b(?:[Oo]ur|[Nn]ew|[Tt]he) client,?\\s+(${NAMEW}(?:[ ]+${NAMEW}){1,2})\\s+(?:of|from|at)\\s`).exec(all))) take('client', m[1]);
    if (!f.client && (m = /\bclient(?:'s name| contact)?\s+(?:is|name is|name|called)\s+([a-z][\w'’-]*(?:\s+(?!from|of|at|with|and|who|which|needs?|wants?|is|has|email|phone)[a-z][\w'’-]*){0,3})/i.exec(all)) && !/^(a|an|the|looking|based|in|not|ready|happy|new|also)\b/i.test(m[1])) take('client', titled(m[1]));
    if (!f.client && (m = new RegExp(`\\b[Cc]ontact(?: person)?(?: is|:)?\\s+(${NAMEW}(?:[ ]+${NAMEW}){1,3})`).exec(all))) take('client', m[1]);
    if (!f.client && (m = new RegExp(`\\b(?:proposal|quotation|quote|offer)\\s+(?:is\\s+)?for\\s+(${NAMEW}(?:[ ]+${NAMEW}){1,3})\\s*(?:from\\s|of\\s|at\\s|\\(|,)`).exec(all))) take('client', m[1]);
    if (!f.company && (m = new RegExp(`\\b((?:[A-Z][\\w&'’.-]*[ ]+(?:and |& |of )?){1,5}${CO}\\b\\.?)`).exec(all))) take('company', m[1].replace(/^(The|For|From|Our|Client|Company|Dear|Hi|Mr|Ms|Mrs)\s+/, '').replace(/^.*?\b(?:from|of|at|is)\s+(?=[A-Z])/, ''));
    if (!f.company && f.client && (m = new RegExp(`${f.client.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')},?\\s*(?:\\bfrom\\s|\\bof\\s|\\bat\\s|\\bwith\\s|\\()\\s*(?:the\\s+)?([\\w&][\\w&'’. -]{2,40}?)(?=\\s+(?:who|which|that|wants?|needs?|is|are|has|have|they|he|she|to|for|on|in|email|phone)\\b|\\s*[,;()\\n]|\\.\\s|\\.?$)`, 'i').exec(all)) && !/^(a|an|his|her|their|our|two|\d)/i.test(m[1])) take('company', titled(m[1]));
    if (!f.date && (m = /\b(?:dated|proposal date)\s+(.{6,24})/i.exec(all))) take('date', P.parseDate(m[1]));
    validity(all, f, today);
    return left;
  }
  // "Her email is x and her phone is y": already in the client details
  const onlyContact = (s, f = {}) => { let t = s.replace(EMAIL, '').replace(PHONE, ''); for (const k of ['company', 'client']) if (f[k]) t = t.split(f[k]).join('').split(f[k].replace(/^(mr|mrs|ms|dr)\.? /i, '')).join(''); return t !== s && !t.replace(/\b(e-?mail|phone|mobile|tel|contact|number|and|is|his|her|their|the|on|at|or|client|you|can|reach|them|him|call|by|whatsapp|no|details?|are|company|person|name|from|of|with|for|at|to)\b/gi, '').replace(/[^a-z]+/gi, ''); };
  function validity(all, f, today) {
    let m;
    if (f.valid) return;
    const num = s => /^\d+$/.test(s) ? +s : words.indexOf(s.toLowerCase()) + 2 || tens[s.toLowerCase()] || (/^one|a$/i.test(s) ? 1 : 0);
    if ((m = /\b(?:valid|open|offer stands)\b[^.\n]{0,34}?\b(?:until|till|to|through|up to)\s+(.{6,24})/i.exec(all))) { const d = P.parseDate(m[1]); if (d) { f.valid = d; return; } }
    if ((m = /\b(?:valid(?:ity)?|(?:offer|proposal|quote|quotation|prices?) (?:is |are |stays? )?(?:good|open|stands))(?:\s+(?:is|period|of|for|will be|remains?|stays?))*\s*:?\s*(?:for\s+)?(\d{1,3}|[a-z]+)\s*(?:\(\w+\)\s*)?(?:calendar |working |business )?(day|week|month)s?\b/i.exec(all)) && num(m[1])) f.valid = P.addDays(f.date || today, num(m[1]) * {day: 1, week: 7, month: 30}[m[2].toLowerCase()]);
  }
  // Only a real title line, or the company or client: a title guessed from a sentence reads wrong on a cover
  const title = f => { if (!f.title) f.title = f.company || f.client ? 'Proposal for ' + (f.company || f.client) : 'Proposal'; };

  // ---- lists and tables ----
  function commaList(s, min = 3) {
    if (/\d,\d{3}/.test(s) && !/, /.test(s)) return null;
    const parts = s.replace(/[.;]$/, '').split(/\s*[;,]\s+(?![^(]*\))/).filter(Boolean);
    const last = parts.pop();
    if (/^(and|&|plus|or)\s/i.test(last)) parts.push(last.replace(/^(and|&|plus|or)\s+/i, '')); else parts.push(...(parts.length ? last.split(/\s+(?:and|plus)\s+/i) : [last]));
    return parts.length >= min && parts.every(x => x && x.split(/\s+/).length <= 11) ? parts : null;
  }
  const LEAD = /^(.{0,90}?\b(?:includ(?:es?|ing|ed(?: are)?)|cover(?:s|ing)?|handles?|provides?|needs?|require[sd]?|such as|consists? of|exclud(?:es?|ing|ed(?: are)?)|do|does|send|share|prepare|receive|gets?|are|is|with|arrange|take care of)\b)\s*:?\s+(.+)$/is;
  function listOf(s) {
    if (/[.!?]\s+[A-Z]/.test(s)) return null;
    const c = s.indexOf(': '); if (c > 0 && c < 90) { const items = commaList(s.slice(c + 2), 2); if (items) return {lead: s.slice(0, c), items}; }
    const us = x => x && /^us\s/i.test(x.items[0]) ? {lead: x.lead + ' us', items: [x.items[0].slice(3), ...x.items.slice(1)]} : x;
    const w = /^((?:we|our team|radiantbiz|the team)\s+(?:will|shall|can|would)|we'll)\s+(.+)$/is.exec(s), acts = w && commaList(w[2]); if (acts && acts.every(x => /^[a-z]+\s/i.test(x) && !/^(the|a|an|his|her|their|its|all|and|two|three)\s/i.test(x))) return {lead: w[1], items: acts};
    const m = LEAD.exec(s); if (m && !/,/.test(m[1])) { const items = commaList(m[2]); if (items) return us({lead: m[1], items}); }
    const items = commaList(s); return items && items.every(x => x.split(/\s+/).length <= 7) && !/\b(will|is|are|was|has|have|we|they|he|she|which|because|so|but)\b/i.test(items.join(' ')) ? {lead: '', items} : null;
  }
  const FREQ = /\s*[-–,(]?\s*\b(one[- ]?(?:time|off)|once(?: only)?|annual(?:ly)?|yearly|monthly|quarterly|(?:per|each|every)\s+[a-z]+|an?\s+(?:year|month|quarter|person|session|hour|day))\b\)?|\s*\/\s*(year|yr|month|mo|person|visa|quarter)\b/i;
  const often = s => /^(one[- ]?(time|off)|once( only)?)$/i.test(s) ? 'One-time' : /^(annual(ly)?|yearly|(per|each|every|an?)\s+(year|annum|yr))$/i.test(s) ? 'Annual' : /^(monthly|(per|each|every|an?)\s+(month|mo))$/i.test(s) ? 'Monthly' : /^(quarterly|(per|each|every|an?)\s+quarter)$/i.test(s) ? 'Quarterly' : up(s).replace(/^(An?|Each|Every) /, 'Per ');
  function feeRow(s, a) { // "Company setup 3650 one time (docs and filing)"
    let pre = s.slice(0, a.at), post = s.slice(a.end), notes = '', freq = '';
    const trim = x => x.replace(/^[\s\-–—:=,.@/|]+|[\s\-–—:=,.@/|]+$/g, '').replace(/^(and|plus|then|also)\s+/i, '').trim();
    const n = /\(([^)]+)\)/.exec(post) || /\(([^)]+)\)/.exec(pre); if (n) { notes = up(n[1]); post = post.replace(n[0], ''); pre = pre.replace(n[0], ''); }
    const tot = TOTAL.test(pre), end = tot ? null : new RegExp('(?:' + FREQ.source + ')\\s*$', 'i').exec(pre), fr = tot ? null : FREQ.exec(post) || end;
    if (fr) { freq = often(fr[1] || 'per ' + fr[2]); if (fr === end) pre = pre.slice(0, fr.index); else post = post.replace(fr[0], ' '); }
    pre = trim(pre).replace(/\s*\b(is|are|will be|comes? to|at|of|for|=|charged at|approx\.?|about|around)$/i, '').trim(); post = trim(post);
    const f = /^(?:for|towards|covering)\s+(.+)$/i.exec(post), generic = /^(?:(?:our|the|a|total|professional|we (?:will )?(?:charge|take|ask)|charge|it|this|that)\s*)*(?:fees?|price|cost|charges?|amount|rate)?$/i;
    const span = f && generic.test(pre) && /^(?:the |one |a |each |every )?(year|month|quarter)$/i.exec(f[1]); if (span) { notes = notes || up(post); post = ''; if (!pre || /\b(we|charge)\b/i.test(pre)) pre = 'Fee'; }
    let name = f && !span && generic.test(pre) && !/total/i.test(pre) ? f[1] : pre;
    if (name === pre && post) { if (!pre) name = post.replace(/^for\s+/i, ''); else notes = notes ? notes + '. ' + up(post) : up(post); }
    name = trim(name).replace(/^(so|making|giving|which makes|that is|that's)\b\s*/i, '').replace(/^(the|our)\s+/i, '');
    if (/^(in total|all in|altogether|total)$/i.test(name) || !name && /^(in total|all in|altogether)/i.test(notes)) { name = 'Total'; if (/^(in total|all in|altogether)$/i.test(notes)) notes = ''; }
    if (!name && freq) { name = freq; freq = ''; }
    if (!freq && !tot && /^(monthly|yearly|annual|quarterly)\s/i.test(name)) freq = often(name.split(' ')[0]);
    return {name: up(name) || 'Item', freq, notes, a};
  }
  const TOTAL = /^(grand |overall |sub-?\s?)?total\b|\b(in total|all in|altogether)\b/i;
  function feeTable(rows, seen) {
    const curs = [...new Set(rows.filter(r => r.a).map(r => r.a.cur).filter(Boolean))], one = curs.length <= 1 ? curs[0] || seen || '' : '', sym = /^[$€£]$/.test(one);
    const fr = rows.some(r => r.freq), no = rows.some(r => r.notes), n = 2 + fr + no;
    const head = ['Cost component', ...(fr ? ['Frequency'] : []), 'Amount' + (one && !sym ? ` (${one})` : ''), ...(no ? ['Notes'] : [])];
    return {k: 'table', rows: [head.map(x => cell(x, 1)), ...rows.map(r => {
      if (!r.a) return [cell(r.name, 1, n)];
      const tot = TOTAL.test(r.name), v = money(r.a.v, r.a.dec), val = one ? (sym ? one : '') + v : (r.a.cur ? r.a.cur + (/\w/.test(r.a.cur) ? ' ' : '') : '') + v;
      return [cell(r.name, tot), ...(fr ? [cell(r.freq)] : []), cell(val, tot), ...(no ? [cell(r.notes)] : [])];
    })]};
  }
  // Splits "setup is 4,500 USD, licence 2,100 and office 2,600" into one piece per price
  function perAmount(s) {
    const am = amounts(s, true); if (am.length < 2) return [s];
    const cuts = []; for (let i = 0; i < am.length - 1; i++) {
      const mid = s.slice(am[i].end, am[i + 1].at), m = /\s*[,;.]\s+(?:and |plus |then )?|\s+(?:and|plus|then)\s+/i.exec(mid); if (!m) return [s];
      cuts.push([am[i].end + m.index, am[i].end + m.index + m[0].length]);
    }
    const out = []; let at = 0; for (const [a, b] of cuts) { out.push(s.slice(at, a)); at = b; } out.push(s.slice(at)); return out;
  }
  const DUR = /(?:\b(?:in |within |about |around |approx\.? |takes? |by |during )?((?:weeks?|months?|days?)\s*\d+(?:\s*(?:-|–|to)\s*\d+)?|(?:\d+|two|three|four|five|six|seven|eight|nine|ten|twelve|one)(?:\s*(?:-|–|to)\s*\d+)?\s*(?:working |business |calendar )?(?:days?|weeks?|months?)))\b/i;
  function stepRow(s) {
    const m = DUR.exec(s); if (!m || DUR.test(s.slice(m.index + m[0].length))) return null;
    const pre = s.slice(0, m.index), post = s.slice(m.index + m[0].length), trim = x => x.replace(/^[\s\-–—:=,.(]+|[\s\-–—:=,.)]+$/g, '').replace(/^(for|and|of|then)\s+/i, '');
    let a = trim(pre), more = ''; const b = trim(post);
    a = a.replace(/\s+(another|a further|further|an extra|extra)$/i, (_, w) => { more = w + ' '; return ''; }).replace(/\s+(is|are|takes?|will take|needs?|will be|should take|lasts?)$/i, '').replace(/^(the )?(time ?line|duration|time ?frame)$/i, 'Overall');
    if (a && b || !(a || b) || (a || b).split(/\s+/).length > 12) return null;
    return [up(a || b), up(more + m[0].replace(/^(in|takes?|by|during)\s+/i, ''))];
  }
  const table2 = (h, rows) => ({k: 'table', rows: [h.map(x => cell(x, 1)), ...rows.map(r => r.map((x, i) => cell(x, i === 0)))]});

  // ---- one section ----
  function build(kind, items, ctx) {
    if (items.some(x => x.table)) { const o = []; let part = []; for (const x of [...items, null]) { if (x && !x.table) { part.push(x); continue; } if (part.length) o.push(...build(kind, part, ctx)); part = []; if (x) o.push(x.table); } return o; }
    const out = [], lines = items.filter(x => x.t);
    const prose = s => s.split(/\s+/).length > 16 || /[.!?]\s+[A-Z]/.test(s) || /^(we|our|this|it|the|you|he|she|they)\b.*\.$/i.test(s) && s.split(/\s+/).length > 8;
    if (kind === 'fees' || kind === 'optional') {
      const isHead = l => /:$/.test(l.t) && l.t.length < 60, priced = x => x.filter(l => amounts(l.t, true).length === 1).length;
      if (lines.some(isHead)) { // separate price lists under their own headings stay separate
        const part = [[]]; lines.forEach(l => isHead(l) ? part.push([l]) : part[part.length - 1].push(l));
        if (part.filter(x => priced(x.filter(l => !isHead(l))) > 1).length > 1 && part.some(x => x.some(l => TOTAL.test(l.t)))) return part.filter(x => x.length).flatMap(x => isHead(x[0]) ? [{k: 'h3', runs: [{t: up(x[0].t.replace(/:$/, ''))}]}, ...build(kind, x.slice(1), ctx)] : build(kind, x, ctx));
      }
      const rows = [], after = []; let table = false;
      for (const l of lines) {
        { // "visas 5,200 AED each, so 15,600": one row, with the price of one in the notes
          const am = amounts(l.t, true), mid = am.length === 2 && l.t.slice(am[0].end, am[1].at), e = mid && /^\s*(each|per [a-z]+|x \d+)\s*,?\s*(so|=|total(?:ling)?|making|which is|i\.e\.)\s*$/i.exec(mid);
          if (e && !/[a-z]{4}/i.test(l.t.slice(am[1].end))) { const x = feeRow(l.t.slice(0, am[0].at) + l.t.slice(am[1].at), {...am[1], at: am[0].at, end: am[0].at + am[1].end - am[1].at, cur: am[1].cur || am[0].cur}); x.notes = [money(am[0].v, am[0].dec) + ' ' + e[1].toLowerCase(), x.notes].filter(Boolean).join('. '); rows.push(x); continue; }
        }
        const segs = perAmount(l.t), rs = segs.map(s => { const am = amounts(s, true); return am.length === 1 ? feeRow(s, am[0]) : null; });
        if (rs.every(Boolean) && rs.every(r => r.name.split(/\s+/).length <= 12)) rows.push(...rs);
        else if (/:$/.test(l.t) && l.t.length < 60) rows.push({name: up(l.t.replace(/:$/, '')), src: l}); else after.push(l);
      }
      while (rows.length && !rows[rows.length - 1].a) after.unshift({...rows.pop().src, sub: true});
      if (rows.filter(r => r.a).length >= 2 || rows.length && rows[0].a && !after.length) { out.push(feeTable(rows, ctx.cur)); table = true; }
      if (!table) after.unshift(...lines.filter(l => !after.some(x => x === l || x.sub && x.t === l.t)));
      after.forEach(l => out.push(...plain(kind, [l], prose)));
      return out;
    }
    if (kind === 'timeline') {
      const segs = lines.flatMap(l => (l.li ? [l.t] : sentences(l.t)).flatMap(t => { const c = commaList(t, 2); return c && c.every(x => DUR.test(x)) ? c : [t]; })), rows = segs.map(stepRow);
      if (rows.filter(Boolean).length >= 2 && rows.filter(Boolean).length >= segs.length - 1) { segs.forEach((s, i) => { if (!rows[i]) out.push(p(s)); }); return [table2(['Step', 'Time'], rows.filter(Boolean)), ...out]; }
    }
    if (kind === 'payment') { const segs = lines.flatMap(l => { const c = commaList(l.t, 2); return c && c.filter(x => /\d+\s*%/.test(x)).length >= 2 ? c : [l.t]; }); const top = segs.length > 2 && segs.slice(1).every(x => /\d+\s*%/.test(x)) && !/%/.test(segs[0]) ? [{k: 'p', runs: [{t: up(segs.shift()).replace(/[.:]$/, '') + ':'}]}] : []; return [...top, ...(segs.length > 1 ? segs.map(s => li(s)) : segs.map(p))]; }
    return plain(kind, lines, prose);
  }
  function plain(kind, lines, prose) {
    const out = [], text = kind === 'summary' || kind === 'needs', even = /^(terms|assumptions|exclusions)$/.test(kind) && lines.length > 2 && !lines.some(x => x.sub || x.table);
    lines.forEach((l, i) => {
      if (l.table) { out.push(l.table); return; }
      if (l.sub) { out.push({k: 'h3', runs: [{t: up(l.t.replace(/[:\s]+$/, ''))}]}); return; }
      let g = !l.li && listOf(l.t); if (g && (lines.filter(x => !x.sub).length > 2 || g.items.some(x => !/[a-z]{2}/i.test(x)))) g = null;
      if (l.li || l.ord) out.push(li(l.t, l));
      else if (g && !(text && !g.lead)) { if (g.lead) out.push({k: 'p', runs: [{t: up(g.lead).replace(/[:\s]+$/, '') + ':'}]}); g.items.forEach(x => out.push(li(x))); }
      else if (even) out.push(li(l.t)); else if (!text && !prose(l.t) && lines.filter(x => !x.sub).length > 1) out.push(li(l.t));
      else out.push(p(l.t));
    });
    return out;
  }

  // Which section a sentence belongs to, when the text has no headings
  function place(s) {
    const has = k => KINDS[RANK[k]][3].test(s), am = amounts(s, false).length;
    if (has('exclusions')) return 'exclusions';
    if (/\d+\s*%/.test(s) && has('payment') && !/\bvat\b/i.test(s)) return 'payment';
    if (has('optional') && am) return 'optional';
    if (am && !/\b(capital|turnover|revenue|worth|asset)/i.test(s) || /\b(fees?|costs?|charges?|price|total)\b.*\d{3}/i.test(s) && amounts(s, true).length) return 'fees';
    if (/\bvalid(ity)?\b/i.test(s) || has('terms')) return 'terms';
    if (has('client')) return 'client';
    if (/\b(advance|instal?lments?|payable|payments?|invoiced?|balance|deposit)\b/i.test(s)) return 'payment';
    if (has('next')) return 'next';
    if (has('timeline')) return 'timeline';
    for (const k of ['assumptions', 'deliverables', 'needs', 'scope']) if (has(k)) return k;
    return '';
  }

  const isRough = (blocks, plain) => { const hs = blocks.filter(b => b.k === 'h2').map(T).filter(t => !/^\d+\.\d/.test(t)); return hs.length < 3 || !!plain && !hs.some(t => /^\d/.test(t)); };
  // Already has sections: only loose price lines become a table
  function polish(blocks) {
    const out = []; let kind = '';
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i]; if (b.k === 'h2') kind = headKind(T(b)) || (/\b(fee|cost|pric|investment|quotation|charges)/i.test(T(b)) ? 'fees' : '');
      if (kind === 'fees' && b.runs && !/^h/.test(b.k)) {
        let j = i; const rows = [];
        while (j < blocks.length && blocks[j].runs && !/^h/.test(blocks[j].k)) { const s = T(blocks[j]), am = amounts(s, true); if (am.length !== 1 || s.length > 90) break; rows.push(feeRow(s, am[0])); j++; }
        if (rows.length >= 2 && (i === 0 || !blocks[i - 1].runs || /^h/.test(blocks[i - 1].k)) && (j === blocks.length || !blocks[j].runs || /^h/.test(blocks[j].k))) { out.push(feeTable(rows, '')); i = j - 1; continue; }
      }
      out.push(b);
    }
    return out;
  }

  // ---- words to a colleague, not to the client ----
  const HELLO = /^(?:[Hh]i|HI|[Hh]ello|[Hh]ey|[Dd]ear|DEAR|[Ss]alam|[Gg]ood (?:morning|afternoon|evening))\b(?:\s+(?:(?:Mr|Mrs|Ms|Dr)\.?\s+)?[A-Za-z][\w'’-]*(?:\s+[A-Z][\w'’-]*)?\s*[,!:–-]+|(?<=[Dd]ear)\s+[A-Z][\w'’-]*)?\s*[,!:.–-]*\s*/;
  const DOCW = '(?:proposal|offer|quote|quotation|draft|pdf|letterhead)', DOIT = '(?:prepare|make|create|draft|write|do|send|finish|issue|raise|share|check|review|update|format|find|see|get)', PLS = '(?:please|pls|plz|kindly|can you|could you|would you)';
  const ASIDE = [
    `^(?:and |also |so |then |ok |just |as (?:we )?(?:discussed|agreed),? )*${PLS}\\b.{0,60}\\b${DOIT}\\b.{0,80}\\b(?:${DOCW}|it|this|that)\\b`, `\\b${PLS}\\s+(?:also )?${DOIT}\\s+(?:(?:an?|the|us|me|this|new|their|his|her) )*${DOCW}\\b`,
    `^${PLS}\\b.{0,40}\\b(?:me|him|them|colleague|samira|aamir)\\b`, `^${PLS}\\s+(?:use|keep|put|add|mention|include|don['’]?t|do not|remind|ask|call|hurry|make)\\b`,
    `^(?:i |we )?(?:need|want) (?:to (?:send|get|have) )?(?:this|it|the ${DOCW}|an? ${DOCW}|${DOCW})\\b`, `^(?:prepare|make|create|draft|write|send|finish|issue)\\s+(?:(?:an?|the|me|us|this|new) )*(?:${DOCW}|it|this|me)\\b`,
    `^(?:let me know|call me|remind me|tell me|ping me|get back to me|fyi|btw|note to self|make sure (?:you|it|that you|the ${DOCW}|to (?:send|add|make|check|mention))|(?:make|keep) it\\b|ask (?:him|her|them|me)\\b|send (?:it|this|me|him|her|them)\\b|thanks|thank you in advance)`,
    `\\b(?:don['’]?t|do not|never) (?:mention|tell|show|forget|share (?:this|it))\\b`, `\\b(?:internal(?:ly)? only|for internal use|not for the client|between us|off the record|confidential to us|new client for (?:you|us))\\b`
  ].map(x => new RegExp(x, 'i'));
  // "Please send us your passport copies" and "please sign" are for the client
  const TOCLIENT = /\b(your|passports?|proof of|copies|copy of|signed|sign (?:and|the|below|here)|trade licen[cs]e|statements?|certificates?)\b/i;
  const aside = s => !(TOCLIENT.test(s) && !new RegExp(DOCW, 'i').test(s)) && !/\bsigned (?:proposal|offer|quote|quotation)\b/i.test(s) && ASIDE.some(re => re.test(s));
  // A request whose details all stand in the client fields: "please find the proposal for Mr Tom Baker, Baker Holdings"
  const spent = (s, f) => { let t = s.replace(EMAIL, ' ').replace(PHONE, ' ').toLowerCase(); for (const k of ['company', 'client', 'title']) if (f[k]) for (const w of f[k].toLowerCase().split(/\s+/)) t = t.split(w).join(' '); return !/\d/.test(t) && !t.replace(/\b(this|one|today|tomorrow|asap|now|as|discussed|agreed|hi|hello|dear|please|pls|plz|kindly|can|could|would|you|find|attached|below|prepare|make|create|draft|write|send|do|need|want|see|an?|the|new|our|us|me|we|i|for|to|of|from|at|and|is|proposal|offer|quote|quotation|client|customer|contact|person|company|name|mr|mrs|ms|dr|email|e-mail|phone|mobile|tel|whatsapp|number|no|this|asap|today|quick)\b/g, '').replace(/[^a-z]+/g, ''); };

  // A line that opens with its own subject goes to that section, also where the notes have no heading for it
  const PAPERS = /\b(passports?|licen[cs]es?|cop(y|ies)|proof|statements?|list of|documents?|certificates?|cvs?|papers?|bank letters?|ids?|lists?|contracts?|records?|invoices?|accounts|details|information)\b/i;
  function lead(s) {
    if (/^(the |our |total |project |estimated |expected )*(time ?line|time ?frame|duration)\b/i.test(s) && DUR.test(s) || /^((it|this|work|everything|the (work|setup|project|process)|set ?up) )?(normally |usually |will |should )?takes?\b/i.test(s) && DUR.test(s)) return 'timeline';
    if (/^(documents?|docs|papers?)\s+(needed|required|we need)\b/i.test(s) || /^(we|we['’]ll|i) (will |would |also )*need\b(?! to\b)/i.test(s) && PAPERS.test(s) || /^please (provide|send|share)\b/i.test(s) && PAPERS.test(s)) return 'client';
    if (/^(they|he|she|you|the client|client) (has|have|needs?|must|should|will need|will have)( to)? (give|send|provide|share|sign|upload|bring)\b/i.test(s)) return 'client';
    if (/^(the |this |our )?(offer|proposal|quote|quotation|price)?\s*(is )?valid\b|^(the |this |our )?(offer|proposal|quote|quotation|prices?) (is |are |stays? )?(good|open|stands) (for|until|till)\b/i.test(s) || /^(notice|notice period|cancellation|confidentiality|refunds?|(contract|agreement) (is |runs )?(for|period|term|duration))\b/i.test(s)) return 'terms';
    if (/^(payments?|advance|balance)\b.*(%|advance|month)/i.test(s) || /^payments?( terms)?\s*(:|-|–|is|are|will|by|due|in \d|on |upfront|up front|monthly|quarterly)/i.test(s) || /^((he|she|they|the client|client) (pays?|will pay) )?(half\b|\d+\s*%).*\b(now|advance|up ?front|start|sign\w*|begin|complet\w*|deliver\w*|issued?|after|when|before)\b/i.test(s)) return 'payment';
    if (/^(not included|excluding|excludes?|does(n['’]t| not) include)\b/i.test(s) || KINDS[RANK.exclusions][3].test(s) && /^(we|our|this|it|not|no|without)\b/i.test(s)) return 'exclusions';
    if (/^(our |the |total |professional |all )*(fees?|costs?|pricing|prices?|charges?)\b/i.test(s) && amounts(s, true).length) return 'fees';
    return '';
  }

  function sort(src, today) {
    const c = clean(src), f = {}, notes = [], left = [], said = [];
    const all0 = toLines(c.text, c.chat);
    let lines = all0.map((l, i) => !c.chat && i >= all0.length - 4 && /^(thanks|thank you|thx|many thanks)[,.!]*$/i.test(l.t) ? {t: l.t, bye: true} : l).map(l => l.bye ? l : /^(thanks( and| &)? |thank you,? |best |kind |warm )?regards\b[,.]?$|^(best|cheers|sincerely|yours truly)[,.]?$/i.test(l.t) ? {t: l.t, bye: true} : l).filter(l => l.bye || !CHATTER.test(l.t) || !said.push(l.t));
    { const i = lines.findIndex(l => l.bye); if (i >= 0) lines = lines.filter((l, j) => j < i || !(j <= i + 2 && l.t.split(' ').length <= 4) || !said.push(l.t)); }
    if (c.chat) notes.push('Chat times and sender names were left out.');
    lines.forEach((l, i) => { if (l.table || l.ord && [lines[i - 1], lines[i + 1]].some(x => x && x.ord)) return; l.head = l.hash ? headKind(l.t) || 'own' : headKind(l.t) && !(l.li && !/:$/.test(l.t)) ? headKind(l.t) : ''; });
    // "scope: a, b, c" or "timeline - 10 weeks": heading and content on one line
    lines = lines.flatMap(l => {
      if (l.head || l.table) return [l];
      const m = /^([A-Za-z][A-Za-z &'’]{2,34}?)\s*(?::|\s[-–—]+\s|=)\s*(\S.*)$/.exec(l.t), k = m && !FIELD.test(l.t) && headKind(m[1]);
      const d = !k && /^(timeline|duration|schedule|time ?frame|(?:scope|services)(?: (?:is|are|includes?|covers?))?|(?:documents?|docs|papers?)(?:\s+(?:we )?(?:needed|required|need))?|fees|pricing|prices|costs)\s+(.*)$/i.exec(l.t), dk = d && !l.li && (/^[td]i?m|^dur|^sch/i.test(d[1]) ? DUR.test(d[2]) : /^(fee|pric|cost)/i.test(d[1]) ? amounts(d[2], true).length && /^[a-z][a-z ]+\d|^[a-z][a-z ]+ [a-z$€£]{1,4}\d/i.test(d[2]) && !/^(for|of|from|in|on)\b/i.test(d[2]) : /need|requir/i.test(d[1]) || commaList(d[2])) && !/^(we|will|is|are|that)\b/i.test(d[2]) && headKind(d[1].replace(/ (is|are|includes?|covers?)$/i, '').replace(/\bneed$/i, 'needed').replace(/\bwe /i, ''));
      if (dk) return [{...l, t: d[1], head: dk}, {...l, t: d[2], li: false, inline: true, on: dk === 'fees'}];
      return k ? [{...l, t: m[1], head: k}, {...l, t: m[2], li: false, inline: true}] : [l];
    });
    lines = details(lines, f, today);
    // first line as a title: "Proposal for DIFC foundation setup"
    const first = lines[0], tm = first && !first.head && /^(?:draft\s+|make\s+|create\s+|prepare\s+|need\s+|send\s+)?(?:an?\s+|the\s+|new\s+)*((?:commercial\s+)?(?:proposal|quotation|quote|offer)\b.*)$/i.exec(first.t);
    const to = tm && /^\w+(?: proposal)?\s+(?:is )?for\s+((?:mr|mrs|ms|miss|dr|eng)\.?\s+.+)$/i.exec(tm[1]), co = tm && !to && new RegExp(`^\\w+(?: proposal)?\\s+(?:is )?for\\s+(.*\\b${CO})\\.?$`, 'i').exec(tm[1]);
    if ((to || co) && first.t.length < 110 && /^(draft|make|create|prepare|need|send)\b/i.test(first.t)) said.push(first.t);
    if (to && first.t.length < 110) { const [n, ...rest] = to[1].split(/\s*,\s*|\s+(?:from|of|at)\s+/); if (!f.client) f.client = titled(n); if (rest.length && !f.company) f.company = titled(rest.join(', ')); lines.shift(); }
    else if (co) { if (!f.company) f.company = titled(co[1]); lines.shift(); }
    else if (tm && first.t.length < 90 && !/[.!?]\s/.test(first.t)) { let t = tm[1].replace(/[.:]$/, ''); if (f.client) t = t.replace(new RegExp(`\\s*(?:for|to|-|–|,)\\s+${f.client.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}.*$`, 'i'), ''); if (t.split(' ').length > 1) { f.title = titled(t); lines.shift(); } }
    const t2 = lines[0] && !lines[0].head && !f.title && /^[\w &'’()-]{3,70}\b(proposal|quotation|offer)$/i.test(lines[0].t) && !/\b(need|make|prepare|send|want|this|our)\b/i.test(lines[0].t);
    if (t2) f.title = titled(/[a-z]/.test(lines[0].t) ? lines[0].t : lines[0].t.toLowerCase()), lines.shift();
    // "Please prepare a quotation for Omar Siddiq (Blue Harbour), omar@…": the request itself is not proposal text
    const ask = /^(?:hi\b[^,.]*[,.]?\s*)?(?:(?:i|we|they|he|she)\s+)?(?:please|pls|plz|kindly|can you|could you)?\s*(?:need|want|prepare|make|create|send|draft|do)?\s*(?:me |us )?(?:an?\s+|the\s+|new\s+|quick\s+)*(proposal|quotation|quote|offer)\s+for\s+(.+?)[.?!]?$/i;
    for (const l of lines.slice(0, 4)) {
      if (l.head || l.table) continue; const ss = sentences(l.t), m = ask.exec(ss[0]); if (!m || /\b(who|which|that|wants?|needs?|would|will|is|are|has|have)\b/i.test(m[2])) continue;
      const rest = m[2].replace(EMAIL, '').replace(PHONE, '').replace(/\b(mobile|phone|e-?mail|tel)\b/gi, '').replace(/[\s,;:]+$/, ''), who = f.client && rest.toLowerCase().includes(f.client.toLowerCase()) || f.company && rest.toLowerCase().includes(f.company.toLowerCase());
      if (!who) { if (rest.split(' ').length > 8) continue; if (!f.title) f.title = 'Proposal for ' + titled(rest); }
      (!who || spent(ss[0], f) ? said : left).push(ss[0]); l.t = ss.slice(1).join(' '); if (!l.t) lines.splice(lines.indexOf(l), 1); break;
    }
    // what is said to a colleague comes out, and is listed for the person to see
    lines = lines.flatMap(l => {
      if (l.head || l.table) return [l];
      const ss = sentences(l.t), keep = [], hi = HELLO.exec(ss[0]);
      if (hi && hi[0] && ss[0].length > hi[0].length && (/[,!:–-]\s*$/.test(hi[0]) || aside(ss[0].slice(hi[0].length)))) { said.push(hi[0].trim()); ss[0] = ss[0].slice(hi[0].length); } else if (ss.length < 2 && !aside(ss[0])) return [l];
      for (let x of ss) {
        const m = new RegExp(`^(.*?\\b${DOCW}\\b[^,;]*)[,;:]?\\s+((?:he|she|they|client|the client)\\s+(?:wants?|needs?|is|are|has|have|would|plans?)\\b.*)$`, 'i').exec(x);
        if (m && aside(m[1])) { (spent(m[1], f) ? said : left).push(m[1]); x = m[2]; }
        else if (aside(x) && !/\b(who|which|that)\s+(wants?|needs?|would like|is looking|are looking|has|have|plans?)\b/i.test(x)) { (spent(x, f) ? said : left).push(x); continue; }
        keep.push(x);
      }
      return keep.length ? [{...l, t: keep.join(' ')}] : [];
    });
    // one paragraph that moves from subject to subject: each subject starts its own line
    { const m = said.map(x => /^dear ((?:mr|mrs|ms|dr)\.? [a-z].*?)[,!:–-]*$/i.exec(x)).find(Boolean); if (m && !f.client && !left.length && !said.some(aside)) f.client = titled(m[1]); }
    const headed = lines.some(l => l.head);
    lines = lines.flatMap(l => {
      const ss = l.head || l.table || l.li || l.ord || l.gap && l.t.length > 160 || !headed ? [] : sentences(l.t), ks = ss.map(lead); if (ss.length < 2 || !ks.some(Boolean)) return [l];
      const o = []; ss.forEach((x, i) => { if (!i || ks[i] || ks[i - 1] === 'exclusions') o.push({...l, t: x, gap: i ? false : l.gap, inline: i ? false : l.inline}); else o[o.length - 1].t += ' ' + x; }); return o;
    });
    const heads = lines.filter(l => l.head).length, lowHeads = lines.filter(l => l.head && !l.table && /^[a-z]/.test(l.t)).length > 1, groups = []; let cur = null;
    const into = kind => { let g = groups.find(x => x.kind === kind); if (!g) groups.push(g = {kind, items: []}); return g; };
    const all = lines.map(l => l.t).join('\n');
    lines.forEach((l, i) => {
      const next = lines[i + 1];
      if (l.head) { const was = cur; if (next && next.inline && !next.on && was && was.full) next.prev = was; cur = l.head === 'own' ? (groups.push({kind: '', head: up(l.t.replace(/:$/, '')), items: []}), groups[groups.length - 1]) : into(l.head); if (was === cur && cur.items.length || /confidential|validity/i.test(l.t)) cur.items.push({t: l.t, sub: true}); if (!(next && next.inline)) { cur.full = true; cur.after = false; } return; }
      if (l.table) { (cur || into(place(l.t) || 'scope')).items.push(l); return; }
      // a short line with a colon, or a short line between blank lines, starts a part of its own
      if (!l.li && !l.ord && next && !next.head && /:$/.test(l.t) && l.t.length < 60) {
        const k = place(l.t); if (cur && cur.kind !== 'summary') { cur.items.push({...l, sub: cur.kind !== 'fees'}); return; }
        cur = k ? into(k) : (groups.push({kind: '', head: up(l.t.replace(/:$/, '')), items: [], full: true}), groups[groups.length - 1]); return;
      }
      const low = /^[a-z]/.test(l.t), bare = l.gap && next && !next.gap && !l.li && !l.ord && (!low || lowHeads) && !/[.!?,;:]$/.test(l.t) && l.t.split(' ').length <= 6 && !amounts(l.t, true).length && !DUR.test(l.t) && (next.li || next.ord || next.table || next.head || /:$/.test(next.t) || next.t.length > l.t.length * 2);
      if (bare) { if (cur && !low && /^(scope|deliverables|optional)$/.test(cur.kind)) cur.items.push({...l, sub: true}); else { cur = {kind: '', head: up(l.t), items: [], full: true}; groups.push(cur); } return; }
      const own = heads && !l.li && !l.ord && !l.inline && lead(l.t), far = !l.li && !l.ord && cur && cur.after ? place(l.t) : '';
      const strong = own || (/^(scope|needs|deliverables|assumptions)$/.test(far) && cur && /^(fees|optional|timeline|client|payment|exclusions)$/.test(cur.kind) || far === 'client' && cur.kind === 'timeline' && DUR.test(l.t) ? '' : far);
      if (cur && strong && strong !== cur.kind && !(strong === 'exclusions' && /^(fees|terms)$/.test(cur.kind) && !/^we\b/i.test(l.t)) && !(cur.kind === 'terms' && strong === 'payment') && !(cur.kind === 'fees' && amounts(l.t, true).length && !own)) { const g = into(strong); g.items.push(l); if (strong !== 'exclusions' && (cur.after || own && own !== 'terms')) { cur = g; g.after = true; } return; }
      if (l.inline && cur) { cur.items.push(l); if (l.prev) cur = l.prev; else cur.after = true; return; }
      if (cur && !(l.gap && !l.li && l.t.length > 160)) { const k = l.kind || (cur.auto ? lead(l.t) || place(l.t) : ''); if (l.kind) { into(l.kind).items.push(l); return; } if (!k || k === cur.kind) { cur.items.push(l); return; } }
      if (l.li && cur && cur.auto) { cur.items.push(l); return; }
      if (heads && !cur && !c.chat && l.t.length > 120) { into('summary').items.push(l); return; }
      const ss = sentences(l.t).filter(x => !onlyContact(x, f));
      ss.forEach((s, j) => {
        let k = l.kind || lead(s) || place(s) || (cur && cur.auto && j ? cur.kind : '');
        if (!groups.some(g => g.items.length) && !i && !j && !['fees', 'payment', 'terms'].includes(k)) k = /^services?\s*:/i.test(s) ? 'scope' : 'summary';
        const g = into(k || 'summary'); g.items.push({...l, t: s}); if (!heads) { cur = g; cur.auto = true; }
      });
      if (heads && !cur) cur = null;
    });
    title(f);
    const sum = groups.find(g => g.kind === 'summary') || groups.find(g => g.kind === 'needs'), one = sum && sum.items[0], they = one && /^(they|want|need|have|are)\b/i.test(one.t) && !/^(they )?(have|own)\b[^.]*\b(company|companies|business)\b/i.test(one.t), sub = they ? f.company || f.client : f.client || f.company;
    if (one) {
      const m = /^(?:hi,?\s*)?(?:we|i)?\s*(?:need|want|please (?:make|prepare)|make|prepare|create|draft)\s+(?:an?|the)\s+(?:proposal|quotation|quote|offer)\s+for\s+(.+?),?\s+(?:who|which|that)\s+(wants?|needs?|is|would|has|plans?)\b/i.exec(one.t);
      if (m) one.t = up(m[1]) + ' ' + m[2] + one.t.slice(m[0].length); else if (sub) { const was = one.t; one.t = one.t.replace(/^(?:he|she|they|the client|client)?\s*(wants?|needs?|has|have|is|are|owns?|runs?|looking|would like|plans?)\b/i, (_, v) => sub + ' ' + ({want: 'wants', need: 'needs', have: 'has', are: 'is', own: 'owns', run: 'runs', plan: 'plans', looking: 'is looking'}[v.toLowerCase()] || v.toLowerCase())).replace(/ and (want|need|have|plan)\b/, (m, v) => /^they\b/i.test(was) ? ' and ' + ({have: 'has'}[v] || v + 's') : m); }
    }
    if (one && f.client) one.t = one.t.replace(new RegExp(`^(?:our|the|a)?\\s*(?:new )?client,?\\s+(?=${f.client.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'i'), '');
    // template order; an own part stays behind the part it followed
    let r = -1; groups.forEach(g => { g.rank = g.kind ? r = RANK[g.kind] : r + .5; });
    groups.sort((a, b) => a.rank - b.rank);
    const curs = [...new Set(amounts(all, false).map(a => a.cur))], ctx = {cur: curs.length === 1 ? curs[0] : ''};
    const blocks = [];
    for (const g of groups) { const body = build(g.kind, g.items, ctx); if (body.length) blocks.push({k: 'h2', runs: [{t: HEAD[g.kind] || g.head}]}, ...body); }
    return {blocks, fields: f, notes, left, said};
  }

  // ---- the AI's answer ----
  function fromAi(a, today, src = '') {
    const s = x => (typeof x === 'string' ? x : '').replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').trim(), blocks = [], f = {}, c = a.client || {}, by = a.prepared_by || {};
    const put = (k, v) => { v = s(v); if (v) f[k] = v; };
    put('title', a.title); put('client', c.name); put('company', c.company); put('email', c.email); put('phone', c.phone); put('consultant', by.name); put('role', by.role); put('ref', a.reference);
    const d = P.parseDate(s(a.date)); if (d) f.date = d;
    if (s(a.validity)) { const v = P.parseDate(s(a.validity)); if (v) f.valid = v; else validity('valid for ' + s(a.validity).replace(/^(valid )?(for )?/i, ''), f, today); }
    const secs = (Array.isArray(a.sections) ? a.sections : []).filter(Boolean).slice(0, 40).map((x, i) => ({...x, i}));
    let r = -1; secs.forEach(x => { x.rank = x.kind in RANK ? r = RANK[x.kind] : r + .5; }); secs.sort((x, y) => x.rank - y.rank || x.i - y.i);
    const para = t => s(t).split(/\n+/).filter(Boolean);
    for (const x of secs) {
      const body = [];
      for (const b of (Array.isArray(x.blocks) ? x.blocks : []).filter(Boolean)) {
        if (b.type === 'paragraph') para(b.text).forEach(t => body.push({k: 'p', runs: label(t)}));
        else if (b.type === 'subheading' && s(b.text)) body.push({k: 'h3', runs: [{t: s(b.text).replace(/:$/, '')}]});
        else if (b.type === 'list') (Array.isArray(b.items) ? b.items : []).map(s).filter(Boolean).forEach(t => body.push({k: 'li', lvl: 0, ...(b.numbered ? {ord: true} : {}), runs: label(t.replace(BUL, ''))}));
        else if (b.type === 'table' && Array.isArray(b.columns) && b.columns.length) {
          const n = Math.min(6, b.columns.length), rows = (Array.isArray(b.rows) ? b.rows : []).filter(q => q && (q.cells || []).some(s));
          if (rows.length) body.push({k: 'table', rows: [b.columns.slice(0, n).map(t => cell(s(t), 1)), ...rows.map(q => { const cs = [...Array(n)].map((_, i) => s((q.cells || [])[i])); return q.style === 'group' ? [cell(cs.find(Boolean), 1, n)] : cs.map(t => cell(t, q.style === 'total' || q.style === 'subtotal')); })]});
        }
      }
      if (body.length) blocks.push({k: 'h2', runs: [{t: s(x.heading).replace(/^\d+[.)]\s*/, '') || HEAD[x.kind] || 'Section'}]}, ...body);
    }
    // a title that is not in the text gives way to the plain one, and only words that stand in the text count as left out
    const bare = x => x.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(), all = bare(clean(src).text + '\n' + src); if (src && f.title && !all.includes(bare(f.title))) delete f.title; title(f);
    const out = (Array.isArray(a.left_out) ? a.left_out : []).map(s).filter(x => x && (!src || bare(x) && all.includes(bare(x)))).slice(0, 20), idle = x => { const t = x.replace(HELLO, '').trim(); return !t || CHATTER.test(t) || !/\d/.test(t) && t.split(/\s+/).length < 4 && !aside(t) || spent(x, f); };
    return {blocks, fields: f, notes: (a.unclear || []).map(s).filter(Boolean).slice(0, 8), left: out.filter(x => !idle(x)), said: out.filter(idle)};
  }

  // ---- comparing with the pasted text ----
  const flat = (blocks, f = {}) => [...['title', 'client', 'company', 'email', 'phone', 'consultant', 'role', 'ref'].map(k => f[k]).filter(Boolean), ...blocks.flatMap(b => b.k === 'table' ? b.rows.map(r => r.map(c => P.text(c.runs)).filter(Boolean).join(' | ')) : b.runs ? [T(b)] : [])];
  const MON = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
  const DATES = new RegExp(`\\b${MON}\\.? \\d{1,2}(?:st|nd|rd|th)?(?:,? \\d{4})?\\b|\\b\\d{1,2}(?:st|nd|rd|th)?(?: of)? ${MON}\\b\\.?(?:,? \\d{4})?|\\b\\d{4}-\\d{2}-\\d{2}\\b|\\b\\d{1,2}[/.]\\d{1,2}[/.]\\d{4}\\b`, 'gi');
  function facts(text) {
    const o = {num: new Map(), date: new Map(), mail: new Map(), tel: new Map()};
    let t = ' ' + text.replace(/’/g, "'") + ' ';
    t = t.replace(EMAIL, m => { o.mail.set(m.toLowerCase().replace(/\.$/, ''), m); return ' '; });
    t = t.replace(DATES, m => { const y = P.parseDate(m), b = new RegExp(MON, 'i').exec(m), d = /\d{1,2}/.exec(m); o.date.set(y || (b && d ? P.MONTHS.findIndex(x => x.startsWith(b[0].toLowerCase().slice(0, 3))) + 1 + '/' + +d[0] : m), m); return ' '; });
    t = t.replace(/(?<![\d,.])(?:\+|00)\d[\d ().-]{6,17}\d|(?<![\d,.])0\d[\d -]{7,12}\d/g, m => { o.tel.set(m.replace(/\D/g, '').replace(/^00/, ''), m.trim()); return ' '; });
    t = t.replace(/^[\s#*•-]*\d{1,2}(\.\d{1,2})*[.)]?\s+(?=[A-Z#*])/gm, ' ').replace(/^\s*page \d+( of \d+)?\s*$/gim, ' ');
    for (const m of t.matchAll(/(\d{1,3}(?:,\d{2,3})+|\d+)(\.\d+)?(?:\s?(k|thousand|m|million)\b)?/gi)) { const v = +(m[1].replace(/,/g, '') + (m[2] || '')) * (/^(k|t)/i.test(m[3] || '') ? 1e3 : m[3] ? 1e6 : 1); o.num.set(String(+v.toFixed(4)), m[0].trim()); }
    o.word = new Map(); for (const m of t.matchAll(/\b[a-z]+\b/gi)) { const w = m[0].toLowerCase(), n = words.indexOf(w); if (n >= 0) o.word.set(String(n + 2), m[0]); else if (tens[w]) o.word.set(String(tens[w]), m[0]); }
    return o;
  }
  const STOP = new Set('about after again also any are because been before both but can could does each for from has have into its just more must need needs not only other our out over own please should some such than that the their them then there these they this those through under until was were what when which while who will with within would you your and per via all make made get give given take used using including include includes included following based well very'.split(' '));
  const stem = w => w.toLowerCase().replace(/'s$/, '').replace(/(ations?|ings?|ments?|ies|ed|es|s|y|e)$/, '').slice(0, 7);
  const content = s => [...new Set((s.replace(EMAIL, ' ').match(/[A-Za-z][A-Za-z']{2,}/g) || []).filter(w => !STOP.has(w.toLowerCase())).map(stem).filter(x => x.length > 1))];
  const cut = (s, n = 90) => s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s;
  const NOTNAME = /^(I|Included|Background|Prices?|Services|Conditions|Pls|Regards|Docs|Hi|Hello|Dear|The|We|Our|Please|Thanks|Client|Proposal|Fees?|Scope|Total|Timeline|Services?|Payment|Terms|Documents?|USD|AED|EUR|GBP|INR|Phase|Weeks?|Months?|Days?|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|Mr|Mrs|Ms|Dr|No|Yes|Ok|Note|Also|Email|Phone|Company|They|He|She|It|This|That|If|For|In|On|All|And|Next|Not|January|February|March|April|May|June|July|August|September|October|November|December|Validity|Valid|Name|Signature|Signed|Date|Dated|Prepared|By|To|Reference|Ref|Consultant|Page|Role|Title|Subject|Attention|Offer|Draft|Mobile|Tel|Telephone)$/;
  const names = s => { const o = new Set(); for (const l of s.split(/\n|(?<=[.!?:•|])\s+/)) { if (CHATTER.test(l.trim()) || headKind(l) || !/[a-z]/.test(l) && l.trim().split(/\s+/).length > 1) continue; const ws = l.trim().split(/\s+/); ws.forEach((w, i) => { const c = w.replace(/^[^A-Za-z]+|[^A-Za-z'’-]+$/g, '').replace(/['’]s$/, ''); if (!/^[A-Z]/.test(c) || c.length < 2 || NOTNAME.test(c)) return; if (i > 0 || /^[A-Z]{2,}$/.test(c) || ws[1] && /^[A-Z][a-z]/.test(ws[1]) && ws.length > 2) o.add(c); }); } return o; };

  // What the person should look at: figures, dates, contacts and names that differ, lines that went missing, lines with no source
  function compare(src, blocks, f, {ai, whole = true, today = '', left = []} = {}) {
    src = clean(src).text; const given = src; // what was left out is listed on its own
    for (const x of left) src = src.replace(new RegExp(x.trim().split(/\s+/).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+')), ' ');
    const lines = flat(blocks, f), out = lines.join('\n'), G = facts(given), A = {...facts(src), mail: G.mail, tel: G.tel}, B = facts(out + (f.date ? '\n' + f.date : '') + (f.valid ? '\n' + f.valid : '')), miss = [], add = [], look = [], put = (l, id, text) => { if (!l.some(x => x.id === id)) l.push({id, text}); };
    const q = s => `"${s}"`;
    for (const [k, v] of A.mail) if (!B.mail.has(k)) put(miss, '-m' + k, `The email ${v} is in your text but not in the proposal.`);
    for (const [k, v] of B.mail) if (!A.mail.has(k)) put(add, '+m' + k, `The email ${v} is not in your text.`);
    for (const [k, v] of A.tel) if (!B.tel.has(k)) put(miss, '-t' + k, `The phone number ${v} is in your text but not in the proposal.`);
    for (const [k, v] of B.tel) if (!A.tel.has(k)) put(add, '+t' + k, `The phone number ${v} is not in your text.`);
    const md = d => /^\d{4}-/.test(d) ? +d.slice(5, 7) + '/' + +d.slice(8) : d, inn = (m, d) => m.has(d) || [...m.keys()].some(x => (x.includes('/') || d.includes('/')) && md(x) === md(d));
    for (const [k, v] of A.date) if (!inn(B.date, k)) put(miss, '-d' + k, `The date ${q(v)} is in your text but not in the proposal.`);
    for (const [k, v] of facts(out).date) if (!inn(G.date, k)) put(add, '+d' + k, `The date ${q(v)} is not in your text.`);
    const around = (t, raw) => { const i = t.indexOf(raw); return cut(t.slice(Math.max(0, i - 28), i + raw.length + 24).replace(/\s+/g, ' ').trim(), 70); };
    for (const [k, v] of A.num) if (!B.num.has(k) && !B.word.has(k)) put(miss, '-n' + k, `The figure ${v} is missing from the proposal. Your text says ${q(around(src, v))}.`);
    for (const [k, v] of B.num) if (!G.num.has(k) && !G.word.has(k)) put(add, '+n' + k, `The figure ${v} is not in your text. The proposal says ${q(around(out, v))}.`);
    const lowOut = out.toLowerCase(), lowSrc = given.toLowerCase();
    const lost = [...names(src)].filter(n => !lowOut.includes(n.toLowerCase())); if (lost.length) put(miss, 'names', `${lost.length === 1 ? 'This name or word is' : 'These names or words are'} not in the proposal: ${lost.slice(0, 8).join(', ')}.`);
    // names the text does not hold, and dates in the details that it does not give
    const extra = [...names([f.client, f.company, f.consultant].filter(Boolean).map(x => '- ' + x).join('\n') + (ai ? '\n' + flat(blocks.filter(b => !/^h/.test(b.k))).join('\n') : ''))].filter(n => !lowSrc.includes(n.toLowerCase()) && !lowSrc.includes(n.toLowerCase().replace(/s$/, '')));
    if (ai && extra.length) put(add, '+names' + extra.join(), `${extra.length === 1 ? 'This name or word is' : 'These names or words are'} not in your text: ${extra.slice(0, 8).join(', ')}.`);
    if (ai && f.date && !inn(G.date, f.date) && f.date !== today) put(add, '+fd' + f.date, `The proposal date ${f.date} is not in your text.`);
    if (ai && f.valid && !inn(G.date, f.valid)) { const o = {date: f.date}; validity(given, o, today); if (o.valid !== f.valid) put(add, '+fv' + f.valid, `The valid-until date ${f.valid} does not come from your text.`); }
    // a price that stands beside another item than in the original: compared clause by clause
    const PLAIN = new Set(content('fees cost charge amount total usd aed eur gbp year yearly month monthly annual annually time one service per price dollars dirhams subtotal'));
    const key = t => content(t).filter(w => !PLAIN.has(w)), share = (want, text) => { const c = key(text); return want.length ? want.filter(x => c.includes(x)).length / want.length : 0; };
    const spots = whole ? src.split('\n').flatMap(l => { const am = amounts(l, true); return am.map(a => {
      const from = Math.max(0, ...[...l.slice(0, a.at).matchAll(/[,;.]\s|\b(?:and|plus)\s/gi)].map(m => m.index + m[0].length)), to = /[,;.]\s|\s(?:and|plus)\s/i.exec(l.slice(a.end));
      return {v: a.v, clause: am.length > 1 ? l.slice(from, to ? a.end + to.index : l.length) : l, line: l};
    }); }) : [];
    for (const b of blocks) if (b.k === 'table' && spots.length) {
      const items = b.rows.slice(1).filter(r => r.length > 1).map(r => ({name: P.text(r[0].runs), am: r.slice(1).flatMap(c => amounts(P.text(c.runs), true))})).filter(x => x.am.length === 1 && !TOTAL.test(x.name)).map(x => ({...x, v: x.am[0].v, want: key(x.name)}));
      for (const x of items) {
        const at = spots.filter(q => q.v === x.v); if (!at.length || !x.want.length) continue;
        const good = at.some(q => { const own = share(x.want, q.clause); return own > 0 && !items.some(o => o !== x && o.v !== x.v && share(o.want, q.clause) > own) || own === 0 && !key(q.clause).length; });
        if (!good) put(look, 'l' + x.name + x.v, `Check ${q(cut(x.name, 50) + ': ' + x.am[0].raw.trim())}. Your text says ${q(cut(at[0].clause.trim(), 80))}.`);
      }
    }
    // whole lines
    const has = new Set(content(out)), from = new Set([...content(given), ...KINDS.flatMap(k => content(k[1])), ...content('proposal step time item amount notes frequency cost component')]);
    const pieces = !whole ? [] : src.split('\n').flatMap(l => sentences(l.trim())).map(s => s.trim()).filter(s => s && !CHATTER.test(s) && !headKind(s) && !onlyContact(s));
    for (const s of pieces) { const w = content(s); if (w.length < 2) continue; const gone = w => w.filter(x => has.has(x)).length / w.length < .5;
      // half of a sentence can be lost while the other half stays: "open a bank account in Dubai and bring in an investor"
      if (gone(w)) put(miss, '-s' + s, `This part may be missing: ${q(cut(s))}`); else if (ai) { const xs = s.split(/,\s+|\s+and\s+/i); if (xs.length > 1) for (const x of xs) { const v = content(x); if (v.length >= 3 && gone(v)) put(miss, '-s' + x, `This part may be missing: ${q(cut(x))}`); } } }
    if (ai) for (const s of lines.flatMap(sentences)) { const w = content(s); if (w.length >= 3 && w.filter(x => from.has(x)).length / w.length < .5) put(add, '+s' + s, `This line may not be in your text: ${q(cut(s))}`); }
    // notes about the client that would reach the client as they stand
    if (whole) {
      let kind = ''; const odd = [];
      for (const b of blocks) { if (b.k === 'h2') { kind = headKind(T(b)); continue; } if (b.k === 'table') { for (const w of b.rows.slice(1)) { const t = w.map(c => P.text(c.runs)).join(' ').trim(); if (/\b(he|she|they|him)\b/i.test(t)) odd.push(t); } continue; } if (!b.runs || b.k === 'h3') continue; for (const x of sentences(T(b))) if (/\bnotes from (the |our |my |a )?(call|meeting|chat)\b|\b(give|tell|charge) (him|her|them)\b/i.test(x) || /\b(wants?|asked|told) us\b|\b(asked|told) (them|him|her)\b|\b(he|she) (?!or )/i.test(x) || /^(summary|needs|)$/.test(kind) && /^(at the moment |currently |now )?they\s+(do|run|use|want|need)\b|\bour client\b/i.test(x) || /^(summary|needs|)$/.test(kind) && /^((they|he|she|(the )?client)\s+(also |already |currently |now )?(are|is|have|has|had|wants?|needs?|would|plans?|owns?|runs?|asked|came|likes?|prefers?)|wants?|needs?|looking)\b/i.test(x)) odd.push(x); }
      if (odd.length) put(look, 'voice', `${odd.length === 1 ? 'This sentence reads' : `These ${odd.length} sentences read`} like notes about the client. Reword ${odd.length === 1 ? 'it' : 'them'} if the client will read this: ${odd.slice(0, 4).map(x => q(cut(x, 80))).join(', ')}${odd.length > 4 ? ' and more' : ''}`);
    }
    return [...miss, ...add, ...look];
  }

  // Do the lines of each fee table add up to the total it gives? Never corrects anything
  function sums(blocks) {
    const out = [];
    for (const b of blocks) {
      if (b.k !== 'table') continue;
      const rows = b.rows.map(r => { let c = 0; return r.map(x => { const o = {t: P.text(x.runs).trim(), c, cs: x.cs}; c += x.cs; return o; }); }), n = Math.max(...rows.map(r => r.reduce((s, x) => s + x.cs, 0)));
      const one = t => { const a = amounts(t, true); return a.length === 1 && a[0].raw.length >= t.replace(/[*\s]/g, '').length - 2 ? a[0] : null; };
      let col = -1; for (let i = n - 1; i > 0 && col < 0; i--) { const v = rows.slice(1).map(r => r.find(x => x.c === i)).filter(x => x && x.t && !/^[-–—]$/.test(x.t)); if (v.length > 1 && v.filter(x => one(x.t)).length / v.length > .7) col = i; }
      if (col < 0) continue;
      let all = 0, part = 0, k = 0, pk = 0, curs = new Set(), bad = false;
      for (const r of rows.slice(1)) {
        const name = r[0] ? r[0].t : '', x = r.find(y => y.c === col), a = x && one(x.t);
        if (!a) { if (r.length === 1) part = pk = 0; else if (x && x.t && /\d|%/.test(x.t)) bad = true; continue; }
        if (a.cur) curs.add(a.cur); const sub = /^sub-?\s?total/i.test(name), tot = !sub && TOTAL.test(name), say = (s, w) => out.push(`The lines above ${JSON.stringify(cut(name, 46))} add up to ${money(s, s % 1 ? '.5' : '')}, but it says ${money(a.v, a.v % 1 ? '.5' : '')}.`);
        if (bad || curs.size > 1) continue;
        if (sub) { if (pk && Math.abs(part - a.v) > .01) say(part); part = pk = 0; } else if (tot) { if (k > 1 && Math.abs(all - a.v) > .01) say(all); all = a.v; } else { const v = /\b(discount|less)\b/i.test(name) ? -Math.abs(a.v) : a.v; all += v; part += v; k++; pk++; }
      }
    }
    return out;
  }
  const GAPS = {scope: 'scope of services', timeline: 'timeline', fees: 'fees', terms: 'terms'};
  const missing = blocks => { const hs = blocks.filter(b => b.k === 'h2').map(b => T(b)), kinds = hs.map(h => headKind(h) || (/scope|service/i.test(h) ? 'scope' : /fee|invest|cost|pric/i.test(h) ? 'fees' : /time|phase|schedule/i.test(h) ? 'timeline' : /term|condition/i.test(h) ? 'terms' : '')); return Object.keys(GAPS).filter(k => !kinds.includes(k)); };
  // Clearly marked blanks for sections the text did not cover, in their place
  function addGaps(blocks, kinds) {
    const kindOf = b => headKind(T(b)), out = blocks.slice();
    for (const k of kinds) { let at = out.findIndex(b => b.k === 'h2' && kindOf(b) in RANK && RANK[kindOf(b)] > RANK[k]); if (at < 0) at = out.length; out.splice(at, 0, {k: 'h2', runs: [{t: HEAD[k]}]}, {k: 'p', runs: [{t: `[Add ${GAPS[k]}]`}]}); }
    return out;
  }
  // Plain text of the current proposal, for a second pass after the person has edited it
  const toText = (blocks, f) => [...[['title', 'Title'], ['client', 'Client name'], ['company', 'Company'], ['email', 'Email'], ['phone', 'Phone'], ['consultant', 'Consultant'], ['ref', 'Reference']].filter(([k]) => f[k]).map(([k, n]) => `${n}: ${f[k]}${k === 'consultant' && f.role ? ', ' + f.role : ''}`), ...blocks.map(b => b.k === 'table' ? b.rows.map(r => r.map(c => P.text(c.runs).replace(/\n/g, ' ')).join('\t')).join('\n') : b.runs ? (b.k === 'li' ? '- ' : b.k === 'h2' ? '\n# ' : b.k === 'h3' ? '\n' : '') + T(b) + (b.k === 'h3' && !/:$/.test(T(b)) ? ':' : '') : '')].join('\n');
  const hide = (s, known) => { const map = [], swap = (re, n) => { s = s.replace(re, m => { let i = map.findIndex(x => x[1] === m); if (i < 0) i = map.push([`${n}_${map.filter(x => x[0].startsWith(n)).length + 1}`, m]) - 1; return map[i][0]; }); }; swap(EMAIL, 'EMAIL'); swap(new RegExp(PHONE.source, 'g'), 'PHONE'); if (known) for (const [re, n] of known) swap(re, n); return {text: s, map}; };
  // Names, companies and web addresses too, for a service that may read what it is sent. Every short form of a name counts: "Omar", "Blue Harbour"
  const COMMON = /^(will|may|mark|grant|rich|rose|hope|art|bill|frank|sunny|april|june|august|dawn|summer|joy|grace|faith|client|consultant|customer|director|manager|owner|test|sample|young|long|white|black|brown|green|gold|king|price|best|new|the)$/i, PLACE = /^(dubai|difc|adgm|dfsa|uae|emirates|gulf|abu|dhabi|sharjah|london|india|singapore|global|international|middle|east|general|first|royal|business|digital|family|holding|precision|marine|maritime|compliance|corporate|legal|office|real|estate|group|services?)$/i;
  function private_(text, ...sets) { // -> the patterns to hide, longest first
    const esc = x => x.trim().split(/\s+/).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+'), out = new Map(), add = (x, n, exact) => { x = x.trim(); if (x.length > 1 && !out.has(x.toLowerCase())) out.set(x.toLowerCase(), [new RegExp(`(?<![A-Za-z0-9_])${esc(x)}(?![A-Za-z0-9_])`, exact ? 'g' : 'gi'), n, x]); };
    const person = v => { const t = v.replace(/^(mr|mrs|ms|miss|dr|eng|sheikha?)\.?\s+/i, '').trim(); add(t, 'PERSON'); for (const w of t.split(/\s+/)) if (w.replace(/\W/g, '').length > 2 && !/^(bin|bint|abu|van|von|the|and)$/i.test(w)) if (!/^(client|consultant|customer|director|manager|owner|company|sir|madam|team)$/i.test(w)) add(w, 'PERSON', COMMON.test(w)); };
    const firm = v => { const ws = v.replace(/[.,]+$/, '').split(/\s+/), core = ws.filter(w => !new RegExp(`^${CO}\\.?$`, 'i').test(w)); add(v, 'COMPANY'); for (let n = ws.length - 1; n > 1; n--) add(ws.slice(0, n).join(' '), 'COMPANY'); if (core.length > 1) add(core.join(' '), 'COMPANY'); const w = core[0] || ''; if (w.length > 3 && !PLACE.test(w)) add(w, 'COMPANY', true); };
    for (const f of sets) { if (f.client) person(f.client); if (f.company) firm(f.company); if (f.consultant) person(f.consultant); }
    for (const m of text.matchAll(new RegExp(`\\b(?:Mr|Mrs|Ms|Miss|Dr|Eng|Sheikha?)\\.?\\s+(${NAMEW}(?: ${NAMEW}){0,3})`, 'g'))) person(m[1].replace(/[.]$/, ''));
    // colleagues named in a greeting or a sign-off
    for (const m of text.matchAll(/^[ \t]*(?:hi|hello|hey|dear|good (?:morning|afternoon|evening)|salam)[ ,]+([a-z][\w'’-]+)[ \t]*(?=[,!:–-])/gim)) if (!CHATTER.test(m[1]) && !/^(team|all|there|sir|madam|mr|mrs|ms|dr|everyone)$/i.test(m[1])) person(m[1]);
    { const m = /(?:regards|thanks|thank you|cheers|sincerely|best)[,.!]*[ \t]*\n+[ \t]*([A-Z][\w'’-]+(?: [A-Z][\w'’-]+)?)[ \t]*(?:\n|$)/i.exec(text); if (m && !COMMON.test(m[1])) person(m[1]); }
    for (const m of text.matchAll(new RegExp(`\\b((?:[A-Z][\\w&'’-]*[ ]+){1,4}(?:LLC|Ltd|Limited|FZE|FZCO|Inc|Holdings?|Group)\\b)`, 'g'))) firm(m[1]);
    return [[/\b(?:https?:\/\/|www\.)\S+|(?<![@\w.])[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|net|org|ae|io|co|uk|in|example)\b(?:\/\S*)?/gi, 'WEB'], ...[...out.values()].sort((a, b) => b[2].length - a[2].length)];
  }
  const show = (o, map) => typeof o === 'string' ? o.replace(/(?<![A-Za-z0-9])(?:EMAIL|PHONE|WEB|PERSON|COMPANY)_\d+/g, m => { const x = map.find(y => y[0] === m); return x ? x[1] : m; }) : Array.isArray(o) ? o.map(x => show(x, map)) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, show(v, map)])) : o;
  return {hide, names: private_, show, sort, polish, isRough, fromAi, compare, sums, missing, addGaps, toText, clean, GAPS, HEAD, headKind, amounts};
})();
