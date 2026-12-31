// The name block holds the client's name and nothing of the template. A name typed or pasted next to the template's own lines ("Mr. X" above, below or beside
// "ENGAGEMENT AGREEMENT FOR DIFC CORPORATE SERVICES") is told apart from them before the text is sorted, and every detail is checked once more after it
(() => {
  const P = window.PS_PARSE, Z = window.PS_TIDY, K = window.PS_TEMPLATE, old = {sort: Z.sort, fromAi: Z.fromAi, compare: Z.compare, read: K.read, forAi: K.forAi, extract: P.extract};
  const HEAD = /(?:proposal\s+(?:and|&|\/)\s+)?engagement\s+agreement(?:\s+for\s+(?:the\s+)?(?:requested\s+)?difc\s+corporate\s+services?)?|\bfor\s+difc\s+corporate\s+services?\b/i, SERVICE = /\bdifc\s+corporate\s+services?\b/i, US = /\bradiant\s?-?biz\b(?:\s+(?:corporate|services?|provider|difc|group|consult\w+)\b)*\s*(?:\(\s*difc\s*\))?\s*(?:limited|ltd|llc)?\.?/i;
  const HINTS = [...K.ONE.fields.map(x => x[2]), K.END.name, K.END.when, '[ENG-YYYY-XXXX]', '[DD Month YYYY]'], WHO = /^\W*(?:client(?:'s)?(?: name)?|customer|name|full name|company(?: name)?|prepared (?:for|by)|consultant|attention|attn|contact(?: person)?|title \/ company(?: \(if applicable\))?|(?:proposal|quotation|quote|offer) for)\b/i;
  const JOINER = /^(?:of|the|and|&|al|el|bin|bint|ibn|de|da|di|van|von|der|la|le|for|at|y)$/i, POST = /\b(consultant|manager|director|partner|advis[eo]r|associate|officer|executive|founder|chair\w*|ceo|cfo|coo|head)\b/i;
  const edge = t => t.replace(/^[\s,;:|()–—-]+(?!\S*\))|^[\s,;:|–—-]+/, '').replace(/[\s,;:|(–—-]+$/, '').replace(/\(\s*\)/g, '').replace(/\s{2,}/g, ' ').trim(), few = t => t.split(/\s+/).filter(Boolean);
  // a person or a company: up to eight words, each with a capital, no figure and no sentence
  const name = t => { const w = few(t); return w.length > 0 && w.length < 9 && t.length < 80 && !/[\d@\[\]_:]|[!?;]$/.test(t) && w.every(x => /^\W*[A-Z]/.test(x) || JOINER.test(x)) && !(/\.$/.test(t) && !/\b(ltd|inc|co|llc|l\.l\.c|jr|sr)\.$/i.test(t)); };
  const known = new Set([K.TITLE, 'ENGAGEMENT AGREEMENT', K.ONE.head, K.MAIN.A, K.MAIN.B, K.MAIN.C, ...K.STD.map(s => s.head), K.END.head, K.END.us, K.END.them, K.END.sign, K.END.date].map(t => t.toLowerCase().replace(/[^a-z]+/g, ' ').trim())), ours = t => known.has(t.toLowerCase().replace(/[^a-z]+/g, ' ').trim());
  const hints = t => HINTS.reduce((s, h) => s.split(h).join(' '), t);

  // two to four words that can only be a name here: no service, no heading
  const FIRM = /\b(llc|l\.l\.c|ltd|limited|holdings?|group|fze|fzco|inc|trading|ventures|capital|partners|investments?|company|studio|logistics|foundation)\.?$/i, THING = /\b(services?|set-?up|formation|proposal|agreement|overview|notes?|licen[cs]\w*|visas?|tax|fees?|scope|terms|summary|package|quotation|offer|template|draft|meeting|call|corporate|company secretar\w*|compliance|difc|adgm|dubai|dear|hello|hi|regards|thanks?)\b/i;
  const person = t => name(t) && few(t).length > 1 && few(t).length < 6 && !ours(t) && !Z.headKind(t) && (!THING.test(t) || FIRM.test(t) && !/\b(difc|adgm|holding company)\b/i.test(t));
  // one line of the text, without the words of the template that stand beside a name
  function line(l) {
    let t = l; if (HINTS.some(h => t.includes(h)) && /[A-Za-z]/.test(hints(t).replace(/^[^:]*:/, '')) && !/\|/.test(t)) t = hints(t).replace(/[ \t]{2,}/g, ' ').replace(/:\s*$/, ': '); // "[Full Name of Person Inquiring] Mr. X"
    const own = /^(\W*(?:full name|client(?: name)?|name|title \/ company(?: \(if applicable\))?|address|company)\s*:\s*)\[([^\]]+)\]\s*$/i.exec(t); if (own && !HINTS.includes(`[${own[2]}]`) && !/\b(name|address|title|insert|your|client|company|date|here|x{3,}|y{4})\b/i.test(own[2])) t = own[1] + own[2]; // "Full Name: [Mr. X]"
    if (t.length > 170) return [t];
    const m = HEAD.exec(t);
    if (m && !/\b(this|the|an|under|our|into|said|such)\s+$/i.test(t.slice(0, m.index))) {
      const a = edge(t.slice(0, m.index)), b = edge(t.slice(m.index + m[0].length).replace(/^\s*for\b/i, '')), fine = x => !x || name(x.replace(WHO, '').replace(/^\W+/, '') || 'X') || /^\W*(reference|ref|date|page)\b|\|/i.test(x);
      if (fine(a) && fine(b)) return [a, b].filter(x => x && !(WHO.test(x) && !edge(x.replace(WHO, '')))).concat(a || b ? [] : ['']).map(x => { const m = /^\W*(?:proposal|quotation|quote|offer)\s+for\s+(.+)$/i.exec(x); return m && person(m[1]) ? 'Client: ' + m[1] : x; });
    }
    if (WHO.test(t)) { // "Client: Mr. X, DIFC Corporate Services", "Prepared by: Radiantbiz …"
      const label = WHO.exec(t)[0], rest = t.slice(label.length), left = edge(rest.replace(HEAD, ' ').replace(SERVICE, ' ').replace(US, ' '));
      if (edge(rest) !== left && (SERVICE.test(rest) || US.test(rest) || HEAD.test(rest))) { if (!left) return /^\W*(proposal|quotation|quote|offer) for/i.test(label) ? [''] : []; if (/^\W*(proposal|quotation|quote|offer) for/i.test(label) && person(left)) return ['Client: ' + left]; return [`${label}${/\bfor$/i.test(label) && !/^\s*:/.test(rest) ? ' ' : ': '}${left}`]; }
    }
    return [t];
  }
  // the first page copied from a PDF: a label on one line and its value on the next
  const ALONE = /^\W*(prepared for|prepared by|reference no\.?|date|valid until)\s*:?\s*$/i, memo = new Map();
  function clean(src) {
    if (typeof src !== 'string' || !src) return src; if (memo.has(src)) return memo.get(src);
    const raw = src.replace(/\r\n?/g, '\n').replace(/^([ \t]*engagement)[ \t]*\n[ \t]*(agreement)[ \t]*$/gim, '$1 $2').split('\n'), out = []; let seen = 0;
    for (let i = 0; i < raw.length; i++) {
      const l = raw[i], t = l.trim(); if (t) seen++;
      if (seen < 8 && (/^DIFC\s+CORPORATE\s+SERVICES?$|^DIFC\s+Corporate\s+Services?$/.test(t))) continue;
      const m = ALONE.exec(t), next = m && (raw[i + 1] || '').trim();
      if (next && !ALONE.test(next) && !/^\W*\[/.test(next) && !/:/.test(next) && next.length < 80) {
        if (/^prepared by/i.test(m[1])) { const us = edge(next.replace(US, ' ')); i++; const role = (raw[i + 1] || '').trim(); if (!us) continue; const both = POST.test(role) && name(role) && role.length < 60; if (both) i++; out.push(`Prepared by: ${us}${both ? ', ' + role : ''}`); continue; }
        if (/^prepared for/i.test(m[1])) { i++; out.push(...line(`Client: ${next}`)); continue; }
        if (/\d/.test(next)) { i++; out.push(`${m[1].replace(/\.$/, '')}: ${next}`); continue; }
      }
      out.push(...line(l));
    }
    // a bare name beside the title of the agreement, or on top of the template, is the client's
    const at = raw.some(l => HEAD.test(l) && l.length < 170 && !/\b(this|the|an|under)\s+engagement/i.test(l)) || K.holds(src) > 3, near = out.map((l, i) => i).filter(i => out[i].trim()).slice(0, 8);
    if (at && !out.some(l => /^\W*(client(?:'s)?(?: name)?|customer|full name|name|company(?: name)?|prepared for|title \/ company[^:]*)\s*:\s*[^\s\[]/i.test(l))) {
      const i = near.find(i => person(out[i].trim())); if (i !== undefined) { const j = near[near.indexOf(i) + 1]; if (j === i + 1 && person(out[j].trim()) && FIRM.test(out[j].trim())) out[j] = 'Company: ' + out[j].trim(); out[i] = (FIRM.test(out[i].trim()) ? 'Company: ' : 'Client: ') + out[i].trim(); }
    }
    const r = out.join('\n'); if (memo.size > 40) memo.clear(); memo.set(src, r); return r;
  }
  // ---- the details, checked once more ----
  function scrub(f) {
    if (!f) return f; const g = {...f};
    for (const k of ['client', 'company', 'position', 'consultant', 'role']) if (g[k]) {
      let t = hints(g[k]).replace(HEAD, ' ').replace(SERVICE, ' '); t = edge(/^(client|company|position)$/.test(k) ? t.replace(US, ' ') : t.replace(US, ' ')); if (/^\W*(difc|limited|provider)?\W*(limited)?\W*$/i.test(t) || ours(t)) t = '';
      if ((t.match(/\(/g) || []).length !== (t.match(/\)/g) || []).length) t = edge(t.replace(/[()]/g, ' ')); if (t !== g[k]) { if (t) g[k] = t; else delete g[k]; }
    }
    if (g.role && !g.consultant) delete g.role;
    if (g.title) { const t = edge(hints(g.title).replace(HEAD, ' ').replace(SERVICE, ' ').replace(/^\W*(proposal|quotation|quote|offer)(\s+for)?\b/i, '')); if (!t || t.toLowerCase() === (g.client || '').toLowerCase()) g.title = ''; }
    return g;
  }
  // A name below the template, or on its signature line: read when section 1 names nobody
  function signed(src, today) {
    const lines = src.split('\n'), end = lines.findLastIndex(l => /^\W*acceptance\W*$/i.test(l.trim()) || /\bagrees to be legally bound|^\W*by signing below\b/i.test(l)); if (end < 0) return {};
    const text = lines.slice(end + 1).join('\n'), stop = text.search(/legally bound by its\s+terms\.?/i), rest = (stop < 0 ? text : text.slice(stop).replace(/^legally bound by its\s+terms\.?/i, '')).split('\n').map(l => hints(l).replace(/_{3,}/g, '').trim())
      .filter(l => l && !ours(l) && !/^(authori[sz]ed signatory|date|signature|name|title|for and on behalf of( the)?( client| consultant)?)\s*:?$/i.test(l) && !/radiant\s?biz|\blic(ence|ense)? number\b|regulated by|liberty tower|^page \d/i.test(l) && !/^\W*date\s*:/i.test(l)).slice(0, 8); if (!rest.length) return {};
    const labelled = rest.some(l => /^\W*(client|customer|name|full name|company|prepared for)\b.*:/i.test(l)); let t = rest.map(l => l.replace(/^\W*(authori[sz]ed signatory|full name|for and on behalf of( the)?( client)?)\s*:?\s*/i, 'Client: '));
    if (!labelled) { const i = t.findIndex(l => name(l.replace(/^Client: /, ''))); if (i < 0) return {}; t = [`Client: ${t[i].replace(/^Client: /, '')}`, ...t.slice(i + 1)]; if (t[1] && name(t[1])) t[1] = 'Company: ' + t[1]; }
    const f = scrub(Z.sort(t.join('\n'), today).fields); return Object.fromEntries(['client', 'company', 'position', 'email', 'phone', 'address'].filter(k => f[k]).map(k => [k, f[k]]));
  }
  const full = (f, src, today) => f.client || f.company || K.holds(src) < 4 ? f : {...f, ...signed(src, today)};
  Z.sort = (src, today) => { const t = clean(src), r = old.sort(t, today); return {...r, fields: full(scrub(r.fields), t, today)}; };
  K.read = (src, today) => { const t = clean(src), r = old.read(t, today); return {...r, fields: full(scrub(r.fields), t, today)}; };
  Z.fromAi = (a, today, src = '') => { const r = old.fromAi(a, today, clean(src)); return {...r, fields: scrub(r.fields)}; };
  P.extract = blocks => { const r = old.extract(blocks); return {...r, fields: scrub(r.fields)}; };
  K.forAi = t => old.forAi(clean(t));
  Z.compare = (src, ...a) => old.compare(clean(src), ...a);
  Object.assign(K, {clean, scrub});
})();
