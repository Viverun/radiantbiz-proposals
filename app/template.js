// The standard engagement agreement that every proposal follows. Sections 1 and 4 to 13, the acceptance and the signature table are
// fixed wording and are printed as given: never edited, never sent to the AI. The pasted text only fills the client details and sections 2 and 3.
window.PS_TEMPLATE = (() => {
  const P = window.PS_PARSE, Z = window.PS_TIDY, T = b => P.text(b.runs || []).trim();
  const TITLE = 'ENGAGEMENT AGREEMENT FOR DIFC CORPORATE SERVICES';
  const ONE = {n: '1', head: 'Proposal Addressed To', intro: 'This Engagement Agreement is addressed to the inquiring party detailed below and sets out the terms for the requested DIFC corporate services.',
    fields: [['client', 'Full Name:', '[Full Name of Person Inquiring]'], ['company', 'Title / Company (if applicable):', '[Title / Company Name]'], ['email', 'Email Address:', '[Email Address]'], ['phone', 'Phone / Mobile No.:', '[+XXX XX XXX XXXX]'], ['address', 'Address:', '[Residential / Business Address]']]};
  const STD = [
    {n: '4', head: 'AML, KYC and CDD', body: [
      'Pursuant to UAE Federal Decree-Law No. 20 of 2018 (as amended), Cabinet Decision No. 10 of 2019, and the DFSA AML Module, the Consultant is legally required to conduct Customer Due Diligence (CDD) and Enhanced Due Diligence (EDD) where applicable.',
      'Prior to submitting any application to the DIFC Registrar, the Client must provide certified passports, proof of residential address, CVs/biographies, Source of Funds and Source of Wealth evidence, corporate structure charts, and Ultimate Beneficial Owner (UBO) declarations.',
      'The Consultant reserves the absolute right to suspend or terminate this Engagement immediately, without liability or refund, if CDD requirements are not satisfied, or if sanctions, PEP-related exposure, or AML/CFT risks arise.']},
    {n: '5', head: 'KYC Documents Required', body: [
      'To initiate onboarding and submit any application to the DIFC Registrar, the Client must provide the following Know Your Customer (KYC) and Customer Due Diligence (CDD) documents:',
      {lists: [
        {head: 'For Individual Applicants (Shareholders, Directors, Founders, Council Members, Guardians, Settlors, Beneficiaries, and UBOs):', items: [
          'Clear color copy of valid Passport (certified true copy where required)',
          'Proof of Residential Address (utility bill, bank statement, or tenancy contract dated within the last 3 months)',
          'Up-to-date Curriculum Vitae (CV) / Professional Biography',
          'Copy of Emirates ID and UAE Residence Visa (if UAE resident)',
          'Source of Funds (SoF) and Source of Wealth (SoW) supporting evidence (e.g., recent 6-month bank statements, income/dividend records, or asset sale documents)',
          'Signed Ultimate Beneficial Owner (UBO) Declaration and PEP/Sanctions self-certification form']},
        {head: 'For Corporate Applicants / Corporate Shareholders or Founders (if applicable):', items: [
          'Certificate of Incorporation and current Commercial License',
          'Memorandum & Articles of Association (or Foundation Charter / Trust Deed)',
          'Current Register of Shareholders and Register of Directors (or Certificate of Incumbency)',
          'Certificate of Good Standing (for entities over 12 months old, dated within the last 3 months)',
          'Signed Ownership & Control Structure Chart tracing up to all natural person UBOs (25%+ ownership or effective control)',
          'Board Resolution approving the DIFC formation and authorizing the signatory',
          'Complete Individual KYC pack (as listed above) for all UBOs, Directors, and Authorized Signatories']}]},
      {note: 'Note: Any document not issued in English must be accompanied by a certified English translation. The Consultant or the DIFC Registrar may request additional Enhanced Due Diligence (EDD) documentation depending on risk profile and jurisdiction.'}]},
    {n: '6', head: 'Confidentiality', body: [
      'Both parties shall treat all commercial, financial, personal, and structural information disclosed under this Agreement as strictly confidential.',
      'Neither party shall disclose confidential information to any third party without prior written consent, except as required by DIFC law, the DIFC Registrar of Companies, the DFSA, the UAE Financial Intelligence Unit (FIU), or an order of a competent court.']},
    {n: '7', head: 'Data Protection', body: [
      'The Consultant collects, stores, and processes personal data in compliance with the DIFC Data Protection Law (DIFC Law No. 5 of 2020).',
      'Personal data is processed solely for delivering the contracted corporate services, performing statutory AML/KYC verification, submitting regulatory filings, and fulfilling legal record-keeping obligations.']},
    {n: '8', head: 'Limitation of Liability', body: [
      {b: 'Complete Exclusion of Consultant Liability:', t: ' To the fullest extent permitted by applicable DIFC law, the Consultant, its partners, directors, officers, employees, affiliates, and agents shall have no liability whatsoever to the Client or any third party—whether in contract, tort (including negligence), breach of statutory duty, misrepresentation, or otherwise—for any direct, indirect, incidental, special, punitive, or consequential loss, damage, penalty, cost, or expense (including loss of profits, revenue, business opportunity, or anticipated tax savings) arising out of or in connection with this Agreement or the services performed hereunder.'},
      {b: 'Third-Party & Regulatory Discretion:', t: ' The Consultant accepts no responsibility or liability for decisions, delays, rejections, or actions of the DIFC Registrar of Companies, the DFSA, UAE immigration authorities, banks, landlords, or any other third party.'},
      {b: 'Client Indemnity:', t: ' The Client agrees to fully indemnify, defend, and hold harmless the Consultant and its personnel from and against any and all claims, demands, regulatory fines, liabilities, losses, and legal costs arising from inaccurate, incomplete, or misleading information provided by the Client, the Client\'s breach of this Agreement, or the operation and activities of the formed DIFC entity.'}]},
    {n: '9', head: 'Termination', body: [
      'Either party may terminate this Agreement by providing fourteen (14) calendar days\' prior written notice.',
      'The Consultant may suspend or terminate this Agreement immediately upon written notice without liability if the Client fails to settle an overdue invoice, fails to provide required AML/KYC/CDD documents, provides false information, or breaches any material term.',
      'Upon termination, all professional fees earned for work performed remain immediately due and non-refundable. Release of any completed documents is subject to full settlement of outstanding amounts.']},
    {n: '10', head: 'Modification', body: [
      'No amendment, variation, or modification to this Agreement (including any change to the selected DIFC vehicle, Scope & Deliverables, or Fees) shall be valid or binding unless set out in writing and signed by duly authorized representatives of both parties.',
      'Any additional services requested by the Client outside the checked Scope in Section 2 shall be governed by a written Addendum or Change Order specifying the revised scope, timeline, and fees.']},
    {n: '11', head: 'Governing Law and Dispute Settlement', body: [
      'This Agreement, and any dispute or claim (including non-contractual disputes or claims) arising out of or in connection with it, shall be governed by and construed in accordance with the laws of the Dubai International Financial Centre (DIFC).',
      'The parties shall first attempt in good faith to resolve any dispute amicably within fourteen (14) calendar days of written notice. Failing amicable resolution, the parties irrevocably submit to the exclusive jurisdiction of the DIFC Courts.']},
    {n: '12', head: 'Force Majeure', body: [
      'Neither party shall be liable for any delay or failure in performing its obligations under this Agreement (excluding payment obligations) to the extent such delay or failure is caused by events beyond its reasonable control, including acts of God, governmental or regulatory directives, DIFC/DFSA portal outages, war, civil unrest, pandemics, or severe telecommunications failures.']},
    {n: '13', head: 'Electronic Execution', body: [
      'This Agreement and any subsequent addenda or statutory filings may be executed in counterparts and by electronic signature (including DocuSign or Adobe Sign), which shall be deemed legally valid, binding, and enforceable.']}];
  const END = {head: 'Acceptance', text: 'By signing below, the Client confirms that they have reviewed this Agreement in full—including the Client details in Section 1, the selected Scope & Deliverables in Section 2, the Fees and Payment Terms in Section 3, and all Terms & Conditions in Sections 4 through 13—and agrees to be legally bound by its terms.',
    us: 'Radiantbiz Corporate Service Provider (DIFC) Limited', them: 'For and on behalf of Client', sign: 'Authorized Signatory:', date: 'Date:', name: '[Full Legal Name of Individual or Corporate Client]', when: '[DD Month YYYY]'};
  const MAIN = {A: 'Scope & Deliverables', B: 'Explicit Exclusions', C: 'Fees and Payment Terms'}, EDIT = {A: '2. Scope & Deliverables', B: 'Explicit Exclusions', C: '3. Fees and Payment Terms'};
  const BLANK = {A: '[Scope and deliverables to be completed]', B: '[Exclusions to be completed]', C: '[Fees to be completed]', D: '[Payment terms to be completed]'}, GAP = {A: 'scope of services', B: 'exclusions', C: 'fees', D: 'payment terms'};

  const norm = s => s.toLowerCase().replace(/[‘’]/g, "'").replace(/&/g, 'and').replace(/[^a-z0-9%]+/g, ' ').trim();
  const words = s => s.body.map(x => typeof x === 'string' ? x : x.note || (x.lists ? x.lists.map(l => [l.head, ...l.items].join('\n')).join('\n') : x.b + x.t)).join('\n');
  const FIXED = ' ' + norm([TITLE, ONE.intro, ...STD.map(s => s.head + '\n' + words(s)), END.text, END.us, END.them].join('\n')) + ' ', same = t => { const n = norm(t); return n.length > 14 && FIXED.includes(' ' + n + ' '); };
  const STDHEAD = STD.map(s => norm(s.head)).concat('acceptance', norm(TITLE), 'proposal addressed to');

  // ---- text that already holds the standard wording: it is taken out before sorting, before the AI and before the comparison ----
  const JOIN = [/(?:(?:2\s*[.)]\s*)?a\)|\b2\s*\.)\s*Scope (?:&|and) Deliverables/, /b\)\s*Explicit Exclusions/, /3\.\s*Fees and Payment Terms/, ...STD.map(s => new RegExp(s.n + '\\.\\s*' + s.head.replace(/[ ,]+/g, x => (x.includes(',') ? ',' : '') + '\\s+')))];
  const apart = t => JOIN.reduce((s, re) => s.replace(new RegExp('[ \\t]*(' + re.source + ')[ \\t]*', 'g'), (m, h) => '\n' + h.replace(/\s+/g, ' ') + '\n'), t); // headings that run together in a plain-text mail
  const holds = t => STD.filter(s => FIXED && norm(t).includes(norm(typeof s.body[0] === 'string' ? s.body[0] : s.body[0].b + s.body[0].t))).length;
  // The filled-in template itself: cut at its own headings. What stands under 2 and 3 is the client's part, the rest is compared with the fixed wording
  function pieces(t) {
    t = apart(t.replace(/\r\n?/g, '\n').replace(/^\s*#+\s*/gm, '').replace(/^\s*[-•]\s*$/gm, '').replace(/^\s*(?:[-•]\s*)?[☐□]\s*/gm, '- ')).replace(/^[ \t]*Acceptance[ \t]*$/m, '\nAcceptance\n');
    const marks = [['1', /^.*Proposal Addressed To.*$/m], ['A', /^.*(?:a\)|\b2\s*\.)\s*Scope (?:&|and) Deliverables.*$/m], ['B', /^.*b\)\s*Explicit Exclusions.*$|^[ \t]*Explicit Exclusions[ \t:]*$/m], ['C', /^.*3\.\s*Fees and Payment Terms.*$/m], ...STD.map(x => [x.n, new RegExp(`^[ \\t]*${x.n}\\.\\s*${x.head.replace(/[ ,]+/g, '[ ,]+')}[ \\t]*$`, 'm')]), ['end', /^Acceptance$/m]], o = {top: ''};
    let at = 0, k = 'top';
    for (const [n, re] of marks) { const m = re.exec(t.slice(at)); if (!m) continue; o[k] = t.slice(at, at + m.index); at += m.index + m[0].length; k = n; }
    o[k] = t.slice(at); return o;
  }
  const join = x => x.split(/\n\s*\n/).map(p => p.trim().replace(/\s*\n\s*(?![-•*]\s)/g, ' ')).filter(Boolean); // hard line breaks of a mail
  const changed = o => STD.flatMap(x => { const left = o[x.n] === undefined ? [] : join(o[x.n].replace(/^\s*- /gm, '\n')).filter(p => !same(p) && /[a-z]/i.test(p)); return left.length ? [{n: x.n, text: left.join(' ')}] : []; });
  const real = x => (x || '').split('\n').filter(l => !/^\W*\[[^\]]*\]\W*$/.test(l)).join('\n').trim();
  const flat = (bs, full) => { // full: bold words and the levels of a list are kept
    const say = (runs, all) => full ? all ? `**${P.text(runs).trim()}**` : runs.map(r => r.b && r.t.trim() ? r.t.replace(/^(\s*)([\s\S]*?)(\s*)$/, '$1**$2**$3') : r.t).join('').replace(/\*\*( *)\*\*/g, '$1').trim() : P.text(runs).trim();
    return bs.map(b => b.k === 'table' ? '\n' + b.rows.map(r => r.map(c => say(c.runs).replace(/\s*\n\s*/g, ' ')).join('\t')).join('\n') + '\n' : b.runs ? (b.k === 'li' ? '  '.repeat(full && b.lvl || 0) + '- ' : '\n') + say(b.runs, b.k === 'h3') + (b.k === 'li' ? '' : '\n') : '').join('\n');
  };
  function read(t, today) {
    const o = pieces(t), x = {}, f = {}, one = relabel(`${o.top || ''}\n${o['1'] || ''}`.split('\n').filter(l => l.trim() && !same(l)).join('\n'), x), d = Z.sort(one, today).fields;
    for (const k of ['client', 'company', 'email', 'phone', 'ref', 'date']) if (d[k]) f[k] = d[k]; Object.assign(f, x);
    const A = real(o.A), B = real(o.B), C = real(o.C), of = y => P.fromClipboard('', y).filter(b => b.k !== 'break').map(b => /^h|title/.test(b.k) ? h('h3', T(b)) : b);
    const fees = C ? arrange(Z.sort('Fees\n' + C, f.date || today).blocks).blocks.filter(b => b.k !== 'h2' && !blank(b)) : [];
    const v = C && Z.sort(C, f.date || today).fields.valid; if (v) f.valid = v;
    const gaps = [...(A ? '' : 'A'), ...(B ? '' : 'B'), ...(fees.length ? '' : 'CD')], blocks = [h('h2', EDIT.A), ...(A ? of(A) : [h('p', BLANK.A)]), h('h2', EDIT.B), ...(B ? of(B) : [h('p', BLANK.B)]), h('h2', EDIT.C), ...(fees.length ? fees : [h('p', BLANK.C), h('p', BLANK.D)])];
    return {blocks, fields: f, gaps, cut: changed(o).map(c => ({...c, name: NAME(c.n)}))};
  }
  function strip(t) {
    if (!holds(t)) return t;
    if (holds(t) > 3) { const o = pieces(t); return [`${o.top || ''}\n${o['1'] || ''}`.split('\n').filter(l => l.trim() && !same(l) && !/\[[^\]]*\]\s*$/.test(l)).join('\n'), real(o.A) && 'Scope\n' + real(o.A), real(o.B) && 'Not included\n' + real(o.B), real(o.C) && 'Fees\n' + real(o.C), ...changed(o).map(c => c.text)].filter(Boolean).join('\n\n'); }
    const paras = apart(t.replace(/\r\n?/g, '\n')).split(/\n\s*\n/);
    return paras.map(p => same(p.replace(/[☐•\-]/g, ' ')) ? '' : p.split('\n').filter(l => { const n = norm(l.replace(/^\W*\d{1,2}[.)]/, '')); return !n ? !l.trim() : !(STDHEAD.includes(n) || same(l)); }).join('\n')).filter(p => p.trim()).join('\n\n');
  }

  // ---- client details that only this template has: address, position, and its own labels ----
  const LABEL = /^\W*(full name|title \/ company(?: \(if applicable\))?|(?:e-?mail )address|phone \/ mobile(?: no\.?)?|(?:client(?:'s)? |residential |business |office |registered |postal )*address|position|designation|job title|client(?:'s)? title|reference no\.?|date)\s*[:=]\s*(.*)$/i;
  const cap = s => s.replace(/^[a-z]/, c => c.toUpperCase());
  function labelled(line, f) { // -> the line to go on with, or '' when it is used up
    const m = LABEL.exec(line); if (!m) return line; const k = m[1].toLowerCase(), v = m[2].trim().replace(/[;,]$/, '');
    if (!v || /^\[.*\]$/.test(v) || /^_+$/.test(v)) return '';
    if (/^full name/.test(k)) return 'Client name: ' + v;
    if (/^e-?mail/.test(k)) return 'Email: ' + v;
    if (/^phone/.test(k)) return 'Phone: ' + v;
    if (/^reference/.test(k)) return 'Ref: ' + v;
    if (/^title \/ company/.test(k)) { const x = /^(.*?)\s*(?:,|\/|\bat\b|\bof\b)\s*(.+)$/.exec(v); if (x) { f.position = f.position || cap(x[1]); return 'Company: ' + x[2]; } return 'Company: ' + v; }
    if (/address$/.test(k)) { f.address = f.address || cap(v); return ''; }
    if (/^(position|designation|job|client)/.test(k)) { f.position = f.position || cap(v); return ''; }
    return line;
  }
  // "Mr. Idris Bello, CEO at Savanna Gate Capital, …": name, position and company
  const POST = /^\W*(?:[Nn]ew (?:client|lead|enquiry|inquiry)\s*[:,-]?\s*|(?:[Cc]lient|[Pp]repared [Ff]or)\s*[:=-]\s*)?((?:(?:Mr|Mrs|Ms|Miss|Dr|Eng)\.?\s+)?[A-Z][\w'’-]+(?:\s+[A-Z][\w'’-]+){0,3}),\s*((?:[A-Za-z]+\s){0,2}(?:CEO|CFO|COO|CTO|co-?founder|founder|director|partner|manager|owner|chairman|president|head|chair))\s*(?:,|at|of|from)\s+([A-Z][^,;\n]*?)\s*(?:[,;]\s*(.*)|\.?)$/;
  const post = (l, f) => { const m = l.length < 200 && POST.exec(l); if (!m) return [l]; f.position = f.position || cap(m[2]); return [`Client: ${m[1]}, ${m[3]}`, ...(m[4] ? m[4].split(/\s*[,;]\s+/) : [])]; };
  const relabel = (text, f) => text.split('\n').flatMap(l => /^\W*reference/i.test(l) && /\|/.test(l) ? l.split('|') : post(l, f)).map(l => LABEL.test(l) ? labelled(l, f) : l).join('\n');

  const old = {sort: Z.sort, fromAi: Z.fromAi, compare: Z.compare, toText: Z.toText}, none = /^proposal( for)?$/i, bare = s => norm(s).replace(/\b(mr|mrs|ms|miss|dr)\b/g, '').trim();
  // a title that only repeats the client's name adds nothing under the agreement's own title
  const subject = f => { const t = (f.title || '').trim(), b = bare(t.replace(/^(proposal|quotation|quote|offer)( for)?\s*/i, '')); return !b || none.test(t) || norm(t) === norm(TITLE) || [f.client, f.company].some(x => x && bare(x) === b) ? '' : t; };
  const more = (r, x) => { for (const k of ['address', 'position']) if (x[k]) r.fields[k] = x[k]; r.fields.title = subject(r.fields); return r; };
  Z.sort = (src, today) => { const x = {}, r = old.sort(relabel(strip(src), x), today); return x.address || x.position || r.fields.title ? more(r, x) : r; };
  Z.fromAi = (a, today, src = '') => {
    const x = {}, r = old.fromAi(a, today, relabel(strip(src), x)), c = a && a.client || {}, all = norm(src);
    for (const k of ['address', 'position']) if (!x[k] && typeof c[k] === 'string' && c[k].trim() && all.includes(norm(c[k]))) x[k] = c[k].trim(); // only what stands in the text
    return more(r, x);
  };
  Z.toText = (blocks, f = {}) => [f.address && 'Address: ' + f.address, f.position && 'Position: ' + f.position].filter(Boolean).concat(old.toText(blocks.filter(b => !blank(b)).map(b => b.k === 'h2' && part(T(b)) ? {...b, runs: [{t: Z.HEAD[{A: 'scope', B: 'exclusions', C: 'fees'}[part(T(b))]]}]} : b), f)).join('\n');
  Z.compare = (src, blocks, f, o = {}) => old.compare(facts(src), [...view(blocks), ...['address', 'position'].filter(k => f[k]).map(k => ({k: 'p', runs: [{t: f[k]}]}))], f, o);

  const facts = src => { const x = {}, t = relabel(strip(src), x); return [t, x.address, x.position].filter(Boolean).join('\n'); };

  // ---- where each part of the pasted text goes ----
  const part = t => { t = t.replace(/^\W*(\d{1,2}[.)]?\s*)?/, ''); return /^(a\)\s*)?scope\s*(&|and)\s*deliverables$/i.test(t) ? 'A' : /^(b\)\s*)?explicit exclusions$/i.test(t) ? 'B' : /^fees\s*(&|and)\s*payment terms$/i.test(t) ? 'C' : ''; };
  const blank = b => b.k === 'p' && /^\[[^\]]* to be completed\]$/.test(T(b));
  const CLAUSE = [
    ['5', /^kyc\b|\bkyc documents\b/i, null],
    ['4', /\b(aml|anti-?money|cdd|customer due diligence|sanctions?)\b/i, /\b(aml|anti-?money laundering|cdd|customer due diligence|sanctions?)\b/i],
    ['7', /data protection|privacy/i, /\b(data protection|personal data|privacy)\b/i],
    ['6', /confidential|non-?disclosure/i, /\b(confidential(ity|ly)?|non-?disclosure|keep .{0,40}\bprivate)\b/i],
    ['12', /force majeure/i, /\b(force majeure|acts? of god)\b/i],
    ['11', /governing law|dispute|jurisdiction/i, /\b(govern(ed|ing) (by|law)|jurisdiction|disputes?|arbitration)\b/i],
    ['13', /electronic (execution|signature)/i, /\b(electronic signatures?|docusign|adobe sign|in counterparts)\b/i],
    ['8', /liabilit|indemnit|^(our )?responsibility$/i, /\b(liab(le|ility)|indemni\w+|(can('?t|not)|do not|don't|no) guarantee)\b/i],
    ['9', /terminat|ending the agreement|cancellation|^notice/i, /\b(terminat\w+|(end|cancel|leave|stop) (the|this) (agreement|contract|engagement)|notice period|\w+ (days?|weeks?|months?)['’]? (written )?notice|notice of|notice (is |of )?\w+ (days?|weeks?|months?)|cancel\w* .{0,30}\b(days?|weeks?|months?))\b|^notice\b/i],
    ['10', /modification|amendment|changes? to the (scope|agreement)|variation/i, /\b(amend(ed|ments?)?|modif(y|ied|ications?)|change order|addendum|changes? to the (scope|agreement)|(extra|additional) (work|services?)\b.{0,60}\b(writing|written|separate|quot\w+))\b/i],
    ['14', /^(client )?acceptance|signatures?$|^agreement and signature/i, /^by signing\b/i]];
  const NAME = n => n === '14' ? 'the acceptance and signature page' : `section ${n}, ${STD.find(s => s.n === n).head}`;
  const plainHead = t => t.replace(/^\W*(\d{1,2}(\.\d{1,2})?[.)]?\s+)?([a-z]\)\s*)?/i, '').replace(/:$/, '').trim();
  const headClause = t => { const h = plainHead(t); if (h.length > 60) return ''; const c = CLAUSE.find(x => x[1].test(h)); return c ? c[0] : ''; };
  const itemClause = t => { const c = CLAUSE.find(x => x[2] && x[2].test(t)); return c ? c[0] : ''; };
  const MONEY = /\b(pay(ment|ments|able|ing)?|paid|invoic\w+|refund\w*|advance|deposit|instal?lments?|vat|tax(es)?|bank transfer|fees?|charges?|prices?|costs?|\d+\s*%)\b/i, VALID = /\b(valid(ity)?|(offer|proposal|quotation|quote|prices?) (is |are |stays? )?(open|good|stands))\b/i;
  const SUB = {summary: 'Overview', needs: 'Your requirements', scope: 'Services included', deliverables: 'Deliverables', timeline: 'Timeline', client: 'What we need from you', assumptions: 'Assumptions', next: 'Next steps', fees: 'Fee schedule', optional: 'Optional services', payment: 'Payment terms', valid: 'Offer validity', other: 'Other terms'}, BACK = Object.fromEntries(Object.entries(SUB).map(([k, v]) => [v, {valid: 'terms', other: 'terms'}[k] || k]));
  const h = (k, t) => ({k, runs: [{t}]}), sub = t => ({k: 'p', runs: [{t, b: true}]});
  const asText = bs => bs.map(b => b.k === 'table' ? b.rows.map(r => r.map(c => P.text(c.runs)).filter(Boolean).join(' | ')).join('; ') : T(b)).filter(Boolean).join(' ');

  // "Fees are not refundable. Confidential.": each sentence of a term goes its own way; what follows a clause stays with it unless it names a price
  function oneByOne(b) {
    if (!/^(p|li)$/.test(b.k) || b.runs.length !== 1) return [b];
    const ss = T(b).split(/(?<=[.!?])\s+(?=[A-Z])/); if (ss.length < 2) return [b];
    const out = []; let last = '';
    for (const x of ss) { const price = Z.amounts(x, true).length > 0, n = VALID.test(x) || price ? '' : itemClause(x), c = n && (/^(6|7|9|11|12|13)$/.test(n) || !MONEY.test(x)) ? n : last && !price && !n ? last : ''; if (out.length && c === last) out[out.length - 1] += ' ' + x; else out.push(x); last = c; }
    return out.map(t => ({...b, runs: [{t}]}));
  }
  // Sorted sections (or the sections of a full document) into 2 a), 2 b) and 3. What the standard sections already cover is taken out and listed
  // Short notes often name the service in the opening line only, or in the fee lines. Those words are the scope; nothing is added to them
  const ABOUT = /^(i|he|she|they|you|your|his|her|their|the (client|company|family|group)|client|mr|mrs|ms|dr|wants?|needs?|looking|based|runs?|owns?|has|have|is|currently|at the moment|background)\b/i, WISH = /\b(wants?|needs?|would like|is looking|are looking|plans? to|runs an?|owns|based in|asked)\b/i;
  const FEEHEAD = /^(the |our )?(fees?|price|cost|retainer|success fee|commission)\b/i, LATER = /\b(free|replace\w*|guarantee\w*|refund\w*)\b/i;
  function settle(blocks) {
    const secs = []; for (const b of blocks) if (b.k === 'h2') secs.push({h: b, kind: Z.headKind(plainHead(T(b))) || (part(T(b)) ? 'done' : 'own'), body: []}); else { if (!secs.length) secs.push({h: null, kind: 'summary', body: []}); secs.at(-1).body.push(b); }
    const get = k => secs.find(s => s.kind === k), make = k => get(k) || (secs.push({h: h('h2', Z.HEAD[k]), kind: k, body: []}), secs.at(-1));
    if (secs.some(s => s.kind === 'done')) return blocks;
    const move = (from, to, test) => { const s = get(from); if (!s) return; const out = []; s.body = s.body.flatMap(b => { if (!/^(p|li)$/.test(b.k)) return [b]; if (b.runs.length > 1) return [b]; const ss = T(b).split(/(?<=[.!?])\s+(?=[A-Z])/), go = ss.filter(test); if (!go.length) return [b]; const stay = ss.filter(x => !test(x)); out.push({...b, runs: [{t: go.join(' ')}]}); return stay.length ? [{...b, runs: [{t: stay.join(' ')}]}] : []; }); if (out.length) make(to).body.push(...out); };
    move('summary', 'fees', x => FEEHEAD.test(x) && /\d\s*%|\d{3}/.test(x)); move('timeline', 'terms', x => LATER.test(x));
    // a list of services that follows the line about the time belongs to the scope
    { const t = get('timeline'), job = b => b.k === 'li' && !/\b(days?|weeks?|months?|years?|phase|step|stage|dates?|deadline|immediately|(before|after|by|until|from|on) )\b/i.test(T(b)); if (t && t.body.filter(job).length > 2) { const go = t.body.filter(job); t.body = t.body.filter(b => !job(b)); make('scope').body.push(...go); } }
    if (!['scope', 'deliverables', 'own'].some(k => get(k) && get(k).body.length)) {
      move('summary', 'scope', x => !ABOUT.test(x) && !WISH.test(x) || /^we (will |can |do|define|prepare|provide|offer|handle|manage|file|act)\b/i.test(x));
      const s = get('scope'), fee = get('fees');
      if (!(s && s.body.length) && fee) { const names = fee.body.filter(b => b.k === 'table').flatMap(b => b.rows.slice(1)).filter(r => r.length > 1).map(r => P.text(r[0].runs).trim()).filter(t => t && !/\b(total|vat|tax|discount|deposit|advance|retainer)\b/i.test(t) && !/^(fees?|item|amount|price|cost|monthly|yearly|annual)$/i.test(t)); if (names.length) make('scope').body.push(...names.map(t => ({k: 'li', lvl: 0, runs: [{t}]}))); }
    }
    { const a = get('summary'), b = get('needs'); if (a && b && b.body.length && a.body.length && a.body.every(x => /^based in\b/i.test(T(x)))) b.body.unshift(...a.body.splice(0)); }
    // one line that lists what is not included becomes a list
    const ex = get('exclusions'); if (ex) ex.body = ex.body.flatMap(b => { if (b.k !== 'p') return [b]; const t = T(b).replace(/^(not included|excluded|excluding|exclusions?)\s*[:–-]\s*/i, '').replace(/\.$/, ''), xs = t.split(/\s*[,;]\s+(?:and\s+)?/); return /[.!?]\s/.test(t) || xs.some(x => x.split(/\s+/).length > 6 || /^(he|she|they|we|you|it|this|that|which|who|but|so|as|because)\b/i.test(x)) && xs.length > 1 || xs.length > 1 && /\b(in|for|from|with|to)\b/i.test(xs[0]) ? [b] : xs.filter(Boolean).map(x => ({k: 'li', lvl: 0, runs: [{t: cap(x)}]})); });
    const out = secs.filter(s => s.body.length); const i = out.findIndex(s => s.kind === 'scope'), j = Math.max(out.findIndex(s => s.kind === 'summary'), out.findIndex(s => s.kind === 'needs')); if (i > j + 1) out.splice(j + 1, 0, out.splice(i, 1)[0]);
    return out.flatMap(s => s.h ? [s.h, ...s.body] : s.body);
  }
  function arrange(blocks) {
    blocks = settle(blocks);
    const A = [], B = [], C = {fees: [], optional: [], payment: [], valid: [], other: []}, cut = [], secs = []; let cur = null;
    const drop = (n, bs) => { const left = bs.filter(b => !(b.k === 'table' ? same(asText([b])) : same(T(b)) || STDHEAD.includes(norm(plainHead(T(b)))))), t = asText(left).replace(/[☐□]\s*/g, '').trim(); if (t && !/^[_\s:]*$/.test(t) && !(n === '14' && !/\d/.test(t))) cut.push({n, name: NAME(n), text: t, blocks: left}); };
    for (const b of blocks) {
      const main = /^h[23]$/.test(b.k) ? part(T(b)) : '';
      if (b.k === 'h2' || main) secs.push(cur = {main, head: T(b), body: []}); else { if (!cur) secs.push(cur = {main: '', head: '', body: []}); if (!blank(b)) cur.body.push(b); }
    }
    const money = bs => bs.some(b => b.k === 'table' || /\d{2,}/.test(T(b)));
    for (const s of secs) {
      if (!s.body.length) continue;
      const own = plainHead(s.head);
      if (s.main === 'A') { A.push({kind: 'done', head: '', body: s.body}); continue; }
      if (s.main === 'B') { B.push(...s.body); continue; }
      if (s.main === 'C') { C.fees.push(...s.body); C.done = true; continue; }
      if (norm(own) === norm(ONE.head) || norm(own) === norm(TITLE)) { const b = s.body.filter(x => !same(T(x))); if (b.length) A.push({kind: 'summary', head: SUB.summary, body: b}); continue; }
      const kind = own ? Z.headKind(own) || (/\b(fee|cost|pric|investment|quotation|charges)/i.test(own) ? 'fees' : /\bpayment/i.test(own) ? 'payment' : /\b(scope|services?)\b/i.test(own) ? 'scope' : '') : 'summary', cl = headClause(own);
      if (cl && kind !== 'exclusions') { drop(cl, s.body); continue; }
      if (kind === 'exclusions') { B.push(...s.body); continue; }
      if (kind === 'terms' || /\bterms\b|\bconditions\b/i.test(own) && kind !== 'payment') {
        // each term goes to its place: payment and validity to section 3, a clause that the standard sections cover to the list
        const units = []; for (const b of s.body.flatMap(oneByOne)) if (b.k === 'h3') units.push({head: T(b), body: []}); else if (units.length && units.at(-1).head) units.at(-1).body.push(b); else units.push({head: '', body: [b]});
        for (const u of units) {
          const bs = u.body.length ? u.body : [], t = asText(bs), label = u.head ? plainHead(u.head) : (/^([^:.]{3,40}):\s/.exec(t) || [])[1] || ''; if (!bs.length) continue;
          const c0 = label && headClause(label), v = VALID.test(label || t), m = !v && (label ? MONEY.test(label) || /\brefund/i.test(t) && !c0 : MONEY.test(t) && !/\bconfidential/i.test(t)), ci = itemClause(t), firm = /^(6|7|9|11|12|13)$/.test(ci), price = Z.amounts(t, true).length > 0, c = c0 || !v && (firm || !m && !price) && ci;
          const push = (to, head) => { if (u.head && head) to.push(h('h3', head)); to.push(...bs); };
          if (c) drop(c, bs); else if (v && !(u.body.length > 2)) push(C.valid); else if (m) push(C.payment); else push(C.other, u.head && plainHead(u.head));
        }
        continue;
      }
      if (/^(fees|optional|payment)$/.test(kind)) { C[kind].push(...s.body); continue; }
      A.push({kind: kind || 'own', head: own === Z.HEAD[kind] || !own ? SUB[kind] : cap(own), body: s.body});
    }
    // a fee section that also holds the payment terms
    if (!C.done && !C.payment.length) { const i = C.fees.findIndex(b => /^(h3|p)$/.test(b.k) && /\bpayment\b/i.test(T(b)) && T(b).length < 50); if (i > 0) C.payment = C.fees.splice(i).filter((b, j) => j || b.k !== 'h3'); }
    for (const g of A) g.body = g.body.flatMap((b, i) => { if (b.k !== 'h3' || i < g.body.length - 1 && g.body[i + 1].k !== 'h3') return [b]; const xs = T(b).split(/\s*,\s+(?:and\s+)?/); return xs.length > 2 ? xs.map(t => ({k: 'li', lvl: 0, runs: [{t: cap(t)}]})) : [h('p', T(b))]; });
    const out = [h('h2', EDIT.A)], gaps = [], lone = A.length === 1 && /^(scope|done|deliverables)$/.test(A[0].kind);
    for (const g of A) { if (!lone && g.head) out.push(h('h3', g.head)); out.push(...(lone || !g.head ? g.body : g.body.map(b => b.k === 'h3' ? sub(plainHead(T(b))) : b))); }
    if (!A.some(g => /^(scope|done|deliverables|own)$/.test(g.kind))) { gaps.push('A'); out.push(h('p', BLANK.A)); }
    out.push(h('h2', EDIT.B), ...B); if (!B.length) { gaps.push('B'); out.push(h('p', BLANK.B)); }
    out.push(h('h2', EDIT.C));
    if (C.done) out.push(...C.fees); else {
      const subs = C.fees.some(b => b.k === 'h3'), many = ['optional', 'payment', 'valid', 'other'].some(k => C[k].length);
      if (C.fees.length) out.push(...(subs || !many ? [] : [h('h3', SUB.fees)]), ...C.fees.map(b => b.k === 'h3' ? h('h3', plainHead(T(b))) : b));
      if (!money([...C.fees, ...C.optional, ...C.payment])) { gaps.push('C'); out.push(h('p', BLANK.C)); }
      if (C.optional.length) out.push(h('h3', SUB.optional), ...C.optional);
      if (C.payment.length) out.push(h('h3', SUB.payment), ...C.payment); else if (!C.fees.some(b => MONEY.test(T(b)) && /\b(pay|paid|invoice|advance|deposit)/i.test(T(b)))) { gaps.push('D'); out.push(h('p', BLANK.D)); }
      for (const k of ['valid', 'other']) if (C[k].length) out.push(h('h3', SUB[k]), ...C[k]);
    }
    return {blocks: out, cut, gaps};
  }
  // What the PDF prints: the editor's text by part. A section the person adds becomes a subheading of the part it stands in
  function parts(blocks) {
    if (!blocks.some(b => b.k === 'h2' && part(T(b)))) blocks = arrange(blocks).blocks;
    const o = {A: [], B: [], C: []}; let at = 'A';
    for (const b of blocks) { const m = b.k === 'h2' && part(T(b)); if (m) at = m; else o[at].push(b.k === 'h2' ? h('h3', plainHead(T(b))) : b); }
    for (const k of 'ABC') if (!o[k].some(b => b.k === 'table' || b.runs && T(b))) o[k] = [h('p', BLANK[k])];
    return o;
  }
  // The comparison knows the sections by their plain names
  const view = blocks => blocks.filter(b => !blank(b)).map(b => { const t = b.runs && /^h/.test(b.k) ? T(b) : ''; const k = b.k === 'h2' && part(t) ? {A: 'scope', B: 'exclusions', C: 'fees'}[part(t)] : b.k === 'h3' ? BACK[t] : ''; return k ? h('h2', Z.HEAD[k]) : b; });

  // A full document: its own details come out first
  function lift(blocks) {
    const f = {}, out = [];
    for (const b of blocks) {
      if (b.k === 'p' && T(b).split('\n').some(l => LABEL.test(l.split('|')[0]))) { const t = relabel(T(b), f).split('\n').filter(l => l.trim()); t.forEach(l => out.push(h('p', l.trim()))); continue; }
      if (b.k === 'table' && b.rows.every(r => r.length === 2) && b.rows.filter(r => LABEL.test(P.text(r[0].runs).replace(/:?\s*$/, ': x'))).length > 1) { b.rows.forEach(r => { const l = relabel(P.text(r[0].runs).replace(/:?\s*$/, ': ') + P.text(r[1].runs), f); if (l) out.push(h('p', l)); }); continue; }
      out.push(b);
    }
    return {blocks: out, fields: f};
  }
  // Text for the AI: without the standard wording
  const forAi = t => strip(t).trim();
  return {read, flat, TITLE, ONE, STD, END, MAIN, EDIT, BLANK, GAP, SUB, arrange, parts, lift, apart, holds, strip, forAi, subject, blank, part, words, NAME};
})();
