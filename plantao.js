import { jsPDF } from 'jspdf';
import { sortearChamadosDaRodada } from './chamados.js';

const REGRA_DE_OURO = 'Regra de ouro: Olhe o primeiro dígito do número.';

const ROTULOS_CULPADO = {
  cliente: 'Cliente (nós)',
  servidor: 'Servidor (eles)',
  certo: 'Deu tudo certo',
};

const ROTULOS_CODIGO = {
  200: '200 OK',
  401: '401 Unauthorized',
  404: '404 Not Found',
  500: '500 Internal Server Error',
};

/* Estado principal da sessão no Plantão do Suporte */
const estadoPlantao = {
  chamadosAtivos: [],
  chamadosErrados: [],
  modoRevisaoErros: false,
  indiceChamadoAtual: 0,
  etapaAtual: 'passo1', // 'passo1' | 'passo2' | 'feedback'
  erroNesteChamado: false,
  vidas: 3,
  pontuacao: 0,
  combo: 1,
  maiorCombo: 1,
  acertos: 0,
  inicioChamadoMs: 0,
  intervaloAgilidade: null,
  somAtivo: true,
  modoClaro: false,
  audioCtx: null,
  diagnosticosRegistrados: [],
};

/* Referências de telas e controles principais */
const telaAbertura = document.getElementById('tela-abertura');
const telaChamado = document.getElementById('tela-chamado');
const telaResultado = document.getElementById('tela-resultado');

const indicadorRodadaTopo = document.getElementById('indicador-rodada-topo');
const botaoSom = document.getElementById('botao-som');
const botaoTema = document.getElementById('botao-tema');
const botaoIniciarRodada = document.getElementById('botao-iniciar-rodada');
const botaoProximoChamado = document.getElementById('botao-proximo-chamado');
const botaoBaixarPdf = document.getElementById('botao-baixar-pdf');
const botaoRefazerErrados = document.getElementById('botao-refazer-errados');
const botaoReiniciarRodada = document.getElementById('botao-reiniciar-rodada');
const botaoPaginaInicial = document.getElementById('botao-pagina-inicial');

/* Elementos do HUD e chamado */
const contadorChamado = document.getElementById('contador-chamado');
const hudVidas = document.getElementById('hud-vidas');
const hudCombo = document.getElementById('hud-combo');
const hudPontuacao = document.getElementById('hud-pontuacao');
const hudAgilidade = document.getElementById('hud-agilidade');
const barraProgressoVisual = document.getElementById('barra-progresso-visual');
const preenchimentoProgresso = document.getElementById('preenchimento-progresso');

const chamadoTipoEtiqueta = document.getElementById('chamado-tipo-etiqueta');
const chamadoOrigem = document.getElementById('chamado-origem');
const tituloChamado = document.getElementById('titulo-chamado');
const chamadoRelato = document.getElementById('chamado-relato');
const blocoTerminalChamado = document.getElementById('bloco-terminal-chamado');
const chamadoLinhaTerminal = document.getElementById('chamado-linha-terminal');

/* Mascote Node e Culpômetro na tela do chamado */
const painelSensorNode = document.getElementById('painel-sensor-node');
const mascoteChamadoImg = document.getElementById('mascote-chamado-img');
const mascoteChamadoLegenda = document.getElementById('mascote-chamado-legenda');
const culpometroPonteiro = document.getElementById('culpometro-ponteiro');
const culpometroStatus = document.getElementById('culpometro-status');

/* Painel das 2 etapas e feedback */
const blocoPasso1 = document.getElementById('bloco-passo-1');
const avisoPasso1 = document.getElementById('aviso-passo-1');
const botoesVeredito = document.querySelectorAll('[data-veredito]');

const blocoPasso2 = document.getElementById('bloco-passo-2');
const tituloPasso2 = document.getElementById('titulo-passo-2');
const botoesCodigo = document.querySelectorAll('[data-codigo]');

const retornoDiagnostico = document.getElementById('retorno-diagnostico');
const estadoDiagnostico = document.getElementById('estado-diagnostico');
const detalhePontosRetorno = document.getElementById('detalhe-pontos-retorno');
const explicacaoDiagnostico = document.getElementById('explicacao-diagnostico');
const regraOuroTexto = document.getElementById('regra-ouro-texto');

/* Elementos da tela de resultado */
const subtituloResultado = document.getElementById('subtitulo-resultado');
const mascoteResultadoImg = document.getElementById('mascote-resultado-img');
const mascoteResultadoLegenda = document.getElementById('mascote-resultado-legenda');
const trofeuPatente = document.getElementById('trofeu-patente');
const resumoAcertosFinal = document.getElementById('resumo-acertos-final');
const resumoPontosFinal = document.getElementById('resumo-pontos-final');
const resumoComboFinal = document.getElementById('resumo-combo-final');
const mensagemFinal = document.getElementById('mensagem-final');
const avisoPdf = document.getElementById('aviso-pdf');
const listaRevisaoChamados = document.getElementById('lista-revisao-chamados');

