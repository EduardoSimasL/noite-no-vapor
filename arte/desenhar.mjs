// Gera as imagens do tabuleiro em docs/img. Só é preciso rodar de novo quando
// o mapa (docs/tabuleiro.js) ou os desenhos desta pasta mudarem:
//   npm run desenhar
// Usa o Google Chrome sem janela para pintar e o sips do macOS para gravar.
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { cena } from './cena.mjs';
import { medidas } from '../docs/tabuleiro.js';

const roda = promisify(execFile);
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const destino = fileURLToPath(new URL('../docs/img/', import.meta.url));

async function desenhar(nome, tv, escala) {
  const pasta = await mkdtemp(join(tmpdir(), 'vapor-')), m = medidas(tv), [bx, by] = m.sobra;
  const pagina = join(pasta, 'p.html'), png = join(pasta, 'p.png');
  await writeFile(pagina, `<!doctype html><meta charset="utf-8"><style>body{margin:0;overflow:hidden}</style>${cena(tv)}`);
  await roda(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--user-data-dir=${join(pasta, 'perfil')}`, `--force-device-scale-factor=${escala}`,
    `--window-size=${m.L + bx * 2},${m.A + by * 2}`, `--screenshot=${png}`, pathToFileURL(pagina).href], { timeout: 90000 });
  await roda('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '80', png, '--out', join(destino, `${nome}.jpg`)]);
  await rm(pasta, { recursive: true, force: true });
}

await mkdir(destino, { recursive: true });
await Promise.all([desenhar('barco-celular', false, 2.6), desenhar('barco-tv', true, 2.1)]);
console.log('Pronto: docs/img/barco-celular.jpg e docs/img/barco-tv.jpg');
