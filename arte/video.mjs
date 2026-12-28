// Grava o vídeo de como se joga em arquivo, para mandar por mensagem.
//   node arte/video.mjs saida.mp4
// Usa o Google Chrome sem janela para pintar cada quadro e o ffmpeg para juntar.
import { spawn, execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const saida = process.argv[2];
if (!saida) throw new Error('Diga onde gravar: node arte/video.mjs saida.mp4');
const RAIZ = fileURLToPath(new URL('..', import.meta.url)), QPS = 25, PARTES = 4, L = 800, A = 1000, ESCALA = 1.35;
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };

const site = createServer(async (q, r) => {
  try {
    const f = normalize(join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname)));
    if (!f.startsWith(RAIZ)) throw new Error('fora');
    r.setHeader('content-type', TIPOS[extname(f)] ?? 'application/octet-stream');
    r.end(await readFile(f));
  } catch { r.statusCode = 404; r.end(); }
});
await new Promise((ok) => site.listen(0, '127.0.0.1', ok));
const pasta = await mkdtemp(join(tmpdir(), 'vapor-video-'));

/** Um Chrome conversando pelo cano de depuração. */
async function navegador(n) {
  const c = spawn(CHROME, ['--headless=new', '--remote-debugging-pipe', `--user-data-dir=${join(pasta, `perfil${n}`)}`, '--hide-scrollbars', '--no-first-run'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  let id = 0, resto = '';
  const espera = new Map();
  c.stdio[4].on('data', (d) => {
    const partes = (resto + d).split('\0');
    resto = partes.pop();
    for (const p of partes) { const m = JSON.parse(p), e = espera.get(m.id); if (e) { espera.delete(m.id); if (m.error) e[1](new Error(m.error.message)); else e[0](m.result); } }
  });
  const manda = (method, params = {}, sessionId) => new Promise((ok, erro) => { espera.set(++id, [ok, erro]); c.stdio[3].write(`${JSON.stringify({ id, method, params, sessionId })}\0`); });
  const { targetId } = await manda('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await manda('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => manda(m, p, sessionId);
  const roda = async (expression) => { const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
  await s('Emulation.setDeviceMetricsOverride', { width: L, height: A, deviceScaleFactor: ESCALA, mobile: false });
  await s('Page.navigate', { url: `http://127.0.0.1:${site.address().port}/testes/video.html` });
  for (let i = 0; i < 100 && !(await roda('!!window.pronta').catch(() => false)); i++) await new Promise((r) => setTimeout(r, 100));
  return { s, roda, fechar: () => c.kill() };
}

try {
  const chromes = await Promise.all(Array.from({ length: PARTES }, (_, n) => navegador(n)));
  const total = await chromes[0].roda("import('/docs/aula.js').then((m) => m.TOTAL)"), quadros = total * QPS;
  await Promise.all(chromes.map(async ({ s, roda }, n) => {
    for (let i = n; i < quadros; i += PARTES) {
      await roda(`aula.ir(${i / QPS}); new Promise((r) => requestAnimationFrame(() => r(1)))`);
      const { data } = await s('Page.captureScreenshot', { format: 'jpeg', quality: 93 });
      await writeFile(join(pasta, `q${String(i).padStart(5, '0')}.jpg`), data, 'base64');
    }
  }));
  // Os mesmos sons do jogo, tocados fora do tempo real.
  const som = await chromes[0].roda(`(async () => {
    const [{ montar }, { SONS_DA_AULA }] = await Promise.all([import('/docs/som.js'), import('/docs/aula.js')]), sr = 44100;
    const ctx = new OfflineAudioContext(1, sr * ${total}, sr), mesa = montar(ctx);
    for (const [t, nome, opc] of SONS_DA_AULA) mesa.tocar(nome, t, opc);
    const d = (await ctx.startRendering()).getChannelData(0), b = new Uint8Array(new Int16Array(d.map((x) => Math.max(-1, Math.min(1, x)) * 32767)).buffer);
    let t = ''; for (let i = 0; i < b.length; i += 32768) t += String.fromCharCode(...b.subarray(i, i + 32768));
    return btoa(t);
  })()`);
  await writeFile(join(pasta, 'som.raw'), som, 'base64');
  chromes.forEach((c) => c.fechar());
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(QPS), '-i', join(pasta, 'q%05d.jpg'), '-f', 's16le', '-ar', '44100', '-ac', '1', '-i', join(pasta, 'som.raw'),
    '-c:v', 'libx264', '-crf', '20', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-shortest', '-movflags', '+faststart', saida]);
  console.log(`${quadros} quadros gravados em ${saida}`);
} finally {
  site.close();
  await new Promise((r) => setTimeout(r, 500));
  await rm(pasta, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}
process.exit(0);
