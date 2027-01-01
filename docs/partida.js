// Uma sala do ponto de vista deste aparelho.
//
// Um aparelho comanda a partida (o dono): guarda o estado completo, aplica as
// regras e avisa os outros. Cada um recebe o que é público e, cifrado, só o que
// é dele. Se há TV, é ela que comanda: abre a sala, ou recebe o comando do
// celular que a abriu. Sem TV, é o celular que criou a sala. Um celular (a
// reserva) guarda uma cópia cifrada para assumir se o dono sumir.
import * as R from './regras.js';
import { pensar } from './robo.js';
import { VERSOES } from './casos.js';
import { CENARIOS } from './cenario.js';
import { confiavel } from './rede.js';

const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export const TAMANHO_CODIGO = 5;
export const novoCodigo = () => Array.from({ length: TAMANHO_CODIGO }, () => LETRAS[R.sorteio(LETRAS.length)]).join('');
const novoId = () => Array.from({ length: 10 }, () => R.sorteio(36).toString(36)).join('');
export const NOMES_ROBOS = ['Robô Pirarara', 'Robô Dourado', 'Robô Surubim', 'Robô Piaba', 'Robô Traíra', 'Robô Pacu', 'Robô Tucunaré', 'Robô Lambari'];

export const TEMPOS = {
  batida: 4000, tique: 500, robo: 2200,
  ausente: 14000, assumir: 18000, entrar: 12000, vaga: 1800, atraso: 700,
  // Limite de cada etapa quando há mais de uma pessoa jogando.
  rolar: 45000, andar: 45000, palpite: 70000, mostrar: 35000, agir: 45000,
  semSinal: 6000, passar: 2500,
  // O máximo que a TV segura os celulares contando uma jogada, e o intervalo entre reações.
  cena: 45000, reacao: 700,
};

/** Só passa o comando à TV uma mesa em que todos os celulares entendem isso. */
const VERSAO = 2;
/** As caras que um celular pode mandar para a mesa. */
export const REACOES = ['riso', 'susto', 'duvida', 'mentira', 'raiva', 'choro'];

/** Pontos no placar da noite: resolver o caso vale mais do que só sobrar. */
export const PONTOS = { resolveu: 3, sobrou: 1 };
const novaNoite = () => ({ partidas: 0, pontos: {}, fim: false });

const copiar = (x) => JSON.parse(JSON.stringify(x));
const maisNovo = (a, b) => a.epoca > b.epoca || (a.epoca === b.epoca && a.seq > b.seq);
const chaveDoDono = (mesa) => mesa.jogadores.find((j) => j.id === mesa.dono)?.pk ?? mesa.donoPk;
const donoJoga = (mesa) => mesa.jogadores.some((j) => j.id === mesa.dono);
/** Duas mesas com o mesmo código: vale a que tem gente; empate, a de menor número. */
const cede = (minha, outra) => (minha.jogadores.length
  ? minha.etapa === 'sala' && outra.etapa === 'sala' && outra.jogadores.length > 0 && outra.sala < minha.sala
  : outra.jogadores.length > 0 || outra.sala < minha.sala);

/** Ninguém jogou ainda nesta partida. */
export const inicio = (pub) => pub.rodada === 1 && pub.fase === 'rolar' && !pub.dado && !pub.historia.length;

export class Partida {
  /**
   * memoria: {ler, gravar, apagar}. abrirCanal(codigo, {aoReceber, aoConectar}).
   * apresenta: esta TV conta cada jogada em cenas e chama `seguir` quando termina.
   */
  constructor({ abrirCanal, criarCofre, memoria, tempos, apresenta = false, aoMudar = () => {}, aoReagir = () => {} }) {
    Object.assign(this, { abrirCanal, criarCofre, memoria, apresenta, aoMudar, aoReagir });
    this.T = { ...TEMPOS, ...tempos };
    this.limpar();
  }

  limpar() {
    Object.assign(this, {
      eu: null, tv: false, codigo: '', mesa: null, completo: null, priv: null, canal: null, conectado: false,
      acao: null, prazo: null, sinais: {}, tvs: {}, candidata: null, oferta: null, passoVisto: 0, desde: 0, jaEntrei: false,
      contado: null, cenaDesde: 0, reagiram: {},
      atraso: R.sorteio(this.T.atraso),
    });
    this.fila = Promise.resolve();
  }

