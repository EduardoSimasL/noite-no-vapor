// Gera as imagens do tabuleiro em docs/img. Só é preciso rodar de novo quando
// o mapa (docs/tabuleiro.js) ou os desenhos desta pasta mudarem:
//   npm run desenhar            (tudo)
//   npm run desenhar estacao    (só um cenário)
// Usa o Google Chrome sem janela para pintar e o sips do macOS para gravar.
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { cena as barco } from './cena.mjs';
import { cena as estacao } from './estacao.mjs';
import { medidas as doBarco } from '../docs/tabuleiro.js';
import { medidas as daEstacao } from './mapa-estacao.mjs';

const roda = promisify(execFile);
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const destino = fileURLToPath(new URL('../docs/img/', import.meta.url));

async function desenhar(nome, cena, medidas, tv, escala) {
  const pasta = await mkdtemp(join(tmpdir(), 'vapor-')), m = medidas(tv), [bx, by] = m.sobra;
  const pagina = join(pasta, 'p.html'), png = join(pasta, 'p.png');
  await writeFile(pagina, `<!doctype html><meta charset="utf-8"><style>body{margin:0;overflow:hidden}</style>${cena(tv)}`);
  await roda(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--user-data-dir=${join(pasta, 'perfil')}`, `--force-device-scale-factor=${escala}`,
    `--window-size=${m.L + bx * 2},${m.A + by * 2}`, `--screenshot=${png}`, pathToFileURL(pagina).href], { timeout: 90000 });
  await roda('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '80', png, '--out', join(destino, `${nome}.jpg`)]);
  await rm(pasta, { recursive: true, force: true });
}

const CENARIOS = { barco: [barco, doBarco], estacao: [estacao, daEstacao] };
const quais = process.argv.slice(2).filter((n) => n in CENARIOS), nomes = quais.length ? quais : Object.keys(CENARIOS);
await mkdir(destino, { recursive: true });
await Promise.all(nomes.flatMap((n) => [desenhar(`${n}-celular`, ...CENARIOS[n], false, 2.6), desenhar(`${n}-tv`, ...CENARIOS[n], true, 2.1)]));
// A miniatura da escolha de cenário, na sala de espera: um pedaço da imagem da TV.
for (const n of nomes) {
  const de = join(destino, `${n}-tv.jpg`), mini = join(destino, `${n}-mini.jpg`);
  await roda('sips', ['-c', '900', '1920', '--cropOffset', n === 'barco' ? '306' : '120', '90', de, '--out', mini]);
  await roda('sips', ['-z', '300', '640', '-s', 'formatOptions', '70', mini]);
}
console.log(`Pronto: ${nomes.map((n) => `docs/img/${n}-celular.jpg e docs/img/${n}-tv.jpg`).join(', ')}`);
