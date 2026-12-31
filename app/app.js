{
  const $ = id => document.getElementById(id), P = window.PS_PARSE, Z = window.PS_TIDY, K = window.PS_TEMPLATE;
  const FIELDS = ['title', 'client', 'position', 'company', 'email', 'phone', 'address', 'consultant', 'role', 'ref', 'date', 'valid'];
  const editor = $('editor'), photos = {}, extra = {};
  let sample = '', touched = false, latest = null, timer = 0, run = 0, cleared = null, building = null, origin = null, sorting = 0;

  const css = document.createElement('style');
  css.textContent = [['PS Sans', 400, 'rReg'], ['PS Sans', 600, 'rSemi'], ['PS Logo', 700, 'mBold'], ['PS Serif', 400, 'sReg'], ['PS Serif', 700, 'sBold'], ['PS Serif', 400, 'sIt', 'italic']]
    .map(([n, w, k, s]) => `@font-face{font-family:"${n}";font-weight:${w};font-style:${s || 'normal'};src:url(data:font/ttf;base64,${window.PS_FONTS[k]})}`).join('');
  document.head.append(css);
  const B = window.PS_BRAND;
  $('logo').innerHTML = `<path fill="#1c7f79" fill-rule="evenodd" d="${B.teal}"/><path fill="#0f2a45" fill-rule="evenodd" d="${B.navy}"/><text x="1299" y="2334" textLength="5760" font-family="PS Logo" font-weight="700" font-size="288">CORPORATE SERVICES (DIFC) LIMITED</text>`;
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js'; // the worker script is already on the page, so nothing is fetched

  const store = {get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }, del(k) { try { localStorage.removeItem(k); } catch {} }};
  const fields = () => ({...extra, ...Object.fromEntries(FIELDS.map(k => [k, $('f-' + k).value.trim()]))});
  const setFields = f => { FIELDS.forEach(k => $('f-' + k).value = f[k] || ''); delete extra.usEmail; delete extra.usPhone; if (f.usEmail) extra.usEmail = f.usEmail; if (f.usPhone) extra.usPhone = f.usPhone; };
  const state = () => ({v: 1, html: editor.innerHTML, f: fields(), slots: $('o-slots').checked, sample, touched, origin});
  // Only real work is kept: an empty page or an untouched sample never replaces it
  const keep = () => { if ((!sample || touched) && (editor.textContent.trim() || $('f-client').value.trim())) store.set('ps-draft-3', state()); };
  // Saved text is our own, but it still goes through the parser so only plain structure comes back
  const safe = html => { const d = new DOMParser().parseFromString(html || '', 'text/html'); return P.toHtml(P.fromEditor(d.body)); };
  function load(s) {
    editor.innerHTML = safe(s.html); setFields(s.f || {}); $('o-slots').checked = !!s.slots;
    mark(s.sample); touched = !!s.touched; const o = s.origin; origin = o && typeof o.text === 'string' && Array.isArray(o.open) ? o : null;
  }
  const today = () => { const t = new Date(); return new Date(t - t.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  function ready(kind) { // a sample or the blank template, dated today
    const date = today(), valid = P.addDays(date, 14), x = window.PS_SAMPLES[kind]({date, valid, validText: window.PS_LAYOUT.LONG(valid), stamp: date.split('-').reverse().join('')});
    return {html: x.html, f: x.f, slots: false, sample: kind};
  }
  function mark(kind) { sample = kind || ''; $('sampleNote').hidden = !/full|short/.test(sample); document.querySelectorAll('[data-load]').forEach(b => b.setAttribute('aria-pressed', b.dataset.load === sample)); }
  // A reference number in the standard form, for text that gives none. It has no counter behind it, so its last part is random and not a sequence
  const makeRef = () => `ENG-${today().slice(0, 4)}-` + [...crypto.getRandomValues(new Uint8Array(4))].map(n => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n & 31]).join('');
  const needRef = () => { if (!$('f-ref').value.trim()) $('f-ref').value = makeRef(); };
  const empty = () => { const c = fields(), iso = today(); return {html: '', f: {consultant: sample ? '' : c.consultant, role: sample ? '' : c.role, date: iso, valid: ''}, slots: false}; };

  const say = (text, undo, name = 'Undo') => { const n = $('notice'); n.replaceChildren(text + ' '); n.hidden = !text; if (undo) { const b = document.createElement('button'); b.type = 'button'; b.className = 'link'; b.textContent = name; b.onclick = undo; n.append(b); } };

  // ---- checks shown above the pages ----
  function checks(f, blocks, missing) {
    const out = [], all = blocks.map(b => b.runs ? P.text(b.runs) : b.k === 'table' ? b.rows.map(r => r.map(c => P.text(c.runs)).join(' ')).join('\n') : '').join('\n') + '\n' + (f.title || '');
    if (!blocks.length) return ['Paste the proposal text to fill sections 2 and 3. Everything else is already in place.'];
    const no = [['client', 'client name'], ['email', 'client email'], ['phone', 'client phone'], ['address', 'client address'], ['ref', 'reference number'], ['date', 'date']].filter(([k]) => !f[k]).map(x => x[1]);
    if (no.length) out.push(`Not filled in yet: ${no.join(', ')}. You are asked for ${no.length === 1 ? 'it' : 'them'} before the download.`);
    if (f.date && f.valid && f.valid < f.date) out.push('The valid-until date is before the proposal date.');
    const re = /(?:until|valid (?:till|to|through))\s+(\w+\.? \d{1,2},? \d{4}|\d{1,2}(?:st|nd|rd|th)? \w+,? \d{4}|\d{1,2}[\/.]\d{1,2}[\/.]\d{4})/gi; let m; const seen = new Set();
    while ((m = re.exec(all))) { const d = P.parseDate(m[1]); if (d && f.valid && d !== f.valid && !seen.has(d)) { seen.add(d); out.push(`The text says "until ${m[1]}", but Valid until is ${window.PS_LAYOUT.LONG(f.valid)}.`); } }
    const gaps = all.match(/\[[^\]\n]{2,80}\]|\bX{3,}\b|\bTBD\b|lorem ipsum/gi) || [];
    if (gaps.length) out.push(`The text still has ${gaps.length === 1 ? 'a blank' : gaps.length + ' blanks'} to fill${gaps.length === 1 ? ':' : ', starting with'} "${gaps[0]}".`);
    out.push(...Z.sums(blocks));
    if (missing.length) out.push(`These characters can't be printed yet and show as "?": ${missing.slice(0, 12).join(' ')}`);
    return out;
  }

  // ---- rough text: sorting it, and comparing the result with what was given ----
  const li = (text, name, act) => { const e = document.createElement('li'), t = document.createElement('span'); t.textContent = text; e.append(t); if (name) { const b = document.createElement('button'); b.type = 'button'; b.className = 'link'; b.textContent = name; b.onclick = act; e.append(b); } return e; };
  const gapText = ks => ks.map(k => K.GAP[k]).join(ks.length > 2 ? ', ' : ' or ').replace(/, ([^,]*)$/, ' or $1');
  function differences(f, blocks) { // an item leaves the list once it is put right in the text, or marked as checked
    const box = $('diff'); box.hidden = !origin || !blocks.length; if (box.hidden) return 0;
    const now = Z.compare(origin.text, blocks, origin.text.includes(f.ref) ? f : {...f, ref: ''}, {ai: origin.ai, whole: origin.whole, today: origin.day, left: [...(origin.left || []), ...(origin.said || []), ...(origin.cut || []).map(c => c.text)]});
    if (!origin.open.length && !origin.seen) { origin.open = now.map(x => x.id); origin.seen = true; }
    const open = now.filter(x => origin.open.includes(x.id)), notes = origin.notes || [], left = origin.hold || [], said = origin.said || [], unsaid = origin.unsaid || [], own = (origin.cut || []).filter(c => !c.ok), gaps = (origin.gaps || []).filter(k => blocks.some(b => b.runs && P.text(b.runs).trim() === K.BLANK[k]));
    const n = open.length + notes.length + left.length + own.length + unsaid.length, differs = now.filter(x => x.id !== 'voice').length, redo = () => { keep(); differences(f, blocks); };
    box.classList.toggle('ok', !n);
    $('diffHead').textContent = n ? `Check ${n === 1 ? 'this point' : `these ${n} points`} against the text you gave` : differs ? `Nothing left to check. The proposal still differs from the text you gave in ${differs === 1 ? 'one point' : `${differs} points`}, which you changed or checked yourself` : `Checked: every figure, date, name and contact detail in your text is in the proposal${(origin.left || []).length ? ', apart from what was left out' : ''}`;
    $('diffList').replaceChildren(
      ...open.map(x => li(x.text, 'Checked', () => { origin.open = origin.open.filter(i => i !== x.id); redo(); })),
      ...left.map((t, i) => li(`Left out, because it reads like a note to a colleague: "${t}"`, 'Checked', () => { origin.hold.splice(i, 1); redo(); })),
      ...unsaid.map((t, i) => li(`Your text doesn't say how often "${t}" is paid. It is counted as one-time. Change the table if that is wrong.`, 'Checked', () => { origin.unsaid.splice(i, 1); redo(); })),
      ...notes.map((t, i) => li('Note from the AI: ' + t, 'Checked', () => { origin.notes.splice(i, 1); redo(); })),
      ...own.map(c => { const e = li(`Your text has its own wording for ${c.name}: "${c.text.length > 150 ? c.text.slice(0, 149).trimEnd() + '…' : c.text}" The standard wording is printed instead.`, 'Checked', () => { c.ok = true; redo(); }), b = document.createElement('button'); b.type = 'button'; b.className = 'link'; b.textContent = 'Print it too'; b.onclick = () => { c.ok = true; editor.insertAdjacentHTML('beforeend', (editor.textContent.includes(K.SUB.other) ? '' : `<h3>${K.SUB.other}</h3>`) + P.toHtml([{k: 'p', runs: [{t: c.text}]}])); later(0); }; e.append(b); return e; }),
      ...(gaps.length ? [li(`Your text has no ${gapText(gaps)}. You are asked for ${gaps.join() === 'A' ? 'it' : 'them'} before the download, or add ${gaps.join() === 'A' ? 'it' : 'them'} in the text below.`)] : []),
      ...(said.length ? [li(`Greetings and requests were left out: ${said.map(t => `"${t}"`).join(', ')}.`)] : []));
    $('origin').textContent = origin.text;
    return n;
  }
  function place(r, text, opt) { // r: {blocks, fields, notes}
    if (sample) { setFields({date: today()}); mark(''); }
    const now = fields(), keep = {consultant: now.consultant, role: now.role, date: now.date || today()};
    setFields({...keep, ...(opt.again ? now : {}), ...r.fields});
    needRef(); asked = null; $('ask').hidden = true; const x = K.arrange(r.blocks); r.count = x; editor.innerHTML = P.toHtml(x.blocks); editor.scrollTop = 0;
    origin = {text, day: today(), ai: !!opt.ai, whole: opt.whole !== false, open: [], left: r.left || [], hold: [...(r.left || [])], said: r.said || [], notes: opt.ai ? r.notes : [], gaps: x.gaps, unsaid: x.unsaid, cut: x.cut.map(c => ({name: c.name, text: c.text}))};
  }
  const PLACED = 'into the scope, exclusions and fees of the standard agreement';
  const back = before => () => { load(before); say(''); later(0); };
  // What to sort: the text as it was given while the editor still shows its result, otherwise what the editor holds now
  const given = () => origin && origin.html === editor.innerHTML ? origin.text : Z.toText(P.fromEditor(editor), sample ? {} : fields());
  function sortNow(text, again) {
    const before = state(), r = Z.sort(text, today()); if (!r.blocks.length) { say('Paste or type the content first.'); return; }
    place(r, text, {again}); origin.html = editor.innerHTML;
    say(`Sorted ${PLACED}. ${r.notes.concat('Check the details below.').join(' ')}`, back(before)); later(0);
  }
  $('sort').onclick = () => { if (!editor.textContent.trim()) { say('Paste or type the content first.'); editor.focus(); return; } if (sample) { say('Clear the sample and add your own text first.'); return; } sortNow(given(), true); };

  // The AI step exists only on the site that has it set up.
  const API = 'api/structure', wanted = new URLSearchParams(location.search).get('ai'); let google = false; // ?ai=gemini tries Gemini for this visit, ?ai=gpt-5.4 the bigger model
  if (/^https?:$/.test(location.protocol) && !(window.claude && window.claude.use) && window.fetch) fetch(API, {cache: 'no-store'}).then(r => r.ok ? r.json() : {}).then(x => {
    google = !!x && (wanted === 'gemini' && x.gemini === true || x.provider === 'gemini'); if (!x || x.ready !== true && !google) return;
    $('sortAi').hidden = false; const to = google ? 'Google Gemini' : 'OpenAI', gone = google ? 'names, companies, web and email addresses and phone numbers' : 'email addresses and phone numbers';
    $('sortHint').textContent = `Pasted notes are sorted at once on this device. Sort with AI also tidies the wording. It sends the text to ${to}, with ${gone} taken out first.`;
    $('private').textContent = `The proposal text and photos stay in this browser, unless you press Sort with AI. Then the text goes to ${to} through this site, with ${gone} taken out. Photos are never sent.${google ? ' Google may use and read what it gets on this free plan, so check that nothing else in the text is confidential.' : ''}`;
  }).catch(() => {});
  $('sortAi').onclick = async () => {
    const text = given(), b = $('sortAi'), before = state(), me = ++sorting, html = editor.innerHTML;
    if (sample || !text.trim()) { say('Clear the sample and add your own text first.'); return; }
    let known = null; if (google) { const own = Z.sort(text, today()).fields, f = fields(); if (!own.client && !own.company && !f.client && !f.company) { say('Fill in the client name or company under Details first, so it can be hidden from Google.'); return; } known = Z.names(text, own, f); }
    b.disabled = true; b.textContent = 'Sorting'; say('Sorting with AI. A long text can take a few minutes. Your text stays as it is until the result is here.');
    try {
      const h = Z.hide(K.forAi(text), known), r = await fetch(API, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({text: h.text, ...(google ? {provider: 'gemini'} : wanted === 'gpt-5.4' ? {provider: wanted} : {})}), signal: AbortSignal.timeout(295000)}), x = await r.json().catch(() => ({}));
      if (me !== sorting) return;
      if ((x.error === 'limit' || x.error === 'ai' && !google) && editor.innerHTML === html) { const s = Z.sort(text, today()); place(s, text, {again: true}); origin.html = editor.innerHTML; say(`${x.message} The text was sorted without AI instead, so check the details below.`, back(before)); later(0); return; }
      if (!r.ok || !x.result) { say(`${x.message || 'The AI could not be reached.'} Your text is unchanged.`); return; }
      const out = Z.fromAi(Z.show(x.result, h.map), today(), text); if (!out.blocks.length) { say('The AI found nothing to sort. Your text is unchanged.'); return; }
      if (editor.innerHTML !== html) { say('You changed the text while the AI was working, so its result was not used. Press Sort with AI again.'); return; }
      // contact details come from the text itself when the AI leaves them out
      const own = Z.sort(text, today()).fields; for (const k of ['email', 'phone', 'address', 'position']) if (!out.fields[k] && own[k]) out.fields[k] = own[k];
      place(out, text, {ai: true, again: true}); origin.html = editor.innerHTML; say(`The AI sorted your text ${PLACED}.`, back(before)); later(0);
    } catch (e) { if (me === sorting) say(`${e && e.name === 'TimeoutError' ? 'The AI took too long.' : e instanceof TypeError ? 'The AI could not be reached.' : 'The AI\'s answer could not be used.'} Your text is unchanged.`); }
    finally { b.disabled = false; b.textContent = 'Sort with AI'; }
  };

  // ---- build and preview ----
  function later(ms = 500) { clearTimeout(timer); $('state').textContent = 'Updating'; timer = setTimeout(refresh, ms); }
  async function make(final) {
    const f = fields(), blocks = P.fromEditor(editor);
    return {f, blocks, pdf: await window.PS_LAYOUT.build({fields: f, blocks, photos, slots: $('o-slots').checked, final})};
  }
  function refresh() { clearTimeout(timer); timer = 0; return building = draw(); }
  async function draw() {
    const me = ++run; keep();
    try {
      const r = await make(); if (me !== run) return latest;
      latest = r; r.open = differences(r.f, r.blocks);
      $('point').textContent = `Add point ${K.FIRST + K.points(r.blocks).points.length}`;
      $('count').textContent = r.pdf.pages === 1 ? '1 page' : `${r.pdf.pages} pages`; $('tabcount').textContent = `(${r.pdf.pages})`;
      $('checks').replaceChildren(...checks(r.f, r.blocks, r.pdf.missing).map(t => { const li = document.createElement('li'); li.textContent = t; return li; }));
      const doc = await pdfjsLib.getDocument({data: new Uint8Array(await r.pdf.blob.arrayBuffer()), isEvalSupported: false}).promise;
      const box = $('sheets'), scale = Math.min(2, window.devicePixelRatio || 1) * Math.max(320, Math.min(640, box.clientWidth || 360)) / 595.28;
      for (let i = 1; i <= doc.numPages; i++) {
        const pg = await doc.getPage(i), vp = pg.getViewport({scale}), c = document.createElement('canvas');
        c.width = vp.width; c.height = vp.height; c.setAttribute('role', 'img'); c.setAttribute('aria-label', `Page ${i} of ${doc.numPages}`);
        await pg.render({canvasContext: c.getContext('2d'), viewport: vp}).promise;
        if (me !== run) { doc.destroy(); return latest; }
        if (box.children[i - 1]) box.children[i - 1].replaceWith(c); else box.append(c);
      }
      while (box.children.length > doc.numPages) box.lastChild.remove();
      doc.destroy(); $('state').textContent = ''; document.body.dataset.ready = me;
    } catch (e) { console.error(e); if (me === run) $('state').textContent = 'The pages could not be made. Undo the last change and try again.'; }
    return latest;
  }

  // ---- what is still missing, asked for before the PDF is made ----
  const ASK = [['client', 'Client name'], ['email', 'Client email'], ['phone', 'Client phone'], ['address', 'Client address'], ['ref', 'Reference number'], ['date', 'Proposal date']], PARTS = [['A', 'Scope of services, one on each line'], ['B', 'What is not included, one on each line'], ['C', 'Fees, one on each line, such as "Setup 4,500 USD one-time"'], ['D', 'Payment terms']];
  const openParts = blocks => PARTS.filter(([k]) => blocks.some(b => K.blank(b) && P.text(b.runs).trim() === K.BLANK[k]));
  let asked = null;
  function ask(f, blocks) { // true while there is something to ask for
    const list = [...ASK.filter(([k]) => !f[k]), ...openParts(blocks)], key = list.map(x => x[0]).join(); if (sample === 'blank' && !touched || !list.length || asked === key) return false;
    $('askList').replaceChildren(...list.map(([k, name]) => { const l = document.createElement('label'), part = k.length === 1, e = document.createElement(part ? 'textarea' : 'input'); e.id = 'ask-' + k; e.autocomplete = 'off'; if (k === 'date') e.type = 'date'; if (part) l.className = 'wide'; l.append(name, e); return l; }));
    $('askNote').textContent = ''; $('ask').hidden = false; show('write'); say(''); $('ask').scrollIntoView && $('ask').scrollIntoView({block: 'nearest'}); $('ask-' + list[0][0]).focus(); return true;
  }
  async function answer() {
    const read = k => { const e = $('ask-' + k); return e ? e.value.trim() : ''; };
    if (!read('client') && !$('f-client').value.trim() && !$('f-company').value.trim()) { $('askNote').textContent = 'Add the client name first. A proposal needs to say who it is for.'; $('ask-client').focus(); return; }
    let any = false; for (const [k] of ASK) if (read(k)) { $('f-' + k).value = read(k); any = true; }
    const lines = t => t.split('\n').map(x => x.replace(/^\s*[-•*]\s*/, '').trim()).filter(Boolean), li = t => lines(t).map(x => ({k: 'li', lvl: 0, runs: [{t: x}]})), p = t => lines(t).map(x => ({k: 'p', runs: [{t: x}]}));
    const fees = t => { const bs = K.arrange(Z.sort('Fees\n' + t, today()).blocks).blocks.filter(b => b.k !== 'h2' && !K.blank(b)); return bs.length ? bs : p(t); };
    const put = {A: li, B: li, C: fees, D: p}, given = PARTS.filter(([k]) => read(k));
    if (given.length) { editor.innerHTML = P.toHtml(P.fromEditor(editor).flatMap(b => { const x = K.blank(b) && given.find(([k]) => P.text(b.runs).trim() === K.BLANK[k]); return x ? put[x[0]](read(x[0])) : [b]; })); any = true; if (origin) origin.text += '\n' + given.map(([k]) => read(k)).join('\n'); }
    if (any) touched = true; $('ask').hidden = true; await refresh();
    const f = fields(), left = [...ASK.filter(([k]) => !f[k]), ...openParts(P.fromEditor(editor))]; asked = left.map(x => x[0]).join(); // what stays open was seen and left open
    await $('save').onclick();
  }
  $('ask').onsubmit = e => { e.preventDefault(); return answer(); }; $('askGo').onclick = e => { if (e) e.preventDefault(); return answer(); }; $('askSkip').onclick = () => answer();

  // ---- saving ----
  let saver; // undefined while unknown, null when this viewer can't save
  const hosted = () => !!(window.claude && window.claude.use);
  if (hosted()) Promise.resolve(window.claude.use('downloads')).then(d => saver = d || null, () => saver = null);
  $('save').onclick = async () => {
    const b = $('save'); b.disabled = true;
    try {
      if (timer || !latest) await refresh(); else await building;
      let r = latest;
      if (origin && !origin.passed && differences(r.f, r.blocks)) {
        show('write'); say('Look at the points below before you send this proposal.'); const go = document.createElement('button'); go.type = 'button'; go.className = 'link'; go.textContent = 'Download anyway'; go.onclick = () => { origin.passed = true; $('save').onclick(); }; $('notice').append(go);
        $('diff').focus(); return;
      }
      if (!r.blocks.length) { show('write'); say('Paste or type the content first.'); editor.focus(); return; }
      if (ask(r.f, r.blocks)) return;
      if (!(sample === 'blank' && !touched)) r = await make(true); // the preview marks what is missing, the PDF never shows a bracket
      const name = ['Proposal', r.f.client || r.f.company, r.f.ref].filter(Boolean).join(' - ').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 150) + '.pdf';
      if (hosted()) {
        if (saver === undefined) saver = await Promise.race([window.claude.use('downloads'), new Promise(ok => setTimeout(ok, 8000, null))]);
        if (!saver) { say('This view can\'t save files. Open the page in Claude with the account that owns it, or use the offline file.'); return; }
        await saver.save({filename: name, data: r.pdf.blob}); say(`Saved as ${name}`);
      } else {
        const a = document.createElement('a'); a.href = URL.createObjectURL(r.pdf.blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
        say(`Saved as ${name}`);
      }
    } catch (e) { say(e && e.code === 'declined' ? 'The PDF was not saved.' : 'The PDF could not be saved. Try again, or open this page in a browser on a computer.'); }
    finally { b.disabled = false; }
  };

  // ---- editing ----
  const inEditor = () => { const s = getSelection(); return s.rangeCount && editor.contains(s.anchorNode) ? s : null; };
  const cell = () => { const s = inEditor(); const n = s && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement); return n && n.closest('#editor td, #editor th'); };
  function wholeSelected() { const s = inEditor(); return !!s && !s.isCollapsed && s.toString().replace(/\s/g, '').length >= editor.innerText.replace(/\s/g, '').length * .97; }
  editor.addEventListener('paste', e => {
    e.preventDefault();
    const d = e.clipboardData, typed = d.getData('text/plain'), agreed = K.holds(typed) > 3; let blocks = P.fromClipboard(d.getData('text/html'), typed);
    if (!blocks.length) return;
    const whole = !editor.textContent.trim() || wholeSelected();
    const plain = d.getData('text/plain'), src = d.getData('text/html') ? Z.toText(blocks, {}) : plain;
    if (whole && agreed) { // the standard template itself, filled in
      const before = state(), full = K.flat(blocks, true), text = d.getData('text/html') && blocks.length > 5 ? K.agreement(full) ? full : K.flat(blocks) : typed, r = K.read(text, today()); if (sample) mark('');
      setFields({date: today(), ...r.fields}); needRef(); editor.innerHTML = P.toHtml(r.blocks); editor.scrollTop = 0; origin = {text, whole: false, open: [], notes: [], gaps: r.gaps, unsaid: r.unsaid, cut: r.cut.map(c => ({name: c.name, text: c.text}))}; origin.html = editor.innerHTML;
      say('This is the standard template. Its fixed sections are already in place, so only the client details, the scope, the exclusions and the fees were taken from it.', back(before)); later(0); return;
    }
    const more = K.take(typed).points, held = K.points(blocks); // extra points in the pasted text; Word can hold their numbers apart from the text
    if (whole && more.length > held.points.length) { sortNow(typed); return; }
    if (!whole && !cell() && more.length) { // pasted into a proposal: the points go to the end, the rest to the cursor
      const at = K.FIRST + K.points(P.fromEditor(editor)).points.length, same = held.points.length === more.length, rest = same ? held.rest : P.fromClipboard('', K.take(typed).rest);
      if (rest.some(b => b.k === 'table' || b.runs && P.text(b.runs).trim())) document.execCommand('insertHTML', false, P.toHtml(rest));
      editor.insertAdjacentHTML('beforeend', P.toHtml(K.write(same ? held.points : more, at - K.FIRST))); touched = true; say(more.length === 1 ? `Added as point ${at}, after the standard points.` : `Added as points ${at} to ${at + more.length - 1}, after the standard points.`); later(50); return;
    }
    if (whole && Z.isRough(blocks, !d.getData('text/html')) && src.trim().length > 60) { sortNow(src); return; }
    if (whole) {
      const up = K.lift(blocks), x = P.extract(up.blocks), a = K.arrange(Z.polish(x.blocks)); Object.assign(x.fields, up.fields); if (!K.subject(x.fields)) delete x.fields.title; const n = Object.keys(x.fields).length; blocks = a.blocks;
      if (sample) { setFields({}); mark(''); }
      if (n) { const now = fields(), keep = x.fields.client ? {consultant: now.consultant, role: now.role} : now; setFields({...keep, ...x.fields}); say(`Filled in ${n} ${n === 1 ? 'detail' : 'details'} from the text. Check them below.`); }
      else say('Pasted. Fill in the client details below.');
      needRef(); editor.innerHTML = P.toHtml(blocks); editor.scrollTop = 0;
      origin = {text: plain.trim() ? plain : src, whole: false, open: [], notes: [], gaps: a.gaps, unsaid: a.unsaid, cut: a.cut.map(c => ({name: c.name, text: c.text}))}; origin.html = editor.innerHTML;
    } else if (blocks.length === 1 && blocks[0].k === 'p') document.execCommand('insertHTML', false, P.toHtml(blocks).replace(/^<p>|<\/p>$/g, ''));
    else if (cell()) document.execCommand('insertText', false, d.getData('text/plain').trim());
    else document.execCommand('insertHTML', false, P.toHtml(blocks));
    later(50);
  });
  editor.addEventListener('drop', e => e.preventDefault());
  const cmd = {
    h2: () => document.execCommand('formatBlock', false, 'h2'), h3: () => document.execCommand('formatBlock', false, 'h3'), p: () => document.execCommand('formatBlock', false, 'p'),
    bold: () => document.execCommand('bold'), italic: () => document.execCommand('italic'), ul: () => document.execCommand('insertUnorderedList'), ol: () => document.execCommand('insertOrderedList'), undo: () => document.execCommand('undo'),
    break: () => document.execCommand('insertHTML', false, '<hr class="pb"><p><br></p>'),
    table: () => document.execCommand('insertHTML', false, '<table><tbody><tr><td><b>Item</b></td><td><b>Amount (USD)</b></td><td><b>Notes</b></td></tr>' + '<tr><td><br></td><td><br></td><td><br></td></tr>'.repeat(2) + '</tbody></table><p><br></p>'),
    rowadd: () => { const c = cell(); if (!c) return; const tr = c.parentElement, n = tr.cloneNode(true); n.querySelectorAll('td,th').forEach(x => { x.innerHTML = '<br>'; x.removeAttribute('rowspan'); }); tr.after(n); },
    rowdel: () => { const c = cell(); if (!c) return; const t = c.closest('table'); c.parentElement.remove(); if (!t.rows.length) t.remove(); }
  };
  document.querySelectorAll('[data-do]').forEach(b => { b.onmousedown = e => e.preventDefault(); b.onclick = () => { if (!inEditor()) editor.focus(); cmd[b.dataset.do](); later(); }; });
  document.addEventListener('selectionchange', () => { $('rowTools').hidden = !cell(); });
  document.execCommand('defaultParagraphSeparator', false, 'p');
  editor.addEventListener('input', () => { touched = true; later(); });
  [...FIELDS.map(k => 'f-' + k), 'o-slots'].forEach(id => $(id).addEventListener('input', () => { touched = true; later(); }));

  document.querySelectorAll('[data-load]').forEach(b => b.onclick = () => {
    const before = state(), name = b.firstChild.textContent; load(ready(b.dataset.load));
    say(`${name} loaded. ${b.dataset.load === 'blank' ? 'Fill in the brackets, or paste over it.' : 'Press Download PDF to save it.'}`, () => { load(before); say(''); later(0); });
    editor.scrollTop = 0; later(0);
  });
  function fresh() {
    cleared = state(); $('ask').hidden = true; asked = null; store.del('ps-draft-3'); const shots = {...photos}; load(empty()); Object.keys(photos).forEach(k => setPhoto(k, null)); show('write');
    say('Ready for a new proposal.', () => { load(cleared); Object.entries(shots).forEach(([k, v]) => setPhoto(k, v)); say(''); later(0); });
    editor.focus(); later(0);
  }
  $('new').onclick = $('new2').onclick = fresh;

  // ---- extra points after the 13 standard ones ----
  $('point').onclick = () => {
    if (!editor.textContent.trim()) { say('Paste the proposal text first. Then add the extra point.'); editor.focus(); return; }
    const n = K.FIRST + K.points(P.fromEditor(editor)).points.length; editor.insertAdjacentHTML('beforeend', P.toHtml(K.write([{head: '[Heading of the point]', blocks: [{k: 'p', runs: [{t: '[Text of the point]'}]}]}], n - K.FIRST)));
    const h = [...editor.querySelectorAll('h2')].at(-1), s = getSelection(), r = document.createRange(), t = h.firstChild; editor.focus(); r.setStart(t, `${n}. `.length); r.setEnd(t, t.length); s.removeAllRanges(); s.addRange(r); h.scrollIntoView && h.scrollIntoView({block: 'center'});
    touched = true; say(`Point ${n} is added at the end of the text. Type its heading, then its text under it.`); later();
  };

  // ---- photos ----
  function setPhoto(slot, url) {
    if (url) photos[slot] = url; else delete photos[slot];
    const el = document.querySelector(`[data-slot=${slot}]`), pick = el.querySelector('.pick');
    pick.style.backgroundImage = url ? `url(${url})` : ''; pick.classList.toggle('has', !!url); el.querySelector('.link').hidden = !url;
  }
  document.querySelectorAll('.shot').forEach(el => {
    const slot = el.dataset.slot, input = el.querySelector('input');
    input.onchange = async () => {
      const file = input.files[0]; input.value = ''; if (!file) return;
      try {
        const img = new Image(); img.src = URL.createObjectURL(file); await img.decode();
        const k = Math.min(1, 2000 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(img.src);
        setPhoto(slot, c.toDataURL('image/jpeg', .86)); later(0);
      } catch { say('That photo could not be opened. Use a JPG or PNG file.'); }
    };
    el.querySelector('.link').onclick = () => { setPhoto(slot, null); later(0); };
  });

  $('fixed').replaceChildren(...[{n: K.ONE.n, head: K.ONE.head, body: [K.ONE.intro]}, ...K.STD, {n: '', head: K.END.head, body: [K.END.text]}].flatMap(s => { const h = document.createElement('h3'), p = document.createElement('p'); h.textContent = (s.n ? s.n + '. ' : '') + s.head; p.textContent = K.words(s); return [h, p]; }));
  const show = v => { document.querySelector('main').dataset.view = v; document.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === v)); };
  document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => { show(b.dataset.view); if (b.dataset.view === 'pages') later(0); });

  const start = d => { // the page opens empty; earlier work from this browser is offered, never filled in by itself
    const s = store.get('ps-draft-3'); load(d && d.v ? d : empty()); refresh();
    if (!(d && d.v) && s && s.v && (!s.sample || s.touched) && (s.html || s.f && s.f.client)) say('Your last proposal is still saved in this browser.', () => { load(s); say(''); later(0); }, 'Open it');
  };
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(state);
  if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
}
