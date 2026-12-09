/* ==========================================================================
   BANCO DE CHAMADOS EDITÁVEL PELO PROFESSOR — MENTOR DE CARREIRAS
   Formato simples de cada item:
   {
     texto: "Descrição do chamado enviado pelo usuário",
     culpado: "cliente" | "servidor" | "certo",
     codigo: 200 | 401 | 404 | 500,
     explicacao: "Explicação curta mostrando por que o código pertence à família 2xx, 4xx ou 5xx"
   }
   ========================================================================== */

export const chamadosBase = [
  {
    texto: 'Digitei o endereço de um site com uma letra errada e a página não abriu.',
    culpado: 'cliente',
    codigo: 404,
    explicacao:
      'O código 404 Not Found começa com 4 (família 4xx): o pedido apontou para um endereço que não existe, então a revisão é do lado do cliente.',
  },
  {
    texto: 'Esqueci de enviar a chave de API do meu acesso ao tentar consultar o Mentor de Carreiras.',
    culpado: 'cliente',
    codigo: 401,
    explicacao:
      'O código 401 Unauthorized começa com 4 (família 4xx): faltou identificação válida no pedido feito pelo cliente.',
  },
  {
    texto: 'Fiz tudo certo, mas o servidor travou no meio do processamento da resposta.',
    culpado: 'servidor',
    codigo: 500,
    explicacao:
      'O código 500 Internal Server Error começa com 5 (família 5xx): o pedido chegou correto, mas ocorreu uma falha interna no servidor.',
  },
  {
    texto: 'O Mentor de Carreiras respondeu normalmente e carregou todas a solicitação na tela.',
    culpado: 'certo',
    codigo: 200,
    explicacao:
      'O código 200 OK começa com 2 (família 2xx): a comunicação funcionou sem erros e o conteúdo foi entregue.',
  },
  {
    texto: 'Abri um link antigo de 2021 que já foi removido da plataforma.',
    culpado: 'cliente',
    codigo: 404,
    explicacao:
      'Link antigo ou removido retorna 404 Not Found (4xx): o servidor respondeu que aquele recurso não existe mais no endereço pedido.',
  },
  {
    texto: 'Deixei a aba parada no intervalo, minha sessão venceu e tentei salvar meu plano sem entrar de novo.',
    culpado: 'cliente',
    codigo: 401,
    explicacao:
      'Sem sessão autenticada, o acesso é barrado com 401 Unauthorized (4xx), orientando quem pediu a renovar o login.',
  },
  {
    texto: 'Cliquei na aba de profissões em Tecnologia na rede da escola e a lista completa abriu na hora.',
    culpado: 'certo',
    codigo: 200,
    explicacao:
      'Requisição atendida e conteúdo exibido sem falhas gera 200 OK (2xx: deu certo).',
  },
  {
    texto: 'Estava logado e enviei o formulário certinho, mas um erro inesperado no código do servidor derrubou a geração do relatório.',
    culpado: 'servidor',
    codigo: 500,
    explicacao:
      'Quando dados e acesso estão corretos e o sistema quebra por dentro, o retorno é 500 Internal Server Error (5xx).',
  },
  {
    texto: 'Tentei acessar o perfil privado de anotações em um celular emprestado sem fazer login.',
    culpado: 'cliente',
    codigo: 401,
    explicacao:
      'Recursos protegidos exigem autenticação válida; sem ela, a API responde 401 Unauthorized (4xx).',
  },
  {
    texto: 'Pedi os detalhes de uma oficina digitando "/oficina-techh" com dois "h" no final da URL.',
    culpado: 'cliente',
    codigo: 404,
    explicacao:
      'Um erro de digitação no caminho pedido faz o servidor não encontrar a rota e responder 404 Not Found (4xx).',
  },
  {
    texto: 'Enviei uma pergunta para o Mentor de Carreiras, o sistema processou e devolveu as recomendações certinhas.',
    culpado: 'certo',
    codigo: 200,
    explicacao:
      'Fluxo completo sem falhas entre pedido e resposta resulta em 200 OK (família 2xx).',
  },
  {
    texto: 'Durante a leitura das notas no servidor, uma falha no banco de dados interno interrompeu a resposta.',
    culpado: 'servidor',
    codigo: 500,
    explicacao:
      'Pane interna de código ou banco dentro do sistema pertence à família 5xx: 500 Internal Server Error.',
  },
  {
    texto: 'O app enviou um token de autorização expirado junto com a requisição de salvar metas.',
    culpado: 'cliente',
    codigo: 401,
    explicacao:
      'Token expirado ou ausente no pedido gera 401 Unauthorized (4xx): é preciso corrigir a autorização de quem pede.',
  },
  {
    texto: 'O servidor recebeu o pedido válido da turma, mas entrou em exceção interna ao montar o resumo.',
    culpado: 'servidor',
    codigo: 500,
    explicacao:
      'Exceção inesperada durante o processamento no servidor é registrada como 500 Internal Server Error (5xx).',
  },
  {
    texto: 'Baixei o guia de estudos em PDF pelo endereço oficial e o arquivo chegou completo.',
    culpado: 'certo',
    codigo: 200,
    explicacao:
      'Entrega bem-sucedida de página ou arquivo recebe o status 200 OK (família 2xx).',
  },
  {
    texto: 'Busquei um endereço "/api/trilha/inexistente" que nunca foi criada no site que estou acessando.',
    culpado: 'cliente',
    codigo: 404,
    explicacao:
      'Quando o caminho solicitado não existe no serviço, o retorno é 404 Not Found (família 4xx).',
  },
];