/* ==========================================================================
   SINTETIZADOR DE ÁUDIO WEB (sem arquivos externos, com botão de silenciar)
   ========================================================================== */
function garantirAudioContext() {
  if (!estadoPlantao.somAtivo) {
    return null;
  }
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) {
    return null;
  }
  if (!estadoPlantao.audioCtx) {
    estadoPlantao.audioCtx = new AudioCtor();
  }
  if (estadoPlantao.audioCtx.state === 'suspended') {
    estadoPlantao.audioCtx.resume().catch(() => {});
  }
  return estadoPlantao.audioCtx;
}

function emitirTom(frequencia, inicioSeg, duracaoSeg, tipoOnda = 'triangle', volume = 0.06) {
  const ctx = garantirAudioContext();
  if (!ctx) {
    return;
  }
  const agora = ctx.currentTime + inicioSeg;
  const oscilador = ctx.createOscillator();
  const ganho = ctx.createGain();

  oscilador.type = tipoOnda;
  oscilador.frequency.setValueAtTime(frequencia, agora);

  ganho.gain.setValueAtTime(0.0001, agora);
  ganho.gain.exponentialRampToValueAtTime(volume, agora + 0.015);
  ganho.gain.exponentialRampToValueAtTime(0.0001, agora + duracaoSeg);

  oscilador.connect(ganho);
  ganho.connect(ctx.destination);

  oscilador.start(agora);
  oscilador.stop(agora + duracaoSeg + 0.02);
}

function tocarSom(evento) {
  if (!estadoPlantao.somAtivo) {
    return;
  }
  if (evento === 'passo1') {
    emitirTom(440, 0, 0.08, 'triangle', 0.05);
    emitirTom(587.33, 0.06, 0.1, 'triangle', 0.05);
  } else if (evento === 'acerto') {
    emitirTom(523.25, 0, 0.09, 'triangle', 0.06);
    emitirTom(659.25, 0.08, 0.09, 'triangle', 0.06);
    emitirTom(783.99, 0.16, 0.16, 'sine', 0.07);
  } else if (evento === 'erro') {
    emitirTom(230, 0, 0.12, 'sawtooth', 0.045);
    emitirTom(175, 0.11, 0.18, 'sawtooth', 0.045);
  } else if (evento === 'boss') {
    emitirTom(330, 0, 0.12, 'square', 0.035);
    emitirTom(392, 0.12, 0.12, 'square', 0.035);
    emitirTom(493.88, 0.24, 0.2, 'triangle', 0.05);
  } else if (evento === 'final') {
    emitirTom(523.25, 0, 0.1, 'triangle', 0.06);
    emitirTom(659.25, 0.1, 0.1, 'triangle', 0.06);
    emitirTom(783.99, 0.2, 0.12, 'triangle', 0.06);
    emitirTom(1046.5, 0.32, 0.25, 'sine', 0.07);
  }
}

function alternarSom() {
  estadoPlantao.somAtivo = !estadoPlantao.somAtivo;
  if (botaoSom) {
    botaoSom.setAttribute('aria-pressed', String(estadoPlantao.somAtivo));
    botaoSom.textContent = estadoPlantao.somAtivo ? 'Som: ligado' : 'Som: silenciado';
  }
  if (estadoPlantao.somAtivo) {
    tocarSom('passo1');
  }
}

function aplicarTema(modoClaro) {
  estadoPlantao.modoClaro = Boolean(modoClaro);
  document.documentElement.classList.toggle('modo-claro', estadoPlantao.modoClaro);

  if (botaoTema) {
    botaoTema.setAttribute('aria-pressed', String(estadoPlantao.modoClaro));
    botaoTema.setAttribute(
      'aria-label',
      estadoPlantao.modoClaro ? 'Alternar para modo escuro' : 'Alternar para modo claro'
    );
  }

  try {
    window.localStorage.setItem('plantao-modo-claro', String(estadoPlantao.modoClaro));
  } catch {
    /* Ignora se o armazenamento local estiver bloqueado */
  }
}

function inicializarTema() {
  let modoClaroSalvo = false;
  try {
    modoClaroSalvo = window.localStorage.getItem('plantao-modo-claro') === 'true';
  } catch {
    modoClaroSalvo = false;
  }
  aplicarTema(modoClaroSalvo);
}

function alternarTema() {
  aplicarTema(!estadoPlantao.modoClaro);
  tocarSom('passo1');
}

/* ==========================================================================
   NAVEGAÇÃO, CULPÔMETRO, MASCOTE NODE E AGILIDADE
   ========================================================================== */
function exibirTela(nomeTela) {
  const telas = {
    abertura: telaAbertura,
    chamado: telaChamado,
    resultado: telaResultado,
  };

  Object.entries(telas).forEach(([chave, elemento]) => {
    if (!elemento) {
      return;
    }
    const visivel = chave === nomeTela;
    elemento.hidden = !visivel;
    elemento.classList.toggle('ativa', visivel);
  });

  window.scrollTo({ top: 0, behavior: 'auto' });
}

