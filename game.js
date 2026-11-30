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

const prefereMenosAnimacao = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const mensagensDiversao = [
  "Escudo de gelo ativado! Proteção total na pista.",
  "Isso aí! Continue equilibrando o ovo com precisão.",
  "Excelente reflexo! O carrinho está firme nas curvas.",
  "Muito bem! Mantenha o ritmo para bater seu recorde.",
  "Impressionante! Domínio total sobre as montanhas."
];

const totalTrechos = 10;
const tamanhoTrecho = 950;

let jogando = false;
let tempoInicio = 0;
let ultimoTempo = 0;
let distancia = 0;
let velocidade = 130;
let equilibrio = 100;

let anguloOvo = 0;
let velocidadeAngularOvo = 0;

let tempoGelo = 0;
let pontos = 0;
let recorde = 0;
let moedas = 0;
let moedasTotais = 0;
let trechoAtual = 1;
let indiceMensagem = 0;

let veiculoAtual = "carroca";
let veiculosDesbloqueados = { carroca: true, carro: false, caminhao: false, onibus: false };

let acelerando = false;
let freando = false;

let elementosPista = [];
let floresCenario = [];

// Carrega dados salvos no navegador
try {
  const salvoRec = localStorage.getItem("egg_a_bordo_recorde");
  if (salvoRec) recorde = Number(salvoRec) || 0;
  textoRecorde.textContent = recorde;

  const salvoMoedas = localStorage.getItem("egg_a_bordo_moedas");
  if (salvoMoedas) moedasTotais = Number(salvoMoedas) || 0;

  const salvoVeiculos = localStorage.getItem("egg_a_bordo_veiculos");
  if (salvoVeiculos) veiculosDesbloqueados = JSON.parse(salvoVeiculos);

  const salvoAtual = localStorage.getItem("egg_a_bordo_veiculo_atual");
  if (salvoAtual) veiculoAtual = salvoAtual;
} catch (erro) {
  // Ignora se bloqueado
}

function gerarFlores() {
  floresCenario = [];
  const coresFlores = ["#facc15", "#f43f5e", "#ffffff", "#38bdf8", "#fb923c"];
  for (let i = 0; i < 50; i++) {
    floresCenario.push({
      x: i * 200 + Math.random() * 100,
      cor: coresFlores[i % coresFlores.length],
      tamanho: 5 + (i % 3) * 2
    });
  }
}

function gerarPista() {
  elementosPista = [];
  for (let t = 1; t <= totalTrechos; t++) {
    const inicioTrecho = (t - 1) * tamanhoTrecho + 450;
    const quantidadeObstaculos = 3 + Math.floor(t / 3);
    const espaco = (tamanhoTrecho - 180) / quantidadeObstaculos;

    for (let i = 0; i < quantidadeObstaculos; i++) {
      const posX = inicioTrecho + i * espaco;
      const tipos = ["montanha", "quebra-mola", "buraco", "montanha"];
      const tipoEscolhido = tipos[(t * 3 + i) % tipos.length];

      elementosPista.push({
        x: posX,
        tipo: tipoEscolhido,
        largura: tipoEscolhido === "montanha" ? 160 : 70,
        altura: tipoEscolhido === "montanha" ? 65 : 22,
        superado: false
      });

      // Menos gelos na pista (aparece apenas a cada 3 obstáculos)
      if (i % 3 === 0) {
        elementosPista.push({
          x: posX - 110,
          tipo: "gelo",
          largura: 28,
          altura: 28,
          coletado: false
        });
      }

      // Moedas de ouro bem distribuídas
      elementosPista.push({
        x: posX - 55,
        tipo: "moeda",
        largura: 24,
        altura: 24,
        coletado: false
      });
    }
  }
}

function alturaChao(x) {
  const base = 280;
  const ondaMontanha = Math.sin(x * 0.0035) * 28;
  let extra = 0;

  for (let i = 0; i < elementosPista.length; i++) {
    const item = elementosPista[i];
    if (item.tipo === "gelo" || item.tipo === "moeda") continue;

    const centro = item.x + item.largura / 2;
    const dist = Math.abs(x - centro);
    const metade = item.largura / 2;

    if (dist < metade) {
      const fator = Math.cos((dist / metade) * (Math.PI / 2));
      if (item.tipo === "quebra-mola") extra -= fator * 24;
      else if (item.tipo === "buraco") extra += fator * 28;
      else if (item.tipo === "montanha") extra -= fator * 75;
    }
  }
  return base + ondaMontanha + extra;
}