  get id() { return this.tv ? this.idTv : this.eu?.id; }
  get souDono() { return !!this.id && this.mesa?.dono === this.id; }
  /** O jogador com os botões da sala: o do celular que comanda. Com a TV no comando, nenhum: os botões ficam nela. */
  get organizador() { return this.mesa && donoJoga(this.mesa) ? this.mesa.dono : null; }
  get organizo() { return !!this.eu && this.organizador === this.eu.id; }
  /** Escondida, a TV fica lenta demais para comandar. */
  get tvPode() { return this.tv && !!this.cofre && !this.escondida; }
  get pub() { return this.mesa?.pub ?? null; }
  get tela() {
    if (!this.eu && !this.tv) return 'inicio';
    if (!this.mesa) return this.tv ? 'vaga' : 'entrando';
    if (!this.tv && !this.mesa.jogadores.some((j) => j.id === this.eu.id)) return 'entrando';
    return this.mesa.etapa === 'sala' ? 'sala' : 'jogo';
  }
  get temTv() { return !!this.mesa?.tv; }
  /** A TV está contando a última jogada: os celulares esperam ela terminar. */
  get olhandoTv() { return !!this.mesa?.cena && this.temTv && Date.now() - this.cenaDesde < this.T.cena; }
  /** É comigo agora, e ainda não mandei minha jogada. */
  get minhaAcao() { return !!this.pub && !!this.eu && this.quemAge() === this.eu.id && !this.acao && !this.olhandoTv; }
  quemAge() {
    const p = this.pub;
    if (!p || p.fase === 'fim') return null;
    return p.fase === 'mostrar' ? p.palpite.responde : p.jogadores[p.vez].id;
  }
  presente(id) {
    return id === this.id || !this.canal || Date.now() - (this.sinais[id] ?? 0) < this.T.ausente;
  }

  // ---------------------------------------------------------------- entrar

  async criar(nome, codigo = novoCodigo()) {
    await this.identidade(nome);
    this.abrirSala(codigo);
    this.conectar();
  }

  /** Sem rede nenhuma: uma pessoa contra robôs. */
  async sozinho(nome, robos = 3) {
    await this.identidade(nome);
    this.abrirSala('');
    for (let i = 0; i < robos; i++) this.porRobo();
    this.ligarRelogio();
    this.mudou();
  }

  async entrar(nome, codigo) {
    await this.identidade(nome);
    this.codigo = codigo;
    this.entrouEm = Date.now();
    this.conectar();
  }

  /** Esta tela vira a TV da sala. Sem código, ela mesma inventa um. */
  async assistir(codigo = novoCodigo()) {
    const g = this.memoria?.ler(), volta = g?.v === 3 && g.idTv && g.codigo === codigo && Date.now() - g.quando < 3 * 3600e3;
    Object.assign(this, { tv: true, idTv: volta ? g.idTv : novoId(), codigo });
    // Sem cifra a TV só assiste, e um celular comanda.
    this.cofre = await this.criarCofre(volta ? g.jwk : undefined).catch(() => null);
    if (this.cofre) this.jwk = await this.cofre.exportar();
    if (volta && this.cofre) {
      Object.assign(this, { mesa: g.mesa, completo: g.completo });
      if (this.mesa.etapa === 'jogo') this.marcarEtapa();
    }
    this.conectar();
  }

  async identidade(nome, jwk) {
    this.cofre = await this.criarCofre(jwk);
    this.jwk = await this.cofre.exportar();
    this.eu = { id: novoId(), nome: nome.trim().slice(0, 14) || 'Detetive', quem: null };
  }

  abrirSala(codigo) {
    this.codigo = codigo;
    this.jaEntrei = true;
    this.mesa = {
      sala: novoId(), epoca: 1, seq: 0, dono: this.id, donoPk: this.cofre.pk, reserva: null, etapa: 'sala', cenario: CENARIOS[0].id, partida: 0, tv: this.tv, expulsos: [],
      jogadores: this.tv ? [] : [{ id: this.eu.id, nome: this.eu.nome, quem: R.SUSPEITOS[R.sorteio(R.SUSPEITOS.length)].id, pk: this.cofre.pk, ver: VERSAO }], pub: null,
    };
  }

