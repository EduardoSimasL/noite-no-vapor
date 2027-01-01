// Como achar a gravação do nome que a pessoa digitou (docs/vozes/nomes/).
// O que conta é o som: "Thiago" e "Tiago", "Matheus" e "Mateus" são o mesmo áudio.

/** "Ana Júlia!" → "anajulia". Serve também de nome do arquivo. */
export function chaveDoNome(escrito) {
  const s = String(escrito).normalize('NFC').toLowerCase().replace(/ô(?![a-zà-ú])/g, 'ou').normalize('NFD').replace(/[^a-z]/g, '');
  return s.replace(/(.)\1+/g, '$1').replace(/ph/g, 'f').replace(/([^cln]|^)h/g, '$1').replace(/hn/g, 'n').replace(/ct/g, 't').replace(/ck/g, 'c').replace(/qu(?=[ei])/g, 'k').replace(/c(?=[aou])/g, 'k').replace(/y/g, 'i').replace(/w/g, 'v').replace(/z/g, 's').replace(/m$/, 'n').replace(/^s(?=[^aeiouh])/, 'es').replace(/^rachel/, 'rakel').replace(/(.)\1+/g, '$1');
}
// Tratamentos: se "Tia Lu" não está gravado, vale "Lu".
const TRATO = new Set(['robo', 'robou', 'dona', 'seu', 'tia', 'tio', 'vo', 'vou', 'dr', 'dra', 'prof', 'mestre', 'o', 'a'].map(chaveDoNome));

/** A chave do nome entre as gravadas, ou null. Tenta o nome todo e depois o primeiro nome. */
export function acharNome(escrito, gravados) {
  const tem = (k) => Object.prototype.hasOwnProperty.call(gravados, k);
  // "Jo" também é "Jô".
  const serve = (x) => { const k = chaveDoNome(x); return !k ? null : tem(k) ? k : k.endsWith('o') && tem(`${k}u`) ? `${k}u` : null; };
  const partes = String(escrito).split(/[^A-Za-zÀ-ÿ]+/).filter(Boolean);
  const semTrato = partes.length > 1 && TRATO.has(chaveDoNome(partes[0])) ? partes.slice(1) : partes;
  return serve(partes.join('')) || serve(semTrato.join('')) || (semTrato.length ? serve(semTrato[0]) : null);
}
