// Móveis e objetos do barco, vistos de cima. Cada um é desenhado em volta do
// ponto 0,0, no tamanho em que aparece na TV; quem coloca decide escala e giro.

export const T = '#1b1230';
const n1 = (v) => +v.toFixed(1);
export const tr = (w = 1.5) => `stroke="${T}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
export const ret = (x, y, l, a, r, cor, w = 1.5) => `<rect x="${x}" y="${y}" width="${l}" height="${a}" rx="${r}" fill="${cor}" ${tr(w)}/>`;
export const bola = (x, y, r, cor, w = 1.5) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${r}" fill="${cor}" ${tr(w)}/>`;
export const brilho = (d, w = 1.4, o = 0.55) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round" opacity="${o}"/>`;
export const volta = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * 360, i)).join('');
export const polar = (g, r) => [Math.cos((g * Math.PI) / 180) * r, Math.sin((g * Math.PI) / 180) * r];

// ---------------------------------------------------------------- comando

export const leme = () => `<g stroke-linecap="round">
  <g stroke="${T}" stroke-width="6.500">${volta(8, (g) => { const [x, y] = polar(g, 25); return `<path d="M0 0L${n1(x)} ${n1(y)}"/>`; })}</g>
  <g stroke="url(#madeira)" stroke-width="3.600">${volta(8, (g) => { const [x, y] = polar(g + 0.01, 24.6); return `<path d="M0 0L${n1(x)} ${n1(y)}" stroke="#c07b3a"/>`; })}</g>
  <circle r="16" fill="none" stroke="${T}" stroke-width="8.500"/><circle r="16" fill="none" stroke="#a9622d" stroke-width="5.600"/><circle r="17.200" fill="none" stroke="#dd9a55" stroke-width="1.400"/>
  ${volta(8, (g) => { const [x, y] = polar(g + 22.5, 16); return `<circle cx="${n1(x)}" cy="${n1(y)}" r="1" fill="#ffd97a"/>`; })}
  ${bola(0, 0, 6, 'url(#latao)')}<circle r="2" fill="${T}"/>${brilho('M-12-12a17 17 0 0 1 9-4.500')}</g>`;

export const mesaMapa = () => `${ret(-29, -19, 58, 38, 3, 'url(#madeira)')}${brilho('M-26-16.500H26', 1.2, 0.4)}
  <g transform="rotate(-3)"><path d="M-23-13q12 2 23 0t22 0v26q-11-2-22 0t-23 0z" fill="#f6e3b4" ${tr(1.2)}/>
  <path d="M-21-3q8-9 15-3t13-3 13 1" fill="none" stroke="#2f8ea3" stroke-width="3.400" opacity=".75"/><path d="M-19 8q9-6 17-1t18-3" fill="none" stroke="#8a6a3a" stroke-width="1" stroke-dasharray="2.500 2"/>
  <path d="M12 2l5 5m0-5l-5 5" stroke="#d8402c" stroke-width="1.800"/><path d="M-13-9l1.600 3.400 3.600.4-2.600 2.500.7 3.600-3.300-1.800" fill="none" stroke="#8a6a3a" stroke-width=".9"/></g>
  <path d="M18-11L8 5M18-11l3 17" stroke="${T}" stroke-width="2.600" stroke-linecap="round"/><path d="M18-11L8 5M18-11l3 17" stroke="#ffd97a" stroke-width="1.100" stroke-linecap="round"/>`;

export const bussola = () => `${bola(0, 0, 12, 'url(#latao)', 1.7)}${bola(0, 0, 8.4, '#fdf6df', 1.1)}<path d="M0-7L2 0 0 7-2 0z" fill="#22304f"/><path d="M0-7L2 0H-2z" fill="#d8402c"/><path d="M-6.500 0h13" stroke="#22304f" stroke-width=".7"/>${brilho('M-9-6a11 11 0 0 1 6-5')}`;