  conectar() {
    this.canal = this.abrirCanal(this.codigo, {
      aoReceber: (m) => { this.fila = this.fila.then(() => this.receber(m)).catch(console.error); },
      aoConectar: (v) => {
        this.conectado = v;
        this.darPrazo();
        if (v) { this.conectadoEm = Date.now(); this.publicar(); }
        this.aoMudar();
      },
    });
    this.ligarRelogio();
    this.aoMudar();
  }

  ligarRelogio() {
    this.ultimoTique = Date.now();
    clearInterval(this.relogio);
    this.relogio = setInterval(() => this.bater(), this.T.tique);
  }

  // -------------------------------------------------------- sala de espera

  livres(menos) {
    const usados = this.mesa.jogadores.filter((j) => j.id !== menos).map((j) => j.quem);
    return R.SUSPEITOS.map((s) => s.id).filter((s) => !usados.includes(s));
  }
  porRobo() {
    if (!this.souDono) return;
    const m = this.mesa;
    if ( m.etapa !== 'sala' || m.jogadores.length >= R.MAX_JOGADORES) return;
    const livres = this.livres();
    const nome = NOMES_ROBOS.find((n) => !m.jogadores.some((j) => j.nome === n));
    m.jogadores.push({ id: novoId(), nome, quem: livres[R.sorteio(livres.length)], robo: true });
    this.mudou();
  }
  tirar(id) {
    if (!this.souDono) return;
    if (id === this.organizador || this.mesa.etapa !== 'sala') return;
    this.mesa.expulsos = [...this.mesa.expulsos ?? [], id];
    this.mesa.jogadores = this.mesa.jogadores.filter((j) => j.id !== id);
    this.mudou();
  }
  /** Barco ou estação: vale para a mesa toda, e só muda na sala de espera. */
  escolherCenario(qual) {
    if (!this.souDono || this.mesa.etapa !== 'sala' || !CENARIOS.some((c) => c.id === qual)) return;
    this.mesa.cenario = qual;
    this.mudou();
  }
  escolherQuem(quem) {
    this.eu.quem = quem;
    if (this.souDono) { this.trocarQuem(this.eu.id, quem); this.mudou(); } else { this.publicar(); this.aoMudar(); }
  }
  trocarQuem(id, quem) {
    const j = this.mesa.jogadores.find((x) => x.id === id);
    if (!j || !quem || j.quem === quem) return false;
    const outro = this.mesa.jogadores.find((x) => x.quem === quem);
    if (outro && !outro.robo) return false;
    if (outro) outro.quem = j.quem; // O robô cede o personagem.
    j.quem = quem;
    return true;
  }
  comecar() {
    if (!this.souDono) return;
    const m = this.mesa;
    // Dois toques seguidos não recomeçam uma partida em andamento.
    if ((m.etapa === 'jogo' && m.pub.fase !== 'fim') || !this.humanos()) return;
    m.etapa = 'sala';
    if (!m.noite || m.noite.fim) m.noite = novaNoite();
    // Qual dos motivos de cada pessoa vale nesta partida.
    m.caso = ((m.caso ?? R.sorteio(VERSOES)) + 1) % VERSOES;
    m.jogadores = m.jogadores.filter((j) => !j.saiu);
    while (m.jogadores.length < R.MIN_JOGADORES) this.porRobo();
    this.completo = R.novaPartida(R.embaralhar(m.jogadores), R.sorteio, (this.completo?.passo ?? 0) + 1);
    m.etapa = 'jogo';
    m.partida++;
    this.mudou();
  }
  /** Fecha o placar e mostra quem venceu a noite. A próxima partida começa outra. */
  encerrarNoite() {
    if (!this.souDono) return;
    const m = this.mesa;
    if (m.etapa !== 'jogo' || m.pub.fase !== 'fim' || !m.noite || m.noite.fim) return;
    m.noite.fim = true;
    this.mudou();
  }
  /** Conta a partida que acabou, uma vez só, mesmo que o comando troque de aparelho. */
  pontuar() {
    const m = this.mesa, { pub } = m;
    if (pub.fase !== 'fim' || !m.noite || m.pontuada === m.partida) return;
    m.pontuada = m.partida;
    const certo = pub.historia.some((h) => h.t === 'acusacao' && h.certo), { pontos } = m.noite;
    pontos[pub.vencedor] = (pontos[pub.vencedor] ?? 0) + (certo ? PONTOS.resolveu : PONTOS.sobrou);
    m.noite.partidas++;
  }
  voltarParaSala() {
    if (!this.souDono) return;
    if (this.mesa.etapa === 'jogo' && this.pub.fase !== 'fim') return;
    Object.assign(this.mesa, { etapa: 'sala', pub: null });
    if (this.mesa.noite?.fim) this.mesa.noite = novaNoite();
    this.mesa.jogadores = this.mesa.jogadores.filter((j) => !j.saiu);
    this.mudou();
  }

