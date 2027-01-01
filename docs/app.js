import { CARAS, CARRANCA, ENVELOPE, barco, figura, peao, retrato } from './arte.js';
import { CARTAS, LUGARES, OBJETOS, SUSPEITOS, TIPOS, carta, MAX_JOGADORES, MIN_JOGADORES } from './regras.js';
import { alcance, ehLugar, medidas, rotas } from './tabuleiro.js';
import { CanalSupabase, criarCofre } from './rede.js';
import { PONTOS, Partida, REACOES, TAMANHO_CODIGO, inicio } from './partida.js';
import { VERSOES, caso, comoFoi, porque } from './casos.js';
import { CENARIOS, cenario, doCenario, usarCenario } from './cenario.js';
import { qr } from './qr.js';
import { DURACAO, criarDado, face } from './dado.js';
import { criarSom } from './som.js';
import { criarVoz } from './voz.js';
import { criarPalco, foto, novidades } from './narrador.js';
import { montarAula } from './aula.js';

const $ = (s, el = document) => el.querySelector(s);
const app = $('#app'), folha = $('#folha');
const url = new URLSearchParams(location.search);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const codigoValido = (c) => new RegExp(`^[A-Z]{${TAMANHO_CODIGO}}$`).test(c);
const base = location.origin + location.pathname;

// ?aba=2 separa a memória, para testar vários jogadores no mesmo navegador.
const sufixo = url.get('aba') ?? '';
const guardado = {
  ler(k) { try { return JSON.parse(localStorage.getItem(`vapor.${k}${sufixo}`)); } catch { return null; } },
  gravar(k, v) { try { localStorage.setItem(`vapor.${k}${sufixo}`, JSON.stringify(v)); } catch { /* aba anônima */ } },
  apagar(k) { try { localStorage.removeItem(`vapor.${k}${sufixo}`); } catch { /* idem */ } },
};

// A TV guarda a mesa à parte: ela e um celular de teste podem estar no mesmo navegador.
const naTv = url.has('tv'), chavePartida = naTv ? 'partida.tv' : 'partida';
const p = new Partida({
  abrirCanal: (codigo, ouvir) => new CanalSupabase(codigo, ouvir),
  criarCofre,
  memoria: { ler: () => guardado.ler(chavePartida), gravar: (v) => guardado.gravar(chavePartida, v), apagar: () => guardado.apagar(chavePartida) },
  apresenta: naTv,
  aoMudar: () => pintar(),
  aoReagir: (id, qual) => mostrarCara(id, qual),
});

// Cada aparelho tem o seu mudo: na mesa com TV, dá para calar os celulares.
const chaveMudo = naTv ? 'mudo.tv' : 'mudo';
const som = criarSom({ mudo: guardado.ler(chaveMudo) === true, aoMudar: () => pintar() });
// Só a TV fala: vários celulares na mesma sala falariam em coro, fora de tempo.
const voz = criarVoz(som);

if (sufixo) Object.assign(window, { partida: p, som, voz }); // Só nos testes com várias abas.

/** Só mexe na página quando o conteúdo muda, para não cortar toques e animações. */
function poe(el, html) {
  if (!el || el._html === html) return false;
  el._html = html;
  el.innerHTML = html;
  return true;
}

// ----------------------------------------------------------------- textos

const nome = (id) => (id === p.eu?.id ? 'Você' : esc(p.pub?.jogadores.find((j) => j.id === id)?.nome ?? 'Alguém'));
const jog = (id) => p.pub.jogadores.find((j) => j.id === id);
const fraseTrio = (h) => `${carta(h.quem).nome}, com ${carta(h.objeto).com}, ${carta(h.lugar).em}`;
const trio = (h) => `<div class="trio">${figura(h.quem)}${figura(h.objeto)}${figura(h.lugar)}</div>`;
function resposta(h) {
  if (h.mostrou) return `${nome(h.mostrou)} mostrou uma carta${h.passaram.length ? `. ${lista(h.passaram)} não ${h.passaram.length > 1 ? 'tinham' : 'tinha'} nenhuma` : ''}.`;
  return 'Ninguém tinha nenhuma das três!';
}
const lista = (ids) => ids.map(nome).join(', ').replace(/, ([^,]*)$/, ' e $1');
/** Palpites e acusações. Partida começada em versão antiga ainda pode trazer 'porto', que saiu do jogo. */
const lances = (pub) => pub.historia.filter((h) => h.t !== 'porto');
/** Por que a partida acabou quando ninguém acertou: todos os outros erraram a acusação. */
const porqueSobrou = (id) => `Todos os outros acusaram errado e saíram da investigação. ${id === p.eu?.id ? 'Por isso você vence' : 'Quem sobra vence'}, mesmo sem ter descoberto a resposta.`;
function fala(h) {
  if (h.t === 'acusacao') return `<b>${nome(h.de)} acusou:</b> ${fraseTrio(h)}. ${h.certo ? 'Acertou!' : 'Errou e saiu da investigação.'}`;
  return `<b>${nome(h.de)}:</b> ${fraseTrio(h)}.<small>${resposta(h)}</small>`;
}
// A história e o placar da noite. Quem comanda por uma página antiga não manda o placar.
const historia = (s) => `<p class="historia">${comoFoi(s)} ${porque(s, p.mesa.caso)}</p>`;
const pontosDe = (id) => p.mesa.noite?.pontos[id] ?? 0;
const emPontos = (n) => `${n} ${n === 1 ? 'ponto' : 'pontos'}`;
const temPlacar = () => (p.mesa.noite?.partidas ?? 0) > 0;
/** Do primeiro ao último; empatados ficam no mesmo lugar. */
const placar = () => p.pub.jogadores.map((j) => ({ ...j, pontos: pontosDe(j.id) })).sort((a, b) => b.pontos - a.pontos)
  .map((j, _, todos) => ({ ...j, lugar: 1 + todos.filter((x) => x.pontos > j.pontos).length }));
const ganhou = (pub) => (pub.historia.some((h) => h.t === 'acusacao' && h.certo) ? PONTOS.resolveu : PONTOS.sobrou);
const listaPlacar = (mais) => (temPlacar() ? `<h3>Placar da noite</h3><ol class="placar">${placar().map((j) => `<li class="${mais && j.id === p.pub.vencedor ? 'venceu' : ''}">${retrato(j.quem)}<b>${nome(j.id).replace('Robô ', '')}</b><span>${j.pontos}${mais && j.id === p.pub.vencedor ? `<i>+${ganhou(p.pub)}</i>` : ''}</span></li>`).join('')}</ol>` : '');
function venceuNoite() {
  const topo = placar().filter((j) => j.lugar === 1);
  if (topo.length > 1) return `${lista(topo.map((j) => j.id))} empataram`;
  return `${nome(topo[0].id)} venceu a noite`;
}
const podeEncerrar = () => !!p.mesa.noite && !p.mesa.noite.fim && p.mesa.noite.partidas >= 2;
function fazendo(pub) {
  switch (pub.fase) {
    case 'rolar': return 'vai rolar o dado';
    case 'andar': return rolando() ? 'rola o dado' : `tirou ${pub.dado} e escolhe para onde ir`;
    case 'palpite': return `investiga ${carta(pub.pos[pub.jogadores[pub.vez].quem]).em}`;
    case 'mostrar': return `espera ${nome(pub.palpite.responde) === 'Você' ? 'você' : nome(pub.palpite.responde)} mostrar uma carta`;
    default: return 'está terminando a vez';
  }
}

// ------------------------------------------------------------------- capa

function telaInicio() {
  const convite = (url.get('sala') ?? '').toUpperCase();
  const veio = codigoValido(convite);
  return `<main class="pagina capa">
    <div class="carranca">${CARRANCA}</div><h1>Noite no Vapor</h1>
    <p class="chamada">Alguém foi morto no meio da viagem. Descubra quem foi, com o quê e onde.</p>
    ${p.aviso ? `<p class="aviso">${esc(p.aviso)}</p>` : ''}
    <label class="campo"><span>Seu nome</span><input id="nome" maxlength="14" autocomplete="nickname" enterkeyhint="done" value="${esc(guardado.ler('nome') ?? '')}"></label>
    ${veio ? `<button class="bt forte" data-faz="entrar" data-codigo="${convite}">Entrar na sala ${convite}</button><button class="bt" data-faz="criar">Criar outra sala</button>`
    : `<button class="bt forte" data-faz="criar">Criar sala</button><button class="bt" data-faz="pedircodigo">Entrar com código</button>`}
    <button class="bt" data-faz="sozinho">Jogar contra robôs</button>
    <div class="rodape"><button class="bt leve" data-faz="tv">Usar esta tela como TV</button><button class="bt leve" data-faz="regras">Como se joga</button></div>
  </main>`;
}

