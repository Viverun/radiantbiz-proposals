// Ready-made proposals for the page. Every client, consultant, scope and price here is made up.
window.PS_SAMPLES = (() => {
  const row = (...c) => '<tr>' + c.map(t => `<td>${t}</td>`).join('') + '</tr>', bold = (...c) => row(...c.map(t => t && `<b>${t}</b>`));
  const group = (t, n) => `<tr><td colspan="${n}"><b>${t}</b></td></tr>`, table = (...r) => '<table><tbody>' + r.join('') + '</tbody></table>';
  const ul = (...l) => '<ul>' + l.map(t => `<li>${t}</li>`).join('') + '</ul>', ol = (...l) => ul(...l).replace(/^<ul>|<\/ul>$/g, m => m.replace('ul', 'ol')), p = (...l) => l.map(t => `<p>${t}</p>`).join('');
  const s = t => `<h3>${t}</h3>`, E = window.PS_TEMPLATE.EDIT, h = k => `<h2>${E[k].replace('&', '&amp;')}</h2>`;
  const NOTE = p('<i>*Note: All names, services and prices in this sample are made up and are not an offer.</i>');

  const full = d => ({
    f: {title: 'Family holding structure and first-year support', client: 'Mr. Adrian Keller', position: 'Managing Partner', company: 'Keller Rowe Family Holdings', email: 'adrian.keller@example.com', phone: '+971 50 000 0000', address: 'Villa 00, Sample Street, Dubai, UAE', consultant: 'Daniel Harper', role: 'Senior Consultant', ref: 'ENG-2026-0000', date: d.date, valid: d.valid},
    html: h('A') + s('Overview') +
p('Keller Rowe Family Holdings would like to bring the family\'s companies, property and investments under one holding company in DIFC. We will design the structure, set it up and support it during its first year. The work is divided into four phases and takes about <b>ten weeks</b>.') +
s('Your requirements') +
ul('<b>One structure:</b> All shares and property held through a single, simple ownership chart.', '<b>Better decisions:</b> An agreed way to propose, review and approve investments.', '<b>Reliable records:</b> One place for contracts, licences, minutes and accounts.') +
s('Services included') +
p('<b>Structure and planning</b>') + ul('Review of the current ownership of companies, property and investments', 'Comparison of up to three structure options, with the advantages, costs and limits of each', 'Final ownership chart and a step-by-step transfer plan') +
p('<b>Company setup in DIFC</b>') + ul('Name check and reservation for up to three company names', 'Preparation of the articles, resolutions and registers', 'Submission of the application and follow-up until a decision is made', 'Handover of the certificate, licence and signed corporate file') +
p('<b>Governance and banking</b>') + ul('Family charter that sets out purpose, roles and meeting rules', 'Decision matrix that shows who may approve what, and up to which amount', 'Source-of-funds summary and introduction to two suitable banks') +
p('<b>First-year support</b>') + ul('Company secretarial support, including registers, minutes and resolutions', 'A compliance calendar with reminders 60, 30 and 7 days before each due date', 'One quarterly report and one review meeting each quarter') +
s('Deliverables') +
table(bold('No.', 'Deliverable', 'What it contains', 'Phase'), row('1', '<b>Structure report</b>', 'Current ownership, three options and our recommendation', 'Phase 1'), row('2', '<b>Corporate documents</b>', 'Articles, resolutions, registers and application forms', 'Phase 2'), row('3', '<b>Family charter</b>', 'Purpose, roles, meetings, decisions and conflict resolution', 'Phase 2'), row('4', '<b>Company file</b>', 'Certificate, licence, signed documents and share certificates', 'Phase 3'), row('5', '<b>Handover report</b>', 'Compliance calendar, open points and contacts', 'Phase 4')) +
s('Timeline') +
table(bold('Phase', 'Key activities', 'Duration'), row('<b>Phase 1: Planning</b>', 'Interviews, document review and structure options', 'Weeks 1–2'), row('<b>Phase 2: Preparation</b>', 'Corporate documents, family charter and application forms', 'Weeks 3–4'), row('<b>Phase 3: Filing</b>', 'Submission, authority review, licence issue and banking file', 'Weeks 5–8'), row('<b>Phase 4: Handover</b>', 'Company file, calendar and handover report', 'Weeks 9–10')) +
s('What we need from you') +
ul('One person who can answer questions and approve drafts', 'Comments on drafts within three working days', 'Early notice of any change in ownership, address or signatories') +
h('B') +
ul('Tax advice and tax filings in any country', 'Valuation of companies, property or investments', 'Legal representation in court or in a dispute', 'Property transfer fees and notary costs', 'Investment advice or management of assets') +
h('C') + s('Fee schedule') +
table(bold('Cost component', 'Frequency', 'Amount (USD)', 'Notes'), group('Professional fees', 4), row('Structure review and planning', 'One-time', '$4,800', 'Options report and transfer plan'), row('Company setup and filing', 'One-time', '$3,650', 'Documents, submission and follow-up'), row('Governance framework', 'One-time', '$5,400', 'Charter and decision matrix'), row('Banking file', 'One-time', '$1,950', 'File and two bank introductions'), bold('Subtotal - Professional fees', '', '$15,800', ''),
  group('Authority and office costs', 4), row('Application and registration', 'One-time', '$1,250', 'Charged at cost'), row('Commercial licence', 'Annual (Year 1)', '$2,100', 'Charged at cost'), row('Registered office address', 'Annual (Year 1)', '$2,600', 'Twelve months'), bold('Subtotal - Authority and office costs', '', '$5,950', ''), row('<b>Total, Year 1</b>', '', '<b>$21,750</b>', '<i>Before tax</i>')) + NOTE +
s('Optional services') +
table(bold('Service', 'Unit', 'Amount (USD)'), row('Residence visa support', 'Per person', '$950'), row('Document legalization support', 'Per document', '$180'), row('Additional family workshop', 'Per session', '$1,400')) +
s('Payment terms') +
table(bold('Milestone', 'What is due', 'Amount (USD)'), row('Signed agreement', '40% of professional fees', '$6,320'), row('Before filing', 'Authority and office costs in full', '$5,950'), row('Licence issued', '40% of professional fees', '$6,320'), row('Handover', '20% of professional fees', '$3,160'), bold('Total', '', '$21,750')) +
p('Invoices are due within seven days. Authority and office costs are paid in advance, because we settle them on your behalf.') +
s('Offer validity') + p(`These fees are open for <b>two (2) weeks</b>, until <b>${d.validText}</b>.`)
  });

  const short = d => ({
    f: {title: 'Annual company administration', client: 'Ms. Elena Marchetti', position: 'Founder', company: 'Marchetti Design Studio', email: 'elena.marchetti@example.com', phone: '+971 50 000 0000', address: 'Office 000, Sample Tower, Dubai, UAE', consultant: 'Daniel Harper', role: 'Senior Consultant', ref: 'ENG-2026-0000', date: d.date, valid: d.valid},
    html: h('A') +
ul('<b>Company records:</b> Registers, resolutions and minutes kept complete and up to date.', '<b>Renewals:</b> Preparation and submission of the yearly licence renewal.', '<b>Compliance calendar:</b> All due dates for the year in one shared calendar.', '<b>Yearly review:</b> One meeting to check the records and plan the next year.') +
h('B') + ul('Tax advice and tax filings', 'Bookkeeping and audit', 'Translation or legalization of documents') +
h('C') +
table(bold('Cost component', 'Frequency', 'Amount (USD)', 'Notes'), row('Company administration', 'Annual', '$3,200', 'All services in section 2'), row('First review of records', 'One-time', '$650', 'Completed in the first month'), row('Licence renewal', 'Annual', '$1,900', 'Charged at cost'), row('<b>Total, Year 1</b>', '', '<b>$5,750</b>', '<i>Before tax</i>')) + NOTE +
s('Payment terms') + p(`Professional fees are due on signing. The licence renewal is due before it is submitted. These fees are open until <b>${d.validText}</b>.`)
  });

  // Only the parts that change from client to client: fill in the square brackets, delete what a proposal doesn't need
  const blank = d => ({
    f: {title: '', client: '', position: '', company: '', email: '', phone: '', address: '', consultant: '', role: '', ref: '', date: d.date, valid: ''},
    html: h('A') + s('Overview') + p('[What the client wants, in one or two sentences]') + s('Services included') + ul('[Service]', '[Service]', '[Service]') + s('Timeline') + table(bold('Step', 'Time'), row('[Step]', '[Weeks]'), row('[Step]', '[Weeks]')) +
h('B') + ul('[Exclusion]', '[Exclusion]') +
h('C') + s('Fee schedule') + table(bold('Cost component', 'Frequency', 'Amount (USD)', 'Notes'), group('Professional fees', 4), row('[Service]', 'One-time', '$0', '[Note]'), row('[Service]', 'Annual', '$0', '[Note]'), bold('Subtotal - Professional fees', '', '$0', ''), group('Authority costs', 4), row('[Fee]', 'One-time', '$0', '[Note]'), bold('Subtotal - Authority costs', '', '$0', ''), row('<b>Total, first year</b>', '', '<b>$0</b>', '<i>Before tax</i>')) + s('Payment terms') + p('[Payment terms]')
  });
  return {full, short, blank};
})();