  // --------------------------------------------------------------- jogadas

  jogar(lance) {
    if (!this.minhaAcao) return;
    if (this.souDono && !this.passando) {
      if (R.aplicar(this.completo, this.eu.id, lance)) this.mudou();
      return;
    }
    this.acao = { passo: this.pub.passo, lance };
    this.publicar();
    this.aoMudar();
  }

  /** Chamado pelo dono sempre que algo muda: recalcula vistas e avisa todos. */
  mudou() {
    const m = this.mesa;
    if (this.souDono) {
      m.seq++;
      if (m.etapa === 'jogo') {
        m.pub = R.publico(this.completo);
        this.pontuar();
        this.priv = this.eu ? R.privado(this.completo, this.eu.id) : null;
        this.marcarCena();
        this.marcarEtapa();
      } else m.cena = null;
      // Sempre há uma reserva: de preferência alguém presente, senão qualquer pessoa.
      const gente = m.jogadores.filter((j) => !j.robo && !j.saiu && j.id !== this.id);
      m.reserva = (gente.find((j) => this.presente(j.id)) ?? gente[0])?.id ?? null;
      m.tv = this.haTv();
      m.paraTv = this.oferecer();
      this.publicar();
    }
    this.guardar();
    this.aoMudar();
  }

  /** A TV que deve receber o comando deste celular, se houver uma pronta. */
  oferecer() {
    const c = this.candidata, agora = Date.now();
    if (this.tv || !c || agora - c.em > this.T.ausente || this.mesa.jogadores.some((j) => !j.robo && !j.saiu && !(j.ver >= VERSAO))) return null;
    if (this.oferta?.id !== c.id) this.oferta = { id: c.id, desde: agora };
    return c.id;
  }
  /** Enquanto a TV assume, este celular não mexe na partida: ela seguiria de um ponto anterior. */
  get passando() { return this.souDono && !!this.mesa.paraTv && !!this.oferta && Date.now() - this.oferta.desde < this.T.passar; }

  marcarEtapa() {
    if (this.pub.passo === this.passoVisto) return;
    this.passoVisto = this.pub.passo;
    this.contarTempo();
  }
  /** O tempo de quem joga só corre depois que a TV termina de contar. */
  contarTempo() {
    this.desde = Date.now();
    const limite = this.mesa.cena ? null : this.limite();
    this.prazo = limite ? this.desde + limite : null;
  }

  /** Início, palpite, resposta, acusação e fim: a TV conta antes de a mesa seguir. */
  marcarCena() {
    const m = this.mesa, { pub } = m;
    m.narra = this.tv && this.apresenta;
    if (!m.narra) { m.cena = null; return; }
    const agora = [m.sala, m.partida, pub.total, !!pub.palpite, pub.fase === 'fim'].join();
    // Quem acabou de assumir ou recarregou não repete o que já foi contado.
    if (this.contado === null ? inicio(pub) || pub.fase === 'fim' : this.contado !== agora) { m.cena = pub.passo; this.cenaDesde = Date.now(); }
    this.contado = agora;
  }
  /** A TV terminou de contar. */
  seguir() {
    if (!this.souDono || !this.mesa.cena) return;
    this.mesa.cena = null;
    this.contarTempo();
    this.mudou();
  }

  reagir(qual) {
    if (!this.canal || !this.eu || !REACOES.includes(qual) || !this.podeReagir(this.eu.id)) return false;
    this.canal.enviar({ v: 1, t: 'reacao', de: this.eu.id, qual });
    this.aoReagir(this.eu.id, qual);
    return true;
  }
  /** Uma de cada vez: ninguém enche a TV de caras. */
  podeReagir(id) {
    const agora = Date.now();
    if (!this.mesa?.jogadores.some((j) => j.id === id) || agora - (this.reagiram[id] ?? 0) < this.T.reacao) return false;
    this.reagiram[id] = agora;
    return true;
  }