/* Chefe final (Chamado 10) com saída HTTP em estilo terminal */
export const chefesFinaisTerminal = [
  {
    texto:
      'Chamado urgente de encerramento: analise a resposta HTTP capturada no terminal do Mentor de Carreiras e dê o diagnóstico final.',
    culpado: 'cliente',
    codigo: 404,
    linhaTerminal: [
      '> GET /api/trilhas/turma-2b-2026 HTTP/1.1',
      '> Host: mentor.escola.local',
      '> Authorization: Bearer sessao-estudante-valida',
      '',
      '< HTTP/1.1 404 Not Found',
      '< Content-Type: application/json; charset=utf-8',
      '< {"erro": "Rota solicitada nao encontrada"}',
    ].join('\n'),
    explicacao:
      'A linha "HTTP/1.1 404 Not Found" começa com 4 (4xx): mesmo autenticado, o cliente pediu um caminho que não existe.',
  },
  {
    texto:
      'Chamado urgente de encerramento: um estudante tentou salvar o plano e o terminal registrou esta resposta. De quem é a culpa e qual o código?',
    culpado: 'servidor',
    codigo: 500,
    linhaTerminal: [
      '> POST /api/meu-plano/salvar HTTP/1.1',
      '> Host: mentor.escola.local',
      '> Authorization: Bearer sessao-estudante-valida',
      '',
      '< HTTP/1.1 500 Internal Server Error',
      '< Content-Type: application/json; charset=utf-8',
      '< {"erro": "Falha interna ao gravar plano no servidor"}',
    ].join('\n'),
    explicacao:
      'A linha "HTTP/1.1 500 Internal Server Error" começa com 5 (5xx): o pedido do cliente estava certo, mas o servidor falhou internamente.',
  },
  {
    texto:
      'Chamado urgente de encerramento: o app tentou abrir os dados privados sem credencial válida. Leia o terminal e diagnostique o problema.',
    culpado: 'cliente',
    codigo: 401,
    linhaTerminal: [
      '> GET /api/perfil/minhas-metas HTTP/1.1',
      '> Host: mentor.escola.local',
      '> Authorization: (vazio)',
      '',
      '< HTTP/1.1 401 Unauthorized',
      '< Content-Type: application/json; charset=utf-8',
      '< {"erro": "Credencial ausente ou expirada"}',
    ].join('\n'),
    explicacao:
      'A linha "HTTP/1.1 401 Unauthorized" começa com 4 (4xx): faltou autorização válida no pedido enviado pelo cliente.',
  },
];

function embaralhar(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

/* Sorteia 9 chamados variados de chamadosBase + 1 chefe final de terminal (total = 10) */
export function sortearChamadosDaRodada() {
  const codigosObrigatorios = [200, 401, 404, 500];
  const escolhidos = [];
  const textosUsados = new Set();

  codigosObrigatorios.forEach((codigo) => {
    const candidatos = embaralhar(
      chamadosBase.filter((item) => item.codigo === codigo && !textosUsados.has(item.texto))
    );
    if (candidatos.length > 0) {
      escolhidos.push({ ...candidatos[0], chefeFinal: false });
      textosUsados.add(candidatos[0].texto);
    }
  });

  const restantes = embaralhar(chamadosBase.filter((item) => !textosUsados.has(item.texto)));
  while (escolhidos.length < 9 && restantes.length > 0) {
    const proximo = restantes.shift();
    escolhidos.push({ ...proximo, chefeFinal: false });
  }

  const rodadaEmbaralhada = embaralhar(escolhidos);
  const chefes = embaralhar(chefesFinaisTerminal);
  const chefeFinal = { ...chefes[0], chefeFinal: true };

  return [...rodadaEmbaralhada, chefeFinal];
}