const elenco = () => {
  const eu = p.mesa.jogadores.find((j) => j.id === p.eu.id);
  return `<div class="elenco">${SUSPEITOS.map((s) => {
    const dono = p.mesa.jogadores.find((j) => j.quem === s.id);
    const preso = dono && !dono.robo && dono.id !== p.eu.id;
    return `<button data-faz="quem" data-id="${s.id}" class="${eu?.quem === s.id ? 'meu' : ''}" ${preso ? 'disabled' : ''} aria-label="${s.nome}, ${s.papel}">${retrato(s.id)}</button>`;
  }).join('')}</div>`;
};
/** Esta tela tem os botões da sala: a TV, quando ela comanda, ou o celular que criou a sala. */
const mando = () => (p.tv ? p.souDono : p.organizo);
/** O celular que comanda, ou nada quando é a TV. */
const organizador = () => p.mesa.jogadores.find((j) => j.id === p.organizador)?.nome;
const faltaGente = (n) => (n < MIN_JOGADORES ? `<p class="dica">São pelo menos três na mesa. Se faltar gente, ${n === MIN_JOGADORES - 1 ? 'entra um robô' : 'entram robôs'}.</p>` : '');
const muita = (js) => (js.length > 4 ? 'muita' : '');
const gente = () => `<ul class="gente ${muita(p.mesa.jogadores)}">${p.mesa.jogadores.map((j) => `<li>${retrato(j.quem)}<b>${esc(muita(p.mesa.jogadores) ? j.nome.replace('Robô ', '') : j.nome)}<small>${muita(p.mesa.jogadores) ? `${carta(j.quem).nome}${j.robo ? ', robô' : ''}` : `${carta(j.quem).nome}, ${carta(j.quem).papel}${j.id === p.organizador ? '. Organiza a sala' : ''}`}${temPlacar() ? ` · ${emPontos(pontosDe(j.id))}` : ''}</small></b>
  ${mando() && j.id !== p.eu?.id ? `<button class="tirar" data-faz="tirar" data-id="${j.id}" aria-label="Tirar ${esc(j.nome)}">×</button>` : ''}</li>`).join('')}</ul>`;

/** Onde a história acontece: quem organiza escolhe, os outros só veem. */
const escolhaCenario = () => `<div class="cenarios" role="group" aria-label="Cenário">${CENARIOS.map((c) => {
  const este = c.id === cenario(), dentro = `<img src="img/${c.id}-mini.jpg" alt="" width="320" height="150"><span><b>${c.nome}</b><small>${c.caso}</small></span>`;
  return mando() ? `<button data-faz="cenario" data-id="${c.id}" aria-pressed="${este}">${dentro}</button>` : este ? `<div class="este">${dentro}</div>` : '';
}).join('')}</div>`;

function telaSala() {
  const n = p.mesa.jogadores.length, solo = !p.canal;
  return `<main class="pagina">
    ${solo ? '<h1 style="font-size:44px">Contra robôs</h1>' : `<p class="dica" style="text-align:center">Código da sala</p><div class="codigao">${p.codigo}</div>
    <div class="linha"><button class="bt claro" data-faz="convidar">Convidar</button><button class="bt" data-faz="ajudatv">${p.temTv ? 'TV ligada' : 'Pôr na TV'}</button></div>`}
    <p class="dica">Escolha seu personagem</p>${elenco()}
    ${gente()}
    ${escolhaCenario()}
    ${p.organizo ? `<div class="linha">${n < MAX_JOGADORES ? '<button class="bt" data-faz="robo">Pôr robô</button>' : ''}<button class="bt forte" data-faz="comecar">Começar</button></div>
      ${faltaGente(n)}`
    : `<p class="dica" style="text-align:center">${organizador() ? `Esperando ${esc(organizador())} começar.` : 'A partida começa na TV.'}</p>`}
    <div class="rodape"><button class="bt leve" data-faz="sair">Sair da sala</button><button class="bt leve" data-faz="regras">Como se joga</button>${botaoSom('bt leve')}</div>
  </main>`;
}

/** Na TV, enquanto o navegador não libera o áudio, o botão pede o clique. */
function botaoSom(classe) {
  const falta = p.tv && !som.pronto && !som.mudo, ligado = !som.mudo && !falta;
  return `<button class="${classe} som ${falta ? 'claro' : ''}" data-faz="som" ${falta ? 'data-ligar="1"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9z" fill="currentColor"/><path d="${ligado ? 'M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12' : 'M16 9l5 6M21 9l-5 6'}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>${falta ? 'Ligar o som' : ligado ? 'Som ligado' : 'Sem som'}</button>`;
}

// ---------------------------------------------------------------- partida

/** Com a TV ligada o celular vira caderno; o barco fica a um toque. */
let verBarco = null;
const mostraBarco = () => verBarco ?? !p.temTv;

function telaJogo() {
  return `<div class="jogo"><header class="topo"></header><div class="centro"><div class="casco">${barco(false)}</div><div class="rolo" hidden></div><div class="dado" hidden></div></div>
    <section class="painel" aria-live="polite"></section>
    <nav class="abas ${p.canal ? 'quatro' : ''}"><button data-faz="caderno">Caderno</button><button data-faz="mao">Minhas cartas</button><button data-faz="diario">Palpites<i class="novos" hidden></i></button>${p.canal ? `<button class="reagir" data-faz="caras" aria-label="Mandar uma cara" aria-expanded="false">${CARAS.riso.arte}</button>` : ''}</nav>
    <div class="caras" hidden>${REACOES.map((r) => `<button data-faz="cara" data-id="${r}" aria-label="${CARAS[r].nome}">${CARAS[r].arte}</button>`).join('')}</div><div class="reacoes" aria-hidden="true"></div></div>`;
}

function pintarJogo() {
  const pub = p.pub, eu = p.eu.id, vez = pub.jogadores[pub.vez];
  const age = p.quemAge(), minha = vez.id === eu;
  const falta = segundos();
  poe($('.topo'), `<div class="rosto">${retrato(vez.quem)}</div><div class="quem"><b>${p.olhandoTv ? 'Olhe para a TV' : pub.fase === 'fim' ? 'Fim da partida' : minha ? 'Sua vez' : `Vez de ${nome(vez.id)}`}</b><small>${p.canal && !p.conectado ? 'Reconectando…' : `Rodada ${pub.rodada}`}</small></div>
    ${falta !== null ? `<span class="tempo ${falta <= 10 ? 'pouco' : ''}">${falta}</span>` : ''}
    <button class="mini" data-faz="trocarvista">${mostraBarco() ? 'Caderno' : doCenario().nome}</button><button class="mini" data-faz="menu" aria-label="Menu"><svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M2 4.5h16M2 10h16M2 15.5h16" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button>`);
  const barcoAberto = mostraBarco();
  $('.casco').hidden = !barcoAberto;
  $('.casco').style.height = '100%';
  const rolo = $('.rolo');
  rolo.hidden = barcoAberto;
  if (!barcoAberto) poe(rolo, caderno());
  pintarPeoes($('.centro .barco'), medidas(false));
  verDado(pub, minha);
  const escolhendo = pub.fase === 'andar' && age === eu && !p.acao && !rolando();
  acender($('.centro .barco'), escolhendo ? alcance(pub.pos[vez.quem], pub.dado) : []);
  poe($('.painel'), painel(pub, eu, vez, minha, age));
  folhasSozinhas(pub, eu, age);
  contarNovos(pub);
}

/** Quantos palpites dos outros chegaram desde a última olhada na lista. */
function contarNovos(pub) {
  const chave = `${p.mesa.sala}.${p.mesa.partida}`, todos = lances(pub), total = todos.length;
  let lidos = guardado.ler('lidos');
  if (lidos?.chave !== chave || aberta?.nome === 'diario') {
    const n = aberta?.nome === 'diario' ? total : 0;
    if (lidos?.chave !== chave || lidos.n !== n) guardado.gravar('lidos', lidos = { chave, n });
  }
  const n = todos.slice(lidos.n).filter((h) => h.de !== p.eu.id).length, el = $('.novos');
  el.hidden = !n;
  if (el.textContent !== String(n)) el.textContent = n;
}

const segundos = () => (p.prazo && p.pub?.fase !== 'fim' ? Math.max(0, Math.ceil((p.prazo - Date.now()) / 1000)) : null);

const TELINHA = '<svg viewBox="0 0 48 40" aria-hidden="true"><rect x="3" y="3" width="42" height="28" rx="4" fill="#2b9db0" stroke="#1b1230" stroke-width="4"/><path d="M16 37h16" stroke="#1b1230" stroke-width="4" stroke-linecap="round"/></svg>';
function painel(pub, eu, vez, minha, age) {
  if (p.olhandoTv) return `<div class="olhe">${TELINHA}<p>Olhe para a TV</p></div>`;
  if (pub.fase === 'fim') return `<button class="bt forte" data-faz="verfim">Ver a solução</button>`;
  if (minha && (rolando() || dado?.sacudindo || p.acao?.lance.t === 'rolar')) return `<p style="text-align:center">Rolando o dado…</p>`;
  if (p.acao) return '<p>Enviando sua jogada…</p>';
  if (age === eu && pub.fase === 'mostrar') return `<p>${nome(pub.palpite.de)} quer ver uma carta sua.</p><button class="bt forte" data-faz="mostrar">Escolher a carta</button>`;
  if (!minha) {
    const fora = jog(eu).fora ? '<p class="miudo">Você errou a acusação, mas continua mostrando cartas.</p>' : '';
    if (pub.palpite) return `<div class="trio">${figura(pub.palpite.quem)}${figura(pub.palpite.objeto)}${figura(pub.palpite.lugar)}</div><p><b>${nome(pub.palpite.de)}:</b> ${fraseTrio(pub.palpite)}. ${nome(pub.palpite.responde)} vai mostrar uma carta.</p>${fora}`;
    const h = lances(pub).pop();
    return `<p><b>${nome(vez.id)}</b> ${fazendo(pub)}.</p>${h ? `<div class="ultimo">${trio(h)}<p class="miudo">${fala(h)}</p></div>` : ''}${fora}`;
  }
  const onde = pub.pos[vez.quem];
  switch (pub.fase) {
    case 'rolar': return `${pub.chamado[eu] && ehLugar(onde) ? `<p>Chamaram você para cá. Dá para investigar ${carta(onde).em} sem rolar o dado.</p><div class="linha"><button class="bt claro" data-faz="ficar">Investigar aqui</button><button class="bt forte" data-faz="rolar">Rolar o dado</button></div>`
      : '<button class="bt forte" data-faz="rolar">Rolar o dado</button>'}<button class="bt" data-faz="acusar">Já sei quem foi: acusar</button>`;
    case 'andar': {
      const pode = alcance(onde, pub.dado);
      return `<div class="tirou"><div class="facinha" aria-label="Você tirou ${pub.dado}">${face(pub.dado)}</div><p style="flex:1">${pode.some(ehLugar) ? 'Os amarelos você alcança agora. Os outros, chega mais perto.' : 'Nenhum cômodo perto. Escolha para onde ir.'}</p><button class="bt leve" data-faz="ficar">Ficar</button></div>
        <div class="destinos">${LUGARES.filter((l) => l.id !== onde).map((l) => `<button class="${pode.includes(l.id) ? 'da' : ''}" data-faz="rumo" data-id="${l.id}">${l.nome}</button>`).join('')}</div>`;
    }
    case 'palpite': return `<p>Você está ${carta(onde).em}.</p><div class="linha"><button class="bt" data-faz="passar">Só olhar</button><button class="bt forte" data-faz="palpite">Dar um palpite</button></div>`;
    case 'mostrar': return `<p>${nome(pub.palpite.responde)} está escolhendo uma carta para mostrar a você.</p>`;
    default: {
      const h = lances(pub).pop(), u = p.priv?.ultima;
      const meu = h?.t === 'palpite' && h.de === eu && pub.dado !== undefined ? h : null;
      const diz = meu ? (meu.mostrou ? `${nome(meu.mostrou)} mostrou <b>${u && u.de === meu.mostrou ? carta(u.carta).nome : 'uma carta'}</b> a você.` : '<b>Ninguém tinha nenhuma das três!</b>') : 'Nada mais a fazer aqui.';
      return `<p>${diz}</p><div class="linha"><button class="bt" data-faz="acusar">Acusar</button><button class="bt forte" data-faz="passar">Encerrar a vez</button></div>`;
    }
  }
}