  humanos() { return this.mesa.jogadores.filter((j) => !j.robo && !j.saiu).length; }

  /** Tempo da etapa atual; null quando ninguém está esperando outra pessoa. */
  limite() {
    const id = this.quemAge(), j = this.mesa.jogadores.find((x) => x.id === id);
    if (!id || !j || j.robo || j.saiu || this.humanos() < 2) return null;
    return this.T[this.pub.fase];
  }

  // --------------------------------------------------------------- relógio

  bater() {
    const agora = Date.now();
    // Se este aparelho ficou parado, o silêncio dos outros não quer dizer nada.
    if (agora - this.ultimoTique > this.T.batida * 1.5 || (this.canal && !this.conectado)) this.darPrazo();
    this.ultimoTique = agora;
    const m = this.mesa;
    if (!m && !this.tv && this.eu) {
      if (agora - this.entrouEm > this.T.entrar) {
        return this.encerrar(this.conectado
          ? `Não achei a sala ${this.codigo}. Confira o código e se o jogo está aberto no outro aparelho.`
          : 'Sem conexão. Veja a internet deste aparelho e tente de novo.');
      }
      if (this.tvVaga && this.conectado && agora - Math.max(this.conectadoEm, this.entrouEm) > this.T.vaga + this.atraso) {
        // Só a TV está na sala: quem chegou primeiro abre a sala.
        this.abrirSala(this.codigo);
        return this.mudou();
      }
    }
    // Ninguém respondeu com esse código: a TV abre a sala.
    if (!m && this.tvPode && this.conectado && agora - this.conectadoEm > this.T.vaga) {
      this.abrirSala(this.codigo);
      return this.mudou();
    }
    // Na sala de espera só se assume o lugar de uma TV; de um celular, ela fecha com ele.
    if (m && this.eu && !this.souDono && m.reserva === this.eu.id && (this.copia || (m.etapa === 'sala' && !donoJoga(m))) && this.conectado &&
        agora - (this.sinais[m.dono] ?? 0) > this.T.assumir) return this.assumir();
    // A TV não chegou a assumir: a jogada que esperava por ela vale aqui.
    if (this.souDono && this.acao && !this.passando) {
      const { lance } = this.acao;
      this.acao = null;
      this.jogar(lance);
    }
    // Sem conexão o dono não anda sozinho com a partida: os outros não veriam.
    if (this.souDono && (!this.canal || this.conectado)) this.organizar(agora);
    if (this.canal && agora - (this.ultimoEnvio ?? 0) >= this.T.batida) this.publicar();
  }

  organizar(agora) {
    const m = this.mesa;
    if (this.passando) return;
    if (m.etapa === 'sala') {
      const antes = m.jogadores.length;
      m.jogadores = m.jogadores.filter((j) => j.robo || this.presente(j.id));
      if (m.jogadores.length !== antes) this.mudou();
      return;
    }
    if (!this.humanos()) {
      // Todos foram embora: a TV volta a esperar gente.
      Object.assign(m, { etapa: 'sala', pub: null, jogadores: [] });
      return this.mudou();
    }
    if (this.haTv() !== m.tv) this.mudou();
    if (m.cena) {
      if (agora - this.cenaDesde > this.T.cena) this.seguir();
      return;
    }
    const id = this.quemAge();
    if (!id) return;
    const j = m.jogadores.find((x) => x.id === id);
    const passou = agora - this.desde;
    const robo = !!(j.robo || j.saiu); // Vazio seria lido por `pensar` como licença para acusar.
    const limite = robo ? this.T.robo * this.calma() : this.limite() && (this.presente(id) ? this.limite() : this.T.semSinal);
    if (!limite || passou < limite) return;
    const e = this.completo;
    const lance = pensar(R.publico(e), R.privado(e, id), id, R.sorteio, { acusa: robo });
    if (R.aplicar(e, id, !robo && e.fase === 'agir' ? { t: 'passar' } : lance)) this.mudou();
  }

