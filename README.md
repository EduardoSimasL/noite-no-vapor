# Noite no Vapor

Jogo de dedução online, em português, para 1 a 8 celulares, com o tabuleiro na TV se quiser. A carranca do barco sumiu: descubra quem levou, com o quê e onde escondeu.

**Jogar:** https://eduardosimasl.github.io/noite-no-vapor/ (na TV, https://eduardosimasl.github.io/noite-no-vapor/?tv)

Nome, história, personagens, tabuleiro e desenhos são originais.

## Como funciona

- **Sem banco de dados e sem login.** Os aparelhos conversam pelo Realtime do Supabase (só Broadcast), no mesmo projeto do Figurinha Secreta. Nada é gravado no servidor; a partida fica guardada no próprio celular, para voltar se a página recarregar.
- **Um celular organiza a partida.** Ele sorteia as cartas e aplica as regras. Se sumir, outro assume com uma cópia cifrada.
- **Segredos cifrados.** Mãos e cartas mostradas só abrem no celular de destino. A TV recebe apenas o que todos podem ver. O celular que organiza e o de reserva guardam a partida inteira na memória: a proteção é para uma mesa de amigos, não para campeonato.
- **Mesa de 3 a 8.** Faltou gente, entram robôs. Quem sai no meio deixa um robô com as suas cartas.

## Endereços

| Endereço | O que abre |
|---|---|
| `/` | O jogo no celular |
| `/?sala=ABCDE` | Convite para uma sala |
| `/?tv` | A tela da TV, com QR code |
| `/?aba=2` | Outro jogador no mesmo navegador, para testar |

## Arquivos

| Arquivo | O que faz |
|---|---|
| `docs/tabuleiro.js` | O mapa do barco e as medidas em pé e deitado |
| `docs/regras.js` | Cartas, vez, palpite, acusação, porto |
| `docs/robo.js` | Os jogadores automáticos |
| `docs/partida.js` | A sala, os tempos e a troca de quem organiza |
| `docs/rede.js` | A conexão com o Supabase e a cifra |
| `docs/arte.js` | Personagens, cartas e peças, em SVG, e a camada do tabuleiro com nomes e toques |
| `docs/img/` | O barco visto de cima, em pé e deitado. Imagens geradas, não editar à mão |
| `arte/` | De onde saem as imagens do barco: móveis, luz, água. `npm run desenhar` gera de novo (precisa do Google Chrome e do macOS) |
| `docs/app.js`, `docs/estilo.css` | Telas do celular e da TV |
| `docs/dado.js` | O dado 3D e a rolagem |
| `docs/qr.js` | O QR code da sala |

## Rodar e testar

```bash
python3 -m http.server 8795 --directory docs
```

```bash
npm test
```

Em outro aparelho, o jogo precisa de endereço `https`: sem isso o navegador não libera a cifra.

No plano grátis, o Supabase pausa o projeto depois de uma semana sem uso. Se as salas pararem de conectar, reative no painel. Jogar contra robôs não depende disso.