// ------------------------------------------------------------------- dado

let dado = null, rolagem = null, rolandoAte = 0;
const rolando = () => Date.now() < rolandoAte;

/**
 * Rola o dado uma vez por jogada, em todas as telas: na TV, se houver, e em
 * cada celular, para quem não está vendo a TV.
 */
function verDado(pub, minha) {
  const chave = `${p.mesa.sala}.${p.mesa.partida}.${pub.passo}`;
  if (rolagem === chave) return;
  const primeira = rolagem === null;
  rolagem = chave;
  // Abrir a tela no meio de uma vez não repete uma rolagem que já passou.
  if (pub.fase !== 'andar' || (primeira && !dado.sacudindo)) {
    if (pub.fase === 'fim' || (dado.sacudindo && !p.acao && pub.fase !== 'rolar')) dado.fim();
    else dado.soltar();
    return;
  }
  rolandoAte = Date.now() + DURACAO;
  setTimeout(pintar, DURACAO + 20);
  if (p.tv) { palco.abrirCaminho(); voz.falar(`dado.${pub.dado}`, DURACAO / 1000); }
  som.tocar('dado');
  dado.cair(pub.dado, `${minha ? 'Você' : nome(pub.jogadores[pub.vez].id)} tirou ${pub.dado}`, minha);
}

function pintarPeoes(svg, m) {
  const pub = p.pub, g = $('.peoes', svg), chave = `${p.mesa.sala}.${p.mesa.partida}`;
  if (g._chave !== chave) { g._chave = chave; g._passo = pub.andou?.passo; g.innerHTML = SUSPEITOS.map((s) => peao(s.id)).join(''); }
  const juntos = {};
  for (const s of SUSPEITOS) (juntos[pub.pos[s.id]] = juntos[pub.pos[s.id]] ?? []).push(s.id);
  const lugar = (no, id) => {
    const c = m.ponto(no), fila = juntos[no] ?? [id], i = Math.max(0, fila.indexOf(id)), dentro = ehLugar(no), k = m.peao;
    if (!dentro) return `translate(${c.x + (i - (fila.length - 1) / 2) * 13 * k}px, ${c.y}px) scale(${k})`;
    // Com mais de três no cômodo, as peças formam duas fileiras e encolhem até caber.
    const r = m.comodo(no), linhas = fila.length > 3 ? 2 : 1, porFila = Math.ceil(fila.length / linhas), linha = Math.floor(i / porFila);
    const e = Math.min(k, (r.l - 6) / (porFila * 38), (r.a - 8) / (linhas * 38)), nesta = Math.min(porFila, fila.length - linha * porFila);
    return `translate(${c.x + ((i % porFila) - (nesta - 1) / 2) * 38 * e}px, ${c.y + 18 * (k - e) - linha * 38 * e}px) scale(${e})`;
  };
  const davez = pub.fase === 'fim' ? null : pub.jogadores[pub.vez].quem;
  for (const el of g.children) {
    const id = el.dataset.quem;
    el.style.transform = lugar(pub.pos[id], id);
    el.classList.toggle('davez', id === davez);
  }
  const a = pub.andou;
  if (a && a.passo !== g._passo) {
    g._passo = a.passo;
    const el = $(`[data-quem="${a.quem}"]`, g);
    g.append(el);
    som.tocar('passos', 0, { n: a.caminho.length - 1 });
    el.animate?.(a.caminho.map((n) => ({ transform: lugar(n, a.quem) })), { duration: 260 * (a.caminho.length - 1) + 120, easing: 'ease-in-out' });
  }
}

function acender(svg, nos) {
  const chave = nos.join();
  if (svg._nos === chave) return;
  svg._nos = chave;
  svg.classList.toggle('escolhendo', nos.length > 0);
  svg.querySelectorAll('[data-no]').forEach((el) => el.classList.toggle('aceso', nos.includes(el.dataset.no)));
}

// ----------------------------------------------------------------- caderno

const chaveMarcas = () => `marcas.${p.mesa.sala}.${p.mesa.partida}`;
const marcas = () => (p._marcas?.chave === chaveMarcas() ? p._marcas : (p._marcas = { chave: chaveMarcas(), v: guardado.ler('marcas')?.chave === chaveMarcas() ? guardado.ler('marcas').v : {} })).v;

/** O que já é certo sem deduzir nada: minhas cartas, as que vi, as abertas e quem passou. */
function certezas() {
  const { pub, priv } = p, r = {};
  const poeMarca = (c, j, v) => { r[c] = r[c] ?? {}; if (!r[c][j]) r[c][j] = v; };
  const dono = (c, j, v) => { poeMarca(c, j, v); for (const o of pub.jogadores) poeMarca(c, o.id, '✗'); };
  if (!priv) return r;
  for (const c of priv.mao) dono(c, p.eu.id, '●');
  for (const v of priv.vistos) dono(v.carta, v.de, '✓');
  for (const c of pub.mesa) for (const j of pub.jogadores) poeMarca(c, j.id, '✗');
  for (const t in TIPOS) for (const c of TIPOS[t]) poeMarca(c.id, p.eu.id, '✗');
  for (const h of pub.historia) if (h.t === 'palpite') for (const j of h.passaram) for (const c of [h.quem, h.objeto, h.lugar]) poeMarca(c, j, '✗');
  return r;
}
const donoDe = (sei, c) => Object.keys(sei[c] ?? {}).find((j) => sei[c][j] === '●' || sei[c][j] === '✓') ?? (p.pub.mesa.includes(c) ? 'mesa' : null);

function caderno() {
  const sei = certezas(), m = marcas(), js = p.pub.jogadores;
  const grupo = (t, titulo) => `<tr class="grupo"><th colspan="${js.length + 1}">${titulo}</th></tr>${TIPOS[t].map((c) => {
    const d = donoDe(sei, c.id);
    return `<tr class="${d ? 'fora' : ''}"><th class="nome ${m[c.id] === '★' && !d ? 'palpita' : ''}"><button data-faz="estrela" data-id="${c.id}" ${d ? 'disabled' : ''}>${c.nome}${d === 'mesa' ? ' (aberta)' : ''}</button></th>${js.map((j) => {
      const certo = sei[c.id]?.[j.id], v = certo ?? m[`${c.id}.${j.id}`] ?? '';
      return `<td class="${{ '✓': 'sim', '✗': 'nao', '●': 'mao' }[v] ?? ''} ${j.id === p.eu.id ? 'meu' : ''}"><button data-faz="marca" data-id="${c.id}.${j.id}" ${certo ? 'disabled' : ''} aria-label="${c.nome}, ${esc(j.nome)}: ${{ '✓': 'tem', '✗': 'não tem', '?': 'talvez', '●': 'sua' }[v] ?? 'sem marca'}">${v}</button></td>`;
    }).join('')}</tr>`;
  }).join('')}`;
  return `<table class="caderno ${js.length > 6 ? 'cheio' : ''}"><thead><tr><th class="nome"></th>${js.map((j) => `<th>${retrato(j.quem)}<span>${j.id === p.eu.id ? 'Você' : esc(j.nome.replace('Robô ', ''))}</span></th>`).join('')}</tr></thead>
    <tbody>${grupo('quem', 'Quem foi?')}${grupo('objeto', 'Com o quê?')}${grupo('lugar', 'Onde foi?')}</tbody></table>`;
}

// ------------------------------------------------------------------ folhas