  /**
   * Quanto o robô espera a mais, para dar tempo de todos lerem: o número do dado,
   * a história do caso, o palpite e a resposta. Se a TV conta, ela já esperou.
   */
  calma() {
    const { fase } = this.pub, m = this.mesa;
    if (fase === 'andar') return 1.8;
    if (m.narra) return 1;
    // A TV está na sala, mas quem comanda é um celular: ela fala sem poder segurar a mesa.
    const fala = m.tv ? 2.2 : 1;
    return inicio(this.pub) ? 3.5 * fala : fase === 'mostrar' ? 1.6 * fala : fase === 'agir' ? 1.6 : 1;
  }

  assumir() {
    const m = this.mesa;
    this.completo = this.copia;
    this.copia = null;
    Object.assign(m, { dono: this.id, donoPk: this.cofre.pk, epoca: m.epoca + 1, seq: 0 });
    this.passoVisto = 0;
    this.candidata = this.oferta = this.acao = null;
    this.mudou();
  }

  haTv() { return this.tv || Object.values(this.tvs).some((t) => Date.now() - t < this.T.ausente); }

  darPrazo() {
    const agora = Date.now();
    // Quem recarregou ou assumiu ainda não ouviu a TV: vale o que a mesa dizia.
    if (this.mesa?.tv) this.tvs.mesa = agora;
    for (const j of this.mesa?.jogadores ?? []) this.sinais[j.id] = agora;
    if (this.mesa) this.sinais[this.mesa.dono] = agora;
    if (this.souDono && this.prazo && this.limite()) { this.desde = agora; this.prazo = agora + this.limite(); }
  }

  /** O aplicativo voltou para a frente. */
  voltou() {
    if (!this.canal) return;
    this.darPrazo();
    this.canal.reconectar();
  }

  // ------------------------------------------------------------- mensagens

  async publicar() {
    if (!this.canal || !this.conectado) return;
    this.ultimoEnvio = Date.now();
    if (this.tv && !this.souDono) {
      return this.canal.enviar({ v: 1, t: 'tv', de: this.idTv, vaga: !this.mesa, ...(this.tvPode ? { pk: this.cofre.pk } : {}) });
    }
    const { eu, cofre, canal } = this;
    if (!this.souDono) {
      const dono = this.mesa && chaveDoDono(this.mesa), { acao } = this;
      const ficha = { v: 1, t: 'ficha', de: eu.id, nome: eu.nome, quem: eu.quem, pk: cofre.pk, ver: VERSAO };
      if (acao && dono) ficha.acao = await cofre.fechar(dono, acao);
      return canal.enviar(ficha);
    }
    const vez = this.vezEnvio = (this.vezEnvio ?? 0) + 1;
    const { mesa, completo } = this;
    // Um celular com a página antiga não sabe jogar com a TV no comando: `v` 2 faz ele não entrar pela metade.
    const m = { v: this.tv ? 2 : 1, t: 'mesa', de: this.id, ...copiar(mesa), restam: this.prazo ? this.prazo - Date.now() : null };
    const abertos = [];
    let copia = null, copiaTv = null;
    if (mesa.etapa === 'jogo') {
      for (const j of mesa.jogadores) {
        if (!j.robo && !j.saiu && j.id !== this.id) abertos.push([j, copiar(R.privado(completo, j.id))]);
      }
      const r = mesa.jogadores.find((j) => j.id === mesa.reserva);
      if (r) copia = [r.pk, copiar(completo)];
      if (mesa.paraTv) copiaTv = [this.candidata.pk, copiar(completo)];
    }
    m.priv = Object.fromEntries(await Promise.all(abertos.map(async ([j, p]) => [j.id, await cofre.fechar(j.pk, p)])));
    if (copia) m.copia = await cofre.fechar(...copia);
    if (copiaTv) m.copiaTv = await cofre.fechar(...copiaTv);
    // Se algo mudou enquanto cifrava, já há uma mensagem mais nova a caminho.
    if (vez === this.vezEnvio && this.canal === canal) canal.enviar(m);
  }