function atualizarCulpometro(direcao, rotulo) {
  if (!culpometroPonteiro || !culpometroStatus) {
    return;
  }

  let porcentagem = '50%';
  let classe = 'neutro';

  if (direcao === 'cliente') {
    porcentagem = '14%';
    classe = 'cliente';
  } else if (direcao === 'servidor') {
    porcentagem = '86%';
    classe = 'servidor';
  } else if (direcao === 'certo') {
    porcentagem = '50%';
    classe = 'certo';
  }

  culpometroPonteiro.style.left = porcentagem;
  culpometroPonteiro.classList.remove('neutro', 'cliente', 'certo', 'servidor');
  culpometroPonteiro.classList.add(classe);
  culpometroStatus.textContent = rotulo;
}

function definirExpressaoNode(estadoVisual, legenda) {
  if (!mascoteChamadoImg || !mascoteChamadoLegenda) {
    return;
  }

  const mapaAssets = {
    abertura: {
      src: './assets/node-abertura.svg',
      alt: 'Busto do mascote Node analisando o chamado',
    },
    feliz: {
      src: './assets/node-acerto.svg',
      alt: 'Busto do mascote Node sorrindo feliz para o status 200 OK',
    },
    bravo: {
      src: './assets/node-bravo.svg',
      alt: 'Busto do mascote Node bravo diante de erro 4xx do cliente',
    },
    fumegando: {
      src: './assets/node-fumegando.svg',
      alt: 'Busto do mascote Node fumegando com falha interna 500 do servidor',
    },
    erro: {
      src: './assets/node-erro.svg',
      alt: 'Busto do mascote Node com expressão analítica incentivando a revisão',
    },
  };

  const escolhido = mapaAssets[estadoVisual] || mapaAssets.abertura;
  mascoteChamadoImg.setAttribute('src', escolhido.src);
  mascoteChamadoImg.setAttribute('alt', escolhido.alt);
  mascoteChamadoLegenda.textContent = legenda;
}

function pararCronometroAgilidade() {
  if (estadoPlantao.intervaloAgilidade) {
    window.clearInterval(estadoPlantao.intervaloAgilidade);
    estadoPlantao.intervaloAgilidade = null;
  }
}

function calcularBonusAgilidade() {
  const segundos = (performance.now() - estadoPlantao.inicioChamadoMs) / 1000;
  if (segundos <= 8) {
    return { bonus: 50, segundos };
  }
  if (segundos <= 15) {
    return { bonus: 25, segundos };
  }
  return { bonus: 0, segundos };
}

function iniciarMedidorAgilidade() {
  pararCronometroAgilidade();
  estadoPlantao.inicioChamadoMs = performance.now();

  const atualizarTextoAgilidade = () => {
    if (!hudAgilidade || estadoPlantao.etapaAtual === 'feedback') {
      return;
    }
    const { bonus, segundos } = calcularBonusAgilidade();
    const segInt = Math.floor(segundos);
    if (bonus > 0) {
      hudAgilidade.textContent = `Agilidade: ${segInt}s (+${bonus} pts)`;
    } else {
      hudAgilidade.textContent = `Tempo livre: ${segInt}s`;
    }
  };

  atualizarTextoAgilidade();
  estadoPlantao.intervaloAgilidade = window.setInterval(atualizarTextoAgilidade, 250);
}

function atualizarHudGeral() {
  const totalChamados = estadoPlantao.chamadosAtivos.length || 10;
  const numeroAtual = Math.min(estadoPlantao.indiceChamadoAtual + 1, totalChamados);
  const prefixo = estadoPlantao.modoRevisaoErros ? 'Revisão · ' : '';

  if (contadorChamado) {
    contadorChamado.textContent = `${prefixo}Chamado ${numeroAtual} de ${totalChamados}`;
  }
  if (indicadorRodadaTopo) {
    indicadorRodadaTopo.textContent = `${prefixo}Chamado ${numeroAtual} de ${totalChamados}`;
  }
  if (hudVidas) {
    const cheios = '♥'.repeat(Math.max(0, estadoPlantao.vidas));
    const vazios = '♡'.repeat(Math.max(0, 3 - estadoPlantao.vidas));
    hudVidas.textContent = `Vidas: ${cheios}${vazios} (${estadoPlantao.vidas}/3)`;
  }
  if (hudCombo) {
    hudCombo.textContent = `Combo: ${estadoPlantao.combo}x`;
  }
  if (hudPontuacao) {
    hudPontuacao.textContent = `${estadoPlantao.pontuacao} pts`;
  }
  if (barraProgressoVisual) {
    barraProgressoVisual.setAttribute('aria-valuemax', String(totalChamados));
    barraProgressoVisual.setAttribute('aria-valuenow', String(numeroAtual));
  }
  if (preenchimentoProgresso) {
    const porcentagem = Math.round((numeroAtual / totalChamados) * 100);
    preenchimentoProgresso.style.width = `${porcentagem}%`;
  }
}

/* ==========================================================================
   FLUXO DOS CHAMADOS (PASSO 1 -> PASSO 2 -> FEEDBACK)
   ========================================================================== */