let aberta = null; // { nome, ...escolhas }
/** O que já foi escolhido não se perde ao fechar a folha ou ao ir olhar o caderno. */
let rascunho = null;
function escolhendoEm(nomeFolha) {
  const chave = `${p.mesa.sala}.${p.mesa.partida}.${p.pub.passo}.${nomeFolha}`;
  if (rascunho?.chave !== chave) rascunho = { nome: nomeFolha, chave };
  rascunho.certeza = false;
  return rascunho;
}
function abrir(nomeFolha, extra = {}) {
  aberta = ESCOLHAS.includes(nomeFolha) ? escolhendoEm(nomeFolha) : { nome: nomeFolha, ...extra };
  pintarFolha();
  if (!folha.open) { folha.showModal(); folha.focus(); } // Sem isto o primeiro botão abre com contorno, como se estivesse marcado.
  folha.scrollTop = 0; // Só vale com a folha aberta.
}
function fechar() { aberta = null; folha._html = null; if (folha.open) folha.close(); }
folha.addEventListener('close', () => { aberta = null; });
folha.addEventListener('click', (e) => { if (e.target === folha) fechar(); });

// Quem está escolhendo precisa das anotações: estas folhas trocam entre si por guias no alto.
const ESCOLHAS = ['palpite', 'acusar', 'mostrar'];
const CONSULTAS = { caderno: 'Caderno', mao: 'Cartas', diario: 'Palpites' };
/** As escolhas que valem agora. Se o tempo acabar, a folha não pode ficar na tela. */
const podeEscolher = (qual) => p.pub?.fase !== 'fim' && p.quemAge() === p.eu.id && !p.acao && (qual === 'acusar' ? ['rolar', 'agir'].includes(p.pub.fase) : p.pub.fase === qual);
/** A escolha que espera enquanto a pessoa consulta o caderno. */
const pendente = () => (aberta.volta && podeEscolher(aberta.volta) ? aberta.volta : ['palpite', 'mostrar'].find(podeEscolher));
function guias() {
  const em = ESCOLHAS.includes(aberta.nome) ? aberta.nome : aberta.nome in CONSULTAS ? pendente() : null;
  if (!em) return '';
  const guia = (id, texto, sim) => `<button data-faz="guia" data-id="${id}" data-volta="${em}" aria-pressed="${sim}">${texto}</button>`;
  return `<div class="guias">${guia(em, 'Escolher <i class="resta" hidden></i>', em === aberta.nome)}${Object.keys(CONSULTAS).map((c) => guia(c, CONSULTAS[c], c === aberta.nome)).join('')}</div>`;
}

const FOLHAS = {
  caderno: () => `<h2>Caderno</h2><p class="miudo">O que é certo já vem marcado. Toque para anotar o resto: ✗ não tem, ? talvez, ✓ tem. Toque no nome para destacar.</p><div style="margin:0 -14px">${caderno()}</div><div class="preso">${fechoConsulta()}</div>`,
  mao: () => `<h2>Minhas cartas</h2><div class="cartas">${p.priv.mao.map((c) => cartao(c)).join('')}</div>${p.pub.mesa.length ? `<h3>Abertas na mesa</h3><div class="cartas">${p.pub.mesa.map((c) => cartao(c)).join('')}</div>` : ''}
    ${p.priv.vistos.length ? `<h3>Cartas que você viu</h3><div class="cartas">${p.priv.vistos.map((v) => cartao(v.carta, { sei: nome(v.de) })).join('')}</div>` : ''}${fechoConsulta()}`,
  diario: () => `<h2>Palpites</h2>${lances(p.pub).length ? `<ul class="diario">${lances(p.pub).reverse().map((h) => `<li>${trio(h)}<div>${fala(h)}</div></li>`).join('')}</ul>` : '<p>Ninguém deu palpite ainda.</p>'}${fechoConsulta()}`,
  palpite: () => {
    const onde = p.pub.pos[p.pub.jogadores[p.pub.vez].quem], pronto = aberta.quem && aberta.objeto;
    return `<h2>${carta(onde).em[0].toUpperCase() + carta(onde).em.slice(1)}</h2><p>Quem matou o ${caso().vitima}, e com o quê?</p>${escolha('quem')}${escolha('objeto')}
      <div class="preso linha"><button class="bt" data-faz="fechar">Voltar</button><button class="bt forte" data-faz="mandarpalpite" ${pronto ? '' : 'disabled'}>${pronto ? `${carta(aberta.quem).nome}, com ${carta(aberta.objeto).com}` : 'Escolha os dois'}</button></div>`;
  },
  acusar: () => {
    const pronto = aberta.quem && aberta.objeto && aberta.lugar;
    return `<h2>Acusar</h2><p>Se acertar as três, você vence. Se errar, sai da investigação e só mostra cartas.</p>${escolha('quem')}${escolha('objeto')}${escolha('lugar')}
      <div class="preso linha"><button class="bt" data-faz="fechar">Voltar</button><button class="bt forte" data-faz="mandaracusacao" ${pronto ? '' : 'disabled'}>${aberta.certeza ? 'Confirmar acusação' : 'Acusar'}</button></div>`;
  },
  mostrar: () => { const h = p.pub.palpite; return `<h2>${nome(h.de)} pergunta</h2><p>${fraseTrio(h)}? Toque na carta que só ${nome(h.de)} vai ver.</p><div class="cartas">${p.priv.mostrar.map((c) => cartao(c, { faz: 'mostrarcarta' })).join('')}</div>`; },
  vista: () => `<h2>${nome(aberta.de)} mostrou</h2>${cartaVirando(aberta.carta, { classe: 'unica' })}<p>Só você viu. Já marquei no seu caderno.</p><button class="bt forte" data-faz="fechar">Entendi</button>`,
  caso: () => `<div class="caso"><small>Partida ${(p.mesa.noite?.partidas ?? 0) + 1} da noite</small><div class="item">${caso().arte}</div><h2>${caso().titulo}</h2><p>${caso().conta}</p><p><b>${caso().pergunta}</b></p><button class="bt forte" data-faz="fechar">Investigar</button></div>`,
  campeao: () => `<div class="caso"><h2>${venceuNoite()}!</h2><p>Foram ${p.mesa.noite.partidas} partidas nesta noite.</p></div>${listaPlacar()}
    ${p.organizo ? `<button class="bt forte" data-faz="comecar">Começar outra noite</button>${p.canal ? '<button class="bt" data-faz="voltarsala">Mudar jogadores ou cenário</button>' : ''}` : `<p>${organizador() ? `${esc(organizador())} pode começar outra noite.` : 'A próxima noite começa na TV.'}</p>`}<button class="bt leve" data-faz="sairmesmo">Sair</button>`,
  menu: () => `<h2>Menu</h2><p>${caso().titulo}: quem foi, com o quê e onde?</p>${p.canal ? `<p>Sala <b>${p.codigo}</b></p><button class="bt" data-faz="ajudatv">${p.temTv ? 'TV ligada' : 'Pôr na TV'}</button>` : ''}${botaoSom('bt')}<button class="bt" data-faz="regras">Como se joga</button><button class="bt" data-faz="sair">Sair da partida</button>${fecho}`,
  sair: () => `<h2>Sair da partida?</h2><p>Um robô fica com as suas cartas, e você não volta para esta partida.</p><div class="linha"><button class="bt" data-faz="fechar">Ficar</button><button class="bt forte" data-faz="sairmesmo">Sair</button></div>`,
  codigo: () => `<h2>Entrar na sala</h2><label class="campo"><span style="color:inherit">Código de ${TAMANHO_CODIGO} letras</span><input id="codigo" class="codigo" maxlength="${TAMANHO_CODIGO}" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false"></label><button class="bt forte" data-faz="${aberta.tv ? 'tvcodigo' : 'entrarcodigo'}">${aberta.tv ? 'Mostrar esta sala' : 'Entrar'}</button>`,
  ajudatv: () => `<h2>Tabuleiro na TV</h2><p>No navegador da TV ou do computador ligado a ela, abra:</p><p style="font-size:19px;overflow-wrap:anywhere"><b>${esc(base.replace(/^https?:\/\//, ''))}?tv</b></p><p>Toque em <b>Já tenho uma sala</b> e digite <b>${p.codigo}</b>. A TV passa a comandar: é nela que se põe robô, se começa a partida e se pula uma cena. Ninguém derruba a sala se sair. Ela narra a partida e mostra só o que todos podem ver: suas cartas e seu caderno ficam no celular.</p>${fecho}`,
  regras: () => `<h2>Como se joga</h2><button class="bt claro" data-faz="aula">▶ Ver o vídeo (50 segundos)</button><p>Uma pessoa, um objeto e um cômodo estão no envelope. As outras ${CARTAS.length - 3} cartas foram distribuídas. Quem descobrir as três do envelope vence.</p>
    <ol><li><b>Role o dado</b> e ande até o número que sair. Entrar num cômodo encerra o movimento.</li><li><b>Dê um palpite:</b> uma pessoa e um objeto, no cômodo em que você está. A pessoa citada vai para lá.</li><li>Na ordem da mesa, o primeiro que tiver uma das três cartas <b>mostra uma só para você</b>. Se ninguém tiver, é uma pista e tanto.</li><li>Quem foi chamado a um cômodo pode investigar ali na próxima vez, sem rolar o dado.</li><li><b>Acuse</b> na sua vez, de qualquer lugar. Se errar, você sai da investigação, mas continua mostrando cartas. Se todos os outros errarem, quem sobrar vence.</li></ol><p>No placar da noite, resolver o caso vale ${emPontos(PONTOS.resolveu)} e sobrar vale ${emPontos(PONTOS.sobrou)}.</p>${fecho}`,
  fim: () => { const pub = p.pub, certo = pub.historia.some((h) => h.t === 'acusacao' && h.certo), eu = pub.vencedor === p.eu.id;
    return `<div class="fimjogo ${aberta.anima ? 'final' : ''}">${aberta.anima ? ENVELOPE : ''}<h2>${certo ? (eu ? 'Você resolveu o caso!' : `${nome(pub.vencedor)} resolveu o caso`) : (eu ? 'Só sobrou você!' : `Só sobrou ${nome(pub.vencedor)}`)}</h2>${certo ? '' : `<p>${porqueSobrou(pub.vencedor)}</p>`}<div class="cartas">${tresCartas(pub.solucao, aberta.anima)}</div>${historia(pub.solucao)}${temPlacar() ? `<div class="pontos">${listaPlacar(true)}</div>` : ''}
    ${p.organizo ? `<button class="bt forte" data-faz="comecar">Jogar de novo</button>${p.canal ? '<button class="bt" data-faz="voltarsala">Mudar jogadores ou cenário</button>' : ''}${podeEncerrar() ? '<button class="bt" data-faz="encerrarnoite">Encerrar a noite</button>' : ''}` : `<p>${organizador() ? `${esc(organizador())} pode começar outra.` : 'A próxima partida começa na TV.'}</p>`}<button class="bt leve" data-faz="sairmesmo">Sair</button></div>`; },
};
const fecho = '<button class="bt" data-faz="fechar">Fechar</button>';
const fechoConsulta = () => { const em = pendente(); return em ? `<button class="bt" data-faz="guia" data-id="${em}">${{ palpite: 'Voltar ao palpite', acusar: 'Voltar à acusação', mostrar: 'Voltar à escolha da carta' }[em]}</button>` : fecho; };
const cartao = (c, { faz, sim, sei, vista, classe = '' } = {}) =>
  `<${faz ? 'button' : 'div'} class="carta ${classe} ${sim ? 'sim' : ''} ${vista ? 'vista' : ''}" ${faz ? `data-faz="${faz}" data-id="${c}"` : ''}>${figura(c)}<span>${carta(c).nome}</span>${sei ? `<i class="sei" style="font-style:normal">${sei}</i>` : ''}</${faz ? 'button' : 'div'}>`;
