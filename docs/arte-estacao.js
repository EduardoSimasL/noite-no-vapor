// Os desenhos que só existem na estação: os oito lugares, dois objetos e a
// vítima. Os códigos são os do barco (ver cenario.js).
const T = '#1b1230';
const tr = `stroke="${T}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`;
const fino = `stroke="${T}" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"`;
const roda = (x, y, r, n, cor) => `<g transform="translate(${x} ${y})"><g stroke="${T}" stroke-width="${r * 0.62}">${Array.from({ length: n / 2 }, (_, i) => `<path d="M0-${r * 1.16}V${r * 1.16}" transform="rotate(${(i * 360) / n})"/>`).join('')}</g><g stroke="${cor}" stroke-width="${r * 0.36}">${Array.from({ length: n / 2 }, (_, i) => `<path d="M0-${r * 1.08}V${r * 1.08}" transform="rotate(${(i * 360) / n})"/>`).join('')}</g><circle r="${r * 0.84}" fill="${cor}" ${fino}/><circle r="${r * 0.3}" fill="#ffd24a" ${fino}/></g>`;
const chuva = (x1, x2, y1, y2) => { let s = ''; for (let x = x1, i = 0; x < x2; x += 9, i++) for (let y = y1 + (i % 3) * 5; y < y2; y += 16) s += `M${x} ${y}l-2 6`; return `<path d="${s}" stroke="#a9cdf0" stroke-width="1.300" stroke-linecap="round" opacity=".8"/>`; };

export const OBJETOS = {
  // Pá de carvão
  carrinho: `<g transform="rotate(40 50 50)"><rect x="45.500" y="-6" width="9" height="62" rx="4" fill="#c98a45" ${tr}/><path d="M36-12h28v10q-14 6-28 0z" fill="none" stroke="${T}" stroke-width="9"/><path d="M36-12h28v10q-14 6-28 0z" fill="none" stroke="#7a4a2c" stroke-width="4.400"/><path d="M31 54h38q4 22-4 38-15 10-30 0-8-16-4-38z" fill="#aab6c9" ${tr}/><path d="M38 60q-2 14 3 27M62 60q2 14-3 27" fill="none" stroke="#6d7793" stroke-width="2.600" stroke-linecap="round"/><path d="M43 46h14v10H43z" fill="#6d7793" ${tr}/></g>
    <g ${fino}><path d="M60 82l9-9 10 3 3 10-8 7-11-2z" fill="#3b3357"/><path d="M77 93l6-8 10 1 3 8-7 5z" fill="#4d446d"/><path d="M69 73l4 8 9 5M73 81l-9 10" fill="none" stroke="#8f86b8"/></g>`,
  // Bengala
  cobertor: `<g transform="translate(1 8) rotate(38 50 50) scale(.94)"><rect x="45.500" y="6" width="9" height="92" rx="3" fill="#4a2b2b" ${tr}/><path d="M48.500 24v64" stroke="#8a5a4a" stroke-width="2.200" stroke-linecap="round"/><rect x="44" y="16" width="12" height="9" rx="2" fill="#ffd24a" ${tr}/><path d="M50 16V4q0-14-15-13-11 1-13 13" fill="none" stroke="${T}" stroke-width="14" stroke-linecap="round"/><path d="M50 16V4q0-14-15-13-11 1-13 13" fill="none" stroke="#dfe6ee" stroke-width="8.600" stroke-linecap="round"/><path d="M47 2q-2-8-12-7" fill="none" stroke="#fff" stroke-width="2.400" stroke-linecap="round"/><path d="M45 92h10v9H45z" fill="#aab6c9" ${tr}/></g>`,
};