function mostrarChamadoAtual() {
  const chamadoAtual = estadoPlantao.chamadosAtivos[estadoPlantao.indiceChamadoAtual];
  if (!chamadoAtual) {
    mostrarResultadoFinal();
    return;
  }

  estadoPlantao.etapaAtual = 'passo1';
  estadoPlantao.erroNesteChamado = false;
  atualizarHudGeral();

  const ehChefe = Boolean(chamadoAtual.chefeFinal);

  if (chamadoTipoEtiqueta) {
    chamadoTipoEtiqueta.textContent = ehChefe
      ? 'Chefe final · Terminal HTTP'
      : 'Triagem em 2 passos';
    chamadoTipoEtiqueta.classList.toggle('etiqueta-chefe', ehChefe);
  }

  if (chamadoOrigem) {
    chamadoOrigem.textContent = ehChefe
      ? 'Terminal do Plantão · Mentor de Carreiras'
      : 'Atendimento · Mentor de Carreiras';
  }

  if (tituloChamado) {
    tituloChamado.textContent = ehChefe
      ? 'Chamado 10 · Análise de resposta no terminal'
      : `Chamado #${estadoPlantao.indiceChamadoAtual + 1} recebido`;
  }

  if (chamadoRelato) {
    chamadoRelato.textContent = chamadoAtual.texto;
  }

  if (blocoTerminalChamado && chamadoLinhaTerminal) {
    const temTerminal = Boolean(chamadoAtual.linhaTerminal);
    blocoTerminalChamado.hidden = !temTerminal;
    chamadoLinhaTerminal.textContent = temTerminal ? chamadoAtual.linhaTerminal : '';
  }

  if (painelSensorNode) {
    painelSensorNode.hidden = true;
  }
  definirExpressaoNode(
    'abertura',
    ehChefe
      ? 'Node · Chefe final no terminal! Leia a linha HTTP com atenção.'
      : 'Node · Analisando o relato: de quem é a responsabilidade?'
  );
  atualizarCulpometro('neutro', 'Aguardando veredito');

  if (blocoPasso1) {
    blocoPasso1.hidden = false;
  }
  if (avisoPasso1) {
    avisoPasso1.hidden = true;
    avisoPasso1.textContent = '';
    avisoPasso1.classList.remove('aviso-certo', 'aviso-erro');
  }
  botoesVeredito.forEach((botao) => {
    botao.disabled = false;
    botao.classList.remove('opcao-correta', 'opcao-incorreta', 'opcao-neutra');
  });

  if (blocoPasso2) {
    blocoPasso2.hidden = true;
  }
  botoesCodigo.forEach((botao) => {
    botao.disabled = false;
    botao.classList.remove('opcao-correta', 'opcao-incorreta', 'opcao-neutra');
  });

  if (retornoDiagnostico) {
    retornoDiagnostico.hidden = true;
    retornoDiagnostico.classList.remove('acerto', 'erro');
  }

  if (ehChefe) {
    tocarSom('boss');
  }

  iniciarMedidorAgilidade();
}

function registrarVidaPerdida() {
  if (estadoPlantao.erroNesteChamado) {
    return;
  }
  estadoPlantao.erroNesteChamado = true;
  estadoPlantao.vidas = Math.max(0, estadoPlantao.vidas - 1);
  estadoPlantao.combo = 1;
  atualizarHudGeral();
}

function escolherVeredito(vereditoEscolhido) {
  if (estadoPlantao.etapaAtual !== 'passo1') {
    return;
  }

  const chamadoAtual = estadoPlantao.chamadosAtivos[estadoPlantao.indiceChamadoAtual];
  if (!chamadoAtual) {
    return;
  }

  const acertouPasso1 = vereditoEscolhido === chamadoAtual.culpado;

  botoesVeredito.forEach((botao) => {
    const valor = botao.getAttribute('data-veredito');
    botao.disabled = true;

    if (valor === chamadoAtual.culpado) {
      botao.classList.add('opcao-correta');
    } else if (valor === vereditoEscolhido && !acertouPasso1) {
      botao.classList.add('opcao-incorreta');
    } else {
      botao.classList.add('opcao-neutra');
    }
  });

  if (painelSensorNode) {
    painelSensorNode.hidden = false;
  }
  atualizarCulpometro(
    chamadoAtual.culpado,
    `Direção: ${ROTULOS_CULPADO[chamadoAtual.culpado]}`
  );

  if (acertouPasso1) {
    tocarSom('passo1');
    if (avisoPasso1) {
      avisoPasso1.textContent = `✓ Veredito certo (${ROTULOS_CULPADO[chamadoAtual.culpado]}). Agora escolha o código HTTP.`;
      avisoPasso1.classList.remove('aviso-erro');
      avisoPasso1.classList.add('aviso-certo');
      avisoPasso1.hidden = false;
    }
  } else {
    tocarSom('erro');
    registrarVidaPerdida();
    if (avisoPasso1) {
      avisoPasso1.textContent = `✕ Na verdade, a pista aponta para: ${ROTULOS_CULPADO[chamadoAtual.culpado]} (-1 vida). Complete escolhendo o código HTTP.`;
      avisoPasso1.classList.remove('aviso-certo');
      avisoPasso1.classList.add('aviso-erro');
      avisoPasso1.hidden = false;
    }
  }

  estadoPlantao.etapaAtual = 'passo2';

  if (blocoPasso2) {
    blocoPasso2.hidden = false;
  }
  if (tituloPasso2) {
    tituloPasso2.textContent = chamadoAtual.chefeFinal
      ? 'Passo 2 · Qual código apareceu na resposta do terminal?'
      : 'Passo 2 · Qual código HTTP representa esse chamado?';
  }

  const primeiroBotaoCodigo = document.querySelector('[data-codigo]');
  if (primeiroBotaoCodigo) {
    primeiroBotaoCodigo.focus({ preventScroll: true });
  }
}

