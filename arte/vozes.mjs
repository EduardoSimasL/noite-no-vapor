// Grava as vozes da TV: o narrador e os oito personagens.
//
//   GERADOR=/caminho/google-tts.js node arte/vozes.mjs [quem...]
//
// GERADOR é um módulo com `sintetizar(texto, voz, ritmo)`, que devolve o caminho
// de um WAV (Google Cloud, vozes Chirp 3 HD). Ele cuida da chave e do cache: nada
// disso entra neste repositório. O jogo só leva os áudios prontos.
//
// Cada pessoa vira um arquivo em docs/vozes/, com as falas uma atrás da outra, e
// docs/vozes/indice.js diz onde cada uma começa, em bytes, e quanto dura.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { FALAS } from './falas.mjs';

const letras = (f) => Object.values(f).join('').length;

if (process.argv.includes('--contar')) {
  let n = 0, c = 0;
  for (const [quem, [voz, , falas]] of Object.entries(FALAS)) { n += Object.keys(falas).length; c += letras(falas); console.log(quem, voz, Object.keys(falas).length, 'falas,', letras(falas), 'letras'); }
  console.log('total', n, 'falas,', c, 'letras');
  process.exit();
}

const { sintetizar } = createRequire(import.meta.url)(process.env.GERADOR);
const pasta = fileURLToPath(new URL('../docs/vozes/', import.meta.url)), arquivo = `${pasta}indice.js`;
mkdirSync(pasta, { recursive: true });
const indice = existsSync(arquivo) ? { ...(await import(arquivo)).VOZES } : {};
const pedidos = process.argv.slice(2);

const ffmpeg = (args, entrada) => new Promise((certo, erro) => {
  const f = spawn('ffmpeg', ['-v', 'error', ...args, '-'], { stdio: ['pipe', 'pipe', 'inherit'] }), saiu = [];
  f.stdout.on('data', (d) => saiu.push(d));
  f.on('error', erro).on('close', (c) => (c ? erro(new Error(`ffmpeg saiu com ${c}`)) : certo(Buffer.concat(saiu))));
  f.stdin.end(entrada);
});
/** Tira o silêncio das pontas, iguala o volume, comprime e mede. */
async function preparar(wav) {
  const pontas = 'silenceremove=start_periods=1:start_threshold=-38dB:start_silence=0.04';
  const mp3 = await ffmpeg(['-i', wav, '-af', `${pontas},areverse,${pontas},areverse,loudnorm=I=-16:TP=-1.5:LRA=7,aresample=24000`, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '48k', '-map_metadata', '-1', '-id3v2_version', '0', '-write_xing', '0', '-f', 'mp3']);
  const pcm = await ffmpeg(['-f', 'mp3', '-i', '-', '-f', 's16le', '-ar', '24000', '-ac', '1'], mp3);
  return [mp3, pcm.length / 2 / 24000];
}

for (const [quem, [voz, ritmo, falas]] of Object.entries(FALAS)) {
  if (pedidos.length && !pedidos.includes(quem)) continue;
  const partes = [], onde = {};
  let ini = 0;
  // As vozes vêm uma por vez, por causa do contador de gasto; só a compressão é em paralelo.
  const wavs = Object.entries(falas).map(([nome, texto]) => [nome, sintetizar(texto, `pt-BR-Chirp3-HD-${voz}`, ritmo)]);
  while (wavs.length) {
    const lote = wavs.splice(0, 6);
    const prontos = await Promise.all(lote.map(([, wav]) => preparar(wav)));
    prontos.forEach(([mp3, dura], i) => { onde[lote[i][0]] = [ini, mp3.length, +dura.toFixed(2)]; partes.push(mp3); ini += mp3.length; });
  }
  writeFileSync(`${pasta}${quem}.mp3`, Buffer.concat(partes));
  indice[quem] = onde;
  console.log(quem, partes.length, 'falas,', Math.round(ini / 1024), 'KB,', Math.round(Object.values(onde).reduce((s, x) => s + x[2], 0)), 's');
  const linhas = Object.entries(indice).map(([q, f]) => `  ${q}: ${JSON.stringify(f)},`).join('\n');
  // A marca vai no endereço dos áudios: sem ela, um índice novo poderia cortar um áudio antigo guardado no navegador.
  const marca = createHash('sha1').update(linhas).digest('hex').slice(0, 8);
  writeFileSync(arquivo, `// Feito por arte/vozes.mjs. Fala: [início em bytes, tamanho, segundos].\nexport const MARCA = '${marca}';\nexport const VOZES = {\n${linhas}\n};\n`);
}
