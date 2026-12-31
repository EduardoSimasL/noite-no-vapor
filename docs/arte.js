// Todos os desenhos do jogo, em SVG feito à mão.
import { LUGARES, VIZINHOS, ehLugar, medidas, portaDe } from './tabuleiro.js';
import { carta, tipoDe } from './regras.js';
import { cenario, doCenario } from './cenario.js';
import * as ESTACAO from './arte-estacao.js';

const T = '#1b1230'; // tinta do contorno
const naEstacao = () => cenario() === 'estacao';
const tr = `stroke="${T}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`;
const fino = `stroke="${T}" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"`;

// ----------------------------------------------------------------- pessoas

const olhos = (y = 47, d = 8.5, r = 2.4) =>
  `<circle cx="${50 - d}" cy="${y}" r="${r}" fill="${T}"/><circle cx="${50 + d}" cy="${y}" r="${r}" fill="${T}"/>`;
const sobrancelhas = (y, d, i = 0, cor = T) =>
  `<path d="M${50 - d - 5} ${y + i}L${50 - d + 4} ${y - i}M${50 + d + 5} ${y + i}L${50 + d - 4} ${y - i}" stroke="${cor}" stroke-width="2.6" stroke-linecap="round" fill="none"/>`;
const nariz = (y = 50) => `<path d="M50 ${y}q4 6-1 7" fill="none" ${fino}/>`;
const cabeca = (pele, rx = 18, ry = 21, cy = 48) =>
  `<path d="M42 62v14h16V62z" fill="${pele}" ${tr}/><ellipse cx="50" cy="${cy}" rx="${rx}" ry="${ry}" fill="${pele}" ${tr}/>`;
const ombros = (cor) => `<path d="M12 104c0-20 14-31 30-33q8 8 16 0c16 2 30 13 30 33z" fill="${cor}" ${tr}/>`;