function iniciarJogo() {
  jogando = true;
  tempoInicio = performance.now();
  ultimoTempo = tempoInicio;
  distancia = 0;
  velocidade = 130;
  equilibrio = 100;
  anguloOvo = 0;
  velocidadeAngularOvo = 0;
  tempoGelo = 0;
  pontos = 0;
  moedas = 0;
  trechoAtual = 1;
  indiceMensagem = 0;

  gerarFlores();
  gerarPista();
  atualizarPainel();

  mensagemDica.innerHTML = "<strong>Egg a Bordo:</strong> Curta o dia ensolarado e colete muitas moedas!";
  telaSobreposta.classList.add("escondido");
  notificarAlturaPortal();

  requestAnimationFrame(loopPrincipal);
}

function montarMenuLoja() {
  tituloSobreposto.textContent = "Egg a Bordo";
  
  descricaoSobreposta.innerHTML = `
    <div style="margin-bottom: 6px;">Moedas disponíveis: <strong style="color: #facc15;">🪙 ${moedasTotais}</strong></div>
    <div style="font-size: 0.85rem; margin-bottom: 10px;">Escolha seu veículo vermelho de verão:</div>
    <div id="botoes-loja" style="display: flex; gap: 6px; justify-content: center; flex-wrap: wrap; margin-bottom: 8px;">
      <button data-veiculo="carroca" class="btn-veiculo" style="padding:6px 10px; font-size:0.8rem; border-radius:8px; border:none; cursor:pointer; background:${veiculoAtual==='carroca'?'#ef4444':'#52525b'}; color:#fff;">Carrinho Vermelho</button>
      <button data-veiculo="carro" class="btn-veiculo" style="padding:6px 10px; font-size:0.8rem; border-radius:8px; border:none; cursor:pointer; background:${veiculosDesbloqueados.carro?(veiculoAtual==='carro'?'#ef4444':'#52525b'):'#3f3f46'}; color:#fff;">Carro Esportivo (🪙30)</button>
      <button data-veiculo="caminhao" class="btn-veiculo" style="padding:6px 10px; font-size:0.8rem; border-radius:8px; border:none; cursor:pointer; background:${veiculosDesbloqueados.caminhao?(veiculoAtual==='caminhao'?'#ef4444':'#52525b'):'#3f3f46'}; color:#fff;">Caminhão (🪙60)</button>
      <button data-veiculo="onibus" class="btn-veiculo" style="padding:6px 10px; font-size:0.8rem; border-radius:8px; border:none; cursor:pointer; background:${veiculosDesbloqueados.onibus?(veiculoAtual==='onibus'?'#ef4444':'#52525b'):'#3f3f46'}; color:#fff;">Ônibus (🪙100)</button>
    </div>
  `;

  setTimeout(() => {
    const botoesLoja = document.querySelectorAll(".btn-veiculo");
    botoesLoja.forEach(btn => {
      btn.addEventListener("click", () => {
        const v = btn.getAttribute("data-veiculo");
        const custos = { carro: 30, caminhao: 60, onibus: 100 };
        
        if (veiculosDesbloqueados[v]) {
          veiculoAtual = v;
          try { localStorage.setItem("egg_a_bordo_veiculo_atual", v); } catch(e){}
          montarMenuLoja();
        } else if (moedasTotais >= custos[v]) {
          moedasTotais -= custos[v];
          veiculosDesbloqueados[v] = true;
          veiculoAtual = v;
          try {
            localStorage.setItem("egg_a_bordo_moedas", String(moedasTotais));
            localStorage.setItem("egg_a_bordo_veiculos", JSON.stringify(veiculosDesbloqueados));
            localStorage.setItem("egg_a_bordo_veiculo_atual", v);
          } catch(e){}
          montarMenuLoja();
        } else {
          alert("Você precisa de mais moedas para comprar este veículo!");
        }
      });
    });
  }, 50);
}

