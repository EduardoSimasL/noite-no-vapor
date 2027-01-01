# Noite no Vapor

Jogo de dedução online, em português, para 1 a 8 celulares, com o tabuleiro na TV se quiser. Alguém foi morto no meio da viagem: descubra quem foi, com o quê e onde.

**Jogar:** https://eduardosimasl.github.io/noite-no-vapor/ (na TV, https://eduardosimasl.github.io/noite-no-vapor/?tv)

Nome, história, personagens, tabuleiro e desenhos são originais.

## Cenários

Quem organiza a sala escolhe um antes de começar.

| Cenário | História |
|---|---|
| Barco | O Coronel, dono do vapor, foi encontrado morto durante a viagem |
| Estação | A chuva derrubou a ponte, o trem parou, a luz caiu, e o Comendador, dono da ferrovia, apareceu morto |

As regras, os caminhos e as distâncias são os mesmos. Mudam o desenho, os oito lugares, dois objetos, a história, os motivos e as falas. Por dentro, os códigos das cartas são sempre os do barco (`docs/cenario.js` diz o que cada um vira): assim as regras e os robôs não precisam saber onde a partida se passa.

## Como funciona

- **Sem banco de dados e sem login.** Os aparelhos conversam pelo Realtime do Supabase (só Broadcast), no mesmo projeto do Figurinha Secreta. Nada é gravado no servidor; a partida fica guardada no próprio aparelho, para voltar se a página recarregar.
- **A TV comanda a partida.** Ela abre a sala, sorteia as cartas e aplica as regras; e só ela tem os botões de pôr robô, começar, pular uma cena e jogar de novo. Quem sair não derruba a sala. Sem TV, comanda (e tem os botões) o celular que criou a sala. Se quem comanda sumir, um celular assume com uma cópia cifrada, e devolve o comando quando a TV volta.
- **A TV conta a partida.** Cada palpite, resposta e acusação vira uma cena com voz, de um narrador só, que chama cada pessoa pelo nome que ela digitou: "Edu acha: Quitéria, com a corda, nos Camarotes." Enquanto ela conta, os celulares mostram "Olhe para a TV" e o relógio não corre. As falas são gravadas antes, com a voz Charon (a história e as cartas no Gemini; os nomes no Google Cloud, Chirp 3 HD), e vão prontas no site; `testes/vozes.html` toca uma por uma.
- **Caras.** Cada celular pode mandar uma cara para a mesa: ela sobe na TV, em cima da peça da pessoa, e em todos os celulares.
- **Som em cada aparelho.** Os efeitos são gerados na hora pelo navegador, e cada tela tem o seu botão de mudo. Na TV é preciso um clique para o navegador liberar o áudio. `testes/sons.html` toca um por um.
- **Segredos cifrados.** Mãos e cartas mostradas só abrem no celular de destino. A TV mostra apenas o que todos podem ver. Quem comanda (a TV ou um celular) e o celular de reserva guardam a partida inteira na memória: a proteção é para uma mesa de amigos, não para campeonato.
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
| `docs/tabuleiro.js` | O mapa e as medidas de cada cenário, em pé e deitado |
| `docs/cenario.js` | Os cenários, e o nome das cartas em cada um |
| `docs/regras.js` | Cartas, vez, palpite, acusação |
| `docs/robo.js` | Os jogadores automáticos |
| `docs/partida.js` | A sala, os tempos e a troca de quem comanda |
| `docs/rede.js` | A conexão com o Supabase e a cifra |
| `docs/arte.js` | Personagens, cartas e peças, em SVG, e a camada do tabuleiro com nomes e toques |
| `docs/arte-estacao.js` | Os desenhos que só existem na estação: lugares, dois objetos e o Comendador |
| `docs/img/` | Cada cenário visto de cima, em pé, deitado e em miniatura. Imagens geradas, não editar à mão |
| `arte/` | De onde saem as imagens dos cenários: móveis, luz, água, chuva. `npm run desenhar` gera de novo (`npm run desenhar estacao`, só um) (precisa do Google Chrome e do macOS) |
| `docs/app.js`, `docs/estilo.css` | Telas do celular e da TV |
| `docs/dado.js` | O dado 3D e a rolagem |
| `docs/som.js` | Os efeitos sonoros |
| `docs/narrador.js` | O que a TV conta, e em que ordem: uma cena por vez |
| `docs/voz.js`, `docs/vozes/` | A voz da TV. Os áudios são gerados, não editar à mão |
| `docs/nomes.js` | Acha a gravação do nome digitado, pelo som: Thiago e Tiago são o mesmo áudio. Nome que não está gravado é dito pela voz do próprio aparelho |
| `arte/nomes.mjs` | Os nomes que o narrador sabe dizer. Para gravar mais, acrescente aqui e rode o comando da linha de baixo |
| `arte/falas.mjs` | O texto do narrador. Depois de mudar: `GERADOR=/caminho/google-tts.js node arte/vozes.mjs` |
| `docs/casos.js` | Quem morreu em cada cenário e os motivos de cada personagem. Só história, não muda as regras |
| `docs/aula.js` | O vídeo de como se joga, animado com os desenhos do jogo. `node arte/video.mjs saida.mp4` grava em arquivo (precisa do Google Chrome e do ffmpeg) |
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