const PESSOAS = {
  zuleica: () => `
    <g fill="#241327" ${tr}><circle cx="30" cy="42" r="14"/><circle cx="70" cy="42" r="14"/><circle cx="36" cy="27" r="14"/><circle cx="64" cy="27" r="14"/><circle cx="50" cy="21" r="14"/><circle cx="28" cy="58" r="10"/><circle cx="72" cy="58" r="10"/></g>
    <path d="M28 40q8-22 22-20q14-2 22 20l-4 16H32z" fill="#241327"/>
    ${ombros('#e0315f')}${cabeca('#9a5636')}
    <path d="M31 104q2-22 11-32 8 9 16 0 9 10 11 32" fill="#9a5636" ${tr}/><path d="M30 92q20 12 40 0v14H30z" fill="#e0315f" ${tr}/>
    <path d="M33 40q8-14 17-13 9-1 17 13-8-7-17-7t-17 7z" fill="#241327"/>
    <path d="M37 47q5-5 9 0M54 47q4-5 9 0" fill="none" ${tr}/>${sobrancelhas(39, 9, -1)}${nariz()}
    <path d="M42 60q4-3 8 0 4-3 8 0-8 9-16 0z" fill="#ff3b5c" ${fino}/>
    <circle cx="30" cy="60" r="4.5" fill="none" stroke="#ffd24a" stroke-width="2.6"/><circle cx="70" cy="60" r="4.5" fill="none" stroke="#ffd24a" stroke-width="2.6"/>
    <g transform="translate(69 24)" ${fino}><g fill="#ffd24a"><circle cx="0" cy="-6" r="4.6"/><circle cx="6" cy="-1.5" r="4.6"/><circle cx="3.6" cy="5" r="4.6"/><circle cx="-3.6" cy="5" r="4.6"/><circle cx="-6" cy="-1.5" r="4.6"/></g><circle r="3" fill="#ff7a3c"/></g>`,
  barto: () => `
    ${ombros('#fffaf0')}${cabeca('#d79a6c', 22, 21, 50)}
    <path d="M36 74l14 10 14-10 4 8-18 12-18-12z" fill="#e4503a" ${tr}/>
    <path d="M27 38q-10-22 12-24 11-8 22 0 22 2 12 24z" fill="#fffaf0" ${tr}/><path d="M27 34h46v8H27z" fill="#e4503a" ${tr}/>
    <path d="M40 18v12M60 18v12" fill="none" ${fino}/>
    ${olhos(50, 9)}${sobrancelhas(45, 9, 1)}<circle cx="50" cy="55" r="4.4" fill="#c67f52" ${fino}/>
    <path d="M50 60q-7-3-13 1-5 3-9-2 1 9 10 9 8 0 12-5 4 5 12 5 9 0 10-9-4 5-9 2-6-4-13-1z" fill="#3a2230" ${fino}/>
    <circle cx="34" cy="57" r="3.4" fill="#ef8a6a" opacity=".6"/><circle cx="66" cy="57" r="3.4" fill="#ef8a6a" opacity=".6"/>`,
  // Capitã no barco, com a âncora no quepe; na estação ela é a chefe, com a roda e a faixa vermelha.
  jandira: () => `
    <path d="M28 40h44v32q-6 6-12 3H40q-6 3-12-3z" fill="#1c1626" ${tr}/>
    ${ombros('#16708a')}${cabeca('#b8714a')}
    <path d="M42 72l8 12 8-12 6 3-14 24-14-24z" fill="#fffaf0" ${tr}/><g fill="#ffd24a" ${fino}><circle cx="34" cy="90" r="3"/><circle cx="66" cy="90" r="3"/></g>
    <path d="M31 44q2-12 19-12t19 12v-9H31z" fill="#1c1626"/>
    <path d="M27 30q-3-16 23-17 26 1 23 17z" fill="#fffaf0" ${tr}/><path d="M29 28h42v8H29z" fill="${naEstacao() ? '#c9362c' : '#16708a'}" ${tr}/><path d="M28 36q22-6 44 0-6 7-22 7t-22-7z" fill="#1c1626" ${tr}/>
    <g transform="translate(50 21)" fill="none" stroke="#e0a020" stroke-width="2.2" stroke-linecap="round">${naEstacao() ? '<circle r="5"/><path d="M-5 0H5M0-5V5M-11-2h4M7-2h4M-10 2h3M7 2h3" stroke-width="1.8"/>' : '<circle cy="-4" r="1.8"/><path d="M0-2V5M-5 1q0 5 5 5t5-5"/>'}</g>
    ${olhos(50)}${nariz(51)}<path d="M43 62q8 4 14-1" fill="none" ${tr}/>`,
  tico: () => `
    ${ombros('#3f5f8a')}${cabeca('#e9b184', 16, 21)}
    <path d="M30 76v28M70 76v28" stroke="#27405f" stroke-width="8"/><circle cx="30" cy="88" r="3" fill="#ffd24a" ${fino}/><circle cx="70" cy="88" r="3" fill="#ffd24a" ${fino}/>
    <path d="M42 73q8 8 16 0l3 7q-11 8-22 0z" fill="#ff7a1f" ${tr}/>
    <path d="M32 44q-6-10 1-18 0-10 12-8 6-8 14-1 10 0 9 10 6 8 0 17-2-9-8-11-10 2-20 0-6 2-8 11z" fill="#b4481c" ${tr}/>
    <path d="M32 35h36" stroke="#3a2230" stroke-width="5"/><g fill="#8fd8e8" ${tr}><circle cx="41" cy="34" r="7.5"/><circle cx="59" cy="34" r="7.5"/></g><path d="M37 33l4-4M55 33l4-4" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
    ${olhos(50, 7.5)}${nariz(51)}<path d="M42 61q8 7 16 0z" fill="#fff" ${fino}/>
    <g fill="#b4623a"><circle cx="38" cy="55" r="1"/><circle cx="41" cy="57" r="1"/><circle cx="62" cy="55" r="1"/><circle cx="59" cy="57" r="1"/></g>
    <path d="M60 64l7-5M62 67l5-3" stroke="#3a2230" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>`,
  quiteria: () => `
    <circle cx="50" cy="16" r="11" fill="#f1ecf5" ${tr}/><path d="M29 52q-4-30 21-30t21 30l-5 8H34z" fill="#f1ecf5" ${tr}/>
    ${ombros('#7d5cc6')}${cabeca('#7a4630')}
    <path d="M31 44q4-15 19-15t19 15q-8-8-19-8t-19 8z" fill="#f1ecf5" ${tr}/>
    <path d="M28 76q22 16 44 0l4 7q-4 7-8 2-3 8-8 3-4 7-10 2-6 5-10-2-5 5-8-3-4 5-8-2z" fill="#fffaf0" ${tr}/><g fill="#7d5cc6"><circle cx="36" cy="84" r="1.6"/><circle cx="45" cy="87" r="1.6"/><circle cx="55" cy="87" r="1.6"/><circle cx="64" cy="84" r="1.6"/></g>
    <g fill="#fff" fill-opacity=".25" stroke="#ffd24a" stroke-width="2.4"><circle cx="41" cy="50" r="7.5"/><circle cx="59" cy="50" r="7.5"/><path d="M48 49q2-2 4 0"/></g>
    ${olhos(50, 9, 2)}<path d="M36 41q5-3 9 0M55 41q4-3 9 0" fill="none" stroke="#f1ecf5" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M49 54q4 5 0 6" fill="none" ${fino}/><path d="M43 64q7 3 14 0M34 58q1 4 4 6M66 58q-1 4-4 6" fill="none" ${fino}/>`,
  evaristo: () => `
    ${ombros('#2f7d57')}<path d="M36 40q-8-1-7 6-4 5 1 9 0 6 7 5zM64 40q8-1 7 6 4 5-1 9 0 6-7 5z" fill="#c3c8d6" ${tr}/>${cabeca('#f3cba6', 18, 23, 46)}
    <path d="M38 74l12 8 12-8v28H38z" fill="#fffaf0" ${tr}/><path d="M50 80l-12-6v12zM50 80l12-6v12z" fill="#ffb52e" ${tr}/><circle cx="50" cy="80" r="3" fill="#ffb52e" ${fino}/>
    <path d="M42 27q8-3 13 1" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>
    ${olhos(46)}${sobrancelhas(38, 9, -2, '#5d6273')}<circle cx="59" cy="46" r="7.4" fill="#fff" fill-opacity=".3" stroke="#ffd24a" stroke-width="2.4"/><path d="M66 49q5 12-1 24" fill="none" stroke="#ffd24a" stroke-width="1.6"/>
    <path d="M50 49l-3 8h5" fill="none" ${fino}/><path d="M37 60q6-3 13-1 7-2 13 1-3 4-7 4l-6 15-6-15q-4 0-7-4z" fill="#8d93a5" ${tr}/>`,
  nina: () => `
    <path d="M26 66q-5-45 24-45t24 45q-5 5-12 3H38q-7 2-12-3z" fill="#2a1a2e" ${tr}/>
    ${ombros('#fffaf0')}<path d="M21 85h58M16 94h68" stroke="#2b3f77" stroke-width="4.400"/>${cabeca('#f3c79e', 17, 20, 49)}
    <path d="M31 50q-1-21 19-21t19 21q-3-8-8-10-11 4-22 0-5 2-8 10z" fill="#2a1a2e" ${tr}/>
    <path d="M27 33q-7-17 16-20 27-3 32 12 2 9-6 10-20-7-42-2z" fill="#ffc531" ${tr}/><path d="M50 12q0-5 5-6" fill="none" ${tr}/><path d="M36 20q7-4 15-3" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" opacity=".6"/>
    ${olhos(50, 8)}<path d="M38 46q3-2 6 0M56 46q3-2 6 0" fill="none" ${fino}/>${nariz(52)}<path d="M43 61q7 6 14 0" fill="none" ${tr}/>
    <circle cx="37" cy="57" r="3.200" fill="#ef8a6a" opacity=".55"/><circle cx="63" cy="57" r="3.200" fill="#ef8a6a" opacity=".55"/>
    <path d="M35 73l5 15M65 73l-5 15" stroke="${T}" stroke-width="4"/><rect x="34" y="84" width="32" height="20" rx="3" fill="#4a4160" ${tr}/><rect x="38" y="80" width="9" height="5" fill="#dfe6ee" ${fino}/><circle cx="50" cy="95" r="7.500" fill="#dfe6ee" ${tr}/><circle cx="50" cy="95" r="4" fill="#2b9db0" ${fino}/><circle cx="61" cy="89" r="1.800" fill="#ffd24a"/>`,
  zeca: () => `
    ${ombros('#2f9c8f')}<path d="M39 73l11 17 11-17z" fill="#8a5434" ${tr}/><path d="M39 71l-7 6 8 13 10 0zM61 71l7 6-8 13-10 0z" fill="#3fb8a8" ${tr}/>
    ${cabeca('#8a5434', 18, 21, 51)}
    <path d="M32 54q0 20 18 20t18-20q-3 6-8 5-10-6-20 0-5 1-8-5z" fill="#ece6ea" ${tr}/><path d="M44 65q6 4 12 0" fill="none" ${tr}/>
    ${olhos(50, 8)}<path d="M37 45q4-3 8-1M55 44q4-2 8 1" stroke="#ece6ea" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M47 53q-2 6 3 6t3-6" fill="#9b6240" ${fino}/>
    <path d="M32 32q-1-22 18-22t18 22z" fill="#efc46d" ${tr}/><path d="M32 25h36l1 8H31z" fill="#d9473a" ${tr}/>
    <path d="M10 38q5-10 40-10t40 10q-9 6-40 6T10 38z" fill="#efc46d" ${tr}/><path d="M17 37q8-5 33-5t33 5M26 40q12 1.500 24 1.500T74 40" fill="none" stroke="#b98a35" stroke-width="1.600"/>
    <path d="M62 29q7-1 7-7M69 22q3 1 2 5" fill="none" stroke="${T}" stroke-width="2.200" stroke-linecap="round"/>`,
};