function finalizarJogo(venceu) {
  jogando = false;
  acelerando = false;
  freando = false;

  const pontosFinais = Math.round(pontos);
  const maximoPontos = 2000;
  const tempoEmMs = Math.max(1000, Math.round(performance.now() - tempoInicio));

  moedasTotais += moedas;
  try {
    localStorage.setItem("egg_a_bordo_moedas", String(moedasTotais));
  } catch(e){}

  if (pontosFinais > recorde) {
    recorde = pontosFinais;
    textoRecorde.textContent = recorde;
    try { localStorage.setItem("egg_a_bordo_recorde", String(recorde)); } catch(e){}
  }

  if (venceu) {
    tituloSobreposto.textContent = "Parabéns! Viagem Concluída!";
    descricaoSobreposta.innerHTML = `Você fez <strong>${pontosFinais} pontos</strong> e coletou <strong>🪙 ${moedas} moedas</strong>! (Total: 🪙 ${moedasTotais})`;
    mensagemDica.innerHTML = "<strong>Vitória!</strong> Passeio ensolarado concluído com sucesso!";
  } else {
    tituloSobreposto.textContent = "Ops! O ovo perdeu o equilíbrio!";
    descricaoSobreposta.innerHTML = `Você fez <strong>${pontosFinais} pontos</strong> e guardou <strong>🪙 ${moedas} moedas</strong>.`;
    mensagemDica.innerHTML = "<strong>Dica:</strong> Use o freio nas descidas íngremes!";
  }

  botaoIniciar.textContent = "Jogar Novamente";
  telaSobreposta.classList.remove("escondido");
  notificarAlturaPortal();
  montarMenuLoja();

  window.parent.postMessage(
    {
      type: "vrgame:finish",
      score: pontosFinais,
      maxScore: maximoPontos,
      timeMs: tempoEmMs,
      detail: { jogo: "egg-a-bordo", moedasColetadas: moedas }
    },
    "*"
  );
}

function atualizarPainel() {
  textoTrecho.textContent = `${trechoAtual} / ${totalTrechos}`;
  textoPontos.textContent = `${Math.round(pontos)} (🪙${moedas})`;

  const porcentagem = Math.max(0, Math.min(100, equilibrio));
  barraEquilibrio.style.width = `${porcentagem}%`;

  if (porcentagem > 55) barraEquilibrio.style.backgroundColor = "#22c55e";
  else if (porcentagem > 25) barraEquilibrio.style.backgroundColor = "#eab308";
  else barraEquilibrio.style.backgroundColor = "#ef4444";

  if (tempoGelo > 0) {
    avisoGelo.textContent = `Escudo de Gelo: ${tempoGelo.toFixed(1)}s`;
    avisoGelo.classList.add("ativo");
  } else {
    avisoGelo.textContent = "Escudo de Gelo: Desativado";
    avisoGelo.classList.remove("ativo");
  }
}

function atualizar(dt) {
  const velocidadeMinima = 100 + trechoAtual * 8;
  const velocidadeMaxima = 300 + trechoAtual * 12;

  if (acelerando) velocidade += 220 * dt;
  else if (freando) velocidade -= 280 * dt;
  else {
    const cruzeiro = 150 + trechoAtual * 10;
    velocidade += (cruzeiro - velocidade) * 1.5 * dt;
  }

  velocidade = Math.max(velocidadeMinima, Math.min(velocidadeMaxima, velocidade));
  distancia += velocidade * dt;
  pontos += (velocidade * dt) * 0.15;

  const novoTrecho = Math.min(totalTrechos, Math.floor(distancia / tamanhoTrecho) + 1);
  if (novoTrecho > trechoAtual) {
    trechoAtual = novoTrecho;
    pontos += 50;
    mensagemDica.innerHTML = `<strong>Trecho ${trechoAtual}!</strong> O sol brilha forte e a pista acelera.`;
  }

  if (distancia >= totalTrechos * tamanhoTrecho) {
    pontos += 200;
    finalizarJogo(true);
    return;
  }

  if (tempoGelo > 0) tempoGelo = Math.max(0, tempoGelo - dt);

  const posCarrocaX = distancia + 160;
  const yTraseira = alturaChao(posCarrocaX - 24);
  const yDianteira = alturaChao(posCarrocaX + 24);
  const inclinacaoPista = (yDianteira - yTraseira) / 48;

  const aceleracaoCarroca = (acelerando ? 1 : 0) - (freando ? 1 : 0);
  const forcaRestauradora = -anguloOvo * 18 - velocidadeAngularOvo * 3.5;
  const forcaInclinacao = -inclinacaoPista * 12 - aceleracaoCarroca * 4;
  
  velocidadeAngularOvo += (forcaRestauradora + forcaInclinacao) * dt;
  anguloOvo += velocidadeAngularOvo * dt;

  for (let i = 0; i < elementosPista.length; i++) {
    const item = elementosPista[i];

    if (item.tipo === "gelo" && !item.coletado) {
      if (Math.abs(item.x - posCarrocaX) < 42) {
        item.coletado = true;
        tempoGelo = 5.5;
        equilibrio = Math.min(100, equilibrio + 25);
        pontos += 40;
        const msg = mensagensDiversao[indiceMensagem % mensagensDiversao.length];
        indiceMensagem++;
        mensagemDica.innerHTML = `<strong>+40 pts!</strong> ${msg}`;
      }
    }

    if (item.tipo === "moeda" && !item.coletado) {
      if (Math.abs(item.x - posCarrocaX) < 38) {
        item.coletado = true;
        moedas += 1;
        pontos += 30;
        mensagemDica.innerHTML = "<strong>+🪙 1 Moeda!</strong> Guardada na sua carteira.";
      }
    }

    if (item.tipo !== "gelo" && item.tipo !== "moeda" && !item.superado && item.x + item.largura < posCarrocaX - 30) {
      item.superado = true;
      pontos += 25;
    }
  }

  if (tempoGelo > 0) {
    equilibrio = Math.min(100, equilibrio + 18 * dt);
    anguloOvo *= 0.8;
  } else {
    const desvio = Math.abs(anguloOvo);
    if (desvio > 0.4) {
      equilibrio -= (desvio - 0.4) * 35 * dt;
    } else {
      equilibrio = Math.min(100, equilibrio + 8 * dt);
    }
  }

  if (equilibrio <= 0) {
    equilibrio = 0;
    atualizarPainel();
    finalizarJogo(false);
    return;
  }

  atualizarPainel();
}