function escolherCodigo(codigoEscolhido) {
  if (estadoPlantao.etapaAtual !== 'passo2') {
    return;
  }

  const chamadoAtual = estadoPlantao.chamadosAtivos[estadoPlantao.indiceChamadoAtual];
  if (!chamadoAtual) {
    return;
  }

  pararCronometroAgilidade();
  estadoPlantao.etapaAtual = 'feedback';

  const acertouCodigo = codigoEscolhido === chamadoAtual.codigo;
  if (!acertouCodigo) {
    registrarVidaPerdida();
  }

  const chamadoLimpo = !estadoPlantao.erroNesteChamado && acertouCodigo;

  botoesCodigo.forEach((botao) => {
    const codigoBtn = Number(botao.getAttribute('data-codigo'));
    botao.disabled = true;

    if (codigoBtn === chamadoAtual.codigo) {
      botao.classList.add('opcao-correta');
    } else if (codigoBtn === codigoEscolhido && !acertouCodigo) {
      botao.classList.add('opcao-incorreta');
    } else {
      botao.classList.add('opcao-neutra');
    }
  });

  let pontosGanhos = 0;
  let bonusAgilidade = 0;

  if (chamadoLimpo) {
    const resultadoTempo = calcularBonusAgilidade();
    bonusAgilidade = resultadoTempo.bonus;
    const baseComCombo = 100 * estadoPlantao.combo;
    pontosGanhos = baseComCombo + bonusAgilidade;

    estadoPlantao.pontuacao += pontosGanhos;
    estadoPlantao.acertos += 1;
    if (estadoPlantao.combo > estadoPlantao.maiorCombo) {
      estadoPlantao.maiorCombo = estadoPlantao.combo;
    }
    estadoPlantao.combo = Math.min(4, estadoPlantao.combo + 1);
    tocarSom('acerto');
  } else {
    estadoPlantao.chamadosErrados.push(chamadoAtual);
    if (acertouCodigo) {
      tocarSom('passo1');
    } else {
      tocarSom('erro');
    }
  }

  atualizarHudGeral();

  // Expressão do Node conforme o código HTTP e resultado do chamado
  if (!chamadoLimpo) {
    definirExpressaoNode(
      'erro',
      `Node · Revisão necessária (código esperado: ${ROTULOS_CODIGO[chamadoAtual.codigo]}).`
    );
  } else if (chamadoAtual.codigo === 200) {
    definirExpressaoNode('feliz', 'Node · Feliz com 200 OK! Tudo funcionando.');
  } else if (chamadoAtual.codigo === 500) {
    definirExpressaoNode('fumegando', 'Node · Fumegando! Erro 500 detectado no servidor.');
  } else {
    definirExpressaoNode(
      'bravo',
      `Node · Bravo com o pedido! Erro ${chamadoAtual.codigo} do lado do cliente.`
    );
  }

  atualizarCulpometro(
    chamadoAtual.culpado,
    `${ROTULOS_CULPADO[chamadoAtual.culpado]} · ${ROTULOS_CODIGO[chamadoAtual.codigo]}`
  );

  estadoPlantao.diagnosticosRegistrados.push({
    numero: estadoPlantao.indiceChamadoAtual + 1,
    texto: chamadoAtual.texto,
    culpado: chamadoAtual.culpado,
    codigo: chamadoAtual.codigo,
    explicacao: chamadoAtual.explicacao,
    acertou: chamadoLimpo,
  });

  if (retornoDiagnostico && estadoDiagnostico && detalhePontosRetorno && explicacaoDiagnostico && regraOuroTexto) {
    retornoDiagnostico.classList.remove('acerto', 'erro');
    retornoDiagnostico.classList.add(chamadoLimpo ? 'acerto' : 'erro');

    estadoDiagnostico.textContent = chamadoLimpo
      ? '✓ Diagnóstico certo'
      : '✕ Diagnóstico para revisar';

    if (chamadoLimpo) {
      detalhePontosRetorno.textContent =
        bonusAgilidade > 0
          ? `+${pontosGanhos} pts (com +${bonusAgilidade} de agilidade)`
          : `+${pontosGanhos} pts`;
    } else {
      detalhePontosRetorno.textContent =
        estadoPlantao.vidas === 0
          ? '0 pts · Sem vidas restantes neste plantão'
          : '0 pts · -1 vida (combo reiniciado para 1x)';
    }

    explicacaoDiagnostico.textContent = chamadoAtual.explicacao;
    regraOuroTexto.textContent = REGRA_DE_OURO;
    retornoDiagnostico.hidden = false;
  }

  if (botaoProximoChamado) {
    const acabou =
      estadoPlantao.vidas === 0 ||
      estadoPlantao.indiceChamadoAtual + 1 >= estadoPlantao.chamadosAtivos.length;
    botaoProximoChamado.textContent = acabou
      ? 'Ver resultado do plantão'
      : 'Próximo chamado';
    botaoProximoChamado.focus({ preventScroll: true });
  }
}

