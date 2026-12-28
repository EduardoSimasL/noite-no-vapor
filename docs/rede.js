// Conversa entre os aparelhos e o cofre que protege o que é secreto.
import { SUPABASE_KEY, SUPABASE_URL } from './config.js';

const ESPERA = { entrada: 8000, batida: 15000, tentativa: 2000 };

/** Fala direto com o Supabase Realtime (só Broadcast), sem biblioteca. */
export class CanalSupabase {
  constructor(sala, { aoReceber, aoConectar }, espera = {}) {
    this.topico = `realtime:vapor:${sala}`;
    this.aoReceber = aoReceber;
    this.aoConectar = aoConectar;
    this.espera = { ...ESPERA, ...espera };
    this.conectado = false;
    this.ref = 0;
    this.abrir();
  }

  abrir() {
    this.parar();
    this.entrada = null;
    this.semEco = false;
    const ws = this.ws = new WebSocket(
      `${SUPABASE_URL.replace(/^http/, 'ws')}/realtime/v1/websocket?apikey=${encodeURIComponent(SUPABASE_KEY)}&vsn=1.0.0`);
    const meu = () => this.ws === ws && !this.fechado;
    // Uma tentativa pode travar sem erro nenhum: sem resposta a tempo, recomeça.
    this.limite = setTimeout(() => { if (meu() && !this.conectado) this.reconectar(); }, this.espera.entrada);
    ws.onopen = () => {
      if (!meu()) return;
      this.entrada = this.mandar('phx_join', {
        config: { broadcast: { ack: false, self: false }, presence: { key: '' }, postgres_changes: [], private: false },
      });
      this.batida = setInterval(() => {
        // O servidor responde a cada batida. Silêncio quer dizer conexão morta.
        if (this.semEco) return this.reconectar();
        this.semEco = true;
        this.mandar('heartbeat', {}, 'phoenix');
      }, this.espera.batida);
    };
    ws.onmessage = ({ data }) => {
      if (!meu()) return;
      this.semEco = false;
      const m = JSON.parse(data);
      if (m.topic !== this.topico) return;
      if (m.event === 'phx_reply' && m.ref === this.entrada) {
        if (m.payload.status === 'ok') this.situacao(true); else this.tentarDepois();
      } else if (m.event === 'broadcast') this.aoReceber(m.payload.payload);
      else if (m.event === 'phx_error' || m.event === 'phx_close') this.tentarDepois();
    };
    ws.onclose = () => { if (meu()) this.tentarDepois(); };
  }

  parar() {
    clearInterval(this.batida);
    clearTimeout(this.tentativa);
    clearTimeout(this.limite);
  }

  /** Larga a conexão atual sem esperar que ela confirme o fechamento. */
  largar() {
    const velho = this.ws;
    this.ws = null;
    this.parar();
    velho?.close();
    this.situacao(false);
  }

  tentarDepois() {
    this.largar();
    this.tentativa = setTimeout(() => this.abrir(), this.espera.tentativa);
  }

  situacao(v) {
    if (this.conectado === v) return;
    this.conectado = v;
    this.aoConectar(v);
  }

  mandar(event, payload, topic = this.topico) {
    if (this.ws?.readyState !== 1) return null;
    const ref = String(++this.ref);
    this.ws.send(JSON.stringify({ topic, event, payload, ref, join_ref: this.entrada ?? ref }));
    return ref;
  }

  enviar(dados) {
    if (this.conectado) this.mandar('broadcast', { type: 'broadcast', event: 'v', payload: dados });
  }

  /** Depois de o celular ficar bloqueado a conexão pode estar morta sem avisar. */
  reconectar() {
    if (this.fechado) return;
    this.largar();
    this.abrir();
  }

  fechar() {
    this.fechado = true;
    this.parar();
    this.ws?.close();
  }
}

// ------------------------------------------------------------------ conferência

/**
 * O canal é aberto a quem souber o código da sala, e o que chega vira tela. Então
 * nenhum texto pode trazer sinais de HTML. Só os nomes das pessoas podem ter
 * qualquer letra, e a tela sempre os escapa.
 */
export function confiavel(x, campo) {
  if (typeof x === 'string') return campo === 'nome' ? x.length <= 40 : !/[<>"'`&]/.test(x);
  if (x === null || typeof x !== 'object') return true;
  if (Array.isArray(x)) return x.every((y) => confiavel(y));
  return Object.keys(x).every((k) => confiavel(k) && confiavel(x[k], k));
}

// --------------------------------------------------------------------- cofre

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const deB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const CURVA = { name: 'ECDH', namedCurve: 'P-256' };

/**
 * O canal é aberto a quem tiver o código da sala, então mãos e cartas mostradas
 * viajam cifradas: só o par remetente e destinatário consegue abrir.
 */
export async function criarCofre(jwk) {
  const s = crypto.subtle;
  let par;
  if (jwk) {
    const { d, ...pub } = jwk;
    par = {
      privateKey: await s.importKey('jwk', jwk, CURVA, true, ['deriveKey']),
      publicKey: await s.importKey('jwk', { ...pub, key_ops: [] }, CURVA, true, []),
    };
  } else par = await s.generateKey(CURVA, true, ['deriveKey']);
  const chaves = new Map();
  const chave = (pk) => {
    if (!chaves.has(pk)) {
      chaves.set(pk, s.importKey('raw', deB64(pk), CURVA, false, [])
        .then((pub) => s.deriveKey({ name: 'ECDH', public: pub }, par.privateKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])));
    }
    return chaves.get(pk);
  };
  return {
    pk: b64(await s.exportKey('raw', par.publicKey)),
    exportar: () => s.exportKey('jwk', par.privateKey),
    async fechar(pk, dados) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const c = await s.encrypt({ name: 'AES-GCM', iv }, await chave(pk), new TextEncoder().encode(JSON.stringify(dados)));
      return `${b64(iv)}.${b64(c)}`;
    },
    /** null se não for para mim, se alguém mexeu na mensagem ou se ela não for confiável. */
    async abrir(pk, texto) {
      try {
        const [iv, c] = texto.split('.').map(deB64);
        const dados = JSON.parse(new TextDecoder().decode(await s.decrypt({ name: 'AES-GCM', iv }, await chave(pk), c)));
        return confiavel(dados) ? dados : null;
      } catch { return null; }
    },
  };
}