// ----------------------------------------------------------------- objetos

// Os códigos vêm da primeira versão das cartas; mudar quebraria partidas em andamento.
const OBJETOS = {
  serrote: `<path d="M8 66L70 30l8 14-58 34z" fill="#dfe6ee" ${tr}/><path d="M20 78l4 5 2-8 5 4 2-8 5 4 2-8 5 4 2-8 5 4 2-8 5 4 2-8 5 4 2-8" fill="none" ${tr}/><path d="M66 26q14-12 24-2t0 24q-10 6-16-4z" fill="#c4702c" ${tr}/><ellipse cx="80" cy="35" rx="6" ry="4.5" transform="rotate(-30 80 35)" fill="#f7e6c4" ${tr}/>`,
  rede: `<g fill="none" stroke-linecap="round"><g stroke="${T}" stroke-width="13"><ellipse cx="46" cy="56" rx="32" ry="24"/><ellipse cx="46" cy="50" rx="25" ry="17"/><path d="M70 66q18 4 20 20"/></g><g stroke="#d9a860" stroke-width="8"><ellipse cx="46" cy="56" rx="32" ry="24"/><ellipse cx="46" cy="50" rx="25" ry="17"/><path d="M70 66q18 4 20 20"/></g><path d="M17 50l5 6M22 70l7 3M40 78l6 4M62 75l6-4M75 60l5-5M30 34l5-5M55 30l7 2M84 74l6-2" stroke="#8d5f2b" stroke-width="2.4"/></g><path d="M38 28h17v14H38z" fill="#e4503a" ${tr}/>`,
  carrinho: `<g transform="rotate(42 50 50)"><rect x="45" y="-6" width="10" height="68" rx="4" fill="#c98a45" ${tr}/><rect x="36" y="-9" width="28" height="9" rx="4" fill="#7a4a2c" ${tr}/><path d="M45 52q-13 8-12 24 1 26 17 30 16-4 17-30 1-16-12-24z" fill="#e4503a" ${tr}/><path d="M34 74h32M34 84h32" stroke="#fffaf0" stroke-width="5"/><path d="M50 56v44" fill="none" ${fino}/></g>`,
  farinha: `<path d="M40 10h20v12H40z" fill="#c98a45" ${tr}/><path d="M38 22h24v14q18 8 18 28v18q0 10-10 10H30q-10 0-10-10V64q0-20 18-28z" fill="#5fbf7a" ${tr}/><path d="M22 60q14-6 28 0t28 0v22q0 8-8 8H30q-8 0-8-8z" fill="#2f8f55"/><rect x="29" y="50" width="42" height="33" rx="3" fill="#fff8e6" ${tr}/><path d="M50 54q-11 0-11 10 0 5 4 7v5h14v-5q4-2 4-7 0-10-11-10z" fill="${T}"/><circle cx="45.500" cy="64" r="2.800" fill="#fff8e6"/><circle cx="54.500" cy="64" r="2.800" fill="#fff8e6"/>`,
  guardachuva: `<path d="M30 30q0-24 20-24t20 24" fill="none" ${tr} stroke-width="4"/><path d="M36 24h28l6 12H30z" fill="#d9473a" ${tr}/><path d="M32 36h36q10 18 0 40H32q-10-22 0-40z" fill="#fff3c0" ${tr}/><path d="M50 44q13 14 7 24-7 7-14 0-6-10 7-24z" fill="#ff9a3c" ${fino}/><path d="M50 57q5 6 2 11h-4q-3-5 2-11z" fill="#ffe27a"/><path d="M26 76h48l5 16H21z" fill="#d9473a" ${tr}/><path d="M38 36q-7 20 0 40M62 36q7 20 0 40" fill="none" ${fino}/>`,
  cobertor: `<g transform="rotate(-38 50 50)"><path d="M34 40h58q12 2 14 12-20 12-50 9H34z" fill="#e6edf3" ${tr}/><path d="M42 47h50" stroke="#fff" stroke-width="4" stroke-linecap="round"/><rect x="-8" y="39" width="42" height="21" rx="8" fill="#a65c2a" ${tr}/><rect x="30" y="36" width="8" height="28" rx="3" fill="#ffd24a" ${tr}/><circle cx="4" cy="49.500" r="2.800" fill="#ffd24a"/><circle cx="19" cy="49.500" r="2.800" fill="#ffd24a"/></g>`,
};

