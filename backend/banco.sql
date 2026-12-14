-- =====================================================================
-- Desvario: O Reino do Avesso — script do banco de dados (MySQL 8+)
-- Cria o banco, as tabelas e alguns registros de exemplo.
-- Como executar (na pasta raiz do projeto):
--   mysql -u root -p -e "source backend/banco.sql"
--   ou abrir no MySQL Workbench / phpMyAdmin e executar o script inteiro
-- =====================================================================

-- Garante que os acentos do arquivo (UTF-8) sejam lidos corretamente,
-- mesmo em terminais do Windows que usam outra codificação por padrão
SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS desvario
  CHARACTER SET utf8mb4;

USE desvario;

-- Recria as tabelas do zero (primeiro as que têm chave estrangeira)
DROP TABLE IF EXISTS favoritos;
DROP TABLE IF EXISTS cartas;
DROP TABLE IF EXISTS usuarios;

-- ---------------------------------------------------------------------
-- Usuários: a senha é guardada com hash (bcrypt), nunca em texto puro
-- ---------------------------------------------------------------------
CREATE TABLE usuarios (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  nome        VARCHAR(80)  NOT NULL,
  email       VARCHAR(120) NOT NULL UNIQUE,
  senha_hash  VARCHAR(100) NOT NULL,
  criado_em   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------------------
-- Cartas: recurso principal do sistema.
-- usuario_id é a chave estrangeira para o usuário que criou a carta.
-- ---------------------------------------------------------------------
CREATE TABLE cartas (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  titulo          VARCHAR(80)  NOT NULL,
  categoria       VARCHAR(20)  NOT NULL,   -- Monstro Normal | Monstro de Efeito | Magia | Armadilha
  subtipo         VARCHAR(30)  NOT NULL,   -- Normal, Efeito, Efeito FLIP, Magia de Campo...
  atributo        VARCHAR(10)  NULL,       -- só monstros: CHÁ, TEMPO, TINTA, ESPELHO, FOLHA, CINZA
  nivel           TINYINT      NULL,       -- só monstros: 1 a 12
  tipo_monstro    VARCHAR(30)  NULL,       -- só monstros: Fera, Sonhador, Burocrata...
  atk             SMALLINT     NULL,       -- só monstros
  def             SMALLINT     NULL,       -- só monstros
  resumo          VARCHAR(255) NOT NULL,
  efeito          TEXT         NULL,
  historia        TEXT         NULL,
  regiao          VARCHAR(40)  NOT NULL,
  deck            VARCHAR(40)  NOT NULL,
  copias          TINYINT      NOT NULL DEFAULT 1,
  imagem          VARCHAR(255) NULL,
  descricao_arte  TEXT         NULL,
  usuario_id      INT          NOT NULL,
  criado_em       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_cartas_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------------------
-- Favoritos: liga um usuário às cartas que ele favoritou (muitos para muitos).
-- A chave primária dupla impede favoritar a mesma carta duas vezes.
-- ---------------------------------------------------------------------
CREATE TABLE favoritos (
  usuario_id  INT       NOT NULL,
  carta_id    INT       NOT NULL,
  criado_em   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (usuario_id, carta_id),
  CONSTRAINT fk_favoritos_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_favoritos_carta FOREIGN KEY (carta_id) REFERENCES cartas(id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------------------
-- Usuários de exemplo (senha de ambos: desvario123)
-- ---------------------------------------------------------------------
INSERT INTO usuarios (id, nome, email, senha_hash) VALUES
  (1, 'Mestre de Desvario', 'mestre@desvario.com', '$2b$10$Y2J8iqcGGgrImhrdx0dGTuFQYo/APtwqcxJyuxgFT007qQ7vt5aXu'),
  (2, 'Jogador Convidado',  'jogador@desvario.com', '$2b$10$Y2J8iqcGGgrImhrdx0dGTuFQYo/APtwqcxJyuxgFT007qQ7vt5aXu');

-- ---------------------------------------------------------------------
-- As 43 cartas do jogo, criadas pelo usuário 1 (Mestre de Desvario)
-- ---------------------------------------------------------------------
INSERT INTO cartas
  (id, titulo, categoria, subtipo, atributo, nivel, tipo_monstro, atk, def, resumo,
   efeito, historia, regiao, deck, copias, imagem, descricao_arte, usuario_id)
VALUES
  (1, 'Sr. Pontual, o Caracol Cronista', 'Monstro Normal', 'Normal', 'TEMPO', 2, 'Fera', 700, 1200, 'Caracol cronista que carrega um relógio sempre atrasado no lugar da concha.', NULL, 'Carrega nas costas um relógio que nunca acertou a hora. Ainda assim, chega sempre no momento exato em que ninguém o esperava.', 'Bosque das Horas Tortas', 'Sonhadores de Desvario', 2, 'img/cartas/dsv-001-sr-pontual.webp', 'Caracol gordinho e simpático, de monóculo e cachecol, que carrega um relógio de bolso de latão enorme no lugar da concha. Os ponteiros andam ao contrário. Trilha de musgo com números romanos caídos pelo chão.', 1),
  (2, 'Capitão Botão', 'Monstro Normal', 'Normal', 'TINTA', 4, 'Brinquedo', 1700, 1300, 'Soldado de brinquedo costurado com botões, guardião leal de Desvario.', NULL, 'Costurado com botões de mil casacos esquecidos. Jurou proteger Desvario até que a última linha se solte.', 'Jardim de Xadrez Vivo', 'Sonhadores de Desvario', 3, 'img/cartas/dsv-002-capitao-botao.webp', 'Soldado de brinquedo feito inteiramente de botões coloridos, costurados com linha vermelha. Agulha de costura como espada e dedal como capacete. Pose heroica sobre um carretel.', 1),
  (3, 'Margarida Fofoqueira', 'Monstro Normal', 'Normal', 'FOLHA', 3, 'Planta', 1200, 1000, 'Flor tagarela que conta os segredos do jardim antes mesmo de acontecerem.', NULL, 'Sabe todos os segredos do jardim e conta todos eles, principalmente os que ainda não aconteceram.', 'Jardim de Xadrez Vivo', 'Sonhadores de Desvario', 2, 'img/cartas/dsv-003-margarida-fofoqueira.webp', 'Margarida gigante de rosto expressivo, cochichando com a mão-folha na frente da boca. Flores menores escutam, curiosas. Canteiros em formato de tabuleiro.', 1),
  (4, 'Dragão Ponteiro', 'Monstro Normal', 'Normal', 'TEMPO', 7, 'Fera', 2500, 2000, 'Dragão de bronze e engrenagens cujo rugido atrasa o dia inteiro.', NULL, 'Dizem que seu rugido atrasa o dia inteiro em uma hora. Os relojoeiros de Desvario o temem e o adoram.', 'Bosque das Horas Tortas', 'Sonhadores de Desvario', 2, 'img/cartas/dsv-004-dragao-ponteiro.webp', 'Dragão imponente de bronze e engrenagens, com mostrador de relógio no peito e asas formadas por ponteiros. Ampulhetas pendem dos chifres. Céu crepuscular com vários sóis em horários diferentes.', 1),
  (5, 'Régua Sentinela', 'Monstro Normal', 'Normal', 'CINZA', 4, 'Burocrata', 1800, 1000, 'Soldado-régua da Ordem Cinzenta que transforma curvas em linhas retas.', NULL, 'Mede tudo, aprova nada. Onde passa, as curvas viram linhas retas.', 'Cidadela Cinzenta', 'Ordem Cinzenta', 3, 'img/cartas/dsv-005-regua-sentinela.webp', 'Soldado alto e magro com o corpo feito de régua de madeira graduada. Olhos são furos de fichário, lança é um lápis apontado. Tudo em cinza; atrás dele, uma paisagem colorida sendo ''endireitada''.', 1),
  (6, 'O Sonhador de Tinta', 'Monstro de Efeito', 'Efeito', 'TINTA', 4, 'Sonhador', 1600, 1400, 'O herói que caiu numa poça de tinta; recupera Lucidez ao vencer batalhas.', 'Se esta carta destruir um monstro do oponente em batalha, você ganha 500 PL.', 'Caiu numa poça de tinta e acordou do outro lado. Cada passo que dá devolve uma cor ao mundo.', 'Nosso mundo', 'Sonhadores de Desvario', 3, 'img/cartas/dsv-006-sonhador-de-tinta.webp', 'Jovem aventureiro de capa longa e surrada, mãos e barra da capa manchadas de tinta roxa e turquesa que escorre e pinta o chão cinza por onde pisa. Segura um pincel como varinha. Fundo metade colorido, metade cinzento.', 1),
  (7, 'Madame Bule, a Vidente', 'Monstro de Efeito', 'Efeito', 'CHÁ', 3, 'Utensílio', 1000, 1600, 'Chaleira vidente que reorganiza o topo do seu Deck ao ser invocada.', 'Quando esta carta for Invocada por Invocação-Normal: olhe as 3 cartas do topo do seu Deck e coloque-as de volta na ordem que quiser.', 'O chá sabe antes de você. Ela só traduz.', 'Mar de Chá Morno', 'Sonhadores de Desvario', 3, 'img/cartas/dsv-007-madame-bule.webp', 'Chaleira de porcelana antiga com rosto de senhora mística, xale estampado e brincos de colher. O vapor do bico forma cartas e símbolos no ar. Mesa com toalha de renda e bola de cristal de açúcar.', 1),
  (8, 'Coruja Invertida', 'Monstro de Efeito', 'Efeito', 'ESPELHO', 4, 'Fera', 1400, 1800, 'Coruja de cabeça para baixo que troca o ATK e a DEF de um monstro.', 'Uma vez por turno: escolha 1 monstro com a face para cima no campo; até o fim deste turno, troque o ATK e a DEF originais dele.', '.oãhc o êv amic arp ahlo meuQ (Quem olha pra cima vê o chão.)', 'Biblioteca de Portas', 'Sonhadores de Desvario', 3, 'img/cartas/dsv-008-coruja-invertida.webp', 'Coruja pendurada de cabeça para baixo num galho, mas seu reflexo no lago abaixo está em pé, olhando para o espectador. Olhos enormes como espelhos. Penas prateadas e azuladas com estrelas refletidas.', 1),
  (9, 'Xícara Saltitante', 'Monstro de Efeito', 'Efeito', 'CHÁ', 1, 'Utensílio', 300, 300, 'Xícara saltitante que compra uma carta quando é destruída em batalha.', 'Se esta carta for destruída em batalha e enviada ao Cemitério: compre 1 carta.', 'Pula de pires em pires. Quando cai, sempre derrama algo útil.', 'Mar de Chá Morno', 'Sonhadores de Desvario', 2, 'img/cartas/dsv-009-xicara-saltitante.webp', 'Xícara pequena e alegre com perninhas finas, pulando entre pires flutuantes. Gotas de chá dourado formam uma trilha. Fundo creme com papel de parede antigo.', 1),
  (10, 'Torre Andarilha do Xadrez Vivo', 'Monstro de Efeito', 'Efeito', 'FOLHA', 5, 'Brinquedo', 2000, 2200, 'Torre de xadrez andarilha que pode ser invocada sem Tributo, porém enfraquecida.', 'Você pode Invocar esta carta por Invocação-Normal sem Tributo. Se fizer isso, o ATK original dela se torna 1000.', 'Nunca anda em linha reta, o que deixa as outras peças do tabuleiro furiosas.', 'Jardim de Xadrez Vivo', 'Sonhadores de Desvario', 2, 'img/cartas/dsv-010-torre-andarilha-do-xadrez-vivo.webp', 'Torre de xadrez gigante de pedra coberta de hera e flores, andando com pernas de raízes por um jardim quadriculado. Peões-cogumelo fogem do caminho.', 1),
  (11, 'A Fiandeira de Sombras', 'Monstro de Efeito', 'Efeito', 'ESPELHO', 6, 'Sonhador', 2300, 1800, 'Tecelã de caminhos ilusórios que destrói uma Magia ou Armadilha ao chegar por Tributo.', 'Quando esta carta for Invocada por Invocação-Tributo: escolha 1 Magia ou Armadilha no campo e destrua-a.', 'Tece caminhos que só existem enquanto ninguém olha para eles.', 'Biblioteca de Portas', 'Sonhadores de Desvario', 2, 'img/cartas/dsv-011-fiandeira-de-sombras.webp', 'Figura esguia e elegante de vários braços finos, tecendo fios prateados que viram pontes e escadas no ar. Rosto parcialmente oculto por um véu espelhado. Fundo noturno azul-escuro com constelações costuradas.', 1),
  (12, 'Carimbador Cinzento', 'Monstro de Efeito', 'Efeito FLIP', 'CINZA', 3, 'Burocrata', 1300, 900, 'Burocrata que, ao ser virado, carimba e destrói um monstro do oponente.', 'FLIP: escolha 1 monstro que o oponente controla e destrua-o.', 'INDEFERIDO. INDEFERIDO. INDEFERIDO.', 'Cidadela Cinzenta', 'Ordem Cinzenta', 2, 'img/cartas/dsv-012-carimbador-cinzento.webp', 'Homenzinho atarracado de terno cinza com um carimbo gigante no lugar da cabeça, carimbando uma flor colorida que vira cinza na hora. Pilhas de papéis. Tudo cinza, exceto a flor.', 1),
  (13, 'O Arquiteto Cinzento', 'Monstro de Efeito', 'Efeito', 'CINZA', 8, 'Burocrata', 3000, 2500, 'Líder da Ordem Cinzenta: enfraquece todos os monstros do oponente.', 'Enquanto esta carta estiver com a face para cima no campo, todos os monstros que o oponente controla perdem 500 de ATK.', 'Um mundo sem absurdo é um mundo sem erros. E um mundo sem erros é perfeito.', 'Cidadela Cinzenta', 'Ordem Cinzenta', 2, 'img/cartas/dsv-013-arquiteto-cinzento.webp', 'Figura altíssima e rígida, sobretudo cinza impecável e cartola retangular, rosto liso sem traços. Esquadro e compasso gigantes nas mãos. Atrás dele, a cidade colorida vira uma planta arquitetônica cinza. Só os olhos brilham, brancos.', 1),
  (14, 'Poça de Tinta', 'Magia', 'Magia Normal', NULL, NULL, NULL, NULL, NULL, 'O portal para Desvario: busca um monstro de Nível 4 ou menor no Deck.', 'Adicione 1 monstro de Nível 4 ou menor do seu Deck à sua mão.', NULL, 'Nosso mundo', 'Sonhadores de Desvario', 3, 'img/cartas/dsv-014-poca-de-tinta.webp', 'Poça de tinta roxa e turquesa numa rua comum do nosso mundo, refletindo um céu impossível com luas e bules flutuando. Uma mão está entrando na poça.', 1),
  (15, 'Bosque das Horas Tortas', 'Magia', 'Magia de Campo', NULL, NULL, NULL, NULL, NULL, 'Campo de árvores-relógio que fortalece monstros TEMPO e FOLHA.', 'Todos os monstros TEMPO e FOLHA no campo ganham 300 de ATK e DEF.', NULL, 'Bosque das Horas Tortas', 'Sonhadores de Desvario', 2, 'img/cartas/dsv-015-bosque-das-horas-tortas.webp', 'Floresta de árvores retorcidas cujos troncos são relógios de pêndulo. Galhos terminam em ponteiros, folhas caem em formato de números. Luz dourada de fim de tarde. Sem personagens.', 1),
  (16, 'Chá Escaldante', 'Magia', 'Magia Normal', NULL, NULL, NULL, NULL, NULL, 'Um jato de chá fervente que causa 800 de dano ao oponente.', 'Cause 800 de dano ao oponente.', NULL, 'Mar de Chá Morno', 'Sonhadores de Desvario', 3, 'img/cartas/dsv-016-cha-escaldante.webp', 'Bule inclinado derramando um jato de chá fervente em espiral, muito vapor. Soldados-régua cinzentos fogem ao fundo.', 1),
  (17, 'Guarda-Chuva de Estrelas', 'Magia', 'Magia de Equipamento', NULL, NULL, NULL, NULL, NULL, 'Equipamento que recolhe estrelas e concede 600 de ATK a um monstro.', 'O monstro equipado ganha 600 de ATK.', NULL, 'Jardim de Xadrez Vivo', 'Sonhadores de Desvario', 2, 'img/cartas/dsv-017-guarda-chuva-de-estrelas.webp', 'Guarda-chuva aberto e virado para cima, recolhendo estrelas que caem do céu noturno. Cabo de bengala dourada em espiral.', 1),
  (18, 'A Porta Que Não Estava Lá', 'Armadilha', 'Armadilha Normal', NULL, NULL, NULL, NULL, NULL, 'Uma porta surge do nada, anula o ataque e encerra a Fase de Batalha.', 'Quando um monstro do oponente declarar um ataque: anule o ataque e encerre a Fase de Batalha.', NULL, 'Biblioteca de Portas', 'Sonhadores de Desvario', 3, 'img/cartas/dsv-018-porta-que-nao-estava-la.webp', 'Porta de madeira ornamentada, entreaberta, flutuando no meio do nada sem parede. Luz colorida sai pela fresta. Um soldado-régua cinzento dá de cara com ela no meio do ataque.', 1),
  (19, 'Espelho do Avesso', 'Armadilha', 'Armadilha Normal', NULL, NULL, NULL, NULL, NULL, 'Espelho que devolve o golpe e destrói o monstro atacante.', 'Quando um monstro do oponente declarar um ataque: destrua o monstro atacante.', NULL, 'Biblioteca de Portas', 'Sonhadores de Desvario', 3, 'img/cartas/dsv-019-espelho-do-avesso.webp', 'Espelho alto de moldura rococó; o reflexo mostra o atacante de cabeça para baixo se desfazendo em cacos. Rachaduras finas brilhando em azul-prateado.', 1),
  (20, 'Carimbo de Indeferido', 'Armadilha', 'Armadilha de Resposta', NULL, NULL, NULL, NULL, NULL, 'Resposta burocrática: pague 1000 PL para anular uma Magia.', 'Pague 1000 PL: anule a ativação de uma carta de Magia e destrua-a.', NULL, 'Cidadela Cinzenta', 'Ordem Cinzenta', 2, 'img/cartas/dsv-020-carimbo-de-indeferido.webp', 'Carimbo gigante descendo sobre uma carta mágica brilhante, deixando a marca ''INDEFERIDO'' em vermelho, a única cor da cena. O resto é cinza.', 1),
  (21, 'Esquadro Guardião', 'Monstro Normal', 'Normal', 'CINZA', 4, 'Burocrata', 1200, 2000, 'Guarda de ângulos retos com uma defesa difícil de atravessar.', NULL, 'Noventa graus. Nem um a mais, nem um a menos. Nenhum sonho passa por ele sem estar no ângulo correto.', 'Cidadela Cinzenta', 'Ordem Cinzenta', 3, 'img/cartas/dsv-021-esquadro-guardiao.webp', 'Guarda robusto com corpo em forma de esquadro de metal, escudo retangular e pés quadrados cravados no chão, bloqueando um portão cinza.', 1),
  (22, 'Clipe Espião', 'Monstro de Efeito', 'Efeito FLIP', 'CINZA', 1, 'Burocrata', 200, 300, 'Pequeno espião que revela a mão do oponente ao ser virado.', 'FLIP: olhe a mão do oponente.', 'Prende-se a qualquer documento, e a qualquer segredo.', 'Cidadela Cinzenta', 'Ordem Cinzenta', 2, 'img/cartas/dsv-022-clipe-espiao.webp', 'Clipe de papel retorcido em forma de bichinho, com óculos escuros minúsculos, espiando de trás de uma pilha de pastas, lupa na mão.', 1),
  (23, 'Secretária de Mil Gavetas', 'Monstro de Efeito', 'Efeito', 'CINZA', 4, 'Burocrata', 1500, 1500, 'Arquivo vivo que troca uma carta da mão por uma nova, uma vez por turno.', 'Uma vez por turno: você pode descartar 1 carta para comprar 1 carta.', 'Tudo está arquivado. Achar é que é o problema.', 'Cidadela Cinzenta', 'Ordem Cinzenta', 3, 'img/cartas/dsv-023-secretaria-de-mil-gavetas.webp', 'Senhora alta e séria cujo corpo é um arquivo de aço com dezenas de gavetas, algumas abertas e cheias de fichas. Coque apertado com lápis espetados, óculos de meia-lua.', 1),
  (24, 'Apontador Voraz', 'Monstro de Efeito', 'Efeito', 'CINZA', 3, 'Burocrata', 1400, 800, 'Destrói em batalha e faz o oponente descartar uma carta aleatória.', 'Se esta carta destruir um monstro do oponente em batalha: o oponente descarta 1 carta aleatória da mão.', 'Aponta tudo até sobrar só a ponta, e depois nem ela.', 'Cidadela Cinzenta', 'Ordem Cinzenta', 2, 'img/cartas/dsv-024-apontador-voraz.webp', 'Apontador de metal com boca cheia de dentes de lâmina, mastigando um lápis de cor (único ponto colorido). Aparas de lápis voam ao redor.', 1),
  (25, 'Compasso Perfurador', 'Monstro de Efeito', 'Efeito', 'CINZA', 4, 'Burocrata', 1600, 1200, 'Guerreiro de ponta afiada que causa dano mesmo contra defensores.', 'Se esta carta atacar um monstro em Posição de Defesa cuja DEF seja menor que o ATK desta carta: cause ao oponente dano igual à diferença.', 'Desenha círculos perfeitos. Principalmente em volta dos alvos.', 'Cidadela Cinzenta', 'Ordem Cinzenta', 3, 'img/cartas/dsv-025-compasso-perfurador.webp', 'Guerreiro esguio em forma de compasso: uma perna em ponta afiada cravada no chão, a outra traçando um círculo perfeito em volta de uma flor colorida assustada.', 1),
  (26, 'Borracha Apagadora', 'Monstro de Efeito', 'Efeito', 'CINZA', 5, 'Burocrata', 2100, 1600, 'Apaga um monstro fraco do oponente quando é invocada por Tributo.', 'Quando esta carta for Invocada por Invocação-Tributo: destrua 1 monstro com a face para cima que o oponente controla e que tenha 1500 ou menos de ATK.', 'Onde ela passa, nem o rascunho sobrevive.', 'Cidadela Cinzenta', 'Ordem Cinzenta', 2, 'img/cartas/dsv-026-borracha-apagadora.webp', 'Criatura massiva de borracha escolar, metade branca metade cinza, rolando sobre uma paisagem colorida e deixando um rastro branco e vazio, com farelos de borracha.', 1),
  (27, 'Grampeador Colossal', 'Monstro Normal', 'Normal', 'CINZA', 7, 'Burocrata', 2600, 1800, 'Grampeador gigante que prende o céu ao chão; exige dois Tributos.', NULL, 'Prende o céu ao chão para que nada mais flutue sem autorização.', 'Cidadela Cinzenta', 'Ordem Cinzenta', 2, 'img/cartas/dsv-027-grampeador-colossal.webp', 'Grampeador de metal do tamanho de um prédio, boca aberta como mandíbula, grampeando nuvens coloridas ao chão. Soldados-régua pequenos o acompanham.', 1),
  (28, 'Formulário em Três Vias', 'Magia', 'Magia Normal', NULL, NULL, NULL, NULL, NULL, 'Compre 2 cartas e descarte 1: papelada sempre gera mais papelada.', 'Compre 2 cartas e depois descarte 1 carta.', NULL, 'Cidadela Cinzenta', 'Ordem Cinzenta', 3, 'img/cartas/dsv-028-formulario-em-tres-vias.webp', 'Três folhas de formulário idênticas sobrepostas e flutuando, cheias de campos e caixinhas, com um carimbo pairando sobre elas. Ao fundo, uma fila infinita de pessoas cinzentas.', 1),
  (29, 'Cidadela Cinzenta', 'Magia', 'Magia de Campo', NULL, NULL, NULL, NULL, NULL, 'Campo da Ordem Cinzenta: fortalece CINZA e enfraquece os demais.', 'Todos os monstros CINZA no campo ganham 300 de ATK e DEF. Todos os monstros que não são CINZA perdem 200 de ATK.', NULL, 'Cidadela Cinzenta', 'Ordem Cinzenta', 2, 'img/cartas/dsv-029-cidadela-cinzenta.webp', 'Cidade monumental de prédios idênticos, retos e cinzentos, numa grade perfeita sob um céu sem nuvens, com uma torre-régua altíssima no centro. Nenhuma cor, sem personagens.', 1),
  (30, 'Linha Reta', 'Magia', 'Magia de Equipamento', NULL, NULL, NULL, NULL, NULL, 'Equipamento exclusivo de monstros CINZA que concede 700 de ATK.', 'Só pode ser equipada em um monstro CINZA. O monstro equipado ganha 700 de ATK.', NULL, 'Cidadela Cinzenta', 'Ordem Cinzenta', 2, 'img/cartas/dsv-030-linha-reta.webp', 'Linha reta perfeita em grafite cortando a imagem de ponta a ponta, ''endireitando'' um rio sinuoso, uma árvore torta e um arco-íris no caminho.', 1),
  (31, 'Decreto do Recolher', 'Magia', 'Magia Contínua', NULL, NULL, NULL, NULL, NULL, 'Muda a posição de batalha de um monstro do oponente a cada turno.', 'Uma vez por turno: escolha 1 monstro com a face para cima que o oponente controla e mude a posição de batalha dele.', NULL, 'Cidadela Cinzenta', 'Ordem Cinzenta', 2, 'img/cartas/dsv-031-decreto-do-recolher.webp', 'Pergaminho oficial pregado num muro cinza, letras rígidas e selo de cera. Sombras de criaturas coloridas se encolhem e se escondem.', 1),
  (32, 'Fila de Espera', 'Armadilha', 'Armadilha Contínua', NULL, NULL, NULL, NULL, NULL, 'Monstros recém-invocados pelo oponente precisam esperar para atacar.', 'Os monstros invocados pelo oponente não podem declarar ataque no turno em que foram invocados.', NULL, 'Cidadela Cinzenta', 'Ordem Cinzenta', 2, 'img/cartas/dsv-032-fila-de-espera.webp', 'Fila de criaturas coloridas de Desvario, entediadas, esperando diante de um guichê fechado com a placa ''VOLTE AMANHÃ''. Relógio de parede parado.', 1),
  (33, 'Auditoria Surpresa', 'Armadilha', 'Armadilha Normal', NULL, NULL, NULL, NULL, NULL, 'Armadilha que destrói um monstro forte assim que ele é invocado.', 'Quando o oponente Invocar por Invocação-Normal um monstro com 1500 ou mais de ATK: destrua esse monstro.', NULL, 'Cidadela Cinzenta', 'Ordem Cinzenta', 3, 'img/cartas/dsv-033-auditoria-surpresa.webp', 'Alçapão se abrindo no chão sob um monstro colorido, com três auditores cinzentos de prancheta surgindo de baixo, anotando tudo.', 1),
  (34, 'Bolinho Dorminhoco', 'Monstro Normal', 'Normal', 'CHÁ', 2, 'Utensílio', 600, 900, 'Bolinho de chá que cochila na borda do pires e só acorda com cheiro de açúcar.', NULL, 'Se ele acordar, é porque alguém abriu o açucareiro.', 'Mar de Chá Morno', 'Sonhadores de Desvario', 3, 'img/cartas/dsv-034-bolinho-dorminhoco.webp', 'Bolinho redondo de olhos sonolentos e touca de dormir, cochilando na borda de um pires de porcelana que flutua num mar âmbar de chá, com o vapor subindo como nuvenzinhas.', 1),
  (35, 'Esquilo Relojoeiro', 'Monstro de Efeito', 'Efeito', 'TEMPO', 3, 'Fera', 1100, 800, 'Esquilo que conserta relógios tortos e guarda os ponteiros no lugar de nozes.', 'Quando este monstro é invocado: ganhe 500 Pontos de Lucidez.', NULL, 'Bosque das Horas Tortas', 'Sonhadores de Desvario', 2, 'img/cartas/dsv-035-esquilo-relojoeiro.webp', 'Esquilo de monóculo de joalheiro consertando um relógio de bolso de latão num galho torto, com relógios pendurados nos galhos como frutas.', 1),
  (36, 'Peixe-Lanterna de Chá', 'Monstro de Efeito', 'Efeito', 'CHÁ', 4, 'Fera', 1500, 1000, 'Peixe que ilumina o fundo do mar de chá com um bule aceso na cabeça.', 'Uma vez por turno: este monstro ganha 300 de ATK até o fim do turno.', NULL, 'Mar de Chá Morno', 'Sonhadores de Desvario', 2, 'img/cartas/dsv-036-peixe-lanterna-de-cha.webp', 'Peixe redondo e simpático com um bulezinho aceso pendurado na cabeça como lanterna, nadando num mar âmbar de chá com cubos de açúcar no fundo.', 1),
  (37, 'Bailarina de Corda', 'Monstro de Efeito', 'Efeito', 'TEMPO', 3, 'Brinquedo', 1200, 1200, 'Bailarina de caixinha de música que dança sem parar enquanto a corda durar.', 'Se este monstro for destruído em batalha: compre 1 carta.', NULL, 'Jardim de Xadrez Vivo', 'Sonhadores de Desvario', 2, 'img/cartas/dsv-037-bailarina-de-corda.webp', 'Bailarina de caixinha de música com uma chave de corda de latão nas costas, girando numa casa de um tabuleiro de xadrez gigante, entre pétalas no ar.', 1),
  (38, 'Cogumelo Guarda-Chuva', 'Monstro Normal', 'Normal', 'FOLHA', 4, 'Planta', 1000, 1900, 'Cogumelo gigante que abre o chapéu para proteger os viajantes da chuva de tinta.', NULL, 'Embaixo dele, nenhuma cor escorre.', 'Bosque das Horas Tortas', 'Sonhadores de Desvario', 2, 'img/cartas/dsv-038-cogumelo-guarda-chuva.webp', 'Cogumelo gigante abrindo o chapéu pintado como um guarda-chuva, com bichinhos da floresta abrigados embaixo de uma chuva de gotas de tinta coloridas.', 1),
  (39, 'Gato de Espelho', 'Monstro de Efeito', 'Efeito FLIP', 'ESPELHO', 2, 'Fera', 800, 700, 'Gato cujo reflexo sempre faz o contrário do que ele faz.', 'FLIP: compre 1 carta.', NULL, 'Biblioteca de Portas', 'Sonhadores de Desvario', 2, 'img/cartas/dsv-039-gato-de-espelho.webp', 'Gato sentado diante de um espelho alto e ornamentado; o reflexo tem outra cor e faz a pose contrária. Ao redor, estantes cheias de portinhas.', 1),
  (40, 'Lápis Recruta', 'Monstro Normal', 'Normal', 'CINZA', 2, 'Burocrata', 900, 600, 'Lápis novato da Ordem Cinzenta que marcha em linha reta e nunca sai da margem.', NULL, 'Primeira regra: não rabiscar. Segunda regra: ver a primeira.', 'Cidadela Cinzenta', 'Ordem Cinzenta', 3, 'img/cartas/dsv-040-lapis-recruta.webp', 'Pequeno soldado-lápis marchando em linha perfeitamente reta pelas pautas de uma rua de papel numa cidadela cinza, com prédios todos iguais.', 1),
  (41, 'Fiscal de Formulários', 'Monstro de Efeito', 'Efeito', 'CINZA', 4, 'Burocrata', 1600, 1100, 'Fiscal feito de papéis empilhados que confere cada carimbo com uma lupa.', 'Quando este monstro destrói um monstro em batalha: o oponente perde 300 Pontos de Lucidez.', NULL, 'Cidadela Cinzenta', 'Ordem Cinzenta', 2, 'img/cartas/dsv-041-fiscal-de-formularios.webp', 'Funcionário alto e magro feito de formulários empilhados, com lupa e carimbo na mão, inspecionando uma longa fila de documentos num salão cinza.', 1),
  (42, 'Arquivo Blindado', 'Monstro Normal', 'Normal', 'CINZA', 4, 'Burocrata', 500, 2000, 'Arquivo de metal que tranca as gavetas e não deixa nada passar.', NULL, 'Tudo arquivado. Nada encontrado.', 'Cidadela Cinzenta', 'Ordem Cinzenta', 2, 'img/cartas/dsv-042-arquivo-blindado.webp', 'Criatura-arquivo de metal cinza com as gavetas fechadas como placas de armadura e um cadeado, de guarda num corredor cinza longo e reto.', 1),
  (43, 'Mata-Borrão Sombrio', 'Monstro de Efeito', 'Efeito', 'CINZA', 5, 'Burocrata', 2000, 1500, 'Monstro de mata-borrão que suga as cores e deixa tudo cinza.', 'Uma vez por turno: escolha 1 monstro TINTA do oponente; ele perde 500 de ATK até o fim do turno.', NULL, 'Cidadela Cinzenta', 'Ordem Cinzenta', 1, 'img/cartas/dsv-043-mata-borrao-sombrio.webp', 'Monstro enorme de mata-borrão absorvendo respingos de tinta colorida, que ficam cinza ao tocá-lo, com os muros da cidadela cinza ao fundo.', 1);

-- ---------------------------------------------------------------------
-- Algumas favoritas de exemplo do Jogador Convidado
-- ---------------------------------------------------------------------
INSERT INTO favoritos (usuario_id, carta_id) VALUES
  (2, 6),
  (2, 13),
  (2, 14);