function avancarChamado() {
  if (estadoPlantao.etapaAtual !== 'feedback') {
    return;
  }

  if (estadoPlantao.vidas === 0) {
    mostrarResultadoFinal();
    return;
  }

  estadoPlantao.indiceChamadoAtual += 1;
  if (estadoPlantao.indiceChamadoAtual < estadoPlantao.chamadosAtivos.length) {
    mostrarChamadoAtual();
  } else {
    mostrarResultadoFinal();
  }
}

/* ==========================================================================
   RESULTADO FINAL, TROFÉU, EXPORTAÇÃO EM PDF E REVISÃO DOS ERROS
   ========================================================================== */
function calcularTrofeu(acertos, total, vidasRestantes) {
  const taxa = total > 0 ? acertos / total : 0;
  if (vidasRestantes > 0 && taxa >= 0.9) {
    return {
      nome: 'Sênior do Suporte',
      classe: 'trofeu-senior',
      node: './assets/node-acerto.svg',
      legenda: 'Node · Plantão nível Sênior! Diagnóstico afiado.',
    };
  }
  if (vidasRestantes > 0 && taxa >= 0.6) {
    return {
      nome: 'Dev Pleno',
      classe: 'trofeu-pleno',
      node: './assets/node-resultado.svg',
      legenda: 'Node · Bom plantão! Você já domina a leitura HTTP.',
    };
  }
  return {
    nome: 'Estagiário do Suporte',
    classe: 'trofeu-estagiario',
    node: './assets/node-resultado.svg',
    legenda: 'Node · Início de jornada! Revise os erros abaixo e tente de novo.',
  };
}

function mostrarResultadoFinal() {
  pararCronometroAgilidade();
  tocarSom('final');

  const total = estadoPlantao.chamadosAtivos.length;
  const acertos = estadoPlantao.acertos;
  const errados = estadoPlantao.chamadosErrados;
  const trofeu = calcularTrofeu(acertos, total, estadoPlantao.vidas);

  if (indicadorRodadaTopo) {
    indicadorRodadaTopo.textContent = estadoPlantao.modoRevisaoErros
      ? 'Resultado da revisão'
      : 'Resultado do plantão';
  }

  if (subtituloResultado) {
    subtituloResultado.textContent = estadoPlantao.modoRevisaoErros
      ? 'Fim da revisão dos chamados · Plantão do Suporte'
      : 'Fim do plantão · Mentor de Carreiras';
  }

  if (mascoteResultadoImg && mascoteResultadoLegenda) {
    mascoteResultadoImg.setAttribute('src', trofeu.node);
    mascoteResultadoImg.setAttribute(
      'alt',
      `Mascote Node exibindo resultado final com patente ${trofeu.nome}`
    );
    mascoteResultadoLegenda.textContent = trofeu.legenda;
  }

  if (trofeuPatente) {
    trofeuPatente.textContent = `Troféu: ${trofeu.nome}`;
    trofeuPatente.classList.remove('trofeu-senior', 'trofeu-pleno', 'trofeu-estagiario');
    trofeuPatente.classList.add(trofeu.classe);
  }

  if (resumoAcertosFinal) {
    const palavra = acertos === 1 ? 'acerto' : 'acertos';
    resumoAcertosFinal.textContent = `${acertos} de ${total} ${palavra}`;
  }

  if (resumoPontosFinal) {
    resumoPontosFinal.textContent = `Pontuação total: ${estadoPlantao.pontuacao} pts`;
  }

  if (resumoComboFinal) {
    resumoComboFinal.textContent = `Maior combo: ${estadoPlantao.maiorCombo}x · Vidas restantes: ${estadoPlantao.vidas}/3`;
  }

  if (mensagemFinal) {
    if (estadoPlantao.vidas === 0) {
      mensagemFinal.textContent =
        'Suas 3 vidas acabaram neste plantão. Revise os chamados errados abaixo com atenção à regra de ouro e tente novamente!';
    } else if (errados.length === 0) {
      mensagemFinal.textContent =
        'Excelente atendimento! Você acertou todos os chamados e separou com precisão 2xx, 4xx e 5xx.';
    } else {
      mensagemFinal.textContent =
        'Confira abaixo apenas os chamados que precisam de revisão ou baixe seu resultado em PDF.';
    }
  }

  if (avisoPdf) {
    avisoPdf.textContent = '';
  }

  if (botaoRefazerErrados) {
    if (errados.length > 0) {
      const rotulo = errados.length === 1 ? 'chamado errado' : 'chamados errados';
      botaoRefazerErrados.textContent = `Refazer ${errados.length} ${rotulo}`;
      botaoRefazerErrados.hidden = false;
    } else {
      botaoRefazerErrados.hidden = true;
    }
  }

  if (botaoReiniciarRodada) {
    botaoReiniciarRodada.textContent =
      errados.length > 0 ? 'Iniciar novo plantão (10 chamados)' : 'Novo plantão (10 chamados)';
  }

  if (listaRevisaoChamados) {
    listaRevisaoChamados.innerHTML = '';
    const apenasErros = estadoPlantao.diagnosticosRegistrados.filter((reg) => !reg.acertou);

    if (apenasErros.length === 0) {
      const itemVazio = document.createElement('li');
      itemVazio.className = 'item-revisao revisao-certa';

      const textoVazio = document.createElement('p');
      textoVazio.className = 'revisao-explicacao';
      textoVazio.textContent =
        '✓ Nenhum erro para revisar nesta rodada! Todos os chamados foram resolvidos corretamente.';

      itemVazio.appendChild(textoVazio);
      listaRevisaoChamados.appendChild(itemVazio);
    } else {
      apenasErros.forEach((registro) => {
        const itemLista = document.createElement('li');
        itemLista.className = 'item-revisao revisao-errada';

        const linhaTopo = document.createElement('div');
        linhaTopo.className = 'revisao-topo';

        const codigoTexto = document.createElement('span');
        codigoTexto.className = 'revisao-codigo';
        codigoTexto.textContent = `Chamado #${registro.numero} · ${ROTULOS_CULPADO[registro.culpado]} · HTTP ${ROTULOS_CODIGO[registro.codigo]}`;

        const situacaoTexto = document.createElement('span');
        situacaoTexto.className = 'revisao-situacao';
        situacaoTexto.textContent = '✕ Para revisar';

        const textoChamado = document.createElement('p');
        textoChamado.className = 'revisao-chamado-texto';
        textoChamado.textContent = registro.texto;

        const explicacaoTexto = document.createElement('p');
        explicacaoTexto.className = 'revisao-explicacao';
        explicacaoTexto.textContent = `${registro.explicacao} (${REGRA_DE_OURO})`;

        linhaTopo.appendChild(codigoTexto);
        linhaTopo.appendChild(situacaoTexto);
        itemLista.appendChild(linhaTopo);
        itemLista.appendChild(textoChamado);
        itemLista.appendChild(explicacaoTexto);
        listaRevisaoChamados.appendChild(itemLista);
      });
    }
  }

  exibirTela('resultado');
}

