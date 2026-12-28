// Jogador automático. Só usa o que uma pessoa no lugar dele poderia ver.
import { CARTAS, TIPOS, tipoDe } from './regras.js';
import { LUGARES, alcance, ehLugar, rotas } from './tabuleiro.js';

/** Deduz o dono de cada carta. sabe[carta][jogador] = true, false ou undefined. */
export function deduzir(pub, priv, eu) {
  const ids = pub.jogadores.map((j) => j.id);
  const tam = Object.fromEntries(pub.jogadores.map((j) => [j.id, j.cartas]));
  const sabe = Object.fromEntries(CARTAS.map((c) => [c.id, {}]));
  const envelope = {};
  const marca = (c, j, v) => {
    if (sabe[c][j] !== undefined) return false;
    sabe[c][j] = v;
    if (v) for (const o of ids) if (sabe[c][o] === undefined) sabe[c][o] = false;
    return true;
  };
  for (const c of CARTAS) marca(c.id, eu, priv.mao.includes(c.id));
  for (const c of pub.mesa) for (const j of ids) marca(c, j, false);
  for (const v of priv.vistos) marca(v.carta, v.de, true);
  const mostras = [];
  for (const h of pub.historia) {
    if (h.t !== 'palpite') continue;
    const tres = [h.quem, h.objeto, h.lugar];
    for (const j of h.passaram) for (const c of tres) marca(c, j, false);
    if (h.mostrou) mostras.push([h.mostrou, tres]);
  }
  const naMesa = new Set(pub.mesa);
  for (let mudou = true; mudou;) {
    mudou = false;
    for (const [j, tres] of mostras) {
      if (tres.some((c) => sabe[c][j])) continue;
      const pode = tres.filter((c) => sabe[c][j] === undefined);
      if (pode.length === 1) mudou = marca(pode[0], j, true) || mudou;
    }
    for (const j of ids) {
      const tem = CARTAS.filter((c) => sabe[c.id][j]).length;
      const talvez = CARTAS.filter((c) => sabe[c.id][j] === undefined);
      if (!talvez.length) continue;
      if (tem === tam[j]) for (const c of talvez) mudou = marca(c.id, j, false) || mudou;
      else if (tem + talvez.length === tam[j]) for (const c of talvez) mudou = marca(c.id, j, true) || mudou;
    }
    for (const t in TIPOS) {
      if (envelope[t]) continue;
      const semDono = TIPOS[t].filter((c) => !naMesa.has(c.id) && !ids.some((j) => sabe[c.id][j]));
      const certa = semDono.find((c) => ids.every((j) => sabe[c.id][j] === false)) ?? (semDono.length === 1 ? semDono[0] : null);
      if (certa) {
        envelope[t] = certa.id;
        for (const j of ids) marca(certa.id, j, false);
        mudou = true;
      }
    }
  }
  const aberta = (c) => !naMesa.has(c) && !ids.some((j) => sabe[c][j]) && (envelope[tipoDe(c)] ?? c) === c;
  return { sabe, envelope, aberta };
}

const um = (l, rnd) => l[rnd(l.length)];

/** Escolhe o lance. `acusa: false` é usado para quem só demorou a jogar. */
export function pensar(pub, priv, eu, rnd, { acusa = true } = {}) {
  const j = pub.jogadores.find((x) => x.id === eu);
  if (pub.fase === 'mostrar') {
    return { t: 'mostrar', carta: um(priv.mostrar, rnd) };
  }
  const { envelope, aberta, sabe } = deduzir(pub, priv, eu);
  const resolvido = envelope.quem && envelope.objeto && envelope.lugar;
  if (acusa && resolvido && (pub.fase === 'rolar' || pub.fase === 'agir')) return { t: 'acusar', ...envelope };

  const onde = pub.pos[j.quem];
  const util = (l) => (envelope.lugar ? (l === envelope.lugar || sabe[l][eu] ? 2 : 0) : aberta(l) ? 2 : 0);
  switch (pub.fase) {
    case 'rolar':
      return pub.chamado[eu] && ehLugar(onde) && util(onde) ? { t: 'ficar' } : { t: 'rolar' };
    case 'andar': {
      const pode = alcance(onde, pub.dado);
      const salas = pode.filter(ehLugar);
      const boas = salas.filter(util);
      if (boas.length) return { t: 'andar', para: um(boas, rnd) };
      const alvos = LUGARES.map((l) => l.id).filter((l) => l !== onde && util(l));
      if (!alvos.length) return salas.length ? { t: 'andar', para: um(salas, rnd) } : { t: 'ficar' };
      const falta = (n) => { const { dist } = rotas(n); return Math.min(...alvos.map((a) => dist[a] ?? 99)); };
      const casas = pode.filter((n) => !ehLugar(n)).sort((a, b) => falta(a) - falta(b));
      return casas.length ? { t: 'andar', para: casas[0] } : { t: 'ficar' };
    }
    case 'palpite': {
      const escolhe = (t) => {
        const abertas = TIPOS[t].filter((c) => aberta(c.id));
        if (!envelope[t]) return um(abertas, rnd).id;
        // Já sei este: uso uma carta minha para forçar resposta sobre as outras.
        const minhas = TIPOS[t].filter((c) => priv.mao.includes(c.id));
        return (minhas.length ? um(minhas, rnd) : { id: envelope[t] }).id;
      };
      return { t: 'palpite', quem: escolhe('quem'), objeto: escolhe('objeto') };
    }
    default:
      return { t: 'passar' };
  }
}
