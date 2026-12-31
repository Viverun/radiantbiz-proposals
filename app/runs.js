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
  Z.sort = (src, today) => {
    const r = sort(src.split('\n').map(split).join('\n'), today);
    if (!r.blocks.length && src.trim().split(/\s+/).length > 12 && !(window.PS_TEMPLATE && window.PS_TEMPLATE.holds(src) > 3)) r.blocks = src.split('\n').filter(t => t.trim()).map(t => ({k: 'p', runs: [{t: t.trim()}]})); // a text that can't be read goes in as it stands, never lost
    return r;
  };
})();
