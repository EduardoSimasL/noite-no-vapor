// Grava a voz da TV.
//
//   GERADOR=/caminho/google-tts.js node arte/vozes.mjs
//
// GERADOR é um módulo com `sintetizar(texto, voz, ritmo)`, que devolve o caminho
// de um WAV (Google Cloud, vozes Chirp 3 HD). Ele cuida da chave e do cache: nada
// disso entra neste repositório. O jogo só leva os áudios prontos.
//
// As falas vão uma atrás da outra em docs/vozes/narrador.mp3, e docs/vozes/indice.js
// diz onde cada uma começa, em bytes, e quanto dura. As que só existem na estação
// ficam em estacao.mp3 e estacao.js: a TV só baixa quando alguém joga lá.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { FALAS, FALAS_ESTACAO, RITMO, VOZ } from './falas.mjs';

if (process.argv.includes('--contar')) {
  for (const [onde, f] of [['barco', FALAS], ['estação', FALAS_ESTACAO]]) console.log(VOZ, onde, Object.keys(f).length, 'falas,', Object.values(f).join('').length, 'letras');
  process.exit();
}

const { sintetizar } = createRequire(import.meta.url)(process.env.GERADOR);
const pasta = fileURLToPath(new URL('../docs/vozes/', import.meta.url));
mkdirSync(pasta, { recursive: true });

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

async function gravar(falas, arquivo, escrever) {
  const partes = [], onde = {};
  let ini = 0;
  // As falas vêm uma por vez, por causa do contador de gasto; só a compressão é em paralelo.
  const wavs = Object.entries(falas).map(([nome, texto]) => [nome, sintetizar(texto, `pt-BR-Chirp3-HD-${VOZ}`, RITMO)]);
  while (wavs.length) {
    const lote = wavs.splice(0, 6);
    const prontos = await Promise.all(lote.map(([, wav]) => preparar(wav)));
    prontos.forEach(([mp3, dura], i) => { onde[lote[i][0]] = [ini, mp3.length, +dura.toFixed(2)]; partes.push(mp3); ini += mp3.length; });
  }
  const audio = Buffer.concat(partes);
  writeFileSync(`${pasta}${arquivo}.mp3`, audio);
  // A marca vai no endereço do áudio: sem ela, um índice novo poderia cortar um áudio antigo guardado no navegador.
  const marca = createHash('sha1').update(audio).digest('hex').slice(0, 8);
  escrever(`// Feito por arte/vozes.mjs. Fala: [início em bytes, tamanho, segundos].\nexport const MARCA = '${marca}';\n`, JSON.stringify(onde));
  console.log(arquivo, partes.length, 'falas,', Math.round(ini / 1024), 'KB,', Math.round(Object.values(onde).reduce((s, x) => s + x[2], 0)), 's');
}
await gravar(FALAS, 'narrador', (topo, onde) => writeFileSync(`${pasta}indice.js`, `${topo}export const VOZES = { narrador: ${onde} };\n`));
await gravar(FALAS_ESTACAO, 'estacao', (topo, onde) => writeFileSync(`${pasta}estacao.js`, `${topo}export const FALAS = ${onde};\n`));