function desenhar() {
  const escuro = document.body.classList.contains("tema-escuro");

  // Céu azul bem ensolarado de verão
  ctx.fillStyle = escuro ? "#18181b" : "#38bdf8";
  ctx.fillRect(0, 0, tela.width, tela.height);

  // Sol radiante de verão
  ctx.fillStyle = "#facc15";
  ctx.beginPath();
  ctx.arc(690, 65, 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(250, 204, 21, 0.35)";
  ctx.beginPath();
  ctx.arc(690, 65, 55, 0, Math.PI * 2);
  ctx.fill();

  // Montanhas verdes ao fundo
  ctx.fillStyle = escuro ? "#14532d" : "#15803d";
  ctx.beginPath();
  ctx.moveTo(0, 290);
  for (let x = 0; x <= tela.width; x += 35) {
    const deslocamento = prefereMenosAnimacao ? 0 : distancia * 0.15;
    const yMontanha = 150 + Math.sin((x + deslocamento) * 0.006) * 65;
    ctx.lineTo(x, yMontanha);
  }
  ctx.lineTo(tela.width, 360);
  ctx.lineTo(0, 360);
  ctx.closePath();
  ctx.fill();

  // Estrada de grama verde vibrante
  ctx.fillStyle = escuro ? "#166534" : "#22c55e";
  ctx.beginPath();
  ctx.moveTo(0, 360);
  for (let x = 0; x <= tela.width; x += 8) {
    ctx.lineTo(x, alturaChao(distancia + x));
  }
  ctx.lineTo(tela.width, 360);
  ctx.closePath();
  ctx.fill();

  // Pista de terra marrom
  ctx.strokeStyle = escuro ? "#92400e" : "#b45309";
  ctx.lineWidth = 10;
  ctx.beginPath();
  for (let x = 0; x <= tela.width; x += 8) {
    const y = alturaChao(distancia + x) + 4;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Flores coloridas de verão na grama
  for (let i = 0; i < floresCenario.length; i++) {
    const flor = floresCenario[i];
    const telaX = flor.x - distancia;
    if (telaX > -20 && telaX < tela.width + 20) {
      const telaY = alturaChao(flor.x) + 18;
      ctx.strokeStyle = "#14532d";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(telaX, telaY);
      ctx.lineTo(telaX, telaY + 12);
      ctx.stroke();

      ctx.fillStyle = flor.cor;
      ctx.beginPath();
      ctx.arc(telaX, telaY, flor.tamanho, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Itens na pista (gelos, moedas e placas)
  for (let i = 0; i < elementosPista.length; i++) {
    const item = elementosPista[i];
    const telaX = item.x - distancia;
    if (telaX < -150 || telaX > tela.width + 150) continue;

    if (item.tipo === "gelo" && !item.coletado) {
      const telaY = alturaChao(item.x) - 24;
      ctx.fillStyle = "#38bdf8";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(telaX, telaY - 14);
      ctx.lineTo(telaX + 12, telaY);
      ctx.lineTo(telaX, telaY + 14);
      ctx.lineTo(telaX - 12, telaY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (item.tipo === "moeda" && !item.coletado) {
      const telaY = alturaChao(item.x) - 20;
      ctx.fillStyle = "#facc15";
      ctx.strokeStyle = "#ca8a04";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(telaX, telaY, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#713f12";
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("$", telaX, telaY + 4);
    } else if (item.tipo !== "gelo" && item.tipo !== "moeda") {
      const placaX = telaX - 25;
      const placaY = alturaChao(item.x - 25) - 34;
      ctx.fillStyle = "#eab308";
      ctx.fillRect(placaX - 10, placaY - 12, 20, 18);
      ctx.fillStyle = "#713f12";
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("!", placaX, placaY + 1);
    }
  }

  const carrocaTelaX = 160;
  const mundoX = distancia + carrocaTelaX;
  const carrocaTelaY = alturaChao(mundoX) - 14;
  const anguloPista = Math.atan2(alturaChao(mundoX + 20) - alturaChao(mundoX - 20), 40);

  ctx.save();
  ctx.translate(carrocaTelaX, carrocaTelaY);
  ctx.rotate(anguloPista);

  // Veículo principal na cor VERMELHA de verão
  if (veiculoAtual === "carro") {
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(-35, -24, 70, 22);
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(-20, -36, 40, 14);
  } else if (veiculoAtual === "caminhao") {
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(-42, -28, 84, 26);
    ctx.fillStyle = "#991b1b";
    ctx.fillRect(15, -36, 25, 14);
  } else if (veiculoAtual === "onibus") {
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(-50, -30, 100, 28);
  } else {
    // Carrinho vermelho padrão
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(-32, -20, 64, 18);
    ctx.strokeStyle = "#991b1b";
    ctx.lineWidth = 2;
    ctx.strokeRect(-32, -20, 64, 18);
  }

  // Ovo balançando com física de pêndulo
  ctx.save();
  ctx.translate(0, veiculoAtual === "onibus" ? -30 : -22);
  ctx.rotate(anguloOvo);

  ctx.fillStyle = "#fef3c7";
  ctx.strokeStyle = "#d97706";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, -14, 11, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (tempoGelo > 0) {
    ctx.strokeStyle = "#38bdf8";
    ctx.fillStyle = "rgba(56, 189, 248, 0.28)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -14, 23, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // Rodas pretas
  ctx.fillStyle = "#18181b";
  ctx.beginPath();
  ctx.arc(-20, 4, 10, 0, Math.PI * 2);
  ctx.arc(20, 4, 10, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function loopPrincipal(tempoAtual) {
  if (!jogando) return;
  const dt = Math.min(0.05, (tempoAtual - ultimoTempo) / 1000);
  ultimoTempo = tempoAtual;
  atualizar(dt);
  desenhar();
  if (jogando) requestAnimationFrame(loopPrincipal);
}

botaoIniciar.addEventListener("click", () => {
  iniciarJogo();
});

function configurarBotaoControle(botao, aoPressionar, aoSoltar) {
  botao.addEventListener("pointerdown", (e) => { e.preventDefault(); botao.classList.add("pressionado"); aoPressionar(); });
  botao.addEventListener("pointerup", () => { botao.classList.remove("pressionado"); aoSoltar(); });
  botao.addEventListener("pointerleave", () => { botao.classList.remove("pressionado"); aoSoltar(); });
  botao.addEventListener("pointercancel", () => { botao.classList.remove("pressionado"); aoSoltar(); });
}

configurarBotaoControle(botaoFrear, () => { freando = true; }, () => { freando = false; });
configurarBotaoControle(botaoAcelerar, () => { acelerando = true; }, () => { acelerando = false; });

window.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") { acelerando = true; botaoAcelerar.classList.add("pressionado"); }
  if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") { freando = true; botaoFrear.classList.add("pressionado"); }
});

window.addEventListener("keyup", (e) => {
  if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") { acelerando = false; botaoAcelerar.classList.remove("pressionado"); }
  if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") { freando = false; botaoFrear.classList.remove("pressionado"); }
});

function notificarAlturaPortal() {
  const altura = document.documentElement.scrollHeight;
  window.parent.postMessage({ type: "vrgame:resize", height: altura }, "*");
}

window.addEventListener("message", (evento) => {
  const dados = evento.data;
  if (!dados || typeof dados !== "object") return;
  if (dados.type === "vrgame:theme") {
    const temaEscuro = dados.theme === "dark" || dados.dark === true;
    document.body.classList.toggle("tema-escuro", temaEscuro);
    desenhar();
  }
  if (dados.type === "vrgame:fullscreen") {
    setTimeout(notificarAlturaPortal, 100);
  }
});

window.addEventListener("resize", notificarAlturaPortal);

gerarFlores();
gerarPista();
desenhar();
montarMenuLoja();
window.parent.postMessage({ type: "vrgame:ready" }, "*");
notificarAlturaPortal();