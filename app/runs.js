// Notes written as one long line. "Client: Omar Siddiq, omar@x.com. He wants a company. Fee: USD 3,000" gets a line for each part before it is sorted,
// so that the words after a client detail are never taken for the detail itself
(() => {
  const Z = window.PS_TIDY, sort = Z.sort, MAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, TEL = /(?:\+|00|\b0)\d[\d ().-]{6,17}\d/g;
  const WHO = 'client(?: name)?|name|customer|prepared for|attention|attn|contact(?: person)?|company(?: name)?', INFO = 'e-?mail(?: id)?|phone(?: no)?|mobile|tel|telephone|number|address|position|consultant|prepared by|date|ref|reference|subject|title';
  const PART = 'scope(?: of (?:work|services))?|services|deliverables|timeline|duration|fees?|pricing|price|costs?|exclusions?|excluded|not included|payment(?: terms)?|documents(?: needed)?|valid(?:ity)?|notes?';
  const starts = new RegExp(`^\\s*(?:(?:${WHO}|${INFO})\\s*[:=]|(?:proposal|quotation|quote|offer) for\\s)`, 'i'), who = new RegExp(`^\\s*(?:(?:${WHO})\\s*[:=]|(?:proposal|quotation|quote|offer) for\\s)`, 'i');
  const part = new RegExp(`^\\s*(?:${PART})\\s*[:=]`, 'i'), label = new RegExp(`([.;,])\\s+(?=(?:${WHO}|${INFO}|${PART})\\s*[:=])`, 'gi'), priced = t => /\b(usd|aed|eur|gbp|inr|sar|dhs?)\b ?\d|\d ?(usd|aed|eur|gbp|inr|sar|dhs?)\b|[$€£]\d|\b(fees?|price|cost)\b.*\d/i.test(t.replace(MAIL, '').replace(TEL, ''));
  const FIRM = /\b(llc|ltd|limited|holdings?|group|fze|fzco|inc|trading|ventures|capital|partners|investments?|company|foundation)\.?$/i, KIND = /^(?:an? |new )*(?:difc|adgm|prescribed|holding|operating)\b/i, POST = /^(?:group |deputy )?(?:ceo|cfo|coo|cto|md|managing (?:director|partner)|director|partner|owner|founder|co-founder|chair(?:man|woman|person)?|president|general manager|manager)$/i, NEXT = /^(we|he|she|they|it|i|the|our|your|this|there|please|dear|not|a|an|setup|total|fees?|scope)\b/i;
  const plain = t => t.replace(MAIL, '').replace(TEL, '');
  function first(t) { // the detail, and what follows it
    const re = /[.!?;]\s+/g; let m;
    while ((m = re.exec(t))) { const a = t.slice(0, m.index), b = t.slice(re.lastIndex); if (/\b(mr|mrs|ms|dr|eng|st|no)$/i.test(a) || /\b(ltd|inc|co|l\.l\.c)$/i.test(a) && !NEXT.test(b)) continue; return [t.slice(0, m.index + 1).replace(/;$/, ''), b]; }
    return [t];
  }
  function split(l) {
    if (!starts.test(l) || /\t| \| /.test(l)) return l;
    return l.replace(label, (_, p) => (p === '.' ? '.' : '') + '\n').split('\n').flatMap(x => {
      const [a, ...rest] = first(x);
      if (!starts.test(x)) return part.test(x) && rest[0] && (priced(rest[0]) && !priced(a) || NEXT.test(rest[0])) ? [a, ...rest] : [x]; // "Not included: visas. Setup fee USD 3,000"
      let parts = who.test(a) ? a.split(/,\s+/) : [a]; const job = parts.findIndex((t, n) => n && POST.test(t)), post = job > 0 ? ['Position: ' + parts.splice(job, 1)[0]] : [];
      const i = who.test(a) && priced(a) ? parts.findIndex((t, n) => n && plain(t) === t && (!FIRM.test(t) || KIND.test(t))) : -1, own = i > 0 ? parts.slice(0, i) : parts, over = i > 0 ? [parts.slice(i).join(', ')] : [];
      const info = over.length ? own.filter(t => plain(t) !== t) : []; // a phone number after "Proposal for Omar Siddiq" stands alone
      return [...(info.length < own.length ? [own.filter(t => !info.includes(t)).join(', ')] : []), ...info, ...post, ...over, ...rest];
    }).join('\n');
  }
  // "branch 5,000 usd, visas 950 usd each so 2,850, office 6,000 usd a year": one price on each line, so that each gets its row
  const EACH = /\b(each|per [a-z]+)\s*,?\s*(so|=|making|total(ling)?)\s/i, prices = l => { if (!EACH.test(l) || Z.amounts(l, true).length < 3) return l; const x = l.split(/,\s+(?=(?!so\b|making\b|total)[a-z][^,]*\d)/i); return x.length > 1 && x.every(y => Z.amounts(y, true).length) ? x.join('\n') : l; };
  // "client Mr Daniel Okafor, Lagos based, ...": where someone is based is not the name of a company
  const based = l => { if (!/^\W*(client|name|customer|proposal|quotation|quote|offer|new (client|lead))\b/i.test(l)) return l; const m = /,\s*(?:([A-Z][\w'’-]+(?: [A-Z][\w'’-]+){0,2})[- ]based|based in ([A-Z][\w'’-]+(?:,? [A-Z][\w'’-]+){0,2}))(?=\s*(?:[,.;]|$))/.exec(l); return m ? l.replace(m[0], '') + `\nBased in ${m[1] || m[2]}.` : l; };
  // Lines between colleagues that say nothing to the client: "what does he need", "spoke to Mrs Sato today", "price later"
  const TALK = [/^(?:and |so |ok,? )?(?:what|when|who|how|which|where|why|does|did|is|has)\b(?=.*\b(?:he|she|they|him|her|them|the client)\b)[^.:\d]{0,60}\??$/i, /^(?:hi,?\s+)?(?:i |we |just )*(?:(?:spoke|talked) (?:to|with)|met(?: with)?|(?:had a )?(?:call|meeting) with)\s[^.\d]{2,50}?\s?(?:today|yesterday|this (?:morning|afternoon)|just now|earlier)?[.!]?$/i, /^(?:the )?(?:prices?|fees?|costs?|quote)\s(?:later|to follow|tbc|tbd|to be (?:confirmed|decided|advised)|not (?:yet )?(?:decided|agreed|fixed|clear)(?: yet)?|will follow)[.!]?$/i], talk = t => TALK.some(re => re.test(t.trim()));
  const STAMP = /^\s*(?:\[[^\]]{4,30}\]\s*[\w .]{1,25}:|\d{1,2}[/.]\d{1,2}[/.]\d{2,4},? \d{1,2}:\d{2}[^-]{0,4}-\s*[\w .]{1,25}:)\s*/, text = b => window.PS_PARSE.text(b.runs || []);
  function hush(r, is) {
    const said = [];
    r.blocks = r.blocks.flatMap(b => { if (!/^(p|li)$/.test(b.k)) return [b]; const ss = text(b).split(/(?<=[.!?])\s+/), keep = ss.filter(x => !is(x)); if (keep.length === ss.length) return [b]; said.push(...ss.filter(is)); return keep.length ? [{...b, runs: [{t: keep.join(' ')}]}] : []; });
    r.blocks = r.blocks.filter((b, i, l) => b.k !== 'h2' || l[i + 1] && l[i + 1].k !== 'h2'); r.said = [...(r.said || []), ...said]; return r;
  }
  // The AI may print "Price later." under the fees. The page asks for the fee instead
  const fromAi = Z.fromAi; Z.fromAi = (...a) => hush(fromAi(...a), t => TALK[2].test(t.trim()));
  Z.sort = (src, today) => {
    const r = sort(src.split('\n').map(split).flatMap(l => l.split('\n')).map(based).map(prices).join('\n'), today);
    // taken out after sorting, so that the names in such a line are still read. The line is listed as left out
    hush(r, talk);
    if (!r.blocks.length && src.trim().split(/\s+/).length > 12 && !(window.PS_TEMPLATE && window.PS_TEMPLATE.holds(src) > 3)) r.blocks = src.split('\n').filter(t => t.trim()).map(t => ({k: 'p', runs: [{t: t.trim()}]})); // a text that can't be read goes in as it stands, never lost
    return r;
  };
})();
