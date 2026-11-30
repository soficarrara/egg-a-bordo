// Elementos da tela
const tela = document.getElementById("tela-jogo");
const ctx = tela.getContext("2d");

const textoTrecho = document.getElementById("texto-trecho");
const textoPontos = document.getElementById("texto-pontos");
const textoRecorde = document.getElementById("texto-recorde");
const barraEquilibrio = document.getElementById("barra-equilibrio");
const avisoGelo = document.getElementById("aviso-gelo");
const mensagemDica = document.getElementById("mensagem-dica");

const telaSobreposta = document.getElementById("tela-sobreposta");
const tituloSobreposto = document.getElementById("titulo-sobreposto");
const descricaoSobreposta = document.getElementById("descricao-sobreposta");
const botaoIniciar = document.getElementById("botao-iniciar");
const botaoFrear = document.getElementById("botao-frear");
const botaoAcelerar = document.getElementById("botao-acelerar");

// Verifica se o usuário prefere menos animação no computador ou celular
const prefereMenosAnimacao = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Dicas educativas de Educação Digital (senhas e proteção de dados)
const dicasEducativas = [
  "Escudo de Gelo ativado! Senhas fortes misturam letras, números e símbolos para proteger sua conta.",
  "Boa! Nunca compartilhe sua senha com amigos ou estranhos, mesmo em jogos online.",
  "Gelo coletado! Ativar a verificação em duas etapas protege seu perfil como um escudo extra.",
  "Excelente! Não envie seu endereço, telefone ou escola em chats públicos na internet.",
  "Escudo ativo! Evite usar datas de nascimento ou '123456' como senha: elas são fáceis de descobrir.",
  "Muito bem! Antes de postar uma foto, pense se ela mostra dados pessoais ou documentos.",
  "Proteção máxima! Use senhas diferentes para cada site ou aplicativo que você utiliza.",
  "Ótimo reflexo! Sempre saia da sua conta (fazer logout) ao usar computadores compartilhados na escola."
];

// Lista de 10 trechos com dificuldade crescente (obstáculos e escudos de gelo)
const totalTrechos = 10;
const tamanhoTrecho = 900; // Distância em pixels de cada trecho

// Variáveis principais do jogo
let jogando = false;
let tempoInicio = 0;
let ultimoTempo = 0;
let distancia = 0;
let velocidade = 140;
let equilibrio = 100; // De 0 a 100 (se chegar a 0, o ovo cai)
let inclinacaoOvo = 0;
let tempoGelo = 0; // Tempo restante do escudo de gelo em segundos
let pontos = 0;
let recorde = 0;
let trechoAtual = 1;
let indiceDica = 0;

// Estado dos controles
let acelerando = false;
let freando = false;

// Objetos da pista (obstáculos e itens de gelo)
let elementosPista = [];
let floresCenario = [];

// Carrega recorde salvo no navegador (se existir)
try {
  const salvo = localStorage.getItem("egg_a_bordo_recorde");
  if (salvo) recorde = Number(salvo) || 0;
  textoRecorde.textContent = recorde;
} catch (erro) {
  // Ignora se o navegador bloquear armazenamento local
}

// Cria flores decorativas para o cenário de primavera
function gerarFlores() {
  floresCenario = [];
  const coresFlores = ["#f43f5e", "#facc15", "#a855f7", "#fb923c", "#ffffff"];
  for (let i = 0; i < 45; i++) {
    floresCenario.push({
      x: i * 220 + Math.random() * 120,
      cor: coresFlores[i % coresFlores.length],
      tamanho: 5 + (i % 3) * 2
    });
  }
}

// Gera os obstáculos (quebra-molas, buracos, montanhas) e cristais de gelo dos 10 trechos
function gerarPista() {
  elementosPista = [];
  for (let t = 1; t <= totalTrechos; t++) {
    const inicioTrecho = (t - 1) * tamanhoTrecho + 450;
    // A cada trecho aumenta a quantidade e o desafio
    const quantidadeObstaculos = 2 + Math.floor(t / 3);
    const espaco = (tamanhoTrecho - 200) / quantidadeObstaculos;

    for (let i = 0; i < quantidadeObstaculos; i++) {
      const posX = inicioTrecho + i * espaco;
      const tipos = ["quebra-mola", "buraco", "montanha"];
      const tipoEscolhido = tipos[(t + i) % tipos.length];

      elementosPista.push({
        x: posX,
        tipo: tipoEscolhido,
        largura: tipoEscolhido === "montanha" ? 130 : 65,
        altura: tipoEscolhido === "montanha" ? 42 : 18,
        superado: false
      });

      // Coloca um cristal de gelo antes de alguns obstáculos para ajudar o jogador
      if (i % 2 === 0) {
        elementosPista.push({
          x: posX - 110,
          tipo: "gelo",
          largura: 28,
          altura: 28,
          coletado: false
        });
      }
    }
  }
}

