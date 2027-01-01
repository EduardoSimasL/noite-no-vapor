// Grava a voz da TV.
//
//   GERADOR=/caminho/google-tts.js node arte/vozes.mjs
//
// GERADOR é um módulo com `sintetizar(texto, voz, ritmo)`, que devolve o caminho de
// um WAV (Google Cloud, vozes Chirp 3 HD). Ao lado dele fica gemini-tts.js, com
// `sintetizar(texto, voz, estilo)`. Os dois cuidam da chave e guardam o que já foi
// gravado: nada disso entra neste repositório. O jogo só leva os áudios prontos.
//
// Saem daqui, em docs/vozes/: barco-*.mp3 e barco.js, que diz onde cada fala começa,
// em bytes, e quanto dura; estacao-*.mp3 e estacao.js, só com o que muda lá; e um
// arquivo por nome de pessoa em nomes/, com nomes.js.
import { spawn } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { BLOCOS, COM_NOME, NOMES, RITMO, VOZ, escrita, livros, tresFalas } from './falas.mjs';
import { chaveDoNome } from '../docs/nomes.js';
import { ler, recortar } from './recortar.mjs';

if (process.argv.includes('--contar')) {
  const { barco, estacao } = livros();
  console.log(`barco ${Object.keys(barco).length} falas, estação ${Object.keys(estacao).length}, nomes ${NOMES.length}`);
  for (const b of BLOCOS) console.log(`bloco ${b.nome}: ${b.linhas.map(escrita).join('\n\n').length} letras, 1 pedido ao Gemini`);
  process.exit();
}

const usar = createRequire(import.meta.url), google = usar(process.env.GERADOR), gemini = usar(join(dirname(process.env.GERADOR), 'gemini-tts.js'));
const chirp = (texto) => google.sintetizar(texto, `pt-BR-Chirp3-HD-${VOZ}`, RITMO);
const pasta = fileURLToPath(new URL('../docs/vozes/', import.meta.url));
mkdirSync(`${pasta}nomes`, { recursive: true });

const ffmpeg = (args, entrada) => new Promise((certo, erro) => {
  const f = spawn('ffmpeg', ['-v', 'error', ...args, '-'], { stdio: ['pipe', 'pipe', 'inherit'] }), saiu = [];
  f.stdout.on('data', (d) => saiu.push(d));
  f.on('error', erro).on('close', (c) => (c ? erro(new Error(`ffmpeg saiu com ${c}`)) : certo(Buffer.concat(saiu))));
  f.stdin.on('error', () => {});
  f.stdin.end(entrada);
});
/** Um trecho de um WAV, sem o silêncio das pontas, no mesmo volume dos outros: [mp3, segundos]. */
async function preparar({ wav, ini, fim }) {
  const pontas = 'silenceremove=start_periods=1:start_threshold=-38dB:start_silence=0.04', onde = ini === undefined ? [] : ['-ss', ini.toFixed(3), '-t', (fim - ini).toFixed(3)];
  const mp3 = await ffmpeg([...onde, '-i', wav, '-af', `${pontas},areverse,${pontas},areverse,loudnorm=I=-16:TP=-1.5:LRA=7,aresample=24000`, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '48k', '-map_metadata', '-1', '-id3v2_version', '0', '-write_xing', '0', '-f', 'mp3']);
  const pcm = await ffmpeg(['-f', 'mp3', '-i', '-', '-f', 's16le', '-ar', '24000', '-ac', '1'], mp3);
  return [mp3, +(pcm.length / 2 / 24000).toFixed(2)];
}
async function emLotes(lista, f, n = 6) {
  const r = [];
  for (let i = 0; i < lista.length; i += n) r.push(...await Promise.all(lista.slice(i, i + n).map(f)));
  return r;
}
const marcaDe = (b) => createHash('sha1').update(b).digest('hex').slice(0, 8);
const TOPO = '// Feito por arte/vozes.mjs. ';