export const COMODOS = {
  // Relógio
  comando: { parede: '#7f8bab', arte: `
    <path d="M-76-46h34M-76-30h30M-76-14h28M76-46H42M76-30H46M76-14H48M-60-62v16M-52-46v16M-62-30v16M60-62v16M52-46v16M62-30v16" stroke="#5f6a8a" stroke-width="1.600"/>
    <circle cx="0" cy="-33" r="29" fill="#e0a020" ${fino}/><circle cx="0" cy="-33" r="25" fill="#fff3c9" ${fino}/>
    <g stroke="${T}" stroke-linecap="round">${Array.from({ length: 12 }, (_, i) => `<path d="M0-22.500v${i % 3 ? 3 : 5.500}" stroke-width="${i % 3 ? 1.6 : 3}" transform="translate(0 -33) rotate(${i * 30})"/>`).join('')}</g>
    <path d="M0-33V-47M0-33L-10-50" stroke="${T}" stroke-width="4" stroke-linecap="round"/><circle cx="0" cy="-33" r="3.400" fill="#e4503a" ${fino}/>
    ${roda(-52, -20, 15, 12, '#dfe6ee')}${roda(-33, -5, 8, 8, '#d98554')}${roda(52, -44, 11, 10, '#d98554')}
    <path d="M46-32V-14M58-32V-8" stroke="${T}" stroke-width="3"/><path d="M46-32V-14M58-32V-8" stroke="#ffd24a" stroke-width="1.300"/><rect x="41" y="-15" width="10" height="13" rx="3" fill="#ffd24a" ${fino}/><rect x="53" y="-9" width="10" height="9" rx="3" fill="#ffd24a" ${fino}/>` },
  // Locomotiva
  mirante: { parede: '#22336b', arte: `
    ${chuva(-74, 78, -62, -14)}<g transform="translate(-1 0) scale(.72)"><g fill="#cfd6ee"><circle cx="34" cy="-58" r="6"/><circle cx="22" cy="-66" r="9"/><circle cx="4" cy="-73" r="11"/><circle cx="-20" cy="-78" r="13"/></g>
    <path d="M56-28l60-22v50z" fill="#ffe9a8" opacity=".6"/>
    <g ${fino}><path d="M-64-53h38v5h-38z" fill="#8f2a24"/><rect x="-60" y="-48" width="30" height="36" fill="#24705a"/><rect x="-54" y="-43" width="18" height="14" rx="2" fill="#ffd978"/>
    <rect x="-31" y="-36" width="78" height="24" rx="5" fill="#454b6c"/><path d="M-14-36v24M8-36v24M30-36v24" stroke="#ffd24a" stroke-width="2.600"/><path d="M-6-36q0-9 7-9t7 9z" fill="#ffd24a"/><path d="M31-36v-12h-4v-5h16v5h-4v12z" fill="#2c3050"/>
    <circle cx="51" cy="-28" r="6" fill="#ffd24a"/><circle cx="51" cy="-28" r="3" fill="#fffbe0"/><path d="M-64-12H48v5H-64z" fill="#8f2a24"/><path d="M48-13l18 13H44z" fill="#d8402c"/><path d="M52-10v10M58-6v6" /></g>
    ${roda(-48, -9, 9, 8, '#c93a28')}${roda(-24, -9, 9, 8, '#c93a28')}${roda(0, -9, 9, 8, '#c93a28')}${roda(28, -6, 6, 6, '#c93a28')}<path d="M-48-8H2" stroke="${T}" stroke-width="5" stroke-linecap="round"/><path d="M-48-8H2" stroke="#dfe6ee" stroke-width="2.400" stroke-linecap="round"/></g>` },
  // Restaurante
  camarotes: { parede: '#1f6a72', arte: `
    <g ${fino}><rect x="-66" y="-56" width="46" height="28" rx="4" fill="#25356b"/><rect x="20" y="-56" width="46" height="28" rx="4" fill="#25356b"/></g>${chuva(-60, -22, -54, -34)}${chuva(26, 64, -54, -34)}
    <g fill="#e4503a" ${fino}><path d="M-68-59h13q0 17-8 28h-5zM-18-59h-11q0 17 6 28h5zM18-59h11q0 17-6 28h-5zM68-59H55q0 17 8 28h5z"/></g>
    <path d="M0-62v10" ${fino}/><path d="M-10-43q0-10 10-10t10 10z" fill="#ffd24a" ${fino}/><circle cx="0" cy="-41" r="3" fill="#fffbe0"/>
    <g ${fino}><path d="M-40 0v-29h7v17h9V0h-6v-6h-4v6zM40 0v-29h-7v17h-9V0h6v-6h4v6z" fill="#a4582a"/><path d="M-24-17h48v13q-4 4-8 0-4 4-8 0-4 4-8 0-4 4-8 0-4 4-8 0-4 4-8 0z" fill="#fffaf0"/>
    <ellipse cx="-13" cy="-18.500" rx="8" ry="2.600" fill="#dfe6ee"/><path d="M-18-20q5-7 10 0z" fill="#ff9a3c"/><ellipse cx="13" cy="-18.500" rx="8" ry="2.600" fill="#dfe6ee"/><path d="M8-20q5-7 10 0z" fill="#7ed07e"/><path d="M-1.500-18v-9q-1-3 1.500-5 2.500 2 1.500 5v9z" fill="#c9364f"/><path d="M-1.500-18v-6h3v6z" fill="#2f8f55"/></g>` },
  // Leitos
  cozinha: { parede: '#d08c58', arte: `
    <path d="M-76-44H76M-76-22H76" stroke="#a9643a" stroke-width="1.600"/>
    <g ${fino}><path d="M-72 0v-62M-16 0v-62M16 0v-62M72 0v-62" stroke-width="5"/><path d="M-72 0v-62M-16 0v-62M16 0v-62M72 0v-62" stroke="#7a4a2c" stroke-width="2.200"/>
    <rect x="-70" y="-15" width="52" height="9" fill="#2b9db0"/><rect x="-68" y="-20" width="15" height="7" rx="3" fill="#fffaf0"/><rect x="-70" y="-42" width="52" height="9" fill="#ff7a3c"/><rect x="-68" y="-47" width="15" height="7" rx="3" fill="#fffaf0"/><path d="M-70-6h52v4h-52zM-70-33h52v4h-52z" fill="#a4582a"/>
    <rect x="18" y="-15" width="52" height="9" fill="#7d5cc6"/><path d="M18-6h52v4H18z" fill="#a4582a"/><path d="M18-58h52v30q-5 4-10 0-5 4-11 0-5 4-10 0-5 4-11 0-5 4-10 0z" fill="#8f2f4a"/><path d="M28-57v28M39-57v28M49-57v28M60-57v28" stroke="#5c1a30"/><path d="M16-59h56" stroke="#ffd24a" stroke-width="3"/>
    <path d="M-8 0v-46M8 0v-46M-8-10H8M-8-20H8M-8-30H8M-8-40H8" stroke-width="4.600"/></g><path d="M-8 0v-46M8 0v-46M-8-10H8M-8-20H8M-8-30H8M-8-40H8" stroke="#ffd97a" stroke-width="2"/><circle cx="0" cy="-54" r="5" fill="#ffe9a3" ${fino}/>` },
  // Sala de espera
  palco: { parede: '#f1d3a4', arte: `
    <g ${fino}><path d="M-34-20v-24q0-14 17-14T0-44v24z" fill="#25356b"/><path d="M-17-58v38M-34-38H0" /></g>${chuva(-30, -2, -46, -24)}
    <circle cx="-56" cy="-46" r="11" fill="#ffd24a" ${fino}/><circle cx="-56" cy="-46" r="8" fill="#fffaf0" ${fino}/><path d="M-56-46v-5M-56-46l-3-5" ${fino}/>
    <g ${fino}><rect x="-66" y="-23" width="86" height="13" rx="2" fill="#c4702c"/><path d="M-66-18.500h86M-66-14.500h86" stroke-width="1.200"/><rect x="-70" y="-10" width="94" height="5" fill="#a4582a"/><path d="M-62-5v5M-22-5v5M16-5v5" stroke-width="4"/><path d="M-70-10v-8M24-10v-8" stroke-width="4"/>
    <rect x="-50" y="-22" width="20" height="13" rx="2.500" fill="#2b9db0"/><path d="M-44-22v-3h8v3M-46-22v13M-34-22v13" fill="none"/>
    <path d="M44-10v-48h8v48" fill="#454b6c"/><rect x="34" y="-28" width="28" height="28" rx="4" fill="#454b6c"/><rect x="39" y="-20" width="18" height="13" rx="2" fill="#ff7a3c"/><path d="M43-8q2-9 5-5 3-6 5 5" fill="#ffd24a"/>
    <path d="M66 0l2-12h6l2 12z" fill="#e4503a"/></g><path d="M71-12q-8-3-7-14M71-12q0-10 5-14" stroke="#2f8f55" stroke-width="4" fill="none" stroke-linecap="round"/>` },
  // Bilheteria
  farmacia: { parede: '#a9dccd', arte: `
    <g ${fino}><path d="M-46 0v-50q0-10 10-10h72q10 0 10 10V0z" fill="#a4582a"/><path d="M-34-16v-20q0-14 34-14t34 14v20z" fill="#fff0c2"/>
    <circle cx="0" cy="-31" r="8" fill="#d79a6c"/><path d="M-9-35q9-8 18 0v-4q-9-7-18 0z" fill="#24705a"/><path d="M-13-16q2-9 13-9t13 9z" fill="#24705a"/><path d="M-3-29v.1M3-29v.1" stroke-width="2.600"/>
    <path d="M-26-46v30M-17-49v33M17-49v33M26-46v30" stroke="#e0a020" stroke-width="2.600"/><rect x="-52" y="-17" width="104" height="7" rx="2" fill="#c98a45"/><path d="M-40-10h34v10h-34zM6-10h34v10H6z" fill="#7a4a2c"/>
    <path d="M-26-22h14v5h-14z" fill="#ffb9a3"/><path d="M14-20h12v3H14z" fill="#ffd24a"/>
    <path d="M52-34h22v12H52z" fill="#fffaf0" transform="rotate(-8 63 -28)"/><path d="M56-30h12M56-26h8" stroke="#e4503a" transform="rotate(-8 63 -28)"/>
    <path d="M-72 0v-20M-56 0v-20" stroke="#e0a020" stroke-width="3.400"/><path d="M-72-19q8 9 16 0" fill="none" stroke="${T}" stroke-width="5"/><path d="M-72-19q8 9 16 0" fill="none" stroke="#d8344a" stroke-width="2.800"/><circle cx="-72" cy="-21" r="3" fill="#ffd24a"/><circle cx="-56" cy="-21" r="3" fill="#ffd24a"/>
    <path d="M60 0v-14h14V0z" fill="#e4503a"/><path d="M64-14v-4h6v4" fill="none"/></g><circle cx="-62" cy="-46" r="9" fill="#fffaf0" ${fino}/><path d="M-62-46v-4.500M-62-46l3.500 2" ${fino}/>` },
  // Correio
  porao: { parede: '#f0c987', arte: `
    <g ${fino}><rect x="-66" y="-58" width="76" height="35" fill="#7a4a2c"/>${[0, 1, 2, 3, 4, 5].map((i) => [0, 1].map((j) => `<rect x="${-63 + i * 12}" y="${-55 + j * 16}" width="10" height="13.500" fill="#3a2230" stroke-width="1.200"/>${(i * 2 + j) % 5 === 3 ? '' : `<rect x="${-62 + i * 12}" y="${-51 + j * 16}" width="8" height="9" fill="${['#fffaf0', '#8fd3e8', '#ffb9a3'][(i + j) % 3]}" stroke-width="1"/>`}`).join('')).join('')}
    <rect x="-70" y="-13" width="78" height="13" fill="#c98a45"/><rect x="-73" y="-17" width="84" height="5" rx="1.500" fill="#a4582a"/>
    <rect x="-38" y="-27" width="20" height="10" fill="#e0a05a"/><path d="M-28-27v10M-38-22h20" stroke="#fffaf0"/><path d="M-12-17v-4H2v4zM-5-21v-3M-14-25H4" fill="#dfe6ee"/>
    <path d="M16 0v-42q0-11 13-11t13 11V0z" fill="#d8344a"/><path d="M20-40h18" stroke-width="4"/><rect x="20" y="-31" width="18" height="12" rx="1" fill="#fffaf0"/><path d="M20-31l9 7 9-7" fill="none"/><path d="M13 0h32v-4H13z" fill="#8f2338"/>
    <path d="M50 0q-4-13 2-18h11q6 5 3 18z" fill="#7a9a63"/><path d="M53-18q-2-5 1-6h7q3 1 1 6z" fill="#7a9a63"/></g>` },
  // Depósito
  maquinas: { parede: '#8a7a5c', arte: `
    <path d="M-76-46H76M-76-30H76M-76-14H76" stroke="#6a5d45" stroke-width="1.800"/><path d="M10-62v8" ${fino}/><path d="M4-54h12l3 8H1z" fill="#ffd24a" ${fino}/><path d="M1-46h18l24 46h-66z" fill="#ffe9a8" opacity=".24"/>
    <g ${fino}><rect x="-72" y="-28" width="32" height="28" fill="#c98a45"/><path d="M-72-28l32 28M-40-28l-32 28"/><rect x="-66" y="-50" width="24" height="22" fill="#a4582a"/><path d="M-66-39h24M-54-50v22"/>
    <rect x="-34" y="-14" width="34" height="14" rx="2.500" fill="#2b6f8f"/><path d="M-27-14V0M-7-14V0" stroke="#ffd97a" stroke-width="3"/><rect x="-30" y="-27" width="27" height="13" rx="2.500" fill="#e4503a"/><path d="M-24-27v13M-9-27v13"/><path d="M-20-27v-3h7v3" fill="none"/>
    <path d="M10-8h42M52-8l12-26M10-8v-4" stroke-width="4.600"/><path d="M10-8h42M52-8l12-26" stroke="#dfe6ee" stroke-width="1.800"/><circle cx="19" cy="-4" r="4" fill="#454b6c"/><circle cx="45" cy="-4" r="4" fill="#454b6c"/><rect x="12" y="-24" width="22" height="15" rx="2" fill="#7d5cc6"/><path d="M17-24v15M29-24v15"/>
    <path d="M36-10v-14q0-8 8-8t8 8v14z" fill="#ffe9a8"/><path d="M39-13q0-9 5-10 4 0 4 4l2 1-3 1q0 5-5 5z" fill="#3fae6a" stroke-width="1.300"/><path d="M40-31v21M44-32v22M48-31v21" stroke="#a96c14" stroke-width="1.200"/><circle cx="44" cy="-34" r="2" fill="#ffd24a"/></g>` },
};