// ----------------------------------------------------------------- cômodos

// Cenas das cartas. Origem no meio do piso; de -62 a 0 na altura, 150 de largura.
const COMODOS = {
  comando: { parede: '#ffd98a', arte: `
    <rect x="-68" y="-46" width="136" height="24" rx="3" fill="#25356b" ${fino}/><path d="M-34-46v24M0-46v24M34-46v24" ${fino}/><circle cx="-50" cy="-37" r="4" fill="#fff3c9"/><path d="M8-30l3-6 3 6-6-4h7zM40-28l2-4 2 4" stroke="#fff3c9" fill="none"/>
    <rect x="-66" y="-16" width="34" height="16" fill="#a4582a" ${fino}/><path d="M-62-16l4-5h24l-3 5z" fill="#fffaf0" ${fino}/><path d="M36-14h30v14H36z" fill="#a4582a" ${fino}/><circle cx="51" cy="-19" r="6" fill="#ffd24a" ${fino}/><path d="M51-23v4l3 2" fill="none" ${fino}/>
    <g transform="translate(0 -21)"><g stroke="${T}" stroke-width="6" stroke-linecap="round"><path d="M0-20V20M-20 0H20M-14-14L14 14M14-14L-14 14"/></g><g stroke="#c4702c" stroke-width="3" stroke-linecap="round"><path d="M0-20V20M-20 0H20M-14-14L14 14M14-14L-14 14"/></g><circle r="13" fill="none" stroke="${T}" stroke-width="7"/><circle r="13" fill="none" stroke="#c4702c" stroke-width="3.6"/><circle r="4" fill="#ffd24a" ${fino}/></g>` },
  mirante: { parede: '#1d2a5e', arte: `
    <circle cx="44" cy="-44" r="9" fill="#fff3c9"/><circle cx="40" cy="-46" r="8" fill="#1d2a5e"/><g fill="#fff3c9"><circle cx="-60" cy="-52" r="1.3"/><circle cx="-34" cy="-38" r="1.2"/><circle cx="-6" cy="-54" r="1.4"/><circle cx="20" cy="-34" r="1.1"/><circle cx="66" cy="-30" r="1.2"/><circle cx="-52" cy="-30" r="1.1"/></g>
    <path d="M-74-20q20-10 40-2t40-3 68 2V0H-74z" fill="#16204a"/>
    <g transform="translate(2 -24)"><path d="M0 2L-9 24M0 2L9 24M0 2V24" stroke="${T}" stroke-width="4" stroke-linecap="round"/><path d="M0 2L-9 24M0 2L9 24M0 2V24" stroke="#c4702c" stroke-width="1.6"/><g transform="rotate(-24)"><rect x="-20" y="-5" width="24" height="9" fill="#ffd24a" ${fino}/><rect x="2" y="-7" width="20" height="13" fill="#e0a020" ${fino}/><rect x="-26" y="-3" width="7" height="5" fill="#3b3350" ${fino}/></g></g>
    <path d="M-76-13H76M-76-6H76" stroke="#fffaf0" stroke-width="2"/><path d="M-70-15V0M-46-15V0M-22-15V0M26-15V0M50-15V0M70-15V0" stroke="#fffaf0" stroke-width="2.6"/>
    <path d="M-62 0v-9h24V0M-62-9l-5-12" fill="none" stroke="${T}" stroke-width="5" stroke-linecap="round"/><path d="M-62 0v-9h24V0M-62-9l-5-12" fill="none" stroke="#e4503a" stroke-width="2.4" stroke-linecap="round"/>` },
  palco: { parede: '#5c1f45', arte: `
    <path d="M-20-62L-44-6H4zM20-62L-4-6h48z" fill="#ffe9a8" opacity=".25"/>
    <path d="M-76-62h30q2 30-14 56h-16zM76-62H46q-2 30 14 56h16z" fill="#d8344a" ${fino}/><path d="M-66-60q0 30-6 52M-56-60q0 28-10 50M66-60q0 30 6 52M56-60q0 28 10 50" fill="none" ${fino}/>
    <path d="M-76-62H76v7q-9.500 8-19 0-9.500 8-19 0-9.500 8-19 0-9.500 8-19 0-9.500 8-19 0-9.500 8-19 0-9.500 8-19 0-9.500 8-19 0z" fill="#ffb52e" ${fino}/>
    <rect x="-52" y="-7" width="104" height="7" fill="#a4582a" ${fino}/>
    <path d="M0-8V-34" stroke="${T}" stroke-width="4"/><path d="M0-8V-34" stroke="#dfe6ee" stroke-width="1.6"/><ellipse cx="0" cy="-37" rx="4.500" ry="6" fill="#dfe6ee" ${fino}/><path d="M-8-7H8" stroke="${T}" stroke-width="3"/>
    <g transform="translate(29 -17)"><rect x="-15" y="-9" width="9" height="18" rx="2" fill="#2b9db0" ${fino}/><path d="M-6-9l3 2 3-2 3 2 3-2V9l-3-2-3 2-3-2-3 2z" fill="#fffaf0" ${fino}/><rect x="6" y="-9" width="9" height="18" rx="2" fill="#2b9db0" ${fino}/></g>
    <path d="M-38-7v-14q8-4 12 0V-7M-38-14h12" fill="none" stroke="#ffd24a" stroke-width="2.600"/>` },
  camarotes: { parede: '#f3b98f', arte: `
    <g fill="#25356b" stroke="#fffaf0" stroke-width="3.400"><circle cx="-46" cy="-44" r="8"/><circle cx="46" cy="-44" r="8"/></g><circle cx="-46" cy="-44" r="10" fill="none" ${fino}/><circle cx="46" cy="-44" r="10" fill="none" ${fino}/><path d="M-51-46l5-3M41-46l5-3" stroke="#fff3c9" stroke-width="1.600"/>
    <g ${fino}><path d="M-72-28v28M-20-28V0" stroke-width="4"/><rect x="-70" y="-13" width="49" height="8" fill="#2b9db0"/><rect x="-68" y="-18" width="15" height="6" rx="3" fill="#fffaf0"/><rect x="-70" y="-30" width="49" height="5" fill="#a4582a"/>
    <path d="M72-28v28M20-28V0" stroke-width="4"/><rect x="21" y="-13" width="49" height="8" fill="#ff7a3c"/><rect x="53" y="-18" width="15" height="6" rx="3" fill="#fffaf0"/><rect x="21" y="-30" width="49" height="5" fill="#a4582a"/>
    <rect x="-13" y="-48" width="26" height="48" rx="3" fill="#7d5cc6"/><rect x="-8" y="-42" width="16" height="15" rx="2" fill="#b79cf2"/><circle cx="8" cy="-20" r="1.800" fill="#ffd24a"/></g>` },
  farmacia: { parede: '#bfe3c0', arte: `
    <g ${fino}><rect x="-70" y="-50" width="58" height="50" fill="#a4582a"/><path d="M-70-34h58M-70-17h58"/>
    <g><rect x="-65" y="-44" width="8" height="10" rx="2" fill="#e4503a"/><rect x="-53" y="-47" width="7" height="13" rx="2" fill="#2b9db0"/><circle cx="-38" cy="-39" r="5" fill="#ffd24a"/><rect x="-28" y="-45" width="9" height="11" rx="2" fill="#7d5cc6"/>
    <circle cx="-61" cy="-22" r="5" fill="#7ed07e"/><rect x="-50" y="-29" width="8" height="12" rx="2" fill="#fffaf0"/><rect x="-37" y="-27" width="8" height="10" rx="2" fill="#ff7a3c"/><rect x="-25" y="-30" width="7" height="13" rx="2" fill="#2b9db0"/>
    <rect x="-64" y="-12" width="20" height="12" fill="#c98a45"/><rect x="-38" y="-12" width="20" height="12" fill="#c98a45"/></g>
    <rect x="2" y="-16" width="68" height="16" fill="#fffaf0"/><path d="M36-12v8M32-8h8" stroke="#2f7d57" stroke-width="3.400"/>
    <path d="M10-27h16q0 11-8 11t-8-11z" fill="#dfe6ee"/><path d="M20-27l8-11" stroke-width="3.400"/><path d="M52-16l-6 0 3-9v-9h6v9l3 9z" fill="#7ed07e"/></g>
    <path d="M50-38q4-5 0-9M55-40q4-5 0-9" stroke="#2f7d57" stroke-width="1.800" fill="none" stroke-linecap="round"/>` },
  cozinha: { parede: '#ffe2a6', arte: `
    <path d="M-72-52H72" stroke="${T}" stroke-width="2.600"/><g ${fino}><path d="M-56-52v6M-34-52v6M-10-52v6"/><circle cx="-56" cy="-40" r="7" fill="#3b3350"/><circle cx="-34" cy="-39" r="8" fill="#c4702c"/><path d="M-10-46v14" stroke-width="3"/><ellipse cx="-10" cy="-31" rx="4" ry="5" fill="#dfe6ee"/>
    <rect x="-70" y="-24" width="46" height="24" fill="#3b3350"/><rect x="-62" y="-17" width="22" height="13" rx="2" fill="#ff7a3c"/><path d="M-57-5q2-9 6-5 3-6 6 5" fill="#ffd24a"/><path d="M-62-24h20v-9h-20z" fill="#2b9db0"/><path d="M-66-31h4M-42-31h4"/>
    <path d="M2-13h68M8-13V0M64-13V0" stroke-width="4"/><rect x="2" y="-17" width="68" height="5" fill="#c4702c"/>
    <path d="M12-17q0-9 14-9t14 9z" fill="#fffaf0"/><path d="M18-27q2-7 6-3 4-6 6 1 6-2 4 5" fill="#7ed07e"/><path d="M48-18q-2-14 6-16 2 0 2 3 5 1 6 12z" fill="#ffd24a"/></g>
    <path d="M-56-37q-3-5 1-8M-48-37q-3-5 1-8" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".9"/>` },
  maquinas: { parede: '#c98468', arte: `
    <g ${fino}><path d="M-76-50h40v14M76-54H40v18" fill="none" stroke-width="7"/><path d="M-76-50h40v14M76-54H40v18" fill="none" stroke="#ffb52e" stroke-width="3.400"/>
    <rect x="-66" y="-36" width="70" height="36" rx="14" fill="#8a3324"/><path d="M-48-36V0M-14-36V0"/><circle cx="-31" cy="-20" r="9" fill="#3b3350"/><path d="M-37-16q2-9 6-6 4-6 6 6z" fill="#ffb52e"/>
    <circle cx="18" cy="-46" r="9" fill="#fffaf0"/><path d="M18-46l5-4" stroke="#e4503a" stroke-width="2.600"/></g>
    <g transform="translate(44 -20)"><g stroke="${T}" stroke-width="10"><path d="M0-19V19M-19 0H19M-13.500-13.500L13.500 13.500M13.500-13.500L-13.500 13.500"/></g><g stroke="#dfe6ee" stroke-width="6"><path d="M0-17.500V17.500M-17.500 0H17.500M-12.500-12.500L12.500 12.500M12.500-12.500L-12.500 12.500"/></g><circle r="13" fill="#dfe6ee" ${fino}/><circle r="5" fill="#8a3324" ${fino}/></g>` },
  porao: { parede: '#5a4a6e', arte: `
    <path d="M0-62v10" ${fino}/><path d="M-6-52h12l3 8H-9z" fill="#ffd24a" ${fino}/><path d="M-9-44h18l26 44h-70z" fill="#ffe9a8" opacity=".22"/>
    <g ${fino}><rect x="-70" y="-26" width="32" height="26" fill="#c98a45"/><path d="M-70-26l32 26M-38-26l-32 26"/><rect x="-62" y="-48" width="26" height="22" fill="#c4702c"/><path d="M-62-37h26M-49-48v22"/>
    <path d="M-30 0q-7-15 0-30h22q7 15 0 30z" fill="#a4582a"/><path d="M-33-9h28M-33-21h28" stroke="#dfe6ee" stroke-width="2.600"/>
    <path d="M12 0q-6-14 4-20h16q10 6 4 20z" fill="#f2e2bd"/><path d="M17-20q-3-6 2-8h10q5 2 2 8z" fill="#f2e2bd"/><path d="M42 0v-14h28V0z" fill="#2b9db0"/><path d="M42-14q0-9 14-9t14 9z" fill="#3ec1d3"/><rect x="53" y="-15" width="6" height="7" fill="#ffd24a"/></g>` },
};