export const alavancas = () => `${ret(-10, -7, 20, 14, 2, 'url(#ferro)')}${[-5, 0, 5].map((x, i) => `<path d="M${x} 3V${[-9, -3, -7][i]}" stroke="${T}" stroke-width="3"/><path d="M${x} 3V${[-9, -3, -7][i]}" stroke="#d5dbe6" stroke-width="1.300"/>${bola(x, [-9, -3, -7][i], 2.300, ['#d8402c', '#ffd24a', '#3fae6a'][i], 1)}`).join('')}`;

// ---------------------------------------------------------------- mirante

export const luneta = () => `<g stroke-linecap="round"><path d="M0 0L-14 13M0 0L15 11M0 0L-2-17" stroke="${T}" stroke-width="4.200"/><path d="M0 0L-14 13M0 0L15 11M0 0L-2-17" stroke="#8b5a30" stroke-width="2"/></g>
  <g transform="rotate(-32)">${ret(-24, -4, 20, 8, 1.5, 'url(#latao)')}${ret(-6, -5.5, 18, 11, 1.5, 'url(#madeiraE)')}${ret(10, -7, 18, 14, 2, 'url(#latao)')}<path d="M28-5v10" stroke="#a9e4ff" stroke-width="2.200"/>${brilho('M-21-1.500H24', 1.3)}</g>`;

export const espreguicadeira = (cor = '#d8402c') => `${ret(-10, -21, 20, 42, 3, 'url(#madeira)')}<rect x="-7.500" y="-17" width="15" height="36" rx="2" fill="#fff6e2" ${tr(1)}/><path d="M-4.600-17V19M0-17V19M4.600-17V19" stroke="${cor}" stroke-width="2.500"/><rect x="-7.500" y="-19" width="15" height="9" rx="3.500" fill="${cor}" ${tr(1.1)}/>${brilho('M-5-17h8', 1.2)}<path d="M-7.500 1h15" stroke="${T}" stroke-width=".9" opacity=".5"/>`;

export const planta = (r = 17) => `${bola(0, 0, r * 0.42, '#b9552f', 1.4)}<circle r="${n1(r * 0.3)}" fill="#3a2320"/>
  ${volta(9, (g, i) => `<g transform="rotate(${n1(g + (i % 2) * 9)}) scale(${n1((r / 17) * (i % 2 ? 0.82 : 1) * 10) / 10})"><path d="M0 0Q7-6.500 18-1.500 9 5.500 0 0z" fill="${i % 2 ? '#3f9a56' : '#2b7a49'}" ${tr(1)}/><path d="M2 0Q9-1.500 15-1.300" stroke="#9fdc8d" stroke-width=".9" fill="none"/></g>`)}`;

export const boia = () => `<circle r="10" fill="none" stroke="${T}" stroke-width="8"/><circle r="10" fill="none" stroke="#fff6e2" stroke-width="5.400"/><circle r="10" fill="none" stroke="#d8402c" stroke-width="5.400" stroke-dasharray="7.850 7.850"/>${brilho('M-8.500-8a11.600 11.600 0 0 1 7-3.500', 1.3, 0.7)}`;

export const mesinha = () => `${bola(0, 0, 11, 'url(#madeira)')}<circle r="8.500" fill="none" stroke="#e9b173" stroke-width="1"/>${bola(-3.5, -2.5, 3.2, '#ffe27a', 1)}<circle cx="-3.500" cy="-2.500" r="1.500" fill="#fff6c9"/>${bola(4, 3, 2.8, '#ff9a4a', 1)}<path d="M2.500-6l5 3" stroke="#fff" stroke-width="1.600"/>`;

// ------------------------------------------------------------------ palco