  async receber(m) {
    if (!m || ![1, 2].includes(m.v) || (!this.eu && !this.tv) || !confiavel(m)) return;
    if (m.t === 'mesa') return this.receberMesa(m);
    if (m.t === 'tv') {
      // Uma TV que pode comandar abre ela mesma a sala; as outras esperam um celular.
      this.tvVaga = m.vaga && !m.pk;
      // Todos anotam a TV, para quem abrir a sala ou assumir já saber dela.
      const nova = !this.tvs[m.de] || m.vaga;
      this.tvs[m.de] = Date.now();
      const pronta = !!m.pk && this.candidata?.id !== m.de;
      if (m.pk) this.candidata = { id: m.de, pk: m.pk, em: Date.now() };
      else if (this.candidata?.id === m.de) this.candidata = null;
      if ((nova || pronta) && this.souDono) this.mudou();
      return;
    }
    if (m.t === 'saiu') return this.receberSaida(m.de);
    if (m.t === 'reacao') {
      if (REACOES.includes(m.qual) && this.podeReagir(m.de)) this.aoReagir(m.de, m.qual);
      return;
    }
    if (m.t === 'ficha') {
      this.sinais[m.de] = Date.now();
      if (this.souDono) return this.receberFicha(m);
    }
  }

  async receberMesa(m) {
    let a = this.mesa;
    this.sinais[m.de] = Date.now();
    if (a && m.sala !== a.sala) {
      // Dois aparelhos abriram a mesma sala ao mesmo tempo: fica uma só, e quem
      // estava na outra entra nela como se chegasse agora.
      const velha = !this.souDono && Date.now() - (this.sinais[a.dono] ?? 0) > this.T.ausente;
      if (!cede(a, m) && !(this.tv && velha)) { if (this.souDono) this.publicar(); return; }
      if (this.eu) Object.assign(this.eu, { quem: null });
      this.jaEntrei = false;
      this.mesa = this.completo = a = null;
    } else if (a && !maisNovo(m, a)) {
      // Um antigo dono voltou sem saber que foi substituído.
      if (this.souDono && m.epoca < a.epoca) this.publicar();
      if (m.seq === a.seq && m.epoca === a.epoca && m.restam) this.prazo = Date.now() + m.restam;
      return;
    }
    const { v, t, de, priv, copia, copiaTv, restam, ...mesa } = m;
    if (mesa.cena !== a?.cena) this.cenaDesde = Date.now();
    if (this.tv) {
      this.mesa = mesa;
      this.completo = null;
      this.prazo = restam ? Date.now() + restam : null;
      this.memoria?.apagar();
      if (mesa.paraTv === this.idTv && this.tvPode) {
        this.copia = copiaTv ? await this.cofre.abrir(chaveDoDono(mesa), copiaTv) : null;
        if (this.copia || mesa.etapa === 'sala') return this.assumir();
      }
      return this.aoMudar();
    }
    const eu = this.eu.id, dentro = mesa.jogadores.some((j) => j.id === eu);
    if (!dentro) {
      const volta = mesa.etapa === 'sala' && !donoJoga(mesa) && !mesa.expulsos?.includes(eu);
      if (this.jaEntrei && !volta) return this.encerrar('Você saiu da sala.');
      // Ficou longe e a TV tirou da lista: é só entrar de novo.
      if (this.jaEntrei) { this.jaEntrei = false; this.mesa = null; }
      if (mesa.etapa === 'jogo') return this.encerrar(`A partida da sala ${this.codigo} já começou.`);
      if (mesa.jogadores.length >= R.MAX_JOGADORES && !mesa.jogadores.some((j) => j.robo)) {
        return this.encerrar(`A sala ${this.codigo} já tem ${R.MAX_JOGADORES} jogadores.`);
      }
    }
    const pk = chaveDoDono(mesa);
    const meu = priv?.[eu] ? await this.cofre.abrir(pk, priv[eu]) : null;
    const guarda = copia && mesa.reserva === eu ? await this.cofre.abrir(pk, copia) : null;
    if (!this.eu) return; // Saí enquanto a mensagem era aberta.
    const primeira = !this.mesa, trocou = !primeira && this.mesa.dono !== mesa.dono;
    this.mesa = mesa;
    this.completo = null;
    this.copia = guarda;
    this.priv = meu;
    this.jaEntrei = this.jaEntrei || dentro;
    this.prazo = restam ? Date.now() + restam : null;
    if (this.acao && (!mesa.pub || mesa.pub.passo > this.acao.passo)) this.acao = null;
    if (trocou) { this.sinais[mesa.dono] = Date.now(); this.publicar(); } // O novo dono pode não ter visto minha jogada.
    if (primeira) { this.darPrazo(); this.publicar(); }
    this.guardar();
    this.aoMudar();
  }