/** A vítima. Não é carta nem jogador. */
export const CORONEL = `<svg viewBox="6 0 88 104" aria-hidden="true">${ombros('#f3ead6')}<path d="M37 73l13 26 13-26z" fill="#fffaf0" ${tr}/><path d="M50 79l-11-6v13zM50 79l11-6v13z" fill="#8e1f1c" ${tr}/>${cabeca('#e3a57f', 19, 21, 49)}
  <path d="M31 46q-4 10 1 18M69 46q4 10-1 18" stroke="#e9e6ee" stroke-width="6" stroke-linecap="round" fill="none"/>${olhos(47, 8)}${sobrancelhas(40, 9, -2, '#e9e6ee')}${nariz(49)}
  <path d="M50 58q-7-3-11 2-5 4-10-1 3 10 13 8 5 0 8-4 3 4 8 4 10 2 13-8-5 5-10 1-4-5-11-2z" fill="#f4f1f7" ${tr}/>
  <circle cx="58" cy="47" r="7" fill="#dff6f8" fill-opacity=".35" stroke="#e59a1f" stroke-width="2.600"/><path d="M64 51q6 12 0 24" fill="none" stroke="#e59a1f" stroke-width="1.700"/>
  <path d="M32 29q0-21 18-21t18 21z" fill="#fff8e6" ${tr}/><path d="M31 23h38l1 8H30z" fill="#3b3350" ${tr}/><path d="M16 34q5-5 34-5t34 5q-8 5-34 5t-34-5z" fill="#fff8e6" ${tr}/>
  <circle cx="75" cy="89" r="5.500" fill="#ffd24a" ${tr}/><path d="M72 76h6v8h-6z" fill="#e4503a" ${fino}/></svg>`;