export const palco = () => `<path d="M-54-20H54Q54 22 0 22T-54-20z" fill="url(#madeira)" ${tr(1.8)}/>
  <g stroke="#6d3a1c" stroke-width=".9" opacity=".7">${[-42, -30, -18, -6, 6, 18, 30, 42].map((x) => `<path d="M${x}-20V${n1(22 - (x * x) / 78)}"/>`).join('')}</g>
  <path d="M-48-8Q-42 17 0 17T48-8" fill="none" stroke="#ffd97a" stroke-width="1.600"/>
  ${[-41, -28, -14, 0, 14, 28, 41].map((x) => bola(x, n1(17.5 - (x * x) / 92), 2.6, '#fff1b8', 1)).join('')}
  <path d="M-58-25H58v9q-5.800 7-11.600 0-5.800 7-11.600 0-5.800 7-11.600 0-5.800 7-11.600 0-5.800 7-11.600 0-5.800 7-11.600 0-5.800 7-11.600 0-5.800 7-11.600 0-5.800 7-11.600 0-5.800 7-11.600 0z" fill="url(#veludo)" ${tr(1.6)}/>
  <path d="M-58-22H58" stroke="#ffd24a" stroke-width="2.200"/><g stroke="#6d1026" stroke-width="1" opacity=".75">${[-46, -35, -23, -12, 0, 12, 23, 35, 46].map((x) => `<path d="M${x}-20v7"/>`).join('')}</g>
  <circle cy="0" r="9" fill="#fff3c0" opacity=".28"/>${bola(0, 0, 3.6, 'url(#metal)')}<path d="M0 3.500v6" stroke="${T}" stroke-width="2.200"/>`;

export const piano = () => `<path d="M-17-20H17V-4Q17 8 6 12T-6 24-17 20z" fill="url(#ferro)" ${tr(1.8)}/><path d="M-13-10H12Q12 3 3 7T-7 18-13 15z" fill="#3a2a55" stroke="#8c7bc0" stroke-width=".9"/>
  <rect x="-17" y="-22" width="34" height="8" rx="1" fill="#fff8e6" ${tr(1.3)}/><path d="${[-13, -10, -5, -2, 1, 6, 9, 13].map((x) => `M${x}-22v4.500`).join('')}" stroke="${T}" stroke-width="1.700"/>${brilho('M-12-7V12', 1.4, 0.35)}
  <g transform="translate(0 -31)">${ret(-7, -4, 14, 8, 2.5, 'url(#veludo)')}</g>`;

export const cadeira = (cor = 'url(#veludo)') => `${ret(-6, -5, 12, 11, 3, cor, 1.3)}<rect x="-7" y="-8" width="14" height="4.500" rx="2.200" fill="url(#madeiraE)" ${tr(1.1)}/>`;