/** O Comendador Aurélio, dono da ferrovia. Não é carta nem jogador. */
export const COMENDADOR = `<svg viewBox="6 0 88 104" aria-hidden="true"><path d="M12 104c0-20 14-31 30-33q8 8 16 0c16 2 30 13 30 33z" fill="#3a2a55" ${tr}/><path d="M37 72l13 27 13-27z" fill="#fffaf0" ${tr}/><path d="M38 71l-13 6 9 25 14 2zM62 71l13 6-9 25-14 2z" fill="#6b4a35" ${tr}/><path d="M29 82l4 3M32 92l4 2M71 82l-4 3M68 92l-4 2" stroke="#a37a58" stroke-width="2.400" stroke-linecap="round"/><path d="M50 80l-10-5v11zM50 80l10-5v11z" fill="#24705a" ${tr}/>
  <path d="M42 62v14h16V62z" fill="#f0b896" ${tr}/><ellipse cx="50" cy="50" rx="22" ry="21" fill="#f0b896" ${tr}/><path d="M29 44q-5 12 3 20 5 1 5-4-4-6-3-15zM71 44q5 12-3 20-5 1-5-4 4-6 3-15z" fill="#8a4a24" ${tr}/>
  <circle cx="41" cy="48" r="2.400" fill="${T}"/><circle cx="59" cy="48" r="2.400" fill="${T}"/><path d="M35 40l11 3M65 40l-11 3" stroke="#8a4a24" stroke-width="3.600" stroke-linecap="round"/><path d="M50 49q5 6-1 7" fill="none" ${fino}/><circle cx="35" cy="56" r="3.600" fill="#e4705a" opacity=".55"/><circle cx="65" cy="56" r="3.600" fill="#e4705a" opacity=".55"/>
  <path d="M50 58q-5-3-10 1-6 5-13 2-3-1-2-5-4 4-1 9 5 6 14 3 7-1 12-5 5 4 12 5 9 3 14-3 3-5-1-9 1 4-2 5-7 3-13-2-5-4-10-1z" fill="#8a4a24" ${tr}/><path d="M46 68q4 2 8 0" fill="none" ${fino}/>
  <path d="M33 31L31 4q19-6 38 0l-2 27z" fill="#241327" ${tr}/><path d="M32.500 22h35l-.6 9H33z" fill="#24705a" ${tr}/><path d="M22 32q8-6 28-6t28 6q-8 6-28 6t-28-6z" fill="#241327" ${tr}/><path d="M37 8l1 11" stroke="#6b5a78" stroke-width="2.600" stroke-linecap="round"/>
  <circle cx="74" cy="92" r="5.500" fill="#ffd24a" ${tr}/><path d="M71 80h6v7h-6z" fill="#e4503a" ${fino}/><path d="M41 90q6 10 15 7" fill="none" stroke="#ffd24a" stroke-width="2.200"/></svg>`;