// ------------------------------------------------------------------- cartas

export const retrato = (id, fundo = true) => {
  const s = carta(id);
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${fundo ? `<rect x="-20" width="140" height="100" fill="${s.cor}"/>` : ''}${PESSOAS[id]()}</svg>`;
};
/** O desenho que esta carta tem só no cenário em uso, se tiver. */
const daqui = (tipo, id) => (naEstacao() ? ESTACAO[tipo][id] : undefined);
/** Desenho de qualquer carta. */
export function figura(id) {
  const t = tipoDe(id);
  if (t === 'quem') return retrato(id);
  if (t === 'objeto') return `<svg viewBox="-6 -4 112 108" aria-hidden="true"><rect x="-30" y="-4" width="160" height="108" fill="#ffe2a6"/>${daqui('OBJETOS', id) ?? OBJETOS[id]}</svg>`;
  const c = daqui('COMODOS', id) ?? COMODOS[id];
  return `<svg viewBox="-76 -68 152 74" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect x="-120" y="-120" width="240" height="180" fill="${c.parede}"/>${c.arte}<path d="M-120 0H120V60H-120z" fill="#a4582a" ${tr}/></svg>`;
}

// -------------------------------------------------------------------- barco

/** A carranca do barco, símbolo do jogo: capa e verso das cartas. */
/** O envelope da solução: a aba abre e o lacre some (animação em estilo.css). */
export const ENVELOPE = `<svg class="envelope" viewBox="0 0 200 134" aria-hidden="true"><g stroke="#1b1230" stroke-width="5" stroke-linejoin="round"><path d="M5 8h190v121H5z" fill="#d9bf8c"/><path class="aba" d="M5 8h190L100 78z" fill="#f4e6c6"/><path d="M5 129 82 62q18-13 36 0l77 67z" fill="#ecd9ae"/><path d="M5 8l78 62L5 129zM195 8l-78 62 78 59z" fill="#e4cd9b"/><path class="aba frente" d="M5 8h190L100 84z" fill="#f4e6c6"/></g><g class="lacre"><circle cx="100" cy="78" r="17" fill="#e4503a" stroke="#1b1230" stroke-width="5"/><path d="M92 78l6 6 11-12" fill="none" stroke="#fff8e6" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`;

export const CARRANCA = `<svg viewBox="0 0 120 120" aria-hidden="true"><g ${tr}>
  <path d="M22 38Q18 8 60 8t38 30l8 22q-2 40-46 52Q16 100 14 60z" fill="#d8442f"/>
  <path d="M22 40Q10 30 12 14q16 2 22 14zM98 40q12-10 10-26-16 2-22 14z" fill="#1d6f8a"/>
  <path d="M36 12q24-10 48 0-4 14-24 14T36 12z" fill="#241327"/>
  <path d="M24 44q16-14 32 0-2 16-17 15T24 44zM64 44q16-14 32 0-1 14-15 15T64 44z" fill="#fffaf0"/>
  <circle cx="42" cy="48" r="6" fill="${T}"/><circle cx="78" cy="48" r="6" fill="${T}"/>
  <path d="M22 38q18-14 36 2M98 38q-18-14-36 2" fill="none" stroke="#241327" stroke-width="6"/>
  <path d="M52 52q8-6 16 0l6 14q-14 10-28 0z" fill="#ff7a3c"/><circle cx="54" cy="66" r="2.500" fill="${T}"/><circle cx="66" cy="66" r="2.500" fill="${T}"/>
  <path d="M24 74q36 12 72 0-4 28-36 32-32-4-36-32z" fill="#4a1020"/><path d="M28 76l6 12 7-9 7 11 6-10 6 11 6-11 6 10 7-11 7 9 6-12" fill="#fffaf0"/><path d="M42 98q18-12 36 0-8 7-18 8-10-1-18-8z" fill="#ff8fa3"/></g></svg>`;

/** Onde fica a placa de cada cômodo: na parede de cima, ou na de baixo se a porta está em cima. */
function placa(l, m) {
  const r = m.comodo(l.id), q = m.ponto(portaDe(l.id)), d = m.deitado, emBaixo = q.y < r.y && q.x > r.x && q.x < r.x + r.l;
  const alto = d ? 23 : 15, letra = d ? 16.5 : 11.5, largo = l.nome.length * letra * 0.56 + (d ? 20 : 13);
  const x = r.x + r.l / 2, y = emBaixo ? r.y + r.a - (d ? 8 : 2) : r.y + (d ? 9 : 3);
  return `<rect class="placa" x="${x - largo / 2}" y="${y - alto / 2}" width="${largo}" height="${alto}" rx="${d ? 5 : 3.500}"/><text class="placa" x="${x}" y="${y + letra * 0.34}" style="font-size:${letra}px">${l.nome}</text>`;
}

/**
 * O tabuleiro visto de cima. O fundo é uma imagem pronta (ver arte/); por cima
 * ficam os nomes, os pontos de toque (data-no) e as peças.
 */
export function barco(deitado) {
  const m = medidas(deitado), { L, A } = m, [bx, by] = m.sobra, R = deitado ? 14.5 : 10.5;
  const lanternas = Object.keys(VIZINHOS).filter((n) => !ehLugar(n)).map((n) => {
    const { x, y } = m.ponto(n);
    return `<g class="lanterna" data-no="${n}"><circle class="toque" cx="${x}" cy="${y}" r="26"/><circle class="halo" cx="${x}" cy="${y}" r="${R * 1.55}"/><circle class="bola" cx="${x}" cy="${y}" r="${R * 0.8}"/></g>`;
  }).join('');
  // A carranca fica na proa, no círculo do desenho do barco. O trem não tem.
  const [px, py, pt] = deitado ? [820, 300, 34] : [200, 21, 22], proa = cenario() === 'barco' ? CARRANCA.replace('<svg', `<svg x="${px - pt / 2}" y="${py - pt / 2}" width="${pt}" height="${pt}"`) : '';
  return `<svg class="barco" viewBox="0 0 ${L} ${A}" role="img" aria-label="Tabuleiro: ${doCenario().visto}, à noite">
    <image href="img/${cenario()}-${deitado ? 'tv' : 'celular'}.jpg" x="${-bx}" y="${-by}" width="${L + bx * 2}" height="${A + by * 2}"/>
    ${LUGARES.map((l) => { const r = m.comodo(l.id); return `<g class="comodo" data-no="${l.id}"><rect class="luz" x="${r.x}" y="${r.y}" width="${r.l}" height="${r.a}" rx="2"/>${placa(l, m)}</g>`; }).join('')}
    ${proa}${lanternas}<g class="peoes"></g></svg>`;
}

/** A peça: uma ficha com a cor do personagem atrás do busto inteiro. */
export const peao = (id) => `<g class="peao" data-quem="${id}"><rect x="-17" y="-14.500" width="38" height="37" rx="11" fill="#080418" opacity=".55"/><rect class="borda" x="-18" y="-18" width="36" height="36" rx="10"/>
  <clipPath id="ficha-${id}"><rect x="-15.500" y="-15.500" width="31" height="31" rx="7.500"/></clipPath>
  <g clip-path="url(#ficha-${id})"><rect x="-16" y="-16" width="32" height="32" fill="${carta(id).cor}"/><g transform="translate(-16 -15.500) scale(.32)">${PESSOAS[id]()}</g></g></g>`;


// As caras que os celulares mandam para a TV.
const cara = (cor, dentro) => `<svg viewBox="0 0 100 100" aria-hidden="true"><g stroke="${T}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" fill="none"><circle cx="50" cy="50" r="44" fill="${cor}"/>${dentro}</g></svg>`;
const olho = (x, y, r = 5.5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${T}" stroke="none"/>`;
export const CARAS = {
  riso: { nome: 'Rindo', arte: cara('#ffd24a', '<path d="M22 42q9-12 18 0M60 42q9-12 18 0"/><path d="M24 56h52q-3 27-26 27T24 56z" fill="#a5301f"/><path d="M34 73q16-9 32 0-6 10-16 10t-16-10z" fill="#ff8f86" stroke="none"/>') },
  susto: { nome: 'Assustado', arte: cara('#8fd3e8', `<circle cx="33" cy="42" r="12" fill="#fff"/><circle cx="67" cy="42" r="12" fill="#fff"/>${olho(33, 42, 4.5)}${olho(67, 42, 4.5)}<ellipse cx="50" cy="73" rx="10" ry="13" fill="#a5301f"/><path d="M20 23l12-5M80 23l-12-5"/>`) },
  duvida: { nome: 'Desconfiado', arte: cara('#ffb45c', `<path d="M20 35h24M57 27q11-8 23 1"/><path d="M22 46h20M58 46h20" stroke-width="4"/>${olho(36, 49)}${olho(72, 49)}<path d="M33 73q18-9 32 1"/>`) },
  mentira: { nome: 'Mentira!', arte: cara('#a9dd8f', `${olho(32, 40)}${olho(62, 40)}<path d="M24 28l15 4M70 28l-15 4"/><path d="M44 50q2-7 9-6l40-5q6 1 5 7t-7 6l-38 6q-9 0-9-8z" fill="#f0a07a"/><path d="M32 74q14 8 28 0"/>`) },
  raiva: { nome: 'Bravo', arte: cara('#f0705a', `<path d="M20 32l22 11M80 32L58 43"/>${olho(35, 51)}${olho(65, 51)}<path d="M30 76q20-17 40 0"/>`) },
  choro: { nome: 'Chorando', arte: cara('#ffd24a', '<path d="M22 44q9 8 18 0M60 44q9 8 18 0M24 32l14-5M76 32l-14-5"/><path d="M27 52q-8 14 0 19 8-5 0-19zM73 52q-8 14 0 19 8-5 0-19z" fill="#4fa9e0" stroke-width="3.5"/><path d="M38 78q12-13 24 0"/>') },
};