export const mesaBar = () => `${[25, 145, 265].map((g) => { const [x, y] = polar(g, 16); return `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${g + 90})">${cadeira()}</g>`; }).join('')}
  ${bola(0, 0, 11.5, '#fff3dc')}<circle r="8.800" fill="none" stroke="#e2bfa0" stroke-width="1" stroke-dasharray="2 1.600"/>${bola(0, 0, 3, '#ffd24a', 1)}<circle r="1.300" fill="#fff"/>${bola(5.5, 4, 1.8, '#c9364f', 0.8)}${bola(-5.5, 3.5, 1.8, '#c9364f', 0.8)}`;

// -------------------------------------------------------------- camarotes

export const cama = (cor = '#2b8fa6', clara = '#6fc7d6') => `${ret(-17, -29, 34, 6, 2.5, 'url(#madeiraE)')}${ret(-16, -25, 32, 53, 3, '#fff8ea')}
  <rect x="-12.500" y="-22" width="25" height="12" rx="4.500" fill="#fffdf6" ${tr(1.1)}/><path d="M-8-16q4 2.500 8 0t8 0" stroke="#d9cdb5" stroke-width="1" fill="none"/>
  <path d="M-16-6q8-3.500 16 0t16 0V25q0 3-3 3H-13q-3 0-3-3z" fill="${cor}" ${tr(1.4)}/><path d="M-16-1.500q8-3.500 16 0t16 0" stroke="${clara}" stroke-width="2.400" fill="none"/>
  <g fill="${clara}">${[[-9, 7], [0, 7], [9, 7], [-4.5, 14], [4.5, 14], [-9, 21], [0, 21], [9, 21]].map(([x, y]) => `<path d="M${x} ${y - 2.6}l2.400 2.600-2.400 2.600-2.400-2.600z"/>`).join('')}</g><path d="M11-3q3 14 1 30" stroke="${T}" stroke-width="1" opacity=".3" fill="none"/>`;

export const abajur = () => `${ret(-7.5, -7.5, 15, 15, 2, 'url(#madeira)')}${bola(0, 0, 5.4, '#ffe9a3', 1.2)}<circle r="2.200" fill="#fff"/>`;
export const bau = (cor = '#9a4b2c') => `${ret(-14, -9, 28, 18, 2.5, cor)}<path d="M-8-9V9M8-9V9" stroke="${T}" stroke-width="4.600"/><path d="M-8-9V9M8-9V9" stroke="url(#latao)" stroke-width="2.400"/><path d="M-8-9V9M8-9V9" stroke="#f3c860" stroke-width="2.200"/>${ret(-3, 5, 6, 5, 1, 'url(#latao)', 1)}${brilho('M-12-6.500H12', 1.2, 0.35)}`;
export const tapete = (l, a, cor, borda) => `<rect x="${-l / 2}" y="${-a / 2}" width="${l}" height="${a}" rx="2" fill="${cor}" ${tr(1.2)}/><rect x="${-l / 2 + 3}" y="${-a / 2 + 3}" width="${l - 6}" height="${a - 6}" rx="1" fill="none" stroke="${borda}" stroke-width="1.600"/><rect x="${-l / 2 + 6}" y="${-a / 2 + 6}" width="${l - 12}" height="${a - 12}" fill="none" stroke="${borda}" stroke-width=".7" stroke-dasharray="2.500 2"/>
  <path d="M0 ${-a / 2 + 9}L${n1(l / 5)} 0 0 ${a / 2 - 9}-${n1(l / 5)} 0z" fill="none" stroke="${borda}" stroke-width="1.300"/><circle r="2.400" fill="${borda}"/><path d="M${-l / 2} ${-a / 2}v${a}M${l / 2} ${-a / 2}v${a}" stroke="${borda}" stroke-width="1.600" stroke-dasharray="1 1.800" transform="translate(0 0)"/>`;

// --------------------------------------------------------------- farmácia

const frasco = (x, y, r, cor) => `${bola(x, y, r, cor, 1.1)}<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r * 0.42)}" fill="#6b4426"/><path d="M${n1(x - r * 0.6)} ${n1(y - r * 0.25)}a${r * 0.7} ${r * 0.7} 0 0 1 ${n1(r * 0.5)}-${n1(r * 0.42)}" stroke="#fff" stroke-width="1" fill="none" opacity=".8"/>`;
export const estante = (l = 84, sem = 0) => {
  const cores = ['#d8402c', '#3aa7c9', '#ffd24a', '#7d5cc6', '#3fae6a', '#ff8a3c', '#e9eef5', '#c9364f'];
  let f = '';
  for (let i = 0, x = -l / 2 + 6; x < l / 2 - 3; i++, x += 8.6) f += frasco(x, (i + sem) % 3 === 1 ? 0.8 : -0.4, [3.6, 3, 3.9, 2.8][(i + sem) % 4], cores[(i * 3 + sem) % 8]);
  return `${ret(-l / 2, -7, l, 14, 1.5, 'url(#madeiraE)')}<path d="M${-l / 2 + 2} 5H${l / 2 - 2}" stroke="#c98a4c" stroke-width="1.500"/>${f}`;
};
export const balcao = () => `${ret(-32, -13, 64, 26, 3, 'url(#madeira)')}<rect x="-29" y="-10" width="58" height="20" rx="2" fill="#f2fbf1" ${tr(0.9)}/>
  ${bola(-17, 0, 8, 'url(#metal)', 1.3)}<circle cx="-17" r="5" fill="#8fc98d"/><path d="M-16 1L-7-9" stroke="${T}" stroke-width="4.400" stroke-linecap="round"/><path d="M-16 1L-7-9" stroke="#e8edf3" stroke-width="2.200" stroke-linecap="round"/>
  <rect x="-1" y="-7" width="11" height="14" fill="#fff" ${tr(0.9)} transform="rotate(7 4 0)"/><path d="M2-3h6M2 0h6M2 3h4" stroke="#7a88a8" stroke-width=".9" transform="rotate(7 4 0)"/>
  <path d="M15 0h12" stroke="${T}" stroke-width="2.400"/>${bola(15, 0, 4.2, 'url(#latao)', 1.1)}${bola(26, 0, 4.2, 'url(#latao)', 1.1)}${bola(20.5, 0, 1.6, 'url(#latao)', 0.9)}`;