function baixarResultadoPdf() {
  const total = estadoPlantao.chamadosAtivos.length || 10;
  const acertos = estadoPlantao.acertos;
  const trofeu = calcularTrofeu(acertos, total, estadoPlantao.vidas);
  const agora = new Date();
  const dataFormatada = agora.toLocaleDateString('pt-BR');
  const horaFormatada = agora.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const margem = 16;
  const larguraUtil = 210 - margem * 2;
  let y = 18;

  /* Cabeçalho escuro estilo Start by Alura */
  doc.setFillColor(30, 29, 29);
  doc.rect(0, 0, 210, 32, 'F');
  doc.setFillColor(200, 255, 0);
  doc.rect(0, 32, 210, 2, 'F');

  doc.setTextColor(244, 244, 244);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('De quem é a culpa? — Plantão do Suporte', margem, 15);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(49, 177, 255);
  doc.text(`Mentor de Carreiras · Emitido em ${dataFormatada} às ${horaFormatada}`, margem, 23);

  y = 44;

  /* Bloco de resumo */
  doc.setFillColor(244, 244, 244);
  doc.setDrawColor(206, 102, 255);
  doc.roundedRect(margem, y, larguraUtil, 34, 2, 2, 'FD');

  doc.setTextColor(30, 29, 29);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(`Troféu: ${trofeu.nome}`, margem + 5, y + 9);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.text(`Acertos: ${acertos} de ${total}`, margem + 5, y + 17);
  doc.text(`Pontuação total: ${estadoPlantao.pontuacao} pts`, margem + 5, y + 23);
  doc.text(
    `Maior combo: ${estadoPlantao.maiorCombo}x   |   Vidas restantes: ${estadoPlantao.vidas}/3`,
    margem + 5,
    y + 29
  );

  y += 42;

  /* Lembrete pedagógico */
  doc.setFillColor(255, 245, 214);
  doc.setDrawColor(179, 125, 0);
  doc.roundedRect(margem, y, larguraUtil, 22, 2, 2, 'FD');
  doc.setTextColor(102, 69, 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(REGRA_DE_OURO, margem + 5, y + 8);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.2);
  doc.text(
    '2xx = deu certo (200 OK)  |  4xx = erro do cliente (401, 404)  |  5xx = erro do servidor (500)',
    margem + 5,
    y + 15.5
  );

  y += 30;

  /* Lista apenas dos erros */
  doc.setTextColor(30, 29, 29);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Revisão dos chamados com erro', margem, y);
  y += 7;

  const apenasErros = estadoPlantao.diagnosticosRegistrados.filter((reg) => !reg.acertou);

  if (apenasErros.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(35, 92, 0);
    doc.text(
      'Nenhum erro registrado nesta rodada. Todos os chamados foram diagnosticados corretamente!',
      margem,
      y
    );
  } else {
    apenasErros.forEach((registro) => {
      const tituloItem = `Chamado #${registro.numero} · ${ROTULOS_CULPADO[registro.culpado]} · HTTP ${ROTULOS_CODIGO[registro.codigo]}`;
      const linhasTexto = doc.splitTextToSize(`Relato: ${registro.texto}`, larguraUtil - 8);
      const linhasExp = doc.splitTextToSize(`Por quê: ${registro.explicacao}`, larguraUtil - 8);
      const alturaBloco = 10 + (linhasTexto.length + linhasExp.length) * 4.8;

      if (y + alturaBloco > 280) {
        doc.addPage();
        y = 18;
      }

      doc.setFillColor(253, 236, 236);
      doc.setDrawColor(248, 0, 0);
      doc.roundedRect(margem, y, larguraUtil, alturaBloco, 1.5, 1.5, 'FD');

      doc.setTextColor(166, 0, 0);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.8);
      doc.text(tituloItem, margem + 4, y + 6);

      doc.setTextColor(30, 29, 29);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.2);
      doc.text(linhasTexto, margem + 4, y + 12);
      doc.text(linhasExp, margem + 4, y + 12 + linhasTexto.length * 4.8);

      y += alturaBloco + 4;
    });
  }

  const sufixoData = `${agora.getFullYear()}${String(agora.getMonth() + 1).padStart(2, '0')}${String(
    agora.getDate()
  ).padStart(2, '0')}`;
  doc.save(`resultado-plantao-suporte-${sufixoData}.pdf`);

  if (avisoPdf) {
    avisoPdf.textContent = '✓ Resultado baixado em PDF.';
  }
  tocarSom('passo1');
}

