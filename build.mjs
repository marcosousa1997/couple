// Gera os ficheiros finais a partir de src/: node build.mjs
import fs from 'fs';
const rd = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const rec = rd('./src/rec.js'), wp = rd('./src/webpush.js'), ps = rd('./src/parse.js'), cn = rd('./src/continente.js'), bb = rd('./src/bebe.js') + '\n' + rd('./src/bebe2.js').replace('/*WHO*/', () => rd('./src/who.json').trim()) + '\n' + rd('./src/bebe3.js') + '\n' + rd('./src/bebe4.js') + '\n' + rd('./src/bebe5.js').replace("/*BBWID*/''", () => JSON.stringify(rd('./src/bebe-widget.js'))) + '\n' + rd('./src/bebe6.js') + '\n' + rd('./src/bebe7.js') + '\n' + rd('./src/bebe8.js') + '\n' + rd('./src/bebe9.js') + '\n' + rd('./src/bebe10.js');
const fn = rd('./src/fn.template.ts').replace('/*REC*/', () => rec).replace('/*WEBPUSH*/', () => wp).replace('/*PARSE*/', () => ps).replace('/*CNT*/', () => cn);
fs.mkdirSync(new URL('./supabase/functions/couple/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('./supabase/functions/couple/index.ts', import.meta.url), fn);
const html = rd('./src/app.html').replace('/*REC*/', () => rec + '\n' + ps).replace('/*BEBE*/', () => bb);
fs.writeFileSync(new URL('./index.html', import.meta.url), html);
console.log('ok: index.html', html.length, 'bytes; função', fn.length, 'bytes');
