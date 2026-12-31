// Puts the page, the PDF libraries and the fonts together in public/
import {cpSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
const N = 'node_modules/', G = N + '@expo-google-fonts/';
rmSync('public', {recursive: true, force: true});
mkdirSync('public/vendor', {recursive: true});
cpSync('src', 'public', {recursive: true});
rmSync('public/tidy', {recursive: true}); // kept in parts, joined here
writeFileSync('public/tidy.js', ['1', '2', '3', '4'].map(n => readFileSync(`src/tidy/${n}.txt`, 'utf8')).join('') + '\n' + readFileSync('src/ai.js', 'utf8'));
rmSync('public/ai.js');
cpSync(N + 'pdfkit/js/pdfkit.standalone.js', 'public/vendor/pdfkit.standalone.js');
for (const f of ['pdf.min.js', 'pdf.worker.min.js']) cpSync(N + 'pdfjs-dist/legacy/build/' + f, 'public/vendor/' + f);
const F = {
  sReg: 'caladea/400Regular/Caladea_400Regular.ttf', sIt: 'caladea/400Regular_Italic/Caladea_400Regular_Italic.ttf',
  sBold: 'caladea/700Bold/Caladea_700Bold.ttf', sBoldIt: 'caladea/700Bold_Italic/Caladea_700Bold_Italic.ttf',
  mSemi: 'montserrat/600SemiBold/Montserrat_600SemiBold.ttf', mBold: 'montserrat/700Bold/Montserrat_700Bold.ttf',
  rReg: 'roboto/400Regular/Roboto_400Regular.ttf', rSemi: 'roboto/600SemiBold/Roboto_600SemiBold.ttf',
  ss: 'source-sans-3/400Regular/SourceSans3_400Regular.ttf'
};
writeFileSync('public/fonts.js', 'window.PS_FONTS=' + JSON.stringify(Object.fromEntries(Object.entries(F).map(([k, p]) => [k, readFileSync(G + p, 'base64')]))) + ';\n');
writeFileSync('public/robots.txt', 'User-agent: *\nDisallow: /\n');