  async receberFicha(m) {
    const mesa = this.mesa, j = mesa.jogadores.find((x) => x.id === m.de);
    if (!j) {
      if (this.tv && !(m.ver >= VERSAO)) return;
      if (mesa.etapa !== 'sala' || mesa.expulsos?.includes(m.de)) return this.publicar();
      if (mesa.jogadores.length >= R.MAX_JOGADORES) {
        const k = mesa.jogadores.map((x) => !!x.robo).lastIndexOf(true);
        if (k < 0) return this.publicar();
        mesa.jogadores.splice(k, 1); // Gente de verdade tem preferência.
      }
      const livres = this.livres();
      const quem = livres.includes(m.quem) ? m.quem : livres[R.sorteio(livres.length)];
      mesa.jogadores.push({ id: String(m.de), nome: String(m.nome).slice(0, 14), quem, pk: m.pk, ver: m.ver });
      return this.mudou();
    }
    if (m.ver && j.ver !== m.ver) { j.ver = m.ver; if (this.candidata) this.mudou(); }
    if (this.passando) return; // Quem mandou repete para a TV.
    if (mesa.etapa === 'sala') { if (this.trocarQuem(m.de, m.quem)) this.mudou(); return; }
    if (!m.acao) return;
    const a = await this.cofre.abrir(j.pk, m.acao);
    if (a && this.completo && a.passo === this.completo.passo && R.aplicar(this.completo, j.id, a.lance)) this.mudou();
  }

  receberSaida(id) {
    const m = this.mesa;
    if (!m) return;
    if (id === m.dono && !this.souDono) {
      if (m.etapa === 'sala') {
        if (this.tv) { this.mesa = null; this.publicar(); return this.aoMudar(); }
        return this.encerrar('Quem criou a sala saiu, e ela foi fechada.');
      }
      const j = m.jogadores.find((x) => x.id === id);
      if (j) j.saiu = true;
      if (m.reserva === this.eu?.id && this.copia) { this.completo = this.copia; this.sair_(id); this.assumir(); }
      return;
    }
    if (this.souDono) { this.sair_(id); this.mudou(); }
  }

  /** Quem vai embora no meio deixa um robô no lugar, com as mesmas cartas. */
  sair_(id) {
    const m = this.mesa;
    if (m.etapa === 'sala') { m.jogadores = m.jogadores.filter((j) => j.id !== id); return; }
    const j = m.jogadores.find((x) => x.id === id);
    if (j) j.saiu = true;
    const e = this.completo && R.jogador(this.completo, id);
    if (e) e.robo = true;
  }

  sair() {
    if (this.canal && this.eu) this.canal.enviar({ v: 1, t: 'saiu', de: this.eu.id });
    this.encerrar(null);
  }

  encerrar(aviso) {
    clearInterval(this.relogio);
    const canal = this.canal;
    if (canal) setTimeout(() => canal.fechar(), 300); // Dá tempo de a despedida sair.
    this.memoria?.apagar();
    this.limpar();
    this.copia = null;
    this.tvVaga = false;
    this.aviso = aviso;
    this.aoMudar();
  }

  // --------------------------------------------------------------- guardar

  guardar() {
    if (!this.mesa || (this.tv && !this.souDono)) return;
    const { codigo, eu, idTv, jwk, mesa, completo, copia, priv, acao } = this;
    this.memoria?.gravar({ v: 3, codigo, eu, idTv, jwk, mesa, completo, copia, priv, acao, solo: !this.canal, quando: Date.now() });
  }

  /** Volta à partida depois de recarregar a página. */
  async retomar() {
    const g = this.memoria?.ler();
    if (!g || g.v !== 3 || Date.now() - g.quando > 3 * 3600e3) return false;
    this.cofre = await this.criarCofre(g.jwk);
    const { codigo, eu, jwk, mesa, completo, copia, priv, acao } = g;
    Object.assign(this, { codigo, eu, jwk, mesa, completo, copia, priv, acao, jaEntrei: true, entrouEm: Date.now() });
    if (this.souDono) {
      mesa.jogadores.find((j) => j.id === eu.id).ver = VERSAO; // A mesa pode vir de antes de uma atualização.
      if (mesa.etapa === 'jogo') this.marcarEtapa();
    }
    if (g.solo) { this.ligarRelogio(); this.aoMudar(); } else this.conectar();
    return true;
  }
}