// 1. Os blocos do Gemini, separados fala por fala. De uma fala dita mais de uma vez, fica a que mais parece com a referência.
const achadas = {}; // `fala|texto` → { wav, ini, fim, nota }
let suspeitas = 0;
for (const b of BLOCOS) {
  const wav = gemini.sintetizar(b.linhas.map(escrita).join('\n\n'), VOZ, b.estilo), partes = b.linhas.flatMap((l) => l.partes);
  const cortes = recortar(ler(wav), partes.map(([, t]) => ler(chirp(t))));
  cortes.forEach((c, i) => {
    const [f, t] = partes[i], chave = `${f}|${t}`;
    if (c.nota > 3.1 || c.ritmo > 1.7 || c.ritmo < 0.6) { suspeitas++; console.log('  ouvir:', b.nome, t, `nota ${c.nota.toFixed(2)} ritmo ${c.ritmo.toFixed(2)}`); }
    // Uma folga no fim, para não comer a última consoante, sem entrar na fala seguinte.
    if (!(achadas[chave]?.nota <= c.nota)) achadas[chave] = { wav, ini: Math.max(0, c.ini - 0.05), fim: Math.min(c.fim + 0.15, (cortes[i + 1]?.ini ?? Infinity) - 0.03), nota: c.nota };
  });
  console.log(`bloco ${b.nome}: ${partes.length} falas, pior nota ${Math.max(...cortes.map((c) => c.nota)).toFixed(2)}`);
}

// 2. Um arquivo por cenário.
for (const [qual, falas] of Object.entries(livros())) {
  const nomes = Object.keys(falas), prontos = await emLotes(nomes, (f) => preparar(f in COM_NOME ? { wav: chirp(falas[f]) } : achadas[`${f}|${falas[f]}`]));
  const onde = {};
  let ini = 0;
  prontos.forEach(([mp3, dura], i) => { onde[nomes[i]] = [ini, mp3.length, dura]; ini += mp3.length; });
  // O nome do arquivo muda com o conteúdo: uma página aberta há dias não corta o áudio novo com o índice velho.
  const audio = Buffer.concat(prontos.map((x) => x[0])), arquivo = `${qual}-${marcaDe(audio)}.mp3`;
  for (const x of readdirSync(pasta)) if (x.startsWith(`${qual}-`) && x !== arquivo) rmSync(pasta + x);
  writeFileSync(pasta + arquivo, audio);
  writeFileSync(`${pasta}${qual}.js`, `${TOPO}Fala: [início em bytes, tamanho, segundos].\nexport const ARQUIVO = '${arquivo}';\nexport const FALAS = ${JSON.stringify(onde)};\n`);
  console.log(arquivo, nomes.length, 'falas,', Math.round(ini / 1024), 'KB');
}

// 3. Os nomes. As falas vêm uma por vez, por causa do contador de gasto; só a compressão é em paralelo.
const wavs = NOMES.map((n) => tresFalas(n).map(([, t]) => chirp(t))), indice = {};
let total = 0;
(await emLotes(wavs, (tres) => Promise.all(tres.map((wav) => preparar({ wav }))), 3)).forEach((tres, i) => {
  const k = chaveDoNome(NOMES[i]), audio = Buffer.concat(tres.map((x) => x[0]));
  if (indice[k]) throw new Error(`${NOMES[i]} soa igual a outro nome da lista`);
  indice[k] = [marcaDe(audio).slice(0, 4), ...tres.flatMap(([mp3, dura]) => [mp3.length, dura])];
  writeFileSync(`${pasta}nomes/${k}.mp3`, audio);
  total += audio.length;
});
for (const x of readdirSync(`${pasta}nomes`)) if (!indice[x.replace('.mp3', '')]) rmSync(`${pasta}nomes/${x}`);
writeFileSync(`${pasta}nomes.js`, `${TOPO}Nome: [marca, e tamanho em bytes e segundos de "Edu.", "Vez de Edu." e "Edu acha:"].\nexport const NOMES = ${JSON.stringify(indice)};\n`);
console.log('nomes', NOMES.length, Math.round(total / 1024), 'KB;', suspeitas, 'falas para conferir de ouvido');
