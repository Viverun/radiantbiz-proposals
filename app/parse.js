// Turns pasted Word, Google Docs, web, Markdown or plain text into a flat list of blocks, and back to clean HTML.
// Block kinds: h2 (section), h3 (subheading), p, li {lvl, ord}, table {rows}, break. A run is {t, b, i, a}.
window.PS_PARSE = (() => {
  const BLOCK = /^(P|DIV|H[1-6]|LI|UL|OL|TABLE|BLOCKQUOTE|SECTION|ARTICLE|HEADER|FOOTER|MAIN|HR|PRE|DL|DT|DD|FIGURE|ADDRESS|CENTER)$/;
  const SKIP = /^(SCRIPT|STYLE|HEAD|META|LINK|TITLE|IMG|SVG|OBJECT|IFRAME|BUTTON|INPUT|TEXTAREA|SELECT|O:P|XML|DEL)$/;
  const text = runs => runs.map(r => r.t).join('');
  const esc = s => s.replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));

  function tidy(runs) {
    const out = [];
    for (const r of runs) {
      let t = r.t.replace(/[\u00a0\u2007\u202f\t\r ]+/g, ' ').replace(/[\u200b\u200c\u200d\u2060\ufeff\u00ad]/g, '').replace(/ ?\n ?/g, '\n');
      const last = out[out.length - 1];
      if (last && / $|\n$/.test(last.t)) t = t.replace(/^ /, '');
      if (!t) continue;
      if (last && !!last.b === !!r.b && !!last.i === !!r.i && last.a === r.a) last.t += t; else out.push({...r, t});
    }
    while (out.length && !(out[0].t = out[0].t.replace(/^\s+/, ''))) out.shift();
    while (out.length && !(out[out.length - 1].t = out[out.length - 1].t.replace(/\s+$/, ''))) out.pop();
    return out;
  }
  const allBold = runs => runs.length > 0 && runs.every(r => r.b || !r.t.trim());

  function styled(el, st) {
    const s = {...st}, tag = el.tagName, css = el.getAttribute('style') || '';
    if (tag === 'B' || tag === 'STRONG' || tag === 'TH') s.b = true;
    if (tag === 'I' || tag === 'EM') s.i = true;
    const w = /font-weight\s*:\s*(\w+)/i.exec(css);
    if (w) s.b = w[1] === 'bold' || w[1] === 'bolder' || +w[1] >= 600;
    const it = /font-style\s*:\s*(\w+)/i.exec(css);
    if (it) s.i = it[1] === 'italic' || it[1] === 'oblique';
    if (tag === 'A') { const h = el.getAttribute('href') || ''; if (/^(https?:|mailto:)/i.test(h)) s.a = h; }
    return s;
  }

  function parseDom(root) {
    const blocks = [];
    let cur = [], kind = {k: 'p'};
    const flush = () => {
      const runs = tidy(cur); cur = [];
      if (!runs.length) return;
      blocks.push({...kind, runs});
      if (kind.k === 'li') kind = {k: 'p', cont: kind.lvl + 1};
    };
    const inline = (node, st) => {
      if (node.nodeType === 3) { cur.push({t: node.nodeValue.replace(/[\n\r]+/g, ' '), b: st.b, i: st.i, a: st.a}); return; }
      if (node.nodeType !== 1 || SKIP.test(node.tagName.toUpperCase())) return;
      const css = node.getAttribute('style') || '';
      if (/mso-list\s*:\s*ignore/i.test(css)) { kind.mark = node.textContent.trim(); return; }
      if (/display\s*:\s*none|mso-hide\s*:\s*all/i.test(css)) return;
      if (node.tagName === 'BR') {
        if (/page-break-before\s*:\s*always/i.test(css)) { flush(); blocks.push({k: 'break'}); } else cur.push({t: '\n'});
        return;
      }
      if (BLOCK.test(node.tagName)) { block(node, st); return; }
      const s = styled(node, st);
      for (const c of node.childNodes) inline(c, s);
    };
    const block = (el, st, lists = el._lists || []) => {
      flush();
      const tag = el.tagName, css = el.getAttribute('style') || '', s = styled(el, st);
      if (tag === 'HR') { blocks.push({k: 'break', soft: !el.classList.contains('pb')}); return; }
      if (tag === 'TABLE') { blocks.push(parseTable(el)); return; }
      const saved = kind;
      if (/^H[1-6]$/.test(tag)) { kind = {k: 'h', level: +tag[1]}; s.b = false; }
      else if (tag === 'UL' || tag === 'OL') lists = [...lists, tag];
      else if (tag === 'LI') {
        const al = +(el.getAttribute('aria-level') || el.getAttribute('data-aria-level') || 0);
        kind = {k: 'li', lvl: Math.min(3, Math.max(0, (al || lists.length || 1) - 1)), ord: lists[lists.length - 1] === 'OL'};
      } else if (saved.k !== 'li' || cur.length) kind = saved.cont ? saved : {k: 'p'};
      const m = /mso-list\s*:\s*l\d+\s+level(\d)/i.exec(css);
      if (m && tag !== 'LI') kind = kind.k === 'h' ? {...kind, mso: true} : {k: 'li', lvl: +m[1] - 1, mso: true};
      else if (/^MsoHeading|^Heading/i.test(el.className || '')) kind = {k: 'h', level: +(/\d/.exec(el.className) || [2])[0]};
      for (const c of el.childNodes) {
        if (c.nodeType === 1 && BLOCK.test(c.tagName)) c._lists = lists;
        inline(c, s);
      }
      flush();
      kind = tag === 'LI' || saved.k === 'li' ? {k: 'p'} : saved;
    };
    root._lists = [];
    for (const c of root.childNodes) inline(c, {});
    flush();
    for (const b of blocks) {
      if (b.mso && b.mark !== undefined) {
        const num = /^\(?[0-9a-zA-Z]{1,4}([.)]|(\.\d+)+\.?)/.test(b.mark) && b.mark !== 'o';
        if (b.k === 'li') b.ord = num; else if (num) b.runs.unshift({t: b.mark + ' '});
      }
      delete b.mso; delete b.mark;
    }
    return blocks;
  }

  function parseTable(el) {
    const rows = [];
    for (const tr of el.querySelectorAll('tr')) {
      if (tr.closest('table') !== el) continue;
      const cells = [];
      for (const td of tr.children) {
        if (!/^T[DH]$/.test(td.tagName)) continue;
        const inner = parseDom(td);
        const runs = [];
        inner.forEach((b, i) => {
          if (i) runs.push({t: '\n'});
          if (b.k === 'li') runs.push({t: '• '});
          for (const r of b.runs || []) runs.push(b.k === 'h' ? {...r, b: true} : r);
        });
        if (td.tagName === 'TH') runs.forEach(r => r.b = true);
        cells.push({runs: tidy(runs), cs: Math.max(1, td.colSpan || 1), rs: Math.max(1, td.rowSpan || 1)});
      }
      if (cells.length) rows.push(cells);
    }
    return {k: 'table', rows};
  }

  // Bold and italic marks people paste from chat tools
  function mdRuns(s) {
    const out = [], re = /\*\*(.+?)\*\*|__(.+?)__|(?<![\w*])\*([^*\s][^*]*?)\*(?![\w*])/g;
    let at = 0, m;
    while ((m = re.exec(s))) {
      if (m.index > at) out.push({t: s.slice(at, m.index)});
      if (/^_+$/.test(m[0])) out.push({t: m[0]});
      else out.push(m[3] ? {t: m[3], i: true} : {t: m[1] || m[2], b: true});
      at = m.index + m[0].length;
    }
    if (at < s.length) out.push({t: s.slice(at)});
    return out;
  }

  const BULLET = /^\s*([•●▪◦○‣·\u2022\uf0b7\uf0a7]|[-*–](?=\s)|o(?=\s{2,}|\t|\s[A-Z]))\s*/;
  const FIELD = /^(prepared (for|by)|client( name)?|attention|attn|to|company|e-?mail|phone|mobile|tel(ephone)?|consultant|date( of issue)?|reference( no\.?| number)?|ref( no)?\.?|(offer )?validity|valid (until|till)|proposal (no|number))\s*[:：]\s*(.*)$/i;

  function parseText(src) {
    const lines = src.replace(/\r\n?/g, '\n').replace(/\f/g, '\n').split('\n');
    const blocks = [];
    let para = null, lastLen = 0;
    const end = () => { para = null; };
    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i], line = raw.trim();
      if (!line) { end(); continue; }
      if (/^page \d+( of \d+)?$/i.test(line)) { continue; }
      const cells = l => l.includes('\t') ? l.replace(/^\n|\n$/g, '').split('\t') : /^\s*\|.*\|\s*$/.test(l) ? l.trim().slice(1, -1).split('|') : null;
      if (cells(raw) && i + 1 < lines.length && cells(lines[i + 1]) && !BULLET.test(raw)) {
        const rows = [];
        while (i < lines.length && cells(lines[i])) {
          const c = cells(lines[i]);
          if (!c.every(x => /^\s*:?-{2,}:?\s*$/.test(x))) rows.push(c.map(x => ({runs: tidy(mdRuns(x.trim())), cs: 1, rs: 1})));
          i++;
        }
        i--; end(); blocks.push({k: 'table', rows}); continue;
      }
      let m;
      if (/^([-*_]\s*){3,}$/.test(line)) { end(); continue; }
      if ((m = /^(#{1,6})\s+(.*)$/.exec(line))) { end(); blocks.push({k: 'h', level: m[1].length, runs: tidy(mdRuns(m[2]).map(r => ({...r, b: false})))}); continue; }
      if (FIELD.test(line.replace(/\*\*/g, ''))) { end(); blocks.push({k: 'p', runs: tidy(mdRuns(line))}); continue; }
      const indent = raw.length - raw.trimStart().length;
      if (BULLET.test(raw)) {
        const mark = BULLET.exec(raw)[1];
        const lvl = mark === 'o' || mark === '◦' || mark === '○' ? 1 : indent >= 8 ? 2 : indent >= 2 && blocks.length && blocks[blocks.length - 1].k === 'li' && indent > (blocks[blocks.length - 1].ind || 0) ? Math.min(2, blocks[blocks.length - 1].lvl + 1) : indent && blocks.length && blocks[blocks.length - 1].ind === indent ? blocks[blocks.length - 1].lvl : 0;
        para = {k: 'li', lvl, ind: indent, runs: mdRuns(raw.replace(BULLET, '').trim())}; blocks.push(para); lastLen = line.length; continue;
      }
      const caplike = line.split(/\s+/).filter(w => /^[A-Z&(\d$/]/.test(w)).length / line.split(/\s+/).length;
      const next = (lines[i + 1] || '').trim();
      if (isHeadingLine(line) || (!para && line.length < 70 && /^[A-Z]/.test(line) && !/[.:;,]$/.test(line) && caplike >= .6 && line.includes(' ') && (!next || BULLET.test(lines[i + 1]) || /^1[.)]/.test(next)))) { end(); blocks.push({k: 'p', runs: [{t: line, b: true}]}); continue; }
      if ((m = /^(\d{1,2}|[a-z])[.)]\s+(.*)$/.exec(line))) { para = {k: 'li', lvl: indent >= 8 ? 1 : 0, ord: true, runs: mdRuns(m[2])}; blocks.push(para); lastLen = line.length; continue; }
      // PDF and e-mail text arrives with hard line breaks: join a line to the one above when that one ran to full width
      if (para && lastLen > 58) { para.runs.push({t: ' '}, ...mdRuns(line)); lastLen = line.length; continue; }
      para = {k: 'p', runs: mdRuns(line)}; blocks.push(para); lastLen = line.length;
    }
    blocks.forEach(b => { if (b.runs) b.runs = tidy(b.runs); delete b.ind; });
    return blocks.filter(b => b.k === 'table' || b.runs.length);
  }

  const caps = s => { const l = s.replace(/[^A-Za-z]/g, ''); return l.length > 3 && l === l.toUpperCase(); };
  function isHeadingLine(s) {
    if (s.length > 110) return false;
    if (/^\d{1,2}[.)]\s/.test(s)) return caps(s) || (s.length < 60 && !/[.:;,]$/.test(s) && !/[a-z]\. |:/.test(s) && /^\d+[.)]\s+[A-Z]/.test(s) && s.split(' ').filter(w => /^[A-Z&(]/.test(w)).length >= s.split(' ').length * .6);
    if (/^\d{1,2}\.\d{1,2}\.?\s+[A-Z]/.test(s)) return s.length < 90 && !/[.;]$/.test(s);
    return caps(s) && !/[.;]$/.test(s);
  }

  const KEEP = new Set('DIFC DFSA ADGM FSRA UAE KSA GCC MENA UK US USA EU KYC AML CFT CSP UBO UBOS SPV SPVS PC LLC LTD FZE FZCO FZ DMCC RAK ICC RAKEZ JAFZA IFZA VARA VAT USD AED GBP EUR INR FTA ROC PRO HR CEO CFO SFO DNFBP MOU NDA SLA ID IT AI API CV POA GDPR ESR IP BVI'.split(' '));
  function smartCase(s) {
    if (!caps(s)) return s;
    let first = true;
    return s.replace(/[A-Za-z][A-Za-z']*/g, w => {
      if (KEEP.has(w)) { first = false; return w === 'ROC' ? 'RoC' : w === 'UBOS' ? 'UBOs' : w === 'SPVS' ? 'SPVs' : w; }
      const l = w.toLowerCase(), out = first ? l[0].toUpperCase() + l.slice(1) : l;
      first = false; return out;
    });
  }

  const MONTHS = 'january february march april may june july august september october november december'.split(' ');
  function parseDate(s) {
    let m;
    const iso = (y, mo, d) => mo >= 1 && mo <= 12 && d >= 1 && d <= 31 ? `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}` : '';
    const mon = n => MONTHS.findIndex(x => x.startsWith(n.toLowerCase().slice(0, 3))) + 1;
    if ((m = /\b([A-Za-z]{3,9})\.? (\d{1,2})(?:st|nd|rd|th)?,? (\d{4})\b/.exec(s)) && mon(m[1])) return iso(m[3], mon(m[1]), +m[2]);
    if ((m = /\b(\d{1,2})(?:st|nd|rd|th)? ([A-Za-z]{3,9})\.?,? (\d{4})\b/.exec(s)) && mon(m[2])) return iso(m[3], mon(m[2]), +m[1]);
    if ((m = /\b(\d{4})-(\d{2})-(\d{2})\b/.exec(s))) return iso(m[1], +m[2], +m[3]);
    if ((m = /\b(\d{1,2})[\/.](\d{1,2})[\/.](\d{4})\b/.exec(s))) return iso(m[3], +m[2], +m[1]);
    return '';
  }
  const addDays = (iso, n) => { const [y, m, d] = iso.split('-').map(Number); const x = new Date(Date.UTC(y, m - 1, d + n)); return x.toISOString().slice(0, 10); };

  // Promotes what looks like a heading, repairs lists, sentence-cases capitals
  function enhance(blocks) {
    let out = [];
    for (const b of blocks) {
      if (b.k === 'break' && b.soft) continue;
      if (!b.runs) { out.push(b); continue; }
      const t = text(b.runs).trim();
      if (!t || /^page \d+( of \d+)?$/i.test(t)) continue;
      if (b.k === 'p') {
        if (b.runs.length && BULLET.test(t) && !/^[-–]\s*$/.test(t)) {
          const mark = BULLET.exec(t)[1]; b.runs[0].t = b.runs[0].t.replace(BULLET, '');
          out.push({k: 'li', lvl: mark === 'o' || mark === '◦' || mark === '○' ? 1 : 0, runs: tidy(b.runs)}); continue;
        }
        if (!t.includes('\n') && t.length <= 120 && !FIELD.test(t) && !/_{4,}/.test(t)) {
          if (/^\d{1,2}[.)]\s/.test(t) && (caps(t) || allBold(b.runs))) { out.push({k: 'h2', runs: b.runs}); continue; }
          if (/^\d{1,2}\.\d{1,2}\.?\s/.test(t) && (allBold(b.runs) || isHeadingLine(t))) { out.push({k: 'h3', runs: b.runs}); continue; }
          if (allBold(b.runs) && !/[.:;,]$/.test(t)) { out.push({k: caps(t) ? 'h2' : 'h3', runs: b.runs}); continue; }
          if (caps(t) && t.split(' ').length > 1) { out.push({k: 'h2', runs: b.runs}); continue; }
        }
        if (/^\d{1,2}[.)]\s/.test(t) && !allBold(b.runs)) {
          b.runs[0].t = b.runs[0].t.replace(/^\d{1,2}[.)]\s*/, ''); out.push({k: 'li', lvl: 0, ord: true, runs: tidy(b.runs)}); continue;
        }
      }
      out.push(b);
    }
    // Real heading styles: the outermost level in use becomes a section, unless it is a lone title at the top
    const hs = out.filter(b => b.k === 'h');
    if (hs.length) {
      const first = out.find(b => b.runs);
      const top = Math.min(...hs.map(h => h.level));
      if (first && first.k === 'h' && first.level === top && hs.filter(h => h.level === top).length === 1 && !/^\d/.test(text(first.runs))) first.k = 'title';
      const left = hs.filter(h => h.k === 'h'), base = left.length ? Math.min(...left.map(h => h.level)) : 2;
      for (const h of left) {
        const t = text(h.runs);
        h.k = /^\d{1,2}\.\d/.test(t) ? 'h3' : /^\d{1,2}[.)]?\s/.test(t) || h.level === base ? 'h2' : 'h3';
      }
    }
    // Only sub-headings and no section: lift them one level
    if (!out.some(b => b.k === 'h2')) out.forEach(b => { if (b.k === 'h3') b.k = 'h2'; });
    for (const b of out) {
      if (b.k === 'h2' || b.k === 'h3' || b.k === 'title') { b.runs = [{t: smartCase(text(b.runs)).replace(/:$/, '')}]; delete b.level; }
      delete b.cont;
    }
    return out;
  }

  // Lifts the title, the "Prepared for" block and the signature lines out of a full proposal
  function extract(blocks) {
    const f = {};
    let out = blocks.slice();
    let firstH2 = out.findIndex(b => b.k === 'h2' && /^\d/.test(text(b.runs)));
    if (firstH2 < 0) firstH2 = out.findIndex((b, i) => b.k === 'h2' && i > 0);
    if (firstH2 < 0) firstH2 = Math.min(out.length, 14);
    const head = out.slice(0, firstH2), body = out.slice(firstH2), keep = [];
    let who = '';
    const lines = [];
    for (const b of head) {
      if (b.k === 'table') {
        const rows = b.rows.map(r => r.map(c => text(c.runs)));
        const flat = rows.flatMap(r => r.length === 2 && !/:/.test(r[1]) ? [r[0].replace(/:?\s*$/, ': ') + r[1]] : r.flatMap(x => x.split('\n')));
        if (flat.filter(l => FIELD.test(l.trim())).length >= 2) lines.push(...flat.map(t => ({t}))); else lines.push({b});
      } else if (b.runs) {
        const parts = text(b.runs).split('\n');
        if (parts.some(p => FIELD.test(p.trim()))) parts.forEach(t => lines.push({t})); else lines.push({b});
      } else lines.push({b});
    }
    for (const l of lines) {
      const m = l.t !== undefined && FIELD.exec(l.t.trim());
      if (!m) { if (l.b) keep.push(l.b); else if (l.t.trim()) keep.push({k: 'p', runs: [{t: l.t.trim()}]}); continue; }
      const key = m[1].toLowerCase(), v = m[m.length - 1].trim();
      if (!v) { if (/for|client|attention/.test(key)) who = 'client'; if (/by|consultant/.test(key)) who = 'us'; continue; }
      if (/^prepared for|^client|^attention|^attn|^to$/.test(key)) { f.client = v; who = 'client'; }
      else if (/^prepared by|^consultant/.test(key)) { const [n, ...r] = v.split(/\s*[,|]\s*/); f.consultant = n; if (r.length) f.role = r.join(', '); who = 'us'; }
      else if (key === 'company') f.company = v;
      else if (/mail/.test(key)) f[who === 'us' ? 'usEmail' : 'email'] = v;
      else if (/phone|mobile|tel/.test(key)) f[who === 'us' ? 'usPhone' : 'phone'] = v;
      else if (/^date/.test(key)) f.date = parseDate(v);
      else if (/^ref|^proposal/.test(key)) f.ref = v;
      else if (/valid/.test(key)) f.validText = v;
    }
    if (f.validText) {
      f.valid = parseDate(f.validText);
      const m = /(\d{1,3})\s*(day|week|month)/i.exec(f.validText);
      if (!f.valid && f.date && m) f.valid = addDays(f.date, m[1] * {day: 1, week: 7, month: 30}[m[2].toLowerCase()]);
      delete f.validText;
    }
    const ti = keep.findIndex(b => b.k === 'title' || (b.runs && (/^h/.test(b.k) || allBold(b.runs) || /proposal|quotation|offer/i.test(text(b.runs))) && text(b.runs).length < 140));
    if (ti >= 0) { f.title = smartCase(text(keep[ti].runs)).replace(/\n/g, ' '); keep.splice(ti, 1); }
    out = [...keep, ...body];
    out.forEach(b => { if (b.k === 'title') b.k = 'h2'; });
    // Signature lines: the letterhead adds its own block
    const SIGN = /^((client|consultant|customer)( name)?|signature|signed( by)?|date|name|title|for and on behalf of.*|stamp)\s*[:：]?/i;
    let sign = false;
    for (let i = out.length - 1; i >= 0; i--) {
      const b = out[i], t = b.k === 'table' ? b.rows.map(r => r.map(c => text(c.runs)).join(' ')).join('\n') : b.runs ? text(b.runs) : '';
      if (b.k === 'break') { if (sign || i === out.length - 1) out.splice(i, 1); continue; }
      const ls = t.split('\n').filter(x => x.trim());
      const hit = ls.length && ls.every(x => /^[_\s.…-]*$/.test(x) || (SIGN.test(x.trim()) && (/_{3,}|\.{5,}/.test(t) || (x.length < 120 && /:/.test(x)) || x.length < 14)));
      if (!hit) break;
      sign = true; out.splice(i, 1);
    }
    return {blocks: out, fields: f, signature: sign};
  }

  const runsHtml = runs => runs.map(r => {
    let h = esc(r.t).replace(/\n/g, '<br>');
    if (r.i) h = `<i>${h}</i>`; if (r.b) h = `<b>${h}</b>`; if (r.a) h = `<a href="${esc(r.a)}">${h}</a>`;
    return h;
  }).join('');

  function toHtml(blocks) {
    let h = '', open = [];
    const close = n => { while (open.length > n) h += '</li></' + open.pop() + '>'; };
    for (const b of blocks) {
      if (b.k === 'li') {
        const tag = b.ord ? 'ol' : 'ul', lvl = Math.min(b.lvl, open.length);
        if (open.length > lvl + 1) close(lvl + 1);
        if (open.length === lvl + 1) { if (open[lvl] === tag) h += '</li><li>'; else { close(lvl); h += `<${tag}><li>`; open.push(tag); } }
        else { h += `<${tag}><li>`; open.push(tag); }
        h += runsHtml(b.runs); continue;
      }
      close(0);
      if (b.k === 'break') h += '<hr class="pb">';
      else if (b.k === 'table') h += '<table><tbody>' + b.rows.map(r => '<tr>' + r.map(c => `<td${c.cs > 1 ? ` colspan="${c.cs}"` : ''}${c.rs > 1 ? ` rowspan="${c.rs}"` : ''}>${runsHtml(c.runs) || '<br>'}</td>`).join('') + '</tr>').join('') + '</tbody></table>';
      else { const tag = b.k === 'title' ? 'h2' : b.k === 'h' ? 'h2' : b.k; h += `<${tag}>${runsHtml(b.runs)}</${tag}>`; }
    }
    close(0);
    return h;
  }

  // The editor only ever holds h2, h3, p, lists, tables and page breaks
  function fromEditor(root) {
    return parseDom(root).map(b => b.k === 'h' ? {k: b.level <= 2 ? 'h2' : 'h3', runs: b.runs} : b);
  }

  function fromClipboard(html, plain) {
    if (html && /<(p|h[1-6]|li|table|div)\b/i.test(html)) {
      const body = html.replace(/<!--(Start|End)Fragment-->/g, '');
      const doc = new DOMParser().parseFromString(body, 'text/html');
      const blocks = parseDom(doc.body);
      const structured = blocks.length > 1 || blocks.some(b => b.k !== 'p');
      if (structured && !(blocks.length === 1 && plain && plain.split('\n').length > 4)) return enhance(blocks);
    }
    return enhance(parseText(plain || ''));
  }
  return {fromClipboard, fromEditor, extract, toHtml, parseText, enhance, text, parseDate, addDays, caps, smartCase, MONTHS};
})();