export const maca = () => `${ret(-12, -25, 24, 50, 3, 'url(#metal)')}<rect x="-9.500" y="-22" width="19" height="44" rx="2" fill="#fffdf6" ${tr(1)}/><rect x="-7.500" y="-20" width="15" height="10" rx="3.500" fill="#cfe9d3" ${tr(0.9)}/><path d="M-9.500 2q9 4 19 0V20q0 2-2 2h-15q-2 0-2-2z" fill="#7cc490" ${tr(1)}/><path d="M0 7v9M-4.500 11.500h9" stroke="#fff" stroke-width="3"/>`;

// ---------------------------------------------------------------- cozinha

export const fogao = () => `${ret(-26, -17, 52, 34, 3, 'url(#ferro)', 1.8)}${brilho('M-23-14.500H23', 1.1, 0.35)}
  ${[[-15, -6], [0, -6], [-15, 8], [15, 8]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.600" fill="#1f1a33"/><circle cx="${x}" cy="${y}" r="3.800" fill="none" stroke="#ff8a3c" stroke-width="1.900"/><circle cx="${x}" cy="${y}" r="1.300" fill="#ffd24a"/>`).join('')}
  ${bola(14, -6, 8.6, 'url(#cobre)', 1.5)}${bola(14, -6, 6.3, '#e0552e', 1)}<path d="M10-7q2-2.500 4 0t4 0" stroke="#ffb27a" stroke-width="1.500" fill="none"/><path d="M5-6H1.500M23-6h3.500" stroke="${T}" stroke-width="2.600"/>
  <g transform="translate(0 8)">${bola(0, 0, 6.8, 'url(#ferro)', 1.4)}<ellipse rx="4" ry="3.500" fill="#fffdf6"/><circle cx=".6" cy="-.2" r="1.600" fill="#ffc531"/><path d="M4.800 4.800L12 12" stroke="${T}" stroke-width="3.400" stroke-linecap="round"/><path d="M5.500 5.500L11.500 11.500" stroke="#7d4a26" stroke-width="1.600" stroke-linecap="round"/></g>`;
export const mesaCozinha = () => `${ret(-34, -16, 68, 32, 3, 'url(#madeira)')}<g stroke="#7d4322" stroke-width=".9" opacity=".6"><path d="M-34-5.500H34M-34 5H34"/></g>${brilho('M-31-13.500H31', 1.1, 0.35)}
  <g transform="translate(-14 0) rotate(-8)">${ret(-14, -9, 28, 18, 2, '#f0c98d', 1.2)}<path d="M-9 0Q-2-6.500 6 0l5-4v8l-5-4Q-2 6.500-9 0z" fill="#8fb4c9" ${tr(1.1)}/><circle cx="-5.500" cy="-.8" r=".9" fill="${T}"/><path d="M-1-3q2 3 0 6M2-2.500q1.500 2.500 0 5" stroke="#5d8299" stroke-width=".8" fill="none"/></g>
  ${bola(9, -6, 4, '#d8402c', 1.1)}<path d="M7.500-7.500l3 3m0-3l-3 3" stroke="#3f9a56" stroke-width="1.100"/>${bola(16, -3, 3.6, '#ffd24a', 1.1)}${bola(10, 4, 3.4, '#ffd24a', 1.1)}<path d="M20 7q3-7 9-7-1 7-9 7z" fill="#4fa95c" ${tr(1)}/><path d="M17 10L30-12" stroke="${T}" stroke-width="2.600"/><path d="M17.500 9L23-1" stroke="#7d4a26" stroke-width="1.500"/><path d="M23.500-2L29.500-11" stroke="#eef3f7" stroke-width="1.500"/>`;
export const pia = () => `${ret(-18, -11, 36, 22, 3, 'url(#metal)')}<rect x="-13.500" y="-6.500" width="27" height="14" rx="4" fill="#5b7894" ${tr(1)}/><path d="M-9 1q4-3 8 0t8 0" stroke="#bfe6ff" stroke-width="1.400" fill="none"/><path d="M0-10v6" stroke="${T}" stroke-width="4.200"/><path d="M0-10v5.500" stroke="#f3c860" stroke-width="2.200"/>`;

// ------------------------------------------------------------------ porão

export const caixote = (t = 22, cor = 'url(#madeira)') => `${ret(-t / 2, -t / 2, t, t, 1.5, cor)}<rect x="${n1(-t / 2 + 3)}" y="${n1(-t / 2 + 3)}" width="${n1(t - 6)}" height="${n1(t - 6)}" fill="#00000022" stroke="#5d3118" stroke-width=".9"/><path d="M${n1(-t / 2 + 3)} ${n1(-t / 2 + 3)}L${n1(t / 2 - 3)} ${n1(t / 2 - 3)}" stroke="${T}" stroke-width="4.200"/><path d="M${n1(-t / 2 + 3)} ${n1(-t / 2 + 3)}L${n1(t / 2 - 3)} ${n1(t / 2 - 3)}" stroke="#d79a58" stroke-width="2.400"/>${[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => `<circle cx="${n1(x * (t / 2 - 1.6))}" cy="${n1(y * (t / 2 - 1.6))}" r=".7" fill="${T}"/>`).join('')}`;
export const barril = (r = 11) => `${bola(0, 0, r, 'url(#madeiraE)', 1.7)}<circle r="${n1(r * 0.84)}" fill="#b87238"/><path d="M${n1(-r * 0.5)} ${n1(-r * 0.66)}V${n1(r * 0.66)}M0 ${n1(-r * 0.84)}V${n1(r * 0.84)}M${n1(r * 0.5)} ${n1(-r * 0.66)}V${n1(r * 0.66)}" stroke="#6d3a1c" stroke-width="1"/><circle r="${n1(r * 0.9)}" fill="none" stroke="#9aa3b8" stroke-width="1.700"/><circle cx="${n1(r * 0.25)}" cy="${n1(-r * 0.3)}" r="1.500" fill="${T}"/>${brilho(`M${n1(-r * 0.6)} ${n1(-r * 0.6)}a${n1(r * 0.86)} ${n1(r * 0.86)} 0 0 1 ${n1(r * 0.45)}-${n1(r * 0.25)}`, 1.4, 0.6)}`;
export const saco = (cor = '#ead6a6') => `<path d="M-10-7Q0-13 10-7 14 0 10 8 0 13-10 8-14 0-10-7z" fill="${cor}" ${tr(1.4)}/><path d="M-4-2q4-5 8 0M-6 5q3-2 5 0M3 4q3-2 5 0" stroke="#a98d56" stroke-width="1.100" fill="none"/><circle cy="-2" r="2.600" fill="#c7a767" ${tr(1)}/>`;
export const rede = () => `<path d="M-38 0L-27-3M-38 0L-27 0M-38 0L-27 3M38 0L27-3M38 0L27 0M38 0L27 3" stroke="#f0dcae" stroke-width="1.200"/>${bola(-39, 0, 2.6, 'url(#ferro)', 1)}${bola(39, 0, 2.6, 'url(#ferro)', 1)}<path d="M-28-7Q0-15 28-7 31 0 28 7 0 15-28 7-31 0-28-7z" fill="#e8743b" ${tr(1.4)}/><path d="M-27-3.500Q0-9 27-3.500M-28 1Q0 1 28 1M-27 5Q0 10 27 5" stroke="#ffe0a0" stroke-width="2" fill="none"/>`;
export const corda = () => `${[11, 8, 5].map((r) => `<circle r="${r}" fill="none" stroke="${T}" stroke-width="4.200"/><circle r="${r}" fill="none" stroke="#d9b877" stroke-width="2.700"/><circle r="${r}" fill="none" stroke="#9c7a40" stroke-width="2.700" stroke-dasharray=".9 2.200"/>`).join('')}<path d="M11 0q5 4 3 10" stroke="${T}" stroke-width="4.200" fill="none"/><path d="M11 0q5 4 3 10" stroke="#d9b877" stroke-width="2.600" fill="none"/>`;

// --------------------------------------------------------------- máquinas

export const caldeira = () => `<path d="M-46 0H46" stroke="${T}" stroke-width="11"/><path d="M-46 0H46" stroke="url(#cobre)" stroke-width="7.500"/><path d="M-46 0H46" stroke="#d98554" stroke-width="7"/><path d="M-46-2H46" stroke="#ffc49a" stroke-width="1.400" opacity=".7"/>
  <rect x="-34" y="-21" width="68" height="42" rx="17" fill="url(#caldeira)" ${tr(2)}/>${[-19, 0, 19].map((x) => `<path d="M${x}-21V21" stroke="${T}" stroke-width="5"/><path d="M${x}-20.500V20.500" stroke="#c98d5a" stroke-width="2.800"/>${[-15, -7.500, 0, 7.500, 15].map((y) => `<circle cx="${x}" cy="${y}" r=".9" fill="${T}"/>`).join('')}`).join('')}
  ${brilho('M-26-14H24', 2.4, 0.35)}${bola(-9.500, 0, 5, 'url(#latao)', 1.2)}<circle cx="-9.500" r="3.200" fill="#fdf6df"/><path d="M-9.500 0l2-2.200" stroke="#d8402c" stroke-width="1.100"/>${bola(9.5, 0, 4.4, 'url(#latao)', 1.2)}<path d="M6.500 0h6M9.500-3v6" stroke="${T}" stroke-width="1.100"/>`;
export const fornalha = () => `${ret(-15, -13, 30, 26, 3, 'url(#ferro)', 1.8)}<rect x="-10" y="-8" width="20" height="16" rx="3" fill="#ff7a22" ${tr(1.2)}/><path d="M-8 7q1-9 4-7 1-7 4-4 3-4 4 2 3-1 3 9z" fill="#ffd24a"/><path d="M-4 7q1-5 3-4 2-3 3 0 2 0 2 4z" fill="#fffbe0"/><path d="M-5-8V8M0-8V8M5-8V8" stroke="${T}" stroke-width="1.300" opacity=".65"/>`;
export const engrenagem = (r = 14, n = 10, cor = 'url(#metal)') => `<g fill="${cor}" ${tr(1.4)}>${volta(n, (g) => `<rect x="${n1(-r * 0.15)}" y="${n1(-r * 1.2)}" width="${n1(r * 0.3)}" height="${n1(r * 0.42)}" rx="1" transform="rotate(${n1(g)})"/>`)}</g>${bola(0, 0, n1(r * 0.92), cor)}<circle r="${n1(r * 0.62)}" fill="#4a4160" ${tr(1)}/><g stroke="${T}" stroke-width="${n1(r * 0.34)}">${volta(4, (g) => { const [x, y] = polar(g + 20, r * 0.7); return `<path d="M0 0L${n1(x)} ${n1(y)}"/>`; })}</g><g stroke="#aeb8c9" stroke-width="${n1(r * 0.2)}">${volta(4, (g) => { const [x, y] = polar(g + 20, r * 0.7); return `<path d="M0 0L${n1(x)} ${n1(y)}"/>`; })}</g>${bola(0, 0, n1(r * 0.26), 'url(#latao)', 1.1)}${brilho(`M${n1(-r * 0.6)} ${n1(-r * 0.55)}a${n1(r * 0.8)} ${n1(r * 0.8)} 0 0 1 ${n1(r * 0.45)}-${n1(r * 0.25)}`, 1.3, 0.7)}`;
export const carvao = () => `<path d="M-15 8Q-17-3-8-8T8-9 16 2 9 10-15 8z" fill="#241d38" ${tr(1.4)}/>${[[-8, 0], [-1, -4], [6, -2], [-3, 4], [4, 5], [10, 3], [-10, 5]].map(([x, y], i) => `<path d="M${x - 3} ${y}l2.500-3 3.500 1 1 3.500-3.500 2z" fill="${i % 2 ? '#3c3355' : '#50466e'}" stroke="${T}" stroke-width=".8"/>`).join('')}<path d="M7-1L24-15" stroke="${T}" stroke-width="3.800" stroke-linecap="round"/><path d="M9-3L24-15" stroke="#b87238" stroke-width="1.900" stroke-linecap="round"/><path d="M1 2l8-6 3 4-8 6z" fill="url(#metal)" ${tr(1)}/>`;

// ------------------------------------------------------------------ convés

export const bote = () => `<path d="M-52 0Q-48-24 0-24T62 0Q48 24 0 24T-52 0z" fill="#fff6e2" ${tr(2)}/><path d="M-50 0Q-45-21 0-21T58 0Q45 21 0 21T-50 0z" fill="none" stroke="#2b8fa6" stroke-width="2.600"/><path d="M-41 0Q-37-15.500 0-15.500T48 0Q37 15.500 0 15.500T-41 0z" fill="url(#madeiraE)" ${tr(1.4)}/>
  <g stroke="#5d3118" stroke-width="1" opacity=".8" fill="none"><path d="M-38-6Q0-12 41-5M-40 0H46M-38 6Q0 12 41 5"/></g>${[-20, 6, 28].map((x) => `<path d="M${x}-14V14" stroke="${T}" stroke-width="8"/><path d="M${x}-13.500V13.500" stroke="#d2955a" stroke-width="5.400"/><path d="M${x - 1.6}-12.500V12.500" stroke="#f0bf87" stroke-width="1"/>`).join('')}
  <g stroke-linecap="round"><path d="M-34-19L36 13" stroke="${T}" stroke-width="3.600"/><path d="M-34-19L36 13" stroke="#e5b878" stroke-width="1.900"/><path d="M36 13l9 4" stroke="${T}" stroke-width="7"/><path d="M36 13l9 4" stroke="#e5b878" stroke-width="4.600"/></g>`;
export const banco = () => `${ret(-20, -6.500, 40, 13, 2, 'url(#madeira)')}<path d="M-20-2H20M-20 2.200H20" stroke="#6d3a1c" stroke-width="1"/><rect x="-21" y="-8.500" width="42" height="4.500" rx="2" fill="url(#madeiraE)" ${tr(1.2)}/>`;
export const chamine = () => `${bola(0, 0, 20, 'url(#ferro)', 2)}<circle r="16.500" fill="none" stroke="#d8402c" stroke-width="4.600"/><circle r="19" fill="none" stroke="#ffd97a" stroke-width="1.200"/>${bola(0, 0, 13, '#120d22', 1.5)}<circle r="8" fill="#2c2442"/>${brilho('M-14-10a17 17 0 0 1 9-7', 1.8, 0.6)}`;
export const cabrestante = () => `<g stroke-linecap="round">${volta(6, (g) => { const [x, y] = polar(g, 17); return `<path d="M0 0L${n1(x)} ${n1(y)}" stroke="${T}" stroke-width="5"/><path d="M0 0L${n1(x)} ${n1(y)}" stroke="#b87238" stroke-width="2.600"/>`; })}</g>${bola(0, 0, 9, 'url(#ferro)', 1.7)}${bola(0, 0, 4.500, 'url(#latao)', 1.2)}`;
export const ancora = () => `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="${T}" stroke-width="7.500"><path d="M0-15V16M-8-9H8M-15 5Q-12 17 0 17T15 5"/><circle cy="-19" r="4"/></g><g stroke="#8d98b3" stroke-width="4"><path d="M0-15V16M-8-9H8M-15 5Q-12 17 0 17T15 5"/><circle cy="-19" r="4"/></g><path d="M-1-13V13" stroke="#dfe6f2" stroke-width="1.200"/></g>`;
export const cabeco = () => `${ret(-10, -4.500, 20, 9, 3, 'url(#ferro)', 1.4)}${bola(-6, 0, 4.200, 'url(#metal)', 1.2)}${bola(6, 0, 4.200, 'url(#metal)', 1.2)}`;