function voltarPaginaInicial() {
  pararCronometroAgilidade();
  if (indicadorRodadaTopo) {
    indicadorRodadaTopo.textContent = 'Abertura do plantão';
  }
  exibirTela('abertura');
}

/* ==========================================================================
   INÍCIO E REINÍCIO DO PLANTÃO
   ========================================================================== */
function iniciarNovoPlantao() {
  estadoPlantao.chamadosAtivos = sortearChamadosDaRodada();
  estadoPlantao.chamadosErrados = [];
  estadoPlantao.modoRevisaoErros = false;
  estadoPlantao.indiceChamadoAtual = 0;
  estadoPlantao.vidas = 3;
  estadoPlantao.pontuacao = 0;
  estadoPlantao.combo = 1;
  estadoPlantao.maiorCombo = 1;
  estadoPlantao.acertos = 0;
  estadoPlantao.diagnosticosRegistrados = [];

  exibirTela('chamado');
  mostrarChamadoAtual();
}

function refazerChamadosErrados() {
  if (estadoPlantao.chamadosErrados.length === 0) {
    return;
  }

  estadoPlantao.chamadosAtivos = [...estadoPlantao.chamadosErrados];
  estadoPlantao.chamadosErrados = [];
  estadoPlantao.modoRevisaoErros = true;
  estadoPlantao.indiceChamadoAtual = 0;
  estadoPlantao.vidas = 3;
  estadoPlantao.combo = 1;
  estadoPlantao.acertos = 0;
  estadoPlantao.diagnosticosRegistrados = [];

  exibirTela('chamado');
  mostrarChamadoAtual();
}

/* ==========================================================================
   EVENTOS
   ========================================================================== */
if (botaoSom) {
  botaoSom.addEventListener('click', alternarSom);
}

if (botaoTema) {
  botaoTema.addEventListener('click', alternarTema);
}

if (botaoIniciarRodada) {
  botaoIniciarRodada.addEventListener('click', iniciarNovoPlantao);
}

botoesVeredito.forEach((botao) => {
  botao.addEventListener('click', () => {
    const veredito = botao.getAttribute('data-veredito');
    if (veredito) {
      escolherVeredito(veredito);
    }
  });
});

botoesCodigo.forEach((botao) => {
  botao.addEventListener('click', () => {
    const codigo = Number(botao.getAttribute('data-codigo'));
    if (codigo) {
      escolherCodigo(codigo);
    }
  });
});

if (botaoProximoChamado) {
  botaoProximoChamado.addEventListener('click', avancarChamado);
}

if (botaoBaixarPdf) {
  botaoBaixarPdf.addEventListener('click', baixarResultadoPdf);
}

if (botaoRefazerErrados) {
  botaoRefazerErrados.addEventListener('click', refazerChamadosErrados);
}

if (botaoReiniciarRodada) {
  botaoReiniciarRodada.addEventListener('click', iniciarNovoPlantao);
}

if (botaoPaginaInicial) {
  botaoPaginaInicial.addEventListener('click', voltarPaginaInicial);
}

inicializarTema();
exibirTela('abertura');
