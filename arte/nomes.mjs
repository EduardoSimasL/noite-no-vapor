// Os nomes que o narrador sabe dizer. Para gravar mais, é só acrescentar aqui e
// rodar arte/vozes.mjs: os que já estão gravados não são pedidos de novo.
export const NOMES = `
Abel, Adriana, Adriano, Afonso, Agatha, Alan, Alana, Alberto, Alessandra, Alessandro, Alex, Alexandre, Alice, Aline, Alisson, Amanda, Amor, Ana,
Ana Beatriz, Ana Clara, Ana Júlia, Ana Luísa, Ana Paula, Anderson, André, Andreia, Ângela, Aninha, Antônio, Ariane, Arnaldo, Arthur, Augusto, Bárbara,
Bartô, Beatriz, Bel, Bela, Benício, Benjamin, Bento, Bernardo, Beto, Bia, Bianca, Biel, Binho, Breno, Brian, Bruna, Bruno, Cacá, Cadu, Caetano, Caio,
Camila, Camile, Carla, Carlos, Carol, Carolina, Caroline, Catarina, Cauê, Cecília, Célia, César, Charles, Chico, Cícero, Cíntia, Clara, Cláudia,
Cláudio, Cleber, Cris, Cristiane, Cristiano, Cristina, Daiane, Dani, Daniel, Daniela, Daniele, Danilo, Davi, Davi Lucas, David, Dé, Débora, Denis,
Denise, Detetive, Didi, Diego, Diogo, Dora, Douglas, Dourado, Dri, Duda, Dudu, Edson, Edu, Eduarda, Eduardo, Elaine, Eliana, Eliane, Elias, Elisa,
Eloá, Emanuel, Emanuele, Emily, Enzo, Érica, Estefany, Ester, Eva, Evandro, Evaristo, Évelin, Everton, Fabi, Fabiana, Fabiano, Fábio, Fabrício, Fátima,
Fê, Felipe, Fernanda, Fernando, Flávia, Flávio, Franciele, Francisco, Fred, Gabi, Gabriel, Gabriela, Geraldo, Gi, Gilberto, Giovana, Giovani, Gisele,
Glória, Gu, Guga, Gui, Guilherme, Gustavo, Guto, Heitor, Helena, Heloísa, Henrique, Hugo, Ian, Igor, Inês, Ingrid, Íris, Isa, Isaac, Isabela, Isadora,
Isis, Ivan, Janaína, Jandira, Jaqueline, Jean, Jefferson, Jéssica, Jô, Joana, João, João Pedro, João Vitor, Joaquim, Jonas, Jonatan, Jorge, José,
Joyce, Jú, Juca, Júlia, Juliana, Juliano, Júlio, Julio César, Juninho, Júnior, Karina, Kátia, Kauã, Kelly, Kevin, Kiko, Lambari, Lara, Lari, Larissa,
Laura, Lavínia, Lê, Leandro, Lelê, Léo, Leonardo, Letícia, Levi, Lia, Lídia, Lila, Lili, Lipe, Lívia, Lorena, Lorenzo, Lu, Lua, Luan, Luana, Lucas,
Lúcia, Luciana, Luciano, Luís, Luísa, Luiza Helena, Lulu, Luna, Mãe, Maiara, Maísa, Maitê, Malu, Manoela, Manu, Manuela, Marcelo, Márcia, Márcio,
Marco, Marcos, Mari, Maria, Maria Clara, Maria Eduarda, Mariana, Marília, Marina, Mário, Marta, Mateus, Maurício, Mauro, Mel, Melissa, Mi, Michele,
Miguel, Milena, Mirela, Mônica, Murilo, Nanda, Nando, Nat, Natália, Natan, Nati, Nelson, Nico, Nicolas, Nicole, Nina, Noah, Olívia, Otávio, Pacu, Pai,
Paola, Pati, Patrícia, Paula, Paulinho, Paulo, Pedrinho, Pedro, Pedro Henrique, Piaba, Pietra, Pietro, Pirarara, Pri, Priscila, Quitéria, Rafa, Rafael,
Rafaela, Raíssa, Ramon, Raquel, Raul, Rayane, Rebeca, Regina, Renan, Renata, Renato, Ricardo, Rita, Rô, Roberta, Roberto, Robson, Rodrigo, Roger,
Rogério, Romário, Rômulo, Ronaldo, Rosa, Rosana, Rosângela, Rubens, Sabrina, Samanta, Samara, Samu, Samuel, Sandra, Sara, Saulo, Sérgio, Silvana,
Sílvia, Silvio, Simone, Sofia, Solange, Sônia, Suelen, Surubim, Susana, Taís, Talita, Tamires, Tati, Tatiana, Tatiane, Téo, Teresa, Thales,
Théo Henrique, Tia, Tiago, Tico, Tina, Tio, Tomás, Toni, Traíra, Tuca, Tucunaré, Ulisses, Val, Valentina, Valéria, Vanessa, Vera, Verônica, Vi,
Vicente, Vini, Vinícius, Vitor, Vítor Hugo, Vitória, Vivi, Viviane, Vó, Vô, Wagner, Wellington, Wesley, William, Xande, Yasmin, Yuri, Zé, Zeca, Zezé,
Zuleica
`.trim().split(/,\s*/);
/** De cada nome saem três falas: sozinho, na vez e no palpite. */
export const tresFalas = (n) => [['nome', `${n}.`], ['vez', `Vez de ${n}.`], ['acha', `${n} acha:`]];