// Calcula a altura do terreno em qualquer ponto X da estrada
function alturaChao(x) {
  const base = 290;
  // Onda suave de montanhas ao fundo da estrada
  const ondaMontanha = Math.sin(x * 0.004) * 14;
  let extra = 0;

  for (let i = 0; i < elementosPista.length; i++) {
    const item = elementosPista[i];
    if (item.tipo === "gelo") continue;

    const centro = item.x + item.largura / 2;
    const dist = Math.abs(x - centro);
    const metade = item.largura / 2;

    if (dist < metade) {
      const fator = Math.cos((dist / metade) * (Math.PI / 2));
      if (item.tipo === "quebra-mola") {
        extra -= fator * 18; // Sobe rápido
      } else if (item.tipo === "buraco") {
        extra += fator * 22; // Afunda na pista
      } else if (item.tipo === "montanha") {
        extra -= fator * 44; // Subida alta
      }
    }
  }
  return base + ondaMontanha + extra;
}

// Inicia ou reinicia a partida
function iniciarJogo() {
  jogando = true;
  tempoInicio = performance.now();
  ultimoTempo = tempoInicio;
  distancia = 0;
  velocidade = 150;
  equilibrio = 100;
  inclinacaoOvo = 0;
  tempoGelo = 0;
  pontos = 0;
  trechoAtual = 1;
  indiceDica = 0;

  gerarFlores();
  gerarPista();
  atualizarPainel();

  mensagemDica.innerHTML = "<strong>Dica de Educação Digital:</strong> Proteja suas senhas e mantenha o ovo firme nos obstáculos!";
  telaSobreposta.classList.add("escondido");
  notificarAlturaPortal();

  requestAnimationFrame(loopPrincipal);
}

// Finaliza o jogo (por queda do ovo ou por completar os 10 trechos)
function finalizarJogo(venceu) {
  jogando = false;
  acelerando = false;
  freando = false;

  const pontosFinais = Math.round(pontos);
  const maximoPontos = 2000;
  const tempoEmMs = Math.max(1000, Math.round(performance.now() - tempoInicio));

  if (pontosFinais > recorde) {
    recorde = pontosFinais;
    textoRecorde.textContent = recorde;
    try {
      localStorage.setItem("egg_a_bordo_recorde", String(recorde));
    } catch (erro) {
      // Ignora erro de armazenamento
    }
  }

  if (venceu) {
    tituloSobreposto.textContent = "Parabéns! Viagem Concluída!";
    descricaoSobreposta.innerHTML =
      `Você completou os 10 trechos e fez <strong>${pontosFinais} pontos</strong>! ` +
      `Assim como você protegeu o ovo na estrada, lembre-se de usar senhas fortes e não expor dados pessoais na internet.`;
    mensagemDica.innerHTML = "<strong>Vitória!</strong> Você dominou a estrada e as dicas de segurança digital.";
  } else {
    tituloSobreposto.textContent = "Ops! O ovo perdeu o equilíbrio!";
    descricaoSobreposta.innerHTML =
      `Você alcançou o trecho <strong>${trechoAtual} de 10</strong> com <strong>${pontosFinais} pontos</strong>. ` +
      `Dica: free nos buracos e quebra-molas, ou pegue o <strong>Escudo de Gelo</strong> (como a verificação em duas etapas) para não cair!`;
    mensagemDica.innerHTML = "<strong>Por que caiu?</strong> Passar rápido demais sem frear ou sem escudo desestabiliza o ovo.";
  }

  botaoIniciar.textContent = "Jogar Novamente";
  telaSobreposta.classList.remove("escondido");
  notificarAlturaPortal();

  // Envia o resultado final para o portal da escola
  window.parent.postMessage(
    {
      type: "vrgame:finish",
      score: pontosFinais,
      maxScore: maximoPontos,
      timeMs: tempoEmMs,
      detail: { jogo: "egg-a-bordo" }
    },
    "*"
  );
}

// Atualiza textos e barras na interface
function atualizarPainel() {
  textoTrecho.textContent = `${trechoAtual} / ${totalTrechos}`;
  textoPontos.textContent = Math.round(pontos);

  const porcentagem = Math.max(0, Math.min(100, equilibrio));
  barraEquilibrio.style.width = `${porcentagem}%`;

  if (porcentagem > 55) {
    barraEquilibrio.style.backgroundColor = "#22c55e";
  } else if (porcentagem > 25) {
    barraEquilibrio.style.backgroundColor = "#eab308";
  } else {
    barraEquilibrio.style.backgroundColor = "#ef4444";
  }

  if (tempoGelo > 0) {
    avisoGelo.textContent = `Escudo de Gelo: ${tempoGelo.toFixed(1)}s`;
    avisoGelo.classList.add("ativo");
  } else {
    avisoGelo.textContent = "Escudo de Gelo: Desativado";
    avisoGelo.classList.remove("ativo");
  }
}