/** Uma carta que chega de costas e vira. `espera` em segundos; `lado` é de onde ela vem do envelope: 1, 0 ou -1. */
const cartaVirando = (c, { espera = 0.35, lado, classe = '', em } = {}) =>
  `<div class="vira ${classe} ${lado === undefined ? '' : 'voa'}" ${em === undefined ? '' : `data-em="${em}"`} style="--espera:${espera}s;--lado:${lado ?? 0}">${cartao(c)}<div class="verso">${CARRANCA}</div></div>`;

// O fim em etapas, em segundos: a acusação errada, se foi ela que acabou com o
// jogo, depois as três cartas saindo do envelope, depois quem venceu.
const ERRO = 2.6, CARTAS_SAEM = [1.2, 2, 2.8], REVELA = 3.7;
const acabouNoErro = (pub) => { const h = lances(pub).pop(); return h?.t === 'acusacao' && !h.certo; };
const tresCartas = (s, anima) => [s.quem, s.objeto, s.lugar].map((c, i) => (anima ? cartaVirando(c, { espera: CARTAS_SAEM[i], lado: 1 - i }) : cartao(c))).join('');
/** A tela treme quando alguém erra a acusação. */
function tremer(el) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  el?.animate?.([0, -9, 8, -7, 6, -4, 3, 0].map((x, i) => ({ transform: `translate(${x}px, ${i % 2 ? x / 2 : -x / 2}px) rotate(${x / 14}deg)` })), { duration: 560, easing: 'ease-out' });
}
function escolha(t) {
  const sei = certezas();
  return `<div class="cartas ${TIPOS[t].length > 6 ? 'quatro' : ''}">${TIPOS[t].map((c) => {
    const d = donoDe(sei, c.id);
    return cartao(c.id, { faz: `escolher.${t}`, sim: aberta[t] === c.id, vista: !!d && aberta[t] !== c.id, sei: d && (d === 'mesa' ? 'Aberta' : d === p.eu.id ? 'Sua' : nome(d)) });
  }).join('')}</div>`;
}
function pintarFolha() {
  if (!aberta) return;
  if (!['regras', 'codigo', 'ajudatv'].includes(aberta.nome) && p.tela !== 'jogo') return fechar();
  const alto = guias();
  poe(folha, `<div class="folha ${alto ? 'comguias' : ''}">${alto}${FOLHAS[aberta.nome]()}</div>`);
  const resta = $('.resta', folha), falta = segundos();
  if (resta) { resta.hidden = falta === null; resta.textContent = falta ?? ''; resta.classList.toggle('pouco', falta <= 10); }
}

/** Folhas que abrem sem ninguém pedir, uma vez por momento da partida. */
let visto = {};
function folhasSozinhas(pub, eu, age) {
  const partida = `${p.mesa.sala}.${p.mesa.partida}`;
  if (visto.partida !== partida) {
    visto = { partida, ultima: p.priv?.ultima ? `${p.priv.ultima.passo}` : '', fim: false };
    verBarco = null;
    if (aberta) fechar();
    // Com a TV contando o caso, o celular só manda olhar para ela.
    if (inicio(pub) && !p.olhandoTv) return abrir('caso');
  }
  // Uma escolha que já não vale (o tempo acabou) não pode ficar na tela.
  const vale = { fim: pub.fase === 'fim' && !p.mesa.noite?.fim, campeao: !!p.mesa.noite?.fim, caso: pub.fase !== 'fim' };
  if (aberta && (vale[aberta.nome] === false || (ESCOLHAS.includes(aberta.nome) && !podeEscolher(aberta.nome)))) fechar();
  const u = p.priv?.ultima, chave = u ? `${u.passo}` : '';
  if (u && visto.ultima !== chave) {
    visto.ultima = chave;
    abrir('vista', { carta: u.carta, de: u.de });
    return;
  }
  if (pub.fase === 'fim') {
    if (p.mesa.noite?.fim) {
      if (!visto.noite) abrir('campeao');
      visto.noite = visto.fim = true;
      return;
    }
    if (visto.fim || p.olhandoTv) return;
    visto.fim = true;
    // Com TV, o celular espera o envelope abrir nela. Sem TV, ele abre aqui.
    const aoVivo = !!ouvido?.fase && ouvido.fase !== 'fim', anima = aoVivo && !p.temTv;
    const espera = aoVivo && !p.mesa.narra ? (acabouNoErro(pub) ? ERRO : 0) + (anima ? 0 : REVELA + 0.6) : 0.9;
    setTimeout(() => p.pub?.fase === 'fim' && !p.mesa.noite?.fim && aberta?.nome !== 'fim' && abrir('fim', { anima }), espera * 1000);
    return;
  }
  if (age !== eu || p.acao || p.olhandoTv || visto.passo === pub.passo) return;
  visto.passo = pub.passo;
  if (pub.fase === 'mostrar') abrir('mostrar');
  else if (pub.fase === 'palpite' && (!aberta || aberta.nome !== 'vista')) setTimeout(() => p.pub?.fase === 'palpite' && p.minhaAcao && !aberta && abrir('palpite'), 900);
  if (['rolar', 'mostrar'].includes(pub.fase) && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(120);
}

// ---------------------------------------------------------------------- TV

function telaTvSala() {
  const link = `${base}?sala=${p.codigo}`;
  return `<main class="tvsala"><div class="entrada"><h1>Noite no Vapor</h1><p>Aponte a câmera do celular ou abra o jogo e digite o código da sala:</p><div class="codigao">${p.codigo}</div>
    ${p.mesa?.jogadores.length ? escolhaCenario() : ''}
    ${!p.mesa?.jogadores.length ? '<div class="linha"><button class="bt" data-faz="tvsala">Já tenho uma sala</button><button class="bt leve" data-faz="tvsair">Voltar</button></div>' : p.souDono ? `<div class="linha"><button class="bt forte" data-faz="comecar">Começar</button>${p.mesa.jogadores.length < MAX_JOGADORES ? '<button class="bt" data-faz="robo">Pôr robô</button>' : ''}</div>` : ''}<p class="dica" style="font-size:inherit">${p.conectado ? (p.mesa?.jogadores.length ? (organizador() ? `A partida começa pelo celular de ${esc(organizador())}.` : 'Quando todos entrarem, comece aqui.') : 'Esperando os celulares.') : 'Conectando…'}</p>${p.souDono && p.mesa.jogadores.length ? faltaGente(p.mesa.jogadores.length) : ''}</div>
    <div class="${p.mesa ? muita(p.mesa.jogadores) : ''}">${qr(link)}${p.mesa ? gente() : ''}</div></main><div class="cheia"><button class="bt leve" data-faz="aula">Como se joga</button>${botaoSom('bt leve')}<button class="bt leve" data-faz="cheia">Tela cheia</button></div>`;
}
const telaTvJogo = () => `<main class="tv"><div class="palcao"><div class="casco" style="height:100%">${barco(true)}</div><div class="cenas"></div><div class="dado" hidden></div><div class="reacoes" aria-hidden="true"></div></div><aside><section class="vez"></section><ul class="mesa"></ul><section class="palpites"></section><div class="pe"></div></aside></main>`;

/** O que a TV já contou, e se o envelope da partida que acabou já abriu nela. */
let contada = null, revelado = false;
function pintarTv() {
  verDado(p.pub, false);
  const novas = novidades(contada, p.mesa);
  if (contada && contada.partida !== foto(p.mesa).partida) palco.esvaziar();
  contada = foto(p.mesa);
  if (novas.some((x) => x.t === 'noite')) palco.pular(); // Quem encerrou a noite não espera o resto da história.
  palco.contar(novas.map((x) => CENAS[x.t](x.h)));
  // Enquanto conta, o lado e as peças ficam como estavam: só mudam depois da cena.
  if (!palco.ocupado || revelado || palco.cena.t === 'caso' || !$('.vez')._html) pintarLado();
  // Nada mais a contar: os celulares podem seguir.
  if (!palco.ocupado && p.souDono && p.mesa.cena) setTimeout(() => !palco.ocupado && p.seguir());
}
function pintarLado() {
  // O painel do lado não pode contar quem venceu antes de o envelope abrir.
  const acabou = p.pub.fase === 'fim', aberto = acabou && revelado;
  const pub = p.pub, vez = pub.jogadores[pub.vez], age = p.quemAge(), falta = segundos();
  const total = { rolar: 45, andar: 45, palpite: 70, mostrar: 35, agir: 45 }[pub.fase];
  const topo = p.mesa.noite?.fim ? placar().filter((j) => j.lugar === 1) : null;
  poe($('.vez'), topo ? `${retrato(topo[0].quem)}<div><h2>${topo.length > 1 ? 'Empate' : esc(topo[0].nome)}</h2><p>${topo.length > 1 ? 'no placar da noite' : 'venceu a noite'}</p></div>` : acabou && !aberto ? `${caso().arte}<div><h2>Fim da partida</h2><p>abrindo o envelope</p></div>` : acabou ? `${retrato(jog(pub.vencedor).quem)}<div><h2>${nome(pub.vencedor)}</h2><p>venceu a partida</p></div>`
    : `${retrato(vez.quem)}<div><h2>${nome(vez.id)}</h2><p>${fazendo(pub)}</p></div><div class="barra" ${falta === null ? 'style="visibility:hidden"' : ''}><i></i></div>`);
  const i = $('.barra i');
  if (i && falta !== null) i.style.width = `${Math.min(100, (falta / total) * 100)}%`;
  const pontos = (j) => (temPlacar() ? `${emPontos(pontosDe(j.id) - (acabou && !aberto && j.id === pub.vencedor ? ganhou(pub) : 0))}` : '');
  const curto = (j) => esc(j.nome.replace('Robô ', ''));
  const fim = aberto && temPlacar();
  poe($('.mesa'), (fim ? placar() : pub.jogadores).map((j) => `<li data-id="${j.id}" class="${(fim ? j.id === pub.vencedor : j.id === age) ? 'davez' : ''} ${!fim && j.fora ? 'fora' : ''}">${retrato(j.quem)}<div><b>${curto(j)}</b><small>${!fim && j.fora ? 'Só mostra' : pontos(j) || `${j.cartas} cartas`}</small></div>${fim && j.id === pub.vencedor ? `<i class="mais">+${ganhou(pub)}</i>` : ''}</li>`).join(''));
  poe($('.palpites'), ultimos(pub));
  poe($('.pe'), `<span>Rodada ${pub.rodada}</span><span>Sala <b>${p.codigo}</b></span>${botaoSom('bt leve')}`);
  pintarPeoes($('.palcao .barco'), medidas(true));
}
/** Os últimos palpites da mesa, do mais novo para o mais antigo. */
function ultimos(pub) {
  const curto = (id) => nome(id).replace('Robô ', '');
  const todos = [...lances(pub).slice(-5), ...(pub.palpite ? [pub.palpite] : [])].reverse();
  return `<h3>Últimos palpites</h3>${todos.length ? `<ul>${todos.map((h) => {
    const fim = h.t === 'acusacao' ? (h.certo ? 'Acertou!' : 'Acusou e errou') : h.mostrou ? `${curto(h.mostrou)} mostrou` : h.responde ? `${curto(h.responde)} escolhe` : 'Ninguém tinha!';
    return `<li class="${h.t === 'palpite' && !h.mostrou && !h.responde ? 'nada' : ''}">${trio(h)}<div><b>${curto(h.de)}</b><small>${fim}</small></div></li>`;
  }).join('')}</ul>` : '<p>Ninguém deu palpite ainda.</p>'}`;
}

// As cenas que a TV conta. `data-em` diz em que batida cada pedaço aparece.
const palco = criarPalco({
  som, voz,
  por(c) { revelado = false; const el = $('.cenas'); if (el) { el._html = el.innerHTML = c.leve ? c.html : `${c.html}<button class="bt leve pula" data-faz="pular">Pular</button>`; el.classList.toggle('livre', !!c.leve); } },
  bater(c, n) { document.querySelectorAll(`.cenas [data-em="${n}"]`).forEach((el) => el.classList.add('ja')); },
  tirar() { revelado = false; const el = $('.cenas'); if (el) { el._html = el.innerHTML = ''; el.classList.add('livre'); } },
  aoLivrar: () => { if (!palco.ocupado) $('.pula')?.remove(); setTimeout(pintar); },
});
const quemE = (id) => jog(id).quem;
const autor = (id) => `<div class="autor">${retrato(quemE(id))}<div><b>${nome(id)}</b><small>${carta(quemE(id)).nome}, ${carta(quemE(id)).papel}</small></div></div>`;
/** As três cartas viram uma por uma; a primeira, na batida `em`. */
const tresNaMesa = (h, em) => `<div class="tres">${[h.quem, h.objeto, h.lugar].map((c, i) => cartaVirando(c, { espera: 0, em: em + i })).join('')}</div>`;
/** Falas com duas versões se revezam. */
let revezo = 0;
const reveza = () => (revezo = 1 - revezo);

const CENAS = {
  caso: () => ({ t: 'caso', html: `<div class="cena abertura"><p class="etiqueta">Partida ${(p.mesa.noite?.partidas ?? 0) + 1} da noite</p><div class="item">${caso().arte}</div><h2 data-em="1">${caso().titulo}</h2><p data-em="1">${caso().conta}</p><p class="pergunta" data-em="2">${caso().pergunta}</p></div>`,
    batidas: [{ som: 'apito', dura: 1.7 }, { fala: p.mesa.noite?.partidas ? 'outra' : 'caso', pausa: 0.2 }, { fala: 'pergunta', pausa: 0.7 }] }),
  vez() {
    const j = p.pub.jogadores[p.pub.vez];
    return { t: 'vez', leve: true, html: `<div class="faixa">${retrato(j.quem)}<h2>Vez de ${nome(j.id)}</h2></div>`, batidas: [{ som: 'virou', dura: 0.45 }, ...(reveza() ? [{ fala: 'agora' }, { fala: 'nome', de: j, pausa: 0.9 }] : [{ fala: 'vez', de: j, pausa: 0.9 }])] };
  },
  palpite(h) {
    // Quem tem a carta só aparece quando o narrador diz o nome, uma batida depois.
    const quem = h.responde ?? h.mostrou, v = reveza(), fim = 4 + h.passaram.length + (quem ? 1 : 0);
    return { t: 'palpite', fica: !!quem, html: `<div class="cena palpite">${autor(h.de)}${tresNaMesa(h, 1)}
      <ul class="respostas">${h.passaram.map((id, i) => `<li data-em="${4 + i}">${retrato(quemE(id))}<small>não tem</small></li>`).join('')}${quem ? `<li class="tem" data-em="${fim}">${retrato(quemE(quem))}<small>tem!</small></li>` : ''}</ul>
      <h2 data-em="${fim}" class="${quem ? '' : 'nada'}">${quem ? `${nome(quem)} vai mostrar uma carta` : 'Ninguém tinha nenhuma!'}</h2></div>`,
    batidas: [{ som: 'palpite', espera: 0.6, fala: 'acha', de: jog(h.de), pausa: 0.25 }, { fala: `quem.${h.quem}`, pausa: 0.1 }, { fala: `com.${h.objeto}`, pausa: 0.1 }, { fala: `em.${h.lugar}`, pausa: 0.6 },
      ...h.passaram.map(() => ({ som: 'passou', dura: 0.55 })),
      ...(quem ? [{ fala: 'mostre' }, { fala: 'nome', de: jog(quem), dura: 1.2 }] : [{ som: 'ninguem', espera: 0.7, fala: `ninguem.${v}`, pausa: 1.2 }])] };
  },
  mostrou: (h) => ({ t: 'mostrou', html: `<div class="cena mostrou"><div class="troca">${retrato(quemE(h.mostrou))}<div class="passando"><div class="verso">${CARRANCA}</div></div>${retrato(quemE(h.de))}</div><h2>${nome(h.mostrou)} mostrou uma carta</h2><p>Só ${nome(h.de)} viu qual.</p></div>`,
    batidas: [{ som: 'carta', espera: 0.3, fala: 'mostrou', dura: 1.8, pausa: 0.7 }] }),
  acusacao(h) {
    return { t: 'acusacao', html: `<div class="cena palpite acusa"><p class="etiqueta">Acusação</p>${autor(h.de)}${tresNaMesa(h, 2)}<h2 data-em="5">${h.certo ? '' : 'Errou!'}</h2><p data-em="5">${h.certo ? '' : 'Sai da investigação, mas continua mostrando cartas.'}</p></div>`,
      batidas: [{ som: 'palpite', espera: 0.5, fala: 'acusa' }, { fala: 'nome', de: jog(h.de), pausa: 0.5 }, { fala: `foi.${h.quem}`, pausa: 0.1 }, { fala: `com.${h.objeto}`, pausa: 0.1 }, { fala: `em.${h.lugar}`, pausa: 1.3 },
        ...(h.certo ? [] : [{ som: 'erro', espera: 1.5, fala: 'errou', pausa: 0.8, faz() { $('.cena.acusa')?.classList.add('errou'); tremer($('.palcao')); } }])] };
  },
  fim() {
    const { pub } = p, s = pub.solucao, certo = pub.historia.some((h) => h.t === 'acusacao' && h.certo);
    return { t: 'fim', fica: true, html: `<div class="cena final ${certo ? '' : 'sobrou'}"><div class="caixa">${ENVELOPE}<div class="carranca">${caso().arte}</div></div><h2>${nome(pub.vencedor)} ${certo ? 'resolveu o caso' : 'foi quem sobrou'}</h2>${certo ? '' : `<p>${porqueSobrou(pub.vencedor)}</p>`}<div class="tres">${tresCartas(s, true)}</div>${historia(s)}${p.souDono ? `<div class="linha"><button class="bt forte" data-faz="comecar">Jogar de novo</button><button class="bt" data-faz="voltarsala">Mudar jogadores ou cenário</button>${podeEncerrar() ? '<button class="bt" data-faz="encerrarnoite">Encerrar a noite</button>' : ''}</div>` : ''}</div>`,
      batidas: [{ fala: 'envelope', dura: REVELA, faz(corrido) { if (!corrido) for (const x of CARTAS_SAEM) som.tocar('carta', x); } },
        { som: 'fim', dura: 1.9, faz() { revelado = true; $('.cena.final')?.classList.add('aberto'); pintarLado(); } },
        { fala: certo ? 'venceu' : 'sobrou' }, { fala: 'nome', de: jog(pub.vencedor), pausa: 0.5 },
        { fala: `fez.${s.objeto}` }, { fala: `em.${s.lugar}`, pausa: 0.4 }, { fala: `culpa.${s.quem}`, pausa: 0.3 }, { fala: `motivo.${s.quem}.${(p.mesa.caso ?? 0) % VERSOES}`, pausa: 0.5 }] };
  },
  noite() {
    const topo = placar().filter((j) => j.lugar === 1), um = topo.length === 1;
    return { t: 'noite', fica: true, html: cenaCampeao(), batidas: [{ fala: um ? 'noite' : 'empate', dura: 1 }, { som: 'fim', dura: 1.3, faz() { revelado = true; pintarLado(); } }, ...(um ? [{ fala: 'nome', de: topo[0] }] : [])] };
  },
};

/** O pódio da noite, com o primeiro no meio. */
function cenaCampeao() {
  const [a, b, c] = placar().filter((j) => j.pontos), degrau = (j) => (j ? `<div class="degrau n${j.lugar}">${retrato(j.quem)}<b>${esc(j.nome.replace('Robô ', ''))}</b><div><strong>${j.pontos}</strong><small>${j.pontos === 1 ? 'ponto' : 'pontos'}</small></div></div>` : '');
  return `<div class="cena campeao"><div class="confete" data-em="1" aria-hidden="true">${Array.from({ length: 28 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:${((i * 7) % 28) / 10}s;background:${['#ffd24a', '#e4503a', '#2b9db0', '#b79cf2'][i % 4]}"></i>`).join('')}</div>
    <p class="etiqueta">Placar da noite</p><h2 data-em="1">${venceuNoite()}</h2><div class="podio" data-em="1">${degrau(b)}${degrau(a)}${degrau(c)}</div>${p.souDono ? '<div class="linha"><button class="bt forte" data-faz="comecar">Começar outra noite</button><button class="bt" data-faz="voltarsala">Mudar jogadores ou cenário</button></div>' : ''}</div>`;
}

// ---------------------------------------------------------------- reações

/** A cara de alguém sobe em todas as telas: em cima da peça da pessoa ou, se o tabuleiro não está à vista, com o nome dela. */
function mostrarCara(id, qual) {
  const area = $('.reacoes'), j = p.pub?.jogadores.find((x) => x.id === id);
  if (!area || !j) return;
  const el = document.createElement('div'), r = area.getBoundingClientRect(), n = p.pub.jogadores.indexOf(j);
  const peca = p.tv ? !palco.coberto && $(`.palcao .peao[data-quem="${j.quem}"]`) : mostraBarco() && $(`.casco .peao[data-quem="${j.quem}"]`);
  const q = peca && peca.getBoundingClientRect(), meio = ((n + 0.5) / p.pub.jogadores.length) * 100;
  el.className = 'reacao';
  el.style.left = `${q ? Math.min(94, Math.max(6, ((q.x + q.width / 2 - r.x) / r.width) * 100)) : p.tv ? meio : Math.min(84, Math.max(16, meio))}%`;
  el.style.top = q ? `${Math.max(16, ((q.y - r.y) / r.height) * 100)}%` : '98%';
  el.innerHTML = `${CARAS[qual].arte}${q ? '' : `<b>${esc(j.nome.replace('Robô ', ''))}</b>`}`;
  area.append(el);
  while (area.children.length > 12) area.firstChild.remove();
  setTimeout(() => el.remove(), 3200);
  if (p.tv) {
    som.tocar('reacao');
    const li = $(`.mesa li[data-id="${CSS.escape(id)}"]`);
    if (li) { const x = document.createElement('span'); x.className = 'carinha'; x.innerHTML = CARAS[qual].arte; li.querySelector('.carinha')?.remove(); li.append(x); setTimeout(() => x.remove(), 3200); }
  }
}
function abrirCaras(abre) {
  const el = $('.caras');
  if (!el) return;
  el.hidden = !abre;
  $('.reagir')?.setAttribute('aria-expanded', String(!!abre));
}

// --------------------------------------------------------- vídeo de como se joga

const telaAula = $('#aula');
let aula = null;
function abrirAula() {
  fechar();
  telaAula.innerHTML = '<div class="a-caixa"></div><div class="linha"><button class="bt" data-faz="aulapausa">Pausar</button><button class="bt forte" data-faz="aulafecha">Fechar</button></div>';
  const caixa = $('.a-caixa', telaAula);
  aula = montarAula(caixa, { som, aoFim: () => { $('[data-faz=aulapausa]', telaAula).textContent = 'Ver de novo'; } });
  ajustarAula();
  if (!telaAula.open) telaAula.showModal();
}
function ajustarAula() {
  if (!aula) return;
  const k = Math.min(innerWidth / aula.largura, (innerHeight - 84) / aula.altura), caixa = $('.a-caixa', telaAula);
  caixa.style.width = `${aula.largura * k}px`;
  caixa.style.height = `${aula.altura * k}px`;
  caixa.firstElementChild.style.transform = `scale(${k})`;
}
function fecharAula() { aula?.fechar(); aula = null; if (telaAula.open) telaAula.close(); }
telaAula.addEventListener('close', fecharAula);
addEventListener('resize', ajustarAula);

// --------------------------------------------------------------------- sons

/** O que este aparelho já ouviu, para cada momento soar uma vez só. */
let ouvido = null;
function ouvirSala() {
  const n = p.mesa?.jogadores.length ?? 0;
  if (ouvido?.gente < n) som.tocar('entrou');
  ouvido = { gente: n };
}
/** Compara a mesa com a da última vez e toca o que aconteceu, em ordem. Dado e passos soam com a animação. */
function ouvirPartida(pub) {
  // A TV toca junto com cada cena. O celular espera a TV contar para dar os seus sinais.
  if (!p.tv && p.olhandoTv && ouvido?.partida === `${p.mesa.sala}.${p.mesa.partida}`) return;
  const antes = ouvido, partida = `${p.mesa.sala}.${p.mesa.partida}`, h = lances(pub), age = p.quemAge(), fila = [];
  const falta = pub.fase === 'fim' ? null : segundos(), resta = falta && falta <= 5 ? falta : null;
  ouvido = { partida, passo: pub.passo, n: h.length, fase: pub.fase, vez: pub.vez, resta, noite: !!p.mesa.noite?.fim };
  if (!antes) return; // A página acabou de abrir no meio da partida.
  const nova = antes.partida !== partida;
  if (!nova && resta && resta !== antes.resta && (p.tv || age === p.eu.id)) som.tocar('tique');
  if (p.tv) return;
  if (!nova && ouvido.noite && !antes.noite) som.tocar('fim');
  if (!nova && antes.passo === pub.passo) return;
  if (nova) { if (!p.mesa.narra) fila.push('apito'); }
  else {
    if (pub.fase === 'mostrar' && antes.fase !== 'mostrar') fila.push('palpite');
    for (const x of h.slice(antes.n)) {
      if (x.t === 'acusacao') {
        if (!x.certo) { fila.push('erro'); if (!p.temTv || x.de === p.eu.id) tremer($('.jogo')); }
        continue;
      }
      if (antes.fase !== 'mostrar') fila.push('palpite');
      fila.push(x.mostrou ? 'carta' : 'ninguem');
    }
  }
  if (pub.fase === 'fim' && antes.fase !== 'fim') {
    const ini = acabouNoErro(pub) && !p.mesa.narra ? ERRO : 0;
    if (!p.temTv) for (const s of CARTAS_SAEM) som.tocar('carta', ini + s);
    som.tocar('fim', p.mesa.narra ? 0 : ini + REVELA);
  }
  if (pub.fase === 'rolar' && (nova || antes.fase !== 'rolar' || antes.vez !== pub.vez)) {
    if (age === p.eu.id) fila.push('vez');
  }
  if (pub.fase === 'mostrar' && antes.fase !== 'mostrar' && age === p.eu.id) fila.push('pedido');
  som.seguir(fila);
}

// ------------------------------------------------------------------ pintura

let telaAtual = '';
/** Busca a imagem do tabuleiro ainda na sala de espera, para o jogo já abrir com ela. */
const pedidos = {};
function adiantarBarco() {
  if (pedidos[cenario()]) return;
  pedidos[cenario()] = new Image();
  pedidos[cenario()].src = `img/${cenario()}-${p.tv ? 'tv' : 'celular'}.jpg`;
}
function pintar() {
  usarCenario(p.mesa?.cenario);
  const t = p.tela, chave = `${p.tv ? 'tv.' : ''}${t}.${cenario()}`;
  if (t === 'sala' || p.tv) adiantarBarco();
  if (t === 'sala') ouvirSala();
  if (p.tv) voz.preparar(p.mesa?.jogadores);
  if (p.tv && t !== 'jogo') { if (telaAtual !== chave) { palco.esvaziar(); contada = null; } telaAtual = chave; poe(app, telaTvSala()); return; }
  if (t === 'jogo') {
    if (telaAtual !== chave) {
      fecharAula();
      telaAtual = chave; app._html = null; app.innerHTML = p.tv ? telaTvJogo() : telaJogo(); dado = criarDado($('.dado')); rolagem = null; acordado(); }
    if (p.tv) pintarTv(); else { pintarJogo(); pintarFolha(); }
    ouvirPartida(p.pub);
    return;
  }
  // Na capa, repintar apagaria o nome que a pessoa está digitando.
  if (t === 'inicio' && telaAtual === chave && !p.aviso) return;
  telaAtual = chave;
  pintarFolha();
  poe(app, t === 'inicio' ? telaInicio() : t === 'sala' ? telaSala()
    : `<main class="pagina"><h1 style="font-size:44px;text-align:center">Entrando na sala ${p.codigo}…</h1><button class="bt leve" data-faz="sairmesmo">Cancelar</button></main>`);
  if (t === 'inicio') p.aviso = null;
}

let tranca = null;
async function acordado() { try { tranca = await navigator.wakeLock?.request('screen'); } catch { tranca = null; } }

let sumir;
function recado(texto) {
  const r = $('#recado');
  r.textContent = texto;
  r.classList.add('ver');
  clearTimeout(sumir);
  sumir = setTimeout(() => r.classList.remove('ver'), 2600);
}

// ------------------------------------------------------------------ toques

function comNome(f) {
  const campo = $('#nome'), v = (campo?.value ?? guardado.ler('nome') ?? '').trim();
  if (!v) { fechar(); campo?.focus(); return recado('Escreva seu nome primeiro'); }
  guardado.gravar('nome', v);
  p.aviso = null;
  f(v);
}
const lerCodigo = () => {
  const c = ($('#codigo')?.value ?? '').trim().toUpperCase();
  if (codigoValido(c)) return c;
  recado(`O código tem ${TAMANHO_CODIGO} letras`);
  return null;
};
const jogar = (l) => { fechar(); p.jogar(l); };

const FAZ = {
  criar: () => comNome((n) => p.criar(n)),
  entrar: (d) => comNome((n) => p.entrar(n, d.codigo)),
  pedircodigo: () => comNome(() => { abrir('codigo'); $('#codigo').focus(); }),
  entrarcodigo: () => { const c = lerCodigo(); if (c) { fechar(); comNome((n) => p.entrar(n, c)); } },
  sozinho: () => comNome((n) => p.sozinho(n)),
  tv: () => { location.search = '?tv'; },
  tvsala: () => { abrir('codigo', { tv: true }); $('#codigo').focus(); },
  tvcodigo: () => { const c = lerCodigo(); if (c) location.search = `?tv&sala=${c}`; },
  tvsair: () => { location.href = base; },
  som: (d) => {
    som.mudo = d.ligar ? false : !som.mudo;
    guardado.gravar(chaveMudo, som.mudo);
    if (!som.mudo) setTimeout(() => som.tocar('vez'), som.pronto ? 0 : 200);
    pintar();
  },
  cheia: () => document.documentElement.requestFullscreen?.().catch(() => {}),
  quem: (d) => p.escolherQuem(d.id),
  cenario: (d) => p.escolherCenario(d.id),
  robo: () => p.porRobo(),
  tirar: (d) => p.tirar(d.id),
  comecar: () => { fechar(); p.comecar(); },
  voltarsala: () => { fechar(); p.voltarParaSala(); },
  encerrarnoite: () => p.encerrarNoite(),
  pular: () => palco.pular(),
  caras: () => abrirCaras($('.caras').hidden),
  cara: (d) => { if (p.reagir(d.id)) abrirCaras(false); },
  aula: abrirAula, aulafecha: fecharAula,
  aulapausa() {
    if (aula.acabou) aula.repetir(); else if (aula.parada) aula.seguir(); else aula.pausar();
    $('[data-faz=aulapausa]', telaAula).textContent = aula.parada ? 'Continuar' : 'Pausar';
  },
  async convidar() {
    const link = `${base}?sala=${p.codigo}`;
    if (navigator.share) { try { await navigator.share({ title: 'Noite no Vapor', text: `Entre na minha sala: ${p.codigo}`, url: link }); } catch { /* desistiu */ } return; }
    try { await navigator.clipboard.writeText(link); recado('Link copiado'); } catch { recado(`Passe o código ${p.codigo}`); }
  },
  sair: () => (p.tela === 'jogo' && p.pub.fase !== 'fim' ? abrir('sair') : FAZ.sairmesmo()),
  sairmesmo: () => { fechar(); p.sair(); if (url.has('sala')) { history.replaceState(null, '', base); url.delete('sala'); telaAtual = ''; app._html = null; pintar(); } },
  trocarvista: () => { verBarco = !mostraBarco(); pintar(); },
  fechar, rolar: () => { dado?.sacudir(); jogar({ t: 'rolar' }); }, ficar: () => jogar({ t: 'ficar' }), passar: () => jogar({ t: 'passar' }),
  palpite: () => abrir('palpite'), acusar: () => abrir('acusar'), mostrar: () => abrir('mostrar'), verfim: () => abrir(p.mesa.noite?.fim ? 'campeao' : 'fim'),
  caderno: () => abrir('caderno'), mao: () => abrir('mao'), diario: () => { abrir('diario'); contarNovos(p.pub); }, guia: (d) => { abrir(d.id, { volta: d.volta }); contarNovos(p.pub); }, menu: () => abrir('menu'), regras: () => abrir('regras'), ajudatv: () => abrir('ajudatv'),
  'escolher.quem': (d) => { aberta.quem = d.id; aberta.certeza = false; pintarFolha(); },
  'escolher.objeto': (d) => { aberta.objeto = d.id; aberta.certeza = false; pintarFolha(); },
  'escolher.lugar': (d) => { aberta.lugar = d.id; aberta.certeza = false; pintarFolha(); },
  mandarpalpite: () => jogar({ t: 'palpite', quem: aberta.quem, objeto: aberta.objeto }),
  mandaracusacao: () => { if (!aberta.certeza) { aberta.certeza = true; return pintarFolha(); } jogar({ t: 'acusar', quem: aberta.quem, objeto: aberta.objeto, lugar: aberta.lugar }); },
  mostrarcarta: (d) => jogar({ t: 'mostrar', carta: d.id }),
  /** Vai ao cômodo, ou à lanterna mais perto dele. */
  rumo(d) {
    const pub = p.pub, pode = alcance(pub.pos[pub.jogadores[pub.vez].quem], pub.dado);
    if (pode.includes(d.id)) return jogar({ t: 'andar', para: d.id });
    const { dist } = rotas(d.id);
    jogar({ t: 'andar', para: pode.filter((n) => !ehLugar(n)).sort((a, b) => dist[a] - dist[b])[0] });
  },
  marca: (d) => { const m = marcas(); m[d.id] = { undefined: '✗', '✗': '?', '?': '✓' }[m[d.id]]; if (!m[d.id]) delete m[d.id]; guardado.gravar('marcas', p._marcas); pintar(); },
  estrela: (d) => { const m = marcas(); if (m[d.id]) delete m[d.id]; else m[d.id] = '★'; guardado.gravar('marcas', p._marcas); pintar(); },
};

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-faz]');
  if (!b || !b.dataset.faz.startsWith('cara')) abrirCaras(false);
  if (b) return FAZ[b.dataset.faz](b.dataset);
  const no = e.target.closest('.escolhendo .aceso');
  if (no && p.minhaAcao) jogar({ t: 'andar', para: no.dataset.no });
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || !e.target.matches('input')) return;
  e.preventDefault();
  if (e.target.id === 'codigo') $('#folha .bt.forte').click(); else e.target.blur();
});
document.addEventListener('visibilitychange', () => {
  p.escondida = document.visibilityState !== 'visible';
  if (document.visibilityState !== 'visible') return;
  p.voltou();
  if (p.tela === 'jogo') acordado();
});
setInterval(() => { if (p.tela === 'jogo') pintar(); }, 500);

// ------------------------------------------------------------------ partida

if (naTv) {
  const c = (url.get('sala') ?? '').toUpperCase();
  p.escondida = document.visibilityState !== 'visible';
  p.assistir(codigoValido(c) ? c : undefined);
  // Com o código no endereço, recarregar a TV volta para a mesma sala.
  history.replaceState(null, '', `?tv&sala=${p.codigo}${sufixo && `&aba=${encodeURIComponent(sufixo)}`}`);
} else {
  const c = (url.get('sala') ?? '').toUpperCase(), antiga = guardado.ler('partida');
  // Um convite para outra sala vale mais do que a partida guardada.
  if (codigoValido(c) && antiga && antiga.codigo !== c) guardado.apagar('partida');
  p.retomar().catch(() => false).then((v) => { if (!v) pintar(); });
}