// Atualiza a física e as regras do jogo a cada quadro
function atualizar(dt) {
  // Velocidade mínima sobe aos poucos conforme o trecho avança
  const velocidadeMinima = 110 + trechoAtual * 10;
  const velocidadeMaxima = 320 + trechoAtual * 15;

  if (acelerando) {
    velocidade += 240 * dt;
  } else if (freando) {
    velocidade -= 320 * dt;
  } else {
    // Retorna suavemente para a velocidade de cruzeiro
    const cruzeiro = 160 + trechoAtual * 12;
    velocidade += (cruzeiro - velocidade) * 1.5 * dt;
  }

  velocidade = Math.max(velocidadeMinima, Math.min(velocidadeMaxima, velocidade));
  distancia += velocidade * dt;
  pontos += (velocidade * dt) * 0.15;

  // Atualiza o trecho atual (1 a 10)
  const novoTrecho = Math.min(totalTrechos, Math.floor(distancia / tamanhoTrecho) + 1);
  if (novoTrecho > trechoAtual) {
    trechoAtual = novoTrecho;
    pontos += 50; // Bônus por completar o trecho
    mensagemDica.innerHTML = `<strong>Trecho ${trechoAtual} alcançado!</strong> A estrada ficou um pouco mais rápida. Mantenha o foco!`;
  }

  // Verifica se chegou ao final dos 10 trechos
  if (distancia >= totalTrechos * tamanhoTrecho) {
    pontos += 200;
    finalizarJogo(true);
    return;
  }

  // Reduz o tempo do escudo de gelo
  if (tempoGelo > 0) {
    tempoGelo = Math.max(0, tempoGelo - dt);
  }

  // Calcula a inclinação da carroça na pista
  const posCarrocaX = distancia + 160;
  const yTraseira = alturaChao(posCarrocaX - 24);
  const yDianteira = alturaChao(posCarrocaX + 24);
  const inclinacaoPista = (yDianteira - yTraseira) / 48;

  // Verifica coleta de gelo e passagem por obstáculos
  for (let i = 0; i < elementosPista.length; i++) {
    const item = elementosPista[i];

    // Coleta do cristal de gelo
    if (item.tipo === "gelo" && !item.coletado) {
      if (Math.abs(item.x - posCarrocaX) < 42) {
        item.coletado = true;
        tempoGelo = 5.5; // 5.5 segundos de imunidade
        equilibrio = Math.min(100, equilibrio + 25);
        pontos += 40;

        const dica = dicasEducativas[indiceDica % dicasEducativas.length];
        indiceDica++;
        mensagemDica.innerHTML = `<strong>+40 pts!</strong> ${dica}`;
      }
    }

    // Recompensa ao superar um obstáculo sem cair
    if (item.tipo !== "gelo" && !item.superado && item.x + item.largura < posCarrocaX - 30) {
      item.superado = true;
      pontos += 25;
      if (tempoGelo <= 0) {
        mensagemDica.innerHTML = "<strong>Bom controle (+25 pts)!</strong> Reduzir antes do obstáculo mantém seus dados — e o ovo — seguros.";
      }
    }
  }

  // Efeito dos obstáculos no equilíbrio do ovo
  const passandoObstaculo = Math.abs(inclinacaoPista) > 0.22;

  if (tempoGelo > 0) {
    // Com o escudo de gelo, o ovo fica estável e recupera equilíbrio
    equilibrio = Math.min(100, equilibrio + 18 * dt);
    inclinacaoOvo *= 0.85;
  } else if (passandoObstaculo) {
    // Se passar rápido demais em quebra-molas, buracos ou montanhas, perde equilíbrio
    if (velocidade > 175) {
      const impacto = (velocidade - 165) * Math.abs(inclinacaoPista) * 1.45;
      equilibrio -= impacto * dt;
      inclinacaoOvo = inclinacaoPista * 1.6;
    } else {
      // Passando devagar, balança só um pouco
      equilibrio -= 8 * dt;
      inclinacaoOvo = inclinacaoPista * 0.8;
    }
  } else {
    // Na estrada reta, o jogador recupera equilíbrio aos poucos
    equilibrio = Math.min(100, equilibrio + 10 * dt);
    inclinacaoOvo += (inclinacaoPista - inclinacaoOvo) * 6 * dt;
  }

  // Se o equilíbrio zerar, o ovo cai e o jogo termina
  if (equilibrio <= 0) {
    equilibrio = 0;
    atualizarPainel();
    finalizarJogo(false);
    return;
  }

  atualizarPainel();
}

// Desenha o cenário de primavera, a estrada, os obstáculos, a carroça e o ovo
function desenhar() {
  const escuro = document.body.classList.contains("tema-escuro");

  // Céu de primavera (