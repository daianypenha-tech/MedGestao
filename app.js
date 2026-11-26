/**
 * MedGestão - Sistema de Organização de Remédios e Controle de Estoque
 * Desenvolvido para controle de medicamentos, indicações clínicas e reposição.
 */

const STORAGE_KEY = 'medgestao_medicamentos_v1';
const SUGESTOES_KEY = 'medgestao_sugestoes_v1';
const TOMADAS_KEY = 'medgestao_tomadas_v1';

// Dados de exemplo para inicialização se o usuário não tiver remédios cadastrados
const MEDICAMENTOS_EXEMPLO = [
  {
    id: 'med-1',
    nome: 'Losartana Potássica',
    dosagem: '50 mg',
    categoria: 'Uso Contínuo',
    indicacao: 'Controle da Pressão Alta (Hipertensão) e proteção dos rins e coração.',
    quantidadeAtual: 6,
    unidade: 'comprimidos',
    tipoUso: 'continuo',
    consumoDiario: 2,
    estoqueMinimo: 10,
    horarios: '08:00 e 20:00',
    validade: '2027-10-15',
    observacoes: 'Tomar sempre no mesmo horário com meio copo de água.'
  },
  {
    id: 'med-2',
    nome: 'Dipirona Monoidratada',
    dosagem: '500 mg',
    categoria: 'Dor e Febre',
    indicacao: 'Alívio rápido de dores de cabeça, febre e dores no corpo em geral.',
    quantidadeAtual: 3,
    unidade: 'comprimidos',
    tipoUso: 'sob_demanda',
    consumoDiario: 1,
    estoqueMinimo: 6,
    horarios: 'A cada 6 horas somente se sentir dor ou febre',
    validade: '2026-12-20',
    observacoes: 'Não tomar com estômago vazio.'
  },
  {
    id: 'med-3',
    nome: 'Omeprazol',
    dosagem: '20 mg',
    categoria: 'Estômago e Digestão',
    indicacao: 'Tratamento de gastrite, alívio de refluxo ácido, queimação e proteção gástrica.',
    quantidadeAtual: 28,
    unidade: 'cápsulas',
    tipoUso: 'continuo',
    consumoDiario: 1,
    estoqueMinimo: 7,
    horarios: '07:00 (em jejum)',
    validade: '2027-08-30',
    observacoes: 'Tomar 30 minutos antes do café da manhã.'
  },
  {
    id: 'med-4',
    nome: 'Amoxicilina + Clavulanato',
    dosagem: '500/125 mg',
    categoria: 'Antibióticos',
    indicacao: 'Tratamento de infecções bacterianas das vias aéreas, garganta e pulmões.',
    quantidadeAtual: 4,
    unidade: 'comprimidos',
    tipoUso: 'continuo',
    consumoDiario: 3,
    estoqueMinimo: 6,
    horarios: '08:00, 16:00 e 00:00 (a cada 8h)',
    validade: '2026-11-28',
    observacoes: 'Cumprir os dias prescritos pelo médico sem interromper.'
  },
  {
    id: 'med-5',
    nome: 'Vitamina D3',
    dosagem: '2.000 UI',
    categoria: 'Vitaminas e Suplementos',
    indicacao: 'Fortalecimento dos ossos, melhora do sistema imunológico e absorção de cálcio.',
    quantidadeAtual: 40,
    unidade: 'gotas/cápsulas',
    tipoUso: 'continuo',
    consumoDiario: 1,
    estoqueMinimo: 10,
    horarios: '12:30 (junto com almoço)',
    validade: '2027-05-10',
    observacoes: 'Melhor absorvido junto com refeição que contenha gorduras boas.'
  }
];

// Estado global da aplicação
let medicamentos = [];
let sugestoes = [];
let tomadas = [];
let filtroTexto = '';
let filtroStatus = 'todos';
let filtroCategoria = 'todas';
let visualizacaoAtual = 'cards'; // 'cards' ou 'tabela'

// Carregar medicamentos do LocalStorage
function carregarMedicamentos() {
  const dados = DataStore.medicamentos.ler();
  if (dados) {
    try {
      const parsed = JSON.parse(dados);
      if (Array.isArray(parsed)) {
        medicamentos = parsed;
      } else {
        throw new Error('Formato inválido: esperado uma lista de medicamentos');
      }
    } catch (e) {
      console.error('Erro ao ler LocalStorage', e);
      medicamentos = [...MEDICAMENTOS_EXEMPLO];
      salvarMedicamentos();
    }
  } else {
    medicamentos = [...MEDICAMENTOS_EXEMPLO];
    salvarMedicamentos();
  }
}

// Salvar medicamentos no LocalStorage
function salvarMedicamentos() {
  DataStore.medicamentos.gravar(medicamentos);
}

// Formatar data em padrão brasileiro DD/MM/AAAA
function formatarData(dataIso) {
  if (!dataIso) return '-';
  const partes = dataIso.split('-');
  if (partes.length === 3) {
    return `${partes[2]}/${partes[1]}/${partes[0]}`;
  }
  const d = new Date(dataIso);
  if (isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('pt-BR');
}

// Adicionar dias a uma data
function adicionarDias(dias) {
  const data = new Date();
  data.setDate(data.getDate() + dias);
  return data.toLocaleDateString('pt-BR');
}

// Calcular situação de estoque, dias restantes e previsão de reposição
function analisarEstoque(med) {
  const qtd = Number(med.quantidadeAtual) || 0;
  const consumo = Number(med.consumoDiario) || 0;
  const min = Number(med.estoqueMinimo) || 0;

  // Checagem de validade
  let isVencido = false;
  let isVencendo = false;
  let diasParaVencer = null;

  if (med.validade) {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const dataValidade = new Date(med.validade + 'T00:00:00');
    if (!isNaN(dataValidade.getTime())) {
      const diffMs = dataValidade.getTime() - hoje.getTime();
      diasParaVencer = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
      if (diasParaVencer < 0) {
        isVencido = true;
      } else if (diasParaVencer <= 30) {
        isVencendo = true;
      }
    }
  }

  // Se estiver zerado
  if (qtd <= 0) {
    return {
      status: 'urgente',
      cor: 'red',
      badge: 'Esgotado',
      mensagemRepor: 'Repor Imediatamente (Acabou)',
      diasRestantes: 0,
      dataPrevisao: 'Hoje (Sem estoque)',
      percentualEstoque: 0,
      sugestaoCompra: Math.max(min * 2, consumo * 30, 30),
      isVencido,
      isVencendo,
      diasParaVencer
    };
  }

  // Remédio de uso contínuo (possui cálculo diário)
  if (med.tipoUso === 'continuo' && consumo > 0) {
    const dias = Math.floor(qtd / consumo);
    const dataPrevisao = adicionarDias(dias);

    // Percentual em relação ao estoque ideal (30 dias)
    const ideal = consumo * 30;
    const percentualEstoque = Math.min(Math.round((qtd / ideal) * 100), 100);

    if (dias <= 3 || qtd <= Math.max(1, Math.floor(min / 2))) {
      return {
        status: 'urgente',
        cor: 'red',
        badge: 'Repor Urgente',
        mensagemRepor: `Acaba em ${dias} ${dias === 1 ? 'dia' : 'dias'} (${dataPrevisao})`,
        diasRestantes: dias,
        dataPrevisao: dataPrevisao,
        percentualEstoque,
        sugestaoCompra: Math.max(consumo * 30 - qtd, 0),
        isVencido,
        isVencendo,
        diasParaVencer
      };
    } else if (dias <= 7 || qtd <= min) {
      return {
        status: 'atencao',
        cor: 'amber',
        badge: 'Repor em Breve',
        mensagemRepor: `Dura ${dias} dias (Repor até ${dataPrevisao})`,
        diasRestantes: dias,
        dataPrevisao: dataPrevisao,
        percentualEstoque,
        sugestaoCompra: Math.max(consumo * 30 - qtd, consumo * 15),
        isVencido,
        isVencendo,
        diasParaVencer
      };
    } else {
      return {
        status: 'seguro',
        cor: 'emerald',
        badge: 'Estoque Seguro',
        mensagemRepor: `Dura ${dias} dias (Acaba aprox. em ${dataPrevisao})`,
        diasRestantes: dias,
        dataPrevisao: dataPrevisao,
        percentualEstoque,
        sugestaoCompra: 0,
        isVencido,
        isVencendo,
        diasParaVencer
      };
    }
  } else {
    // Uso ocasional / sob demanda
    const percentualEstoque = Math.min(Math.round((qtd / (min * 3 || 15)) * 100), 100);

    if (qtd <= Math.max(1, Math.floor(min / 2))) {
      return {
        status: 'urgente',
        cor: 'red',
        badge: 'Estoque Crítico',
        mensagemRepor: `Resta apenas ${qtd} ${med.unidade} (Repor já)`,
        diasRestantes: null,
        dataPrevisao: 'Repor agora (Estoque crítico)',
        percentualEstoque,
        sugestaoCompra: Math.max(min * 2 - qtd, 10),
        isVencido,
        isVencendo,
        diasParaVencer
      };
    } else if (qtd <= min) {
      return {
        status: 'atencao',
        cor: 'amber',
        badge: 'Estoque Baixo',
        mensagemRepor: `Abaixo do mínimo (${min} ${med.unidade})`,
        diasRestantes: null,
        dataPrevisao: 'Repor quando for à farmácia',
        percentualEstoque,
        sugestaoCompra: Math.max(min * 2 - qtd, 10),
        isVencido,
        isVencendo,
        diasParaVencer
      };
    } else {
      return {
        status: 'seguro',
        cor: 'emerald',
        badge: 'Estoque Adequado',
        mensagemRepor: `Estoque suficiente (${qtd} ${med.unidade})`,
        diasRestantes: null,
        dataPrevisao: 'Uso sob demanda',
        percentualEstoque,
        sugestaoCompra: 0,
        isVencido,
        isVencendo,
        diasParaVencer
      };
    }
  }
}

// Renderizar métricas do Dashboard
function renderizarDashboard() {
  let total = medicamentos.length;
  let urgentes = 0;
  let atencao = 0;
  let seguros = 0;
  let vencidos = 0;

  medicamentos.forEach(med => {
    const analise = analisarEstoque(med);
    if (analise.status === 'urgente') urgentes++;
    else if (analise.status === 'atencao') atencao++;
    else seguros++;

    if (analise.isVencido || analise.isVencendo) vencidos++;
  });

  document.getElementById('stat-total').textContent = total;
  document.getElementById('stat-urgentes').textContent = urgentes;
  document.getElementById('stat-atencao').textContent = atencao;
  document.getElementById('stat-seguros').textContent = seguros;
  document.getElementById('stat-vencidos').textContent = vencidos;

  const totalParaRepor = urgentes + atencao;
  const badgeReporCompras = document.getElementById('compras-badge');
  if (totalParaRepor > 0) {
    badgeReporCompras.textContent = totalParaRepor;
    badgeReporCompras.classList.remove('hidden');
  } else {
    badgeReporCompras.classList.add('hidden');
  }

  // Badge de sugestões pendentes (visíveis para o perfil atual)
  atualizarBadgeSugestoes();

  // Badge de tomadas registradas hoje (para o perfil atual)
  atualizarBadgeTomadas();

  // Preencher categorias no filtro caso haja novas
  atualizarSelectCategorias();
}

// Atualizar dropdown de categorias
function atualizarSelectCategorias() {
  const select = document.getElementById('filtro-categoria');
  const categorias = new Set(['todas']);
  medicamentos.forEach(m => {
    if (m.categoria) categorias.add(m.categoria);
  });

  const categoriaAtual = filtroCategoria;
  select.innerHTML = '';
  categorias.forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat;
    opt.textContent = cat === 'todas' ? 'Todas as Categorias' : cat;
    if (cat === categoriaAtual) opt.selected = true;
    select.appendChild(opt);
  });
}

// Filtrar medicamentos
function obterMedicamentosFiltrados() {
  return medicamentos.filter(med => {
    const analise = analisarEstoque(med);

    // Filtro por texto (Nome, Indicação, Categoria, Dosagem)
    if (filtroTexto.trim()) {
      const termo = filtroTexto.toLowerCase();
      const match =
        (med.nome && med.nome.toLowerCase().includes(termo)) ||
        (med.indicacao && med.indicacao.toLowerCase().includes(termo)) ||
        (med.categoria && med.categoria.toLowerCase().includes(termo)) ||
        (med.dosagem && med.dosagem.toLowerCase().includes(termo)) ||
        (med.observacoes && med.observacoes.toLowerCase().includes(termo));
      if (!match) return false;
    }

    // Filtro por Status
    if (filtroStatus === 'urgente' && analise.status !== 'urgente') return false;
    if (filtroStatus === 'atencao' && analise.status !== 'atencao') return false;
    if (filtroStatus === 'seguro' && analise.status !== 'seguro') return false;
    if (filtroStatus === 'vencendo' && !analise.isVencido && !analise.isVencendo) return false;

    // Filtro por Categoria
    if (filtroCategoria !== 'todas' && med.categoria !== filtroCategoria) return false;

    return true;
  });
}

// Renderizar a listagem de remédios
function renderizarLista() {
  renderizarDashboard();
  const listaFiltrada = obterMedicamentosFiltrados();
  const container = document.getElementById('medicamentos-container');
  const emptyState = document.getElementById('empty-state');

  if (listaFiltrada.length === 0) {
    container.innerHTML = '';
    emptyState.classList.remove('hidden');
    sincronizarBotoesPerfil();
    return;
  }

  emptyState.classList.add('hidden');

  if (visualizacaoAtual === 'cards') {
    container.className = 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5';
    container.innerHTML = listaFiltrada.map(med => renderCardMedicamento(med)).join('');
  } else {
    container.className = 'w-full';
    container.innerHTML = renderTabelaMedicamentos(listaFiltrada);
  }

  sincronizarBotoesPerfil();
}

// Reaplica as permissões de perfil aos elementos gerados dinamicamente
function sincronizarBotoesPerfil() {
  if (typeof atualizarInterfacePorPerfil === 'function') {
    atualizarInterfacePorPerfil();
  }
}

// Gera HTML do Card de Medicamento
function renderCardMedicamento(med) {
  const analise = analisarEstoque(med);

  // Cores dinâmicas
  let borderClass = 'border-slate-200';
  let badgeStatusClass = 'bg-emerald-50 text-emerald-700 border-emerald-200';
  let pulseDot = '';
  let barraCor = 'bg-emerald-500';

  if (analise.status === 'urgente') {
    borderClass = 'border-red-300 ring-1 ring-red-200';
    badgeStatusClass = 'bg-red-50 text-red-700 border-red-200 font-bold';
    pulseDot = '<span class="inline-block w-2.5 h-2.5 rounded-full bg-red-500 pulse-danger mr-1.5"></span>';
    barraCor = 'bg-red-500';
  } else if (analise.status === 'atencao') {
    borderClass = 'border-amber-300 ring-1 ring-amber-200';
    badgeStatusClass = 'bg-amber-50 text-amber-700 border-amber-200 font-bold';
    pulseDot = '<span class="inline-block w-2.5 h-2.5 rounded-full bg-amber-500 pulse-warning mr-1.5"></span>';
    barraCor = 'bg-amber-500';
  }

  // Alerta de validade
  let validadeHtml = '';
  if (med.validade) {
    if (analise.isVencido) {
      validadeHtml = `<div class="mt-2 text-xs font-semibold text-red-600 flex items-center gap-1 bg-red-50 px-2 py-1 rounded-md">
        <svg class="w-3.5 h-3.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd"></path></svg>
        Vencido em: ${formatarData(med.validade)}
      </div>`;
    } else if (analise.isVencendo) {
      validadeHtml = `<div class="mt-2 text-xs font-semibold text-amber-700 flex items-center gap-1 bg-amber-50 px-2 py-1 rounded-md">
        <svg class="w-3.5 h-3.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd"></path></svg>
        Vence ${analise.diasParaVencer === 0 ? 'hoje' : `em ${analise.diasParaVencer} dias`} (${formatarData(med.validade)})
      </div>`;
    } else {
      validadeHtml = `<div class="text-[11px] text-slate-500 flex items-center gap-1 mt-1">
        <span>Validade: ${formatarData(med.validade)}</span>
      </div>`;
    }
  }

  return `
    <div class="med-card bg-white rounded-2xl p-5 border ${borderClass} flex flex-col justify-between relative shadow-sm">
      
      <!-- Topo: Nome, Categoria e Status -->
      <div>
        <div class="flex items-start justify-between gap-2 mb-2">
          <div>
            <span class="inline-block text-[11px] font-semibold uppercase tracking-wider text-sky-700 bg-sky-50 px-2 py-0.5 rounded-full mb-1">
              ${med.categoria || 'Geral'}
            </span>
            <h3 class="text-lg font-bold text-slate-900 leading-tight">
              ${med.nome}
              ${med.dosagem ? `<span class="text-sm font-semibold text-slate-500 ml-1">(${med.dosagem})</span>` : ''}
            </h3>
          </div>
          <span class="inline-flex items-center px-2.5 py-1 rounded-full text-xs border ${badgeStatusClass}">
            ${pulseDot}
            ${analise.badge}
          </span>
        </div>

        <!-- Bloco de Destaque: PARA QUE FUNCIONA -->
        <div class="bg-gradient-to-r from-sky-50/70 to-blue-50/50 rounded-xl p-3 border border-sky-100 my-3">
          <div class="flex items-center gap-1.5 text-xs font-bold text-sky-900 mb-1">
            <svg class="w-4 h-4 text-sky-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
            Para que serve:
          </div>
          <p class="text-sm text-slate-700 leading-relaxed font-medium">
            ${med.indicacao || 'Indicação clínica não informada.'}
          </p>
        </div>

        <!-- Informações de Estoque e Consumo -->
        <div class="space-y-2 text-xs text-slate-600 bg-slate-50/80 p-3 rounded-xl border border-slate-100">
          <div class="flex justify-between items-baseline">
            <span class="text-slate-500 font-medium">Estoque Atual:</span>
            <span class="text-base font-extrabold text-slate-900">
              ${med.quantidadeAtual} <span class="text-xs font-normal text-slate-500">${med.unidade}</span>
            </span>
          </div>

          <!-- Barra de progresso visual do estoque -->
          <div class="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
            <div class="${barraCor} h-full transition-all duration-300" style="width: ${analise.percentualEstoque}%"></div>
          </div>

          <!-- Quando precisa repor -->
          <div class="pt-1.5 border-t border-slate-200/60 flex items-start justify-between gap-2">
            <span class="text-slate-500 font-semibold flex items-center gap-1">
              <svg class="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
              </svg>
              Previsão de Repor:
            </span>
            <span class="font-bold text-right ${analise.status === 'urgente' ? 'text-red-600' : (analise.status === 'atencao' ? 'text-amber-700' : 'text-emerald-700')}">
              ${analise.mensagemRepor}
            </span>
          </div>

          ${med.tipoUso === 'continuo' ? `
            <div class="flex justify-between text-[11px] text-slate-500">
              <span>Consumo diário: <b>${med.consumoDiario} ${med.unidade}/dia</b></span>
              <span>Alerta se &le; <b>${med.estoqueMinimo} ${med.unidade}</b></span>
            </div>
          ` : `
            <div class="text-[11px] text-slate-500 flex justify-between">
              <span>Uso: <b>Sob demanda / Ocasional</b></span>
              <span>Alerta se &le; <b>${med.estoqueMinimo} ${med.unidade}</b></span>
            </div>
          `}

          ${med.horarios ? `
            <div class="text-[11px] text-slate-600 pt-1 flex items-center gap-1">
              <svg class="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
              <span>Horários: <b>${med.horarios}</b></span>
            </div>
          ` : ''}

          ${validadeHtml}
        </div>
      </div>

      <!-- Rodapé: Ações Rápidas -->
      <div class="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-1.5">
        <div class="flex items-center gap-1.5">
          <!-- Botão Tomei (abre o registro de tomada com o remédio já selecionado) -->
          <button onclick="abrirModalTomadas('${med.id}')" title="Informar que tomou este remédio" class="px-2.5 py-1.5 text-xs font-semibold bg-sky-50 text-sky-700 hover:bg-sky-100 rounded-lg flex items-center gap-1 transition-smooth active:scale-95 no-print">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>
            Tomei
          </button>
          
          <!-- Botão Repor Estoque -->
          <button onclick="abrirModalRepor('${med.id}')" title="Adicionar mais unidades ao estoque" class="somente-admin px-2.5 py-1.5 text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg flex items-center gap-1 transition-smooth active:scale-95">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path></svg>
            Repor
          </button>
        </div>

        <div class="flex items-center gap-1">
          <!-- Botão Editar -->
          <button onclick="abrirModalMedicamento('${med.id}')" title="Editar informações" class="somente-admin p-1.5 text-slate-500 hover:text-sky-600 hover:bg-slate-100 rounded-lg transition-smooth">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
          </button>

          <!-- Botão Excluir -->
          <button onclick="confirmarExclusao('${med.id}')" title="Remover medicamento" class="somente-admin p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-smooth">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
          </button>
        </div>
      </div>

    </div>
  `;
}

// Gera HTML da Tela em Lista Simplificada (Direta e Limpa)
function renderTabelaMedicamentos(lista) {
  const totalItens = lista.length;

  return `
    <div class="space-y-3">
      
      <!-- Cabeçalho da Lista Simplificada -->
      <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 class="text-sm font-bold text-slate-900 flex items-center gap-2">
            <span>📋</span> Lista Simplificada de Medicamentos
          </h3>
          <p class="text-xs text-slate-500">Visualização limpa, direta e sem excesso de colunas (${totalItens} ${totalItens === 1 ? 'medicamento' : 'medicamentos'})</p>
        </div>

        <div class="flex items-center gap-2 no-print">
          <button onclick="window.print()" class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-smooth shadow-sm">
            <svg class="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"></path></svg>
            Imprimir Relatório
          </button>
        </div>
      </div>

      <!-- Lista Corrida Item por Item -->
      <div class="space-y-2.5">
        ${lista.map((med, idx) => {
          const analise = analisarEstoque(med);

          let badgeClass = 'bg-emerald-50 text-emerald-700 border-emerald-200';
          let borderItem = 'border-slate-200';
          let dotColor = 'bg-emerald-500';

          if (analise.status === 'urgente') {
            badgeClass = 'bg-red-50 text-red-700 border-red-200 font-bold';
            borderItem = 'border-red-300 ring-1 ring-red-100 bg-red-50/10';
            dotColor = 'bg-red-500';
          } else if (analise.status === 'atencao') {
            badgeClass = 'bg-amber-50 text-amber-700 border-amber-200 font-bold';
            borderItem = 'border-amber-300 ring-1 ring-amber-100 bg-amber-50/10';
            dotColor = 'bg-amber-500';
          }

          return `
            <div class="bg-white rounded-xl p-3.5 sm:p-4 border ${borderItem} shadow-sm hover:border-slate-300 transition-smooth flex flex-col md:flex-row md:items-center justify-between gap-3">
              
              <!-- Conteúdo Informativo -->
              <div class="flex-1 min-w-0 space-y-1.5">
                
                <!-- Linha 1: Nome, Dosagem, Categoria e Status de Reposição -->
                <div class="flex flex-wrap items-center gap-2">
                  <span class="w-2.5 h-2.5 rounded-full ${dotColor} flex-shrink-0"></span>
                  <h4 class="text-sm sm:text-base font-bold text-slate-900 leading-snug">${med.nome}</h4>
                  ${med.dosagem ? `<span class="text-xs text-slate-500 font-semibold bg-slate-100 px-2 py-0.5 rounded-md">${med.dosagem}</span>` : ''}
                  <span class="text-[11px] font-semibold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-full">${med.categoria || 'Geral'}</span>
                  <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs border ${badgeClass}">
                    ${analise.badge}
                  </span>
                </div>

                <!-- Linha 2: Para que serve (Destaque direto) -->
                <div class="text-xs text-slate-700 leading-relaxed">
                  <strong class="text-sky-900 font-semibold">Para que serve:</strong>
                  <span class="text-slate-800">${med.indicacao || 'Não informado'}</span>
                </div>

                <!-- Linha 3: Faixa de Informações Práticas (Estoque, Quando Repor, Horários) -->
                <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 bg-slate-50/80 px-3 py-1.5 rounded-lg border border-slate-100">
                  <div>
                    <span class="text-slate-500 font-medium">Estoque atual:</span>
                    <strong class="text-slate-900 font-bold ml-1">${med.quantidadeAtual} ${med.unidade}</strong>
                  </div>

                  <div>
                    <span class="text-slate-500 font-medium">Reposição:</span>
                    <strong class="ml-1 ${analise.status === 'urgente' ? 'text-red-600 font-bold' : (analise.status === 'atencao' ? 'text-amber-700 font-bold' : 'text-emerald-700 font-semibold')}">
                      ${analise.mensagemRepor}
                    </strong>
                  </div>

                  <div>
                    <span class="text-slate-500 font-medium">Como tomar:</span>
                    <span class="text-slate-800 font-medium ml-1">
                      ${med.tipoUso === 'continuo' ? `${med.consumoDiario} ${med.unidade}/dia` : 'Sob demanda'}
                      ${med.horarios ? `(${med.horarios})` : ''}
                    </span>
                  </div>

                  ${med.validade ? `
                    <div>
                      <span class="text-slate-500 font-medium">Validade:</span>
                      <span class="ml-1 ${analise.isVencido ? 'text-red-600 font-bold' : 'text-slate-700'}">${formatarData(med.validade)}</span>
                    </div>
                  ` : ''}
                </div>

                ${med.observacoes ? `
                  <div class="text-[11px] text-slate-500 italic pl-1">
                    * ${med.observacoes}
                  </div>
                ` : ''}

              </div>

              <!-- Ações Rápidas -->
              <div class="flex items-center gap-1.5 self-end md:self-center shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100 no-print">
                <button onclick="abrirModalTomadas('${med.id}')" title="Informar que tomou este remédio" class="px-3 py-1.5 text-xs font-bold bg-sky-50 text-sky-700 hover:bg-sky-100 rounded-lg transition-smooth active:scale-95 no-print">
                  Tomei
                </button>
                <button onclick="abrirModalRepor('${med.id}')" title="Adicionar unidades ao estoque" class="somente-admin px-3 py-1.5 text-xs font-bold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg transition-smooth active:scale-95">
                  + Repor
                </button>
                <button onclick="abrirModalMedicamento('${med.id}')" title="Editar informações" class="somente-admin p-1.5 text-slate-400 hover:text-sky-600 hover:bg-slate-100 rounded-lg transition-smooth">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                </button>
                <button onclick="confirmarExclusao('${med.id}')" title="Excluir remédio" class="somente-admin p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-smooth">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                </button>
              </div>

            </div>
          `;
        }).join('')}
      </div>

    </div>
  `;
}

// Define o valor de um <select>, criando a opção se ela não existir
// (evita perder valores personalizados, ex: unidade "gotas/cápsulas")
function definirValorSelect(selectId, valor, valorPadrao) {
  const select = document.getElementById(selectId);
  const alvo = valor || valorPadrao;
  select.value = alvo;
  if (select.value !== alvo) {
    const opt = document.createElement('option');
    opt.value = alvo;
    opt.textContent = alvo;
    select.appendChild(opt);
    select.value = alvo;
  }
}

// Modal Adicionar / Editar Medicamento
function abrirModalMedicamento(id = null) {
  if (!requerAdmin()) return;
  const modal = document.getElementById('modal-medicamento');
  const titulo = document.getElementById('modal-med-titulo');
  const form = document.getElementById('form-medicamento');

  form.reset();

  if (id) {
    const med = medicamentos.find(m => m.id === id);
    if (!med) return;
    titulo.textContent = 'Editar Medicamento';
    document.getElementById('med-id').value = med.id;
    document.getElementById('med-nome').value = med.nome || '';
    document.getElementById('med-dosagem').value = med.dosagem || '';
    definirValorSelect('med-categoria', med.categoria, 'Uso Contínuo');
    document.getElementById('med-indicacao').value = med.indicacao || '';
    document.getElementById('med-quantidade').value = med.quantidadeAtual ?? 0;
    definirValorSelect('med-unidade', med.unidade, 'comprimidos');
    document.getElementById('med-tipo-uso').value = med.tipoUso === 'sob_demanda' ? 'sob_demanda' : 'continuo';
    document.getElementById('med-consumo').value = med.consumoDiario ?? 1;
    document.getElementById('med-minimo').value = med.estoqueMinimo ?? 5;
    document.getElementById('med-horarios').value = med.horarios || '';
    document.getElementById('med-validade').value = med.validade || '';
    document.getElementById('med-observacoes').value = med.observacoes || '';
  } else {
    titulo.textContent = 'Novo Medicamento';
    document.getElementById('med-id').value = '';
    document.getElementById('med-tipo-uso').value = 'continuo';
    document.getElementById('med-consumo').value = 1;
    document.getElementById('med-minimo').value = 5;
    document.getElementById('med-unidade').value = 'comprimidos';
  }

  atualizarCamposTipoUso();
  modal.classList.remove('hidden');
}

function fecharModalMedicamento() {
  document.getElementById('modal-medicamento').classList.add('hidden');
}

// Mostrar/ocultar consumo diário conforme tipo de uso
function atualizarCamposTipoUso() {
  const tipoUso = document.getElementById('med-tipo-uso').value;
  const containerConsumo = document.getElementById('campo-consumo-diario');
  const inputConsumo = document.getElementById('med-consumo');

  if (tipoUso === 'continuo') {
    containerConsumo.classList.remove('hidden');
    inputConsumo.disabled = false;

    // O input exige minimo de 0,1. Se o valor salvo for 0 ou invalido
    // (ex.: medicamento que era de uso sob demanda), corrige para 1
    // para nao bloquear o salvamento com a validacao nativa.
    const valor = Number(inputConsumo.value);
    if (inputConsumo.value === '' || isNaN(valor) || valor < 0.1) {
      inputConsumo.value = 1;
    }
  } else {
    // Uso sob demanda: campo invisivel. Desabilita-o para que a validacao
    // nativa (min 0,1) nao bloqueie o envio do formulario em silencio,
    // ja que o usuario nem consegue ver o campo para corrigi-lo.
    containerConsumo.classList.add('hidden');
    inputConsumo.disabled = true;
  }
}

// Salvar Medicamento (Criar ou Atualizar)
function salvarFormMedicamento(e) {
  e.preventDefault();
  if (!requerAdmin()) return;

  const id = document.getElementById('med-id').value;
  const nome = document.getElementById('med-nome').value.trim();
  const dosagem = document.getElementById('med-dosagem').value.trim();
  const categoria = document.getElementById('med-categoria').value.trim();
  const indicacao = document.getElementById('med-indicacao').value.trim();
  const quantidadeAtual = Number(document.getElementById('med-quantidade').value) || 0;
  const unidade = document.getElementById('med-unidade').value.trim();
  const tipoUso = document.getElementById('med-tipo-uso').value;
  const consumoDiario = tipoUso === 'continuo' ? (Number(document.getElementById('med-consumo').value) || 1) : 0;
  const estoqueMinimo = Number(document.getElementById('med-minimo').value) || 0;
  const horarios = document.getElementById('med-horarios').value.trim();
  const validade = document.getElementById('med-validade').value;
  const observacoes = document.getElementById('med-observacoes').value.trim();

  if (!nome) {
    mostrarToast('Por favor, informe o nome do medicamento.', 'error');
    return;
  }

  if (!indicacao) {
    mostrarToast('Por favor, descreva para que serve o medicamento.', 'error');
    return;
  }

  if (!unidade) {
    mostrarToast('Por favor, selecione a unidade do medicamento.', 'error');
    return;
  }

  if (!categoria) {
    mostrarToast('Por favor, selecione a categoria do medicamento.', 'error');
    return;
  }

  if (id) {
    // Editar
    const index = medicamentos.findIndex(m => m.id === id);
    if (index !== -1) {
      medicamentos[index] = {
        ...medicamentos[index],
        nome,
        dosagem,
        categoria,
        indicacao,
        quantidadeAtual,
        unidade,
        tipoUso,
        consumoDiario,
        estoqueMinimo,
        horarios,
        validade,
        observacoes,
        ultimaAtualizacao: new Date().toISOString()
      };
      mostrarToast(`Medicamento "${nome}" atualizado!`, 'success');
    }
  } else {
    // Criar Novo
    const novoMed = {
      id: 'med-' + Date.now(),
      nome,
      dosagem,
      categoria,
      indicacao,
      quantidadeAtual,
      unidade,
      tipoUso,
      consumoDiario,
      estoqueMinimo,
      horarios,
      validade,
      observacoes,
      criadoEm: new Date().toISOString()
    };
    medicamentos.unshift(novoMed);
    mostrarToast(`Medicamento "${nome}" cadastrado com sucesso!`, 'success');
  }

  salvarMedicamentos();
  fecharModalMedicamento();
  renderizarLista();
}

// Modal de Reposição Rápida
let medSendoReposto = null;

function abrirModalRepor(id) {
  if (!requerAdmin()) return;
  const med = medicamentos.find(m => m.id === id);
  if (!med) return;
  medSendoReposto = med;

  document.getElementById('repor-nome-med').textContent = `${med.nome} (${med.dosagem || ''})`;
  document.getElementById('repor-qtd-atual').textContent = `${med.quantidadeAtual} ${med.unidade}`;
  document.getElementById('repor-qtd-adicionar').value = '';

  const analise = analisarEstoque(med);
  document.getElementById('repor-sugestao').textContent = analise.sugestaoCompra > 0
    ? `Sugestão de compra: +${analise.sugestaoCompra} ${med.unidade}`
    : 'Estoque atual está seguro';

  document.getElementById('modal-repor').classList.remove('hidden');
  document.getElementById('repor-qtd-adicionar').focus();
}

function fecharModalRepor() {
  document.getElementById('modal-repor').classList.add('hidden');
  medSendoReposto = null;
}

function preencherQtdRepor(valor) {
  document.getElementById('repor-qtd-adicionar').value = valor;
}

function salvarReporEstoque(e) {
  e.preventDefault();
  if (!requerAdmin()) return;
  if (!medSendoReposto) return;

  const qtdAdicionar = Number(document.getElementById('repor-qtd-adicionar').value);
  if (!qtdAdicionar || qtdAdicionar <= 0) {
    mostrarToast('Informe uma quantidade válida para repor.', 'error');
    return;
  }

  // Captura os dados ANTES de fecharModalRepor (que zera medSendoReposto)
  const nomeMed = medSendoReposto.nome;
  const unidadeMed = medSendoReposto.unidade;

  medSendoReposto.quantidadeAtual += qtdAdicionar;
  medSendoReposto.ultimaAtualizacao = new Date().toISOString();

  salvarMedicamentos();
  fecharModalRepor();
  renderizarLista();
  mostrarToast(`Reposição de +${qtdAdicionar} ${unidadeMed} realizada para ${nomeMed}!`, 'success');
}

// Confirmação de Exclusão
let medSendoExcluidoId = null;

function confirmarExclusao(id) {
  if (!requerAdmin()) return;
  const med = medicamentos.find(m => m.id === id);
  if (!med) return;
  medSendoExcluidoId = id;

  document.getElementById('excluir-nome-med').textContent = `"${med.nome}"`;
  document.getElementById('modal-excluir').classList.remove('hidden');
}

function fecharModalExcluir() {
  document.getElementById('modal-excluir').classList.add('hidden');
  medSendoExcluidoId = null;
}

function executarExclusao() {
  if (!requerAdmin()) return;
  if (!medSendoExcluidoId) return;
  const med = medicamentos.find(m => m.id === medSendoExcluidoId);
  const nome = med ? med.nome : 'Medicamento';

  medicamentos = medicamentos.filter(m => m.id !== medSendoExcluidoId);
  salvarMedicamentos();
  fecharModalExcluir();
  renderizarLista();
  mostrarToast(`"${nome}" removido do sistema.`, 'info');
}

// Modal Lista de Compras para a Farmácia
function abrirModalCompras() {
  const itensParaRepor = medicamentos.filter(med => {
    const analise = analisarEstoque(med);
    return analise.status === 'urgente' || analise.status === 'atencao';
  });

  const listaContainer = document.getElementById('compras-lista-itens');
  const semItens = document.getElementById('compras-sem-itens');

  if (itensParaRepor.length === 0) {
    listaContainer.innerHTML = '';
    semItens.classList.remove('hidden');
  } else {
    semItens.classList.add('hidden');
    listaContainer.innerHTML = itensParaRepor.map(med => {
      const analise = analisarEstoque(med);
      const isUrgente = analise.status === 'urgente';

      return `
        <div class="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="flex-1">
            <div class="flex items-center gap-2">
              <span class="inline-block w-2.5 h-2.5 rounded-full ${isUrgente ? 'bg-red-500' : 'bg-amber-500'}"></span>
              <h4 class="font-bold text-slate-900">${med.nome} <span class="text-xs font-normal text-slate-500">(${med.dosagem || 'Dosagem padrão'})</span></h4>
            </div>
            <p class="text-xs text-sky-800 mt-0.5"><b>Para que serve:</b> ${med.indicacao}</p>
            <div class="text-[11px] text-slate-500 mt-1 flex flex-wrap gap-x-3">
              <span>Estoque atual: <b>${med.quantidadeAtual} ${med.unidade}</b></span>
              <span>Previsão: <b class="${isUrgente ? 'text-red-600' : 'text-amber-700'}">${analise.mensagemRepor}</b></span>
            </div>
          </div>
          <div class="text-right sm:border-l sm:border-slate-200 sm:pl-4">
            <div class="text-xs text-slate-500 font-medium">Sugerido Comprar:</div>
            <div class="text-base font-extrabold text-sky-700">+${analise.sugestaoCompra} ${med.unidade}</div>
          </div>
        </div>
      `;
    }).join('');
  }

  document.getElementById('modal-compras').classList.remove('hidden');
}

function fecharModalCompras() {
  document.getElementById('modal-compras').classList.add('hidden');
}

// Copiar Lista de Compras Formatada para WhatsApp / Clipboard
function copiarListaWhatsApp() {
  const itensParaRepor = medicamentos.filter(med => {
    const analise = analisarEstoque(med);
    return analise.status === 'urgente' || analise.status === 'atencao';
  });

  if (itensParaRepor.length === 0) {
    mostrarToast('Nenhum medicamento precisando de reposição no momento!', 'info');
    return;
  }

  let texto = `📋 *LISTA DE REMÉDIOS PARA COMPRAR / REPOR* 💊\n`;
  texto += `_Gerado em: ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'})}_\n\n`;

  itensParaRepor.forEach((med, idx) => {
    const analise = analisarEstoque(med);
    const urgencia = analise.status === 'urgente' ? '🚨 URGENTE' : '⚠️ ATENÇÃO';
    texto += `${idx + 1}. *${med.nome}* ${med.dosagem ? `(${med.dosagem})` : ''} - [${urgencia}]\n`;
    texto += `   • *Para:* ${med.indicacao}\n`;
    texto += `   • *Estoque atual:* ${med.quantidadeAtual} ${med.unidade}\n`;
    texto += `   • *Sugestão de compra:* +${analise.sugestaoCompra} ${med.unidade}\n`;
    if (med.observacoes) texto += `   • *Obs:* ${med.observacoes}\n`;
    texto += `\n`;
  });

  texto += `Total de itens para compra: ${itensParaRepor.length}`;

  navigator.clipboard.writeText(texto).then(() => {
    mostrarToast('Lista copiada! Cole no WhatsApp ou envie por mensagem.', 'success');
  }).catch(() => {
    mostrarToast('Não foi possível copiar automaticamente.', 'error');
  });
}

// Imprimir lista de compras
function imprimirListaCompras() {
  window.print();
}

// =====================================================
// SUGESTÕES DE REMÉDIOS
// =====================================================

// Carregar sugestões do LocalStorage
function carregarSugestoes() {
  const dados = DataStore.sugestoes.ler();
  if (dados) {
    try {
      const parsed = JSON.parse(dados);
      if (Array.isArray(parsed)) {
        sugestoes = parsed;
        return;
      }
      throw new Error('Formato inválido: esperado uma lista de sugestões');
    } catch (e) {
      console.error('Erro ao ler sugestões', e);
      sugestoes = [];
    }
  }
  salvarSugestoes();
}

// Salvar sugestões no LocalStorage
function salvarSugestoes() {
  DataStore.sugestoes.gravar(sugestoes);
}

// Admin vê todas; cada usuário vê apenas as suas
function obterSugestoesVisiveis() {
  const usuario = getUsuarioAtual();
  if (isAdmin()) return sugestoes;
  if (!usuario) return [];
  return sugestoes.filter(s => s.sugestaoPorId === usuario.id);
}

// Badge de sugestões pendentes no cabeçalho
function atualizarBadgeSugestoes() {
  const badge = document.getElementById('sugestoes-badge');
  if (!badge) return;
  const pendentes = obterSugestoesVisiveis().filter(s => s.status === 'pendente').length;
  badge.textContent = pendentes;
  if (pendentes > 0) {
    badge.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
  }
}

// Abrir / Fechar modal
function abrirModalSugestoes() {
  if (!isLogado()) return;
  renderizarSugestoes();
  document.getElementById('modal-sugestoes').classList.remove('hidden');
}

function fecharModalSugestoes() {
  document.getElementById('modal-sugestoes').classList.add('hidden');
}

// Renderizar lista de sugestões conforme perfil
function renderizarSugestoes() {
  const container = document.getElementById('sugestoes-lista');
  const vazio = document.getElementById('sugestoes-vazio');
  const titulo = document.getElementById('sugestoes-lista-titulo');
  if (!container) return;

  const usuario = getUsuarioAtual();
  const admin = isAdmin();
  const visiveis = obterSugestoesVisiveis();

  if (titulo) {
    titulo.textContent = admin ? 'Todas as sugestões' : 'Minhas sugestões';
  }

  if (visiveis.length === 0) {
    container.innerHTML = '';
    vazio.classList.remove('hidden');
    return;
  }

  vazio.classList.add('hidden');

  container.innerHTML = visiveis.map(s => {
    // Badge de status
    let badgeClass, badgeTexto;
    if (s.status === 'aprovada') {
      badgeClass = 'bg-emerald-950/70 text-emerald-300 border-emerald-800/80';
      badgeTexto = '✓ Aprovada';
    } else if (s.status === 'rejeitada') {
      badgeClass = 'bg-red-950/70 text-red-300 border-red-800/80';
      badgeTexto = '✕ Rejeitada';
    } else {
      badgeClass = 'bg-amber-950/70 text-amber-300 border-amber-800/80';
      badgeTexto = '⏳ Pendente';
    }

    const podeDecidir = admin && s.status === 'pendente';
    const isAutor = usuario && s.sugestaoPorId === usuario.id;
    const podeExcluir = admin || (isAutor && s.status === 'pendente');

    const dataCriacao = formatarData((s.criadoEm || '').slice(0, 10));

    return `
      <div class="p-3.5 bg-[#0d1527] rounded-xl border ${s.status === 'pendente' ? 'border-[#253556]' : 'border-[#223050] opacity-80'}">
        <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div class="flex-1 min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold border ${badgeClass}">${badgeTexto}</span>
              <h4 class="text-sm font-bold text-white">${s.nome} ${s.dosagem ? `<span class="text-xs font-normal text-slate-400">(${s.dosagem})</span>` : ''}</h4>
              <span class="text-[11px] font-semibold text-sky-600 bg-sky-950/60 border border-sky-900/60 px-2 py-0.5 rounded-full">${s.categoria || 'Geral'}</span>
            </div>
            <p class="text-xs text-slate-300 mt-1.5"><b class="text-amber-300">Para que serve:</b> ${s.indicacao}</p>
            ${s.observacoes ? `<p class="text-[11px] text-slate-400 italic mt-1">* ${s.observacoes}</p>` : ''}
            <p class="text-[11px] text-slate-500 mt-1.5">
              Sugerido por <b class="text-slate-400">${s.sugestaoPor || 'Desconhecido'}</b> em ${dataCriacao}
              ${s.decididoPor ? ` · Decidido por <b class="text-slate-400">${s.decididoPor}</b>` : ''}
            </p>
          </div>

          <div class="flex items-center gap-1.5 shrink-0 self-end sm:self-center no-print">
            ${podeDecidir ? `
              <button onclick="aprovarSugestao('${s.id}')" title="Aprovar e adicionar ao estoque"
                class="px-3 py-1.5 text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 rounded-lg transition-smooth active:scale-95">
                Aprovar
              </button>
              <button onclick="rejeitarSugestao('${s.id}')" title="Rejeitar sugestão"
                class="px-3 py-1.5 text-xs font-bold bg-red-900/60 text-red-300 hover:bg-red-800 border border-red-800/70 rounded-lg transition-smooth active:scale-95">
                Rejeitar
              </button>
            ` : ''}
            ${podeExcluir ? `
              <button onclick="excluirSugestao('${s.id}')" title="Excluir sugestão"
                class="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-950/40 rounded-lg transition-smooth">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
              </button>
            ` : ''}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// Enviar nova sugestão (qualquer usuário logado)
function enviarSugestao(e) {
  e.preventDefault();
  if (!isLogado()) return;

  const usuario = getUsuarioAtual();
  const nome = document.getElementById('sug-nome').value.trim();
  const dosagem = document.getElementById('sug-dosagem').value.trim();
  const categoria = document.getElementById('sug-categoria').value;
  const indicacao = document.getElementById('sug-indicacao').value.trim();
  const observacoes = document.getElementById('sug-observacoes').value.trim();

  if (!nome || !indicacao) {
    mostrarToast('Preencha o nome do remédio e para que ele serve.', 'error');
    return;
  }

  const novaSugestao = {
    id: 'sug-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
    nome,
    dosagem,
    categoria,
    indicacao,
    observacoes,
    sugestaoPorId: usuario.id,
    sugestaoPor: usuario.nome,
    status: 'pendente',
    criadoEm: new Date().toISOString()
  };

  sugestoes.unshift(novaSugestao);
  salvarSugestoes();

  document.getElementById('form-sugestao').reset();
  renderizarSugestoes();
  atualizarBadgeSugestoes();
  mostrarToast(`Sugestão de "${nome}" enviada! Aguardando aprovação do administrador. 💡`, 'success');
}

// Admin: aprovar sugestão e adicionar o remédio ao estoque
function aprovarSugestao(id) {
  if (!requerAdmin()) return;

  const sug = sugestoes.find(s => s.id === id);
  if (!sug || sug.status !== 'pendente') return;

  // Evita duplicidade caso o remédio já tenha sido adicionado por esta sugestão
  if (medicamentos.some(m => m.sugestaoId === sug.id)) {
    mostrarToast('Este remédio já foi adicionado ao estoque.', 'error');
    return;
  }

  const novoMed = {
    id: 'med-' + Date.now(),
    sugestaoId: sug.id,
    nome: sug.nome,
    dosagem: sug.dosagem || '',
    categoria: sug.categoria || 'Geral',
    indicacao: sug.indicacao || '',
    quantidadeAtual: 0, // estoque zerado: aparece como "Esgotado" para o admin já repor
    unidade: 'comprimidos',
    tipoUso: 'continuo',
    consumoDiario: 1,
    estoqueMinimo: 5,
    horarios: '',
    validade: '',
    observacoes: `Sugerido por ${sug.sugestaoPor}.${sug.observacoes ? ' ' + sug.observacoes : ''}`,
    criadoEm: new Date().toISOString()
  };

  medicamentos.unshift(novoMed);
  sug.status = 'aprovada';
  sug.decididoEm = new Date().toISOString();
  sug.decididoPor = getUsuarioAtual() ? getUsuarioAtual().nome : 'Administrador';

  salvarMedicamentos();
  salvarSugestoes();
  renderizarSugestoes();
  renderizarLista();
  mostrarToast(`"${sug.nome}" aprovado e adicionado ao estoque! Repor a quantidade. ✅`, 'success');
}

// Admin: rejeitar sugestão
function rejeitarSugestao(id) {
  if (!requerAdmin()) return;

  const sug = sugestoes.find(s => s.id === id);
  if (!sug || sug.status !== 'pendente') return;

  sug.status = 'rejeitada';
  sug.decididoEm = new Date().toISOString();
  sug.decididoPor = getUsuarioAtual() ? getUsuarioAtual().nome : 'Administrador';

  salvarSugestoes();
  renderizarSugestoes();
  atualizarBadgeSugestoes();
  mostrarToast(`Sugestão de "${sug.nome}" rejeitada.`, 'info');
}

// Excluir sugestão (admin: qualquer uma; autor: apenas enquanto pendente)
function excluirSugestao(id) {
  const sug = sugestoes.find(s => s.id === id);
  if (!sug) return;

  const usuario = getUsuarioAtual();
  const isAutor = usuario && sug.sugestaoPorId === usuario.id;
  if (!isAdmin() && !isAutor) {
    mostrarToast('Você só pode excluir as próprias sugestões.', 'error');
    return;
  }
  if (!isAdmin() && sug.status !== 'pendente') {
    mostrarToast('Sugestões já decididas não podem ser excluídas por usuários.', 'error');
    return;
  }

  if (!confirm(`Deseja realmente excluir a sugestão de "${sug.nome}"?`)) return;

  sugestoes = sugestoes.filter(s => s.id !== id);
  salvarSugestoes();
  renderizarSugestoes();
  atualizarBadgeSugestoes();
  mostrarToast(`Sugestão de "${sug.nome}" excluída.`, 'info');
}

// =====================================================
// REGISTRO DE TOMADAS (remédio que o usuário tomou)
// =====================================================

// Carregar tomadas do LocalStorage
function carregarTomadas() {
  const dados = DataStore.tomadas.ler();
  if (dados) {
    try {
      const parsed = JSON.parse(dados);
      if (Array.isArray(parsed)) {
        tomadas = parsed;
        return;
      }
      throw new Error('Formato inválido: esperado uma lista de tomadas');
    } catch (e) {
      console.error('Erro ao ler tomadas', e);
      tomadas = [];
    }
  }
  salvarTomadas();
}

// Salvar tomadas no LocalStorage
function salvarTomadas() {
  DataStore.tomadas.gravar(tomadas);
}

// Admin vê todas; cada usuário vê apenas as suas
function obterTomadasVisiveis() {
  const usuario = getUsuarioAtual();
  if (isAdmin()) return tomadas;
  if (!usuario) return [];
  return tomadas.filter(t => t.porId === usuario.id);
}

// Badge de tomadas de hoje no menu lateral
function atualizarBadgeTomadas() {
  const badge = document.getElementById('tomadas-badge');
  if (!badge) return;
  const hoje = new Date();
  const pad = n => String(n).padStart(2, '0');
  const hojeStr = `${hoje.getFullYear()}-${pad(hoje.getMonth() + 1)}-${pad(hoje.getDate())}`;
  const total = obterTomadasVisiveis().filter(t => (t.dataHora || '').slice(0, 10) === hojeStr).length;
  badge.textContent = total;
  if (total > 0) {
    badge.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
  }
}

// Preencher o select com os medicamentos cadastrados
function preencherSelectMedicamentos(selecionado = null) {
  const select = document.getElementById('tom-med');
  if (!select) return;
  select.innerHTML = '<option value="">— Selecione o remédio —</option>' +
    medicamentos.map(m =>
      `<option value="${m.id}" ${m.id === selecionado ? 'selected' : ''}>${m.nome}${m.dosagem ? ` (${m.dosagem})` : ''}</option>`
    ).join('');
}

// Mostrar o estoque do remédio escolhido no formulário
function atualizarEstoqueSelecionado() {
  const info = document.getElementById('tom-info-estoque');
  if (!info) return;
  const id = document.getElementById('tom-med').value;
  const med = medicamentos.find(m => m.id === id);
  if (!med) {
    info.textContent = 'Selecione um remédio para ver o estoque atual.';
    return;
  }
  info.innerHTML = `Estoque atual: <b class="text-white">${med.quantidadeAtual} ${med.unidade}</b> · Alerta se ≤ ${med.estoqueMinimo} ${med.unidade}`;
}

// Abrir / Fechar modal
function abrirModalTomadas(medId = null) {
  if (!isLogado()) return;
  preencherSelectMedicamentos(medId);

  // Data e hora atuais como padrão (horário local)
  const agora = new Date();
  const pad = n => String(n).padStart(2, '0');
  document.getElementById('tom-data').value = `${agora.getFullYear()}-${pad(agora.getMonth() + 1)}-${pad(agora.getDate())}`;
  document.getElementById('tom-hora').value = `${pad(agora.getHours())}:${pad(agora.getMinutes())}`;
  document.getElementById('tom-qtd').value = 1;

  atualizarEstoqueSelecionado();
  renderizarTomadas();
  document.getElementById('modal-tomadas').classList.remove('hidden');
}

function fecharModalTomadas() {
  document.getElementById('modal-tomadas').classList.add('hidden');
}

// Renderizar histórico conforme perfil
function renderizarTomadas() {
  const container = document.getElementById('tomadas-lista');
  const vazio = document.getElementById('tomadas-vazio');
  const titulo = document.getElementById('tomadas-lista-titulo');
  if (!container) return;

  const usuario = getUsuarioAtual();
  const admin = isAdmin();
  const visiveis = obterTomadasVisiveis();

  if (titulo) {
    titulo.textContent = admin ? 'Todas as tomadas (todos os usuários)' : 'Minhas tomadas';
  }

  if (visiveis.length === 0) {
    container.innerHTML = '';
    vazio.classList.remove('hidden');
    return;
  }

  vazio.classList.add('hidden');

  container.innerHTML = visiveis.map(t => {
    const podeExcluir = admin || (usuario && t.porId === usuario.id);
    const dataHora = t.dataHora
      ? `${formatarData(t.dataHora.slice(0, 10))} às ${t.dataHora.slice(11, 16)}`
      : '—';

    return `
      <div class="p-3 bg-[#0d1527] rounded-xl border border-[#253556] flex items-start justify-between gap-3">
        <div class="flex-1 min-w-0">
          <div class="flex flex-wrap items-center gap-2">
            <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold border bg-emerald-950/70 text-emerald-300 border-emerald-800/80">− ${t.quantidade} ${t.unidade}</span>
            <h4 class="text-sm font-bold text-white">${t.medNome}</h4>
          </div>
          <p class="text-[11px] text-slate-500 mt-1.5">
            ${admin ? `Registrado por <b class="text-slate-400">${t.porNome || 'Desconhecido'}</b> · ` : ''}${dataHora}
          </p>
        </div>
        ${podeExcluir ? `
          <button onclick="excluirTomada('${t.id}')" title="Excluir registro (devolve ao estoque)"
            class="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-950/40 rounded-lg transition-smooth no-print shrink-0">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
          </button>
        ` : ''}
      </div>
    `;
  }).join('');
}

// Registrar nova tomada (qualquer usuário logado) — baixa do estoque
function registrarTomada(e) {
  if (e) e.preventDefault();
  if (!isLogado()) return;

  const usuario = getUsuarioAtual();
  const medId = document.getElementById('tom-med').value;
  const qtd = Number(document.getElementById('tom-qtd').value);
  const data = document.getElementById('tom-data').value;
  const hora = document.getElementById('tom-hora').value;

  const med = medicamentos.find(m => m.id === medId);
  if (!med) {
    mostrarToast('Selecione o remédio que você tomou.', 'error');
    return;
  }
  if (!data || !hora) {
    mostrarToast('Informe a data e a hora da tomada.', 'error');
    return;
  }
  if (!qtd || qtd < 1) {
    mostrarToast('Informe uma quantidade maior ou igual a 1.', 'error');
    return;
  }
  if (qtd > med.quantidadeAtual) {
    mostrarToast(`Estoque insuficiente: restam ${med.quantidadeAtual} ${med.unidade} de ${med.nome}.`, 'error');
    return;
  }

  const novaTomada = {
    id: 'tom-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
    medId: med.id,
    medNome: med.dosagem ? `${med.nome} (${med.dosagem})` : med.nome,
    quantidade: qtd,
    unidade: med.unidade,
    dataHora: `${data}T${hora}`,
    porId: usuario.id,
    porNome: usuario.nome,
    criadoEm: new Date().toISOString()
  };

  tomadas.unshift(novaTomada);
  med.quantidadeAtual = Math.max(0, med.quantidadeAtual - qtd);

  salvarTomadas();
  salvarMedicamentos();

  document.getElementById('form-tomada').reset();
  document.getElementById('tom-qtd').value = 1;
  renderizarTomadas();
  renderizarLista();
  atualizarBadgeTomadas();
  mostrarToast(`Tomada de ${med.nome} registrada! Restam ${med.quantidadeAtual} ${med.unidade}.`, 'success');
}

// Excluir registro (admin: qualquer um; usuário: apenas os seus) — devolve ao estoque
function excluirTomada(id) {
  const t = tomadas.find(x => x.id === id);
  if (!t) return;

  const usuario = getUsuarioAtual();
  const isAutor = usuario && t.porId === usuario.id;
  if (!isAdmin() && !isAutor) {
    mostrarToast('Você só pode excluir as próprias tomadas.', 'error');
    return;
  }

  if (!confirm(`Deseja excluir o registro de tomada de "${t.medNome}"?`)) return;

  // Devolve a quantidade ao estoque
  const med = medicamentos.find(m => m.id === t.medId);
  let devolvida = 0;
  if (med) {
    med.quantidadeAtual += t.quantidade;
    salvarMedicamentos();
    devolvida = t.quantidade;
  }

  tomadas = tomadas.filter(x => x.id !== id);
  salvarTomadas();
  renderizarTomadas();
  renderizarLista();
  atualizarBadgeTomadas();
  mostrarToast(
    devolvida > 0
      ? `Registro excluído e ${devolvida} ${t.unidade} devolvidas ao estoque.`
      : 'Registro de tomada excluído.',
    'info'
  );
}

// =====================================================
// DASHBOARD (aba exclusiva de administradores)
// =====================================================

// Rosca/donut em SVG — pathLength=100 torna o cálculo em percentual direto
function gerarDonut(percentual, cor) {
  const pct = Math.max(0, Math.min(100, Number(percentual) || 0));
  return `
    <svg class="w-20 h-20 -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
      <circle cx="18" cy="18" r="15.9155" fill="none" stroke="#1e2d4e" stroke-width="4.5"></circle>
      <circle cx="18" cy="18" r="15.9155" fill="none" stroke="${cor}" stroke-width="4.5" stroke-linecap="round"
        pathLength="100" stroke-dasharray="${pct} ${100 - pct}"></circle>
    </svg>`;
}

// Linha com área preenchida (sparkline)
function gerarSparkline(valores, cor) {
  if (!valores || valores.length === 0) return '';
  const larg = 240, alt = 56;
  const max = Math.max(...valores, 1);
  const n = valores.length;
  const passo = n > 1 ? larg / (n - 1) : larg;
  const pts = valores.map((v, i) => [i * passo, alt - 4 - (v / max) * (alt - 10)]);
  const linha = pts.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const area = `0,${alt} ${linha} ${larg},${alt}`;
  return `
    <svg viewBox="0 0 ${larg} ${alt}" preserveAspectRatio="none" class="w-full h-14" aria-hidden="true">
      <polygon points="${area}" fill="${cor}" fill-opacity="0.18"></polygon>
      <polyline points="${linha}" fill="none" stroke="${cor}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"></polyline>
    </svg>`;
}

// Gráfico de barras verticais (com tooltip via title)
function gerarBarras(rotulos, valores, classeCor) {
  const max = Math.max(...valores, 1);
  return `
    <div class="flex items-end gap-1.5 sm:gap-2.5 h-44">
      ${valores.map((v, i) => `
        <div class="flex-1 h-full flex flex-col justify-end items-center gap-1 group" title="${rotulos[i]}: ${v} tomada(s)">
          <span class="text-[10px] font-bold text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity">${v}</span>
          <div class="w-full flex-1 flex items-end justify-center min-h-0">
            <div class="w-full rounded-t-md ${classeCor} transition-all duration-500" style="height: ${Math.round((v / max) * 100)}%"></div>
          </div>
          <span class="text-[9px] sm:text-[10px] text-slate-500 font-semibold">${rotulos[i]}</span>
        </div>`).join('')}
    </div>`;
}

// Barras horizontais (categorias)
function gerarBarrasHorizontais(itens, classeCor) {
  if (!itens || itens.length === 0) return '<p class="text-xs text-slate-500">Sem dados ainda.</p>';
  const max = Math.max(...itens.map(i => i.valor), 1);
  return `
    <div class="space-y-3">
      ${itens.map(i => `
        <div class="space-y-1">
          <div class="flex justify-between items-baseline gap-2 text-[11px]">
            <span class="text-slate-300 font-semibold truncate">${i.rotulo}</span>
            <span class="text-slate-500 font-bold shrink-0">${i.valor}</span>
          </div>
          <div class="w-full h-2 bg-[#0d1527] rounded-full overflow-hidden border border-[#253556]">
            <div class="h-full rounded-full ${classeCor} transition-all duration-500" style="width: ${Math.round((i.valor / max) * 100)}%"></div>
          </div>
        </div>`).join('')}
    </div>`;
}

// Barra empilhada com legenda
function barraEmpilhada(partes) {
  const total = partes.reduce((s, p) => s + p.valor, 0);
  if (total <= 0) return '<p class="text-xs text-slate-500">Sem estoque registrado.</p>';
  const preenchidas = partes.filter(p => p.valor > 0);
  return `
    <div class="flex w-full h-3 rounded-full overflow-hidden border border-[#253556]">
      ${preenchidas.map(p => `<div class="${p.cor}" style="width: ${(p.valor / total) * 100}%" title="${p.rotulo}: ${p.valor}"></div>`).join('')}
    </div>
    <div class="flex flex-wrap gap-x-4 gap-y-1.5 mt-3">
      ${partes.map(p => `<span class="inline-flex items-center gap-1.5 text-[11px] text-slate-400"><span class="w-2.5 h-2.5 rounded-full ${p.cor}"></span>${p.rotulo}: <b class="text-slate-200">${p.valor}</b></span>`).join('')}
    </div>`;
}

// Cartão KPI com donut
function cardDonut(titulo, valor, pct, cor, legenda, classeValor) {
  return `
    <div class="bg-[#17223b] p-4 rounded-2xl border border-[#2b395b] shadow-sm flex flex-col items-center text-center gap-2">
      <span class="text-[11px] font-bold text-slate-400 uppercase tracking-wider">${titulo}</span>
      <div class="relative">
        ${gerarDonut(pct, cor)}
        <span class="absolute inset-0 flex items-center justify-center text-2xl font-black ${classeValor}">${valor}</span>
      </div>
      <span class="text-[11px] text-slate-400 leading-snug">${legenda}</span>
    </div>`;
}

// Lista ranqueada (top remédios)
function listaTop(itens) {
  const max = Math.max(...itens.map(i => i.valor), 1);
  return `
    <ol class="space-y-2.5">
      ${itens.map((i, idx) => `
        <li class="flex items-center gap-3">
          <span class="w-6 h-6 rounded-lg bg-[#0d1527] border border-[#253556] flex items-center justify-center text-[11px] font-black text-sky-400 shrink-0">${idx + 1}</span>
          <span class="flex-1 text-xs font-semibold text-slate-200 truncate">${i.rotulo}</span>
          <span class="text-[11px] font-bold text-slate-400 shrink-0">${i.valor}</span>
          <span class="w-16 sm:w-20 h-1.5 bg-[#0d1527] rounded-full overflow-hidden shrink-0 hidden sm:block">
            <span class="block h-full bg-sky-500 rounded-full" style="width: ${Math.round((i.valor / max) * 100)}%"></span>
          </span>
        </li>`).join('')}
    </ol>`;
}

// Calcular todas as métricas do dashboard a partir dos dados atuais
function calcularDadosDashboard() {
  const pad = n => String(n).padStart(2, '0');
  let seguros = 0, atencao = 0, urgentes = 0, esgotados = 0, vencidos = 0, vencendo = 0, estoqueTotal = 0;

  medicamentos.forEach(m => {
    const a = analisarEstoque(m);
    if (a.status === 'urgente') urgentes++;
    else if (a.status === 'atencao') atencao++;
    else seguros++;
    if ((Number(m.quantidadeAtual) || 0) <= 0) esgotados++;
    if (a.isVencido) vencidos++;
    else if (a.isVencendo) vencendo++;
    estoqueTotal += Number(m.quantidadeAtual) || 0;
  });

  const hoje = new Date();
  const hojeStr = `${hoje.getFullYear()}-${pad(hoje.getMonth() + 1)}-${pad(hoje.getDate())}`;
  const mesStr = hojeStr.slice(0, 7);
  const tomadasHoje = tomadas.filter(t => (t.dataHora || '').slice(0, 10) === hojeStr).length;
  const tomadasMes = tomadas.filter(t => (t.dataHora || '').slice(0, 7) === mesStr).length;

  const mesAnterior = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1);
  const mesAntStr = `${mesAnterior.getFullYear()}-${pad(mesAnterior.getMonth() + 1)}`;
  const tomadasMesAnt = tomadas.filter(t => (t.dataHora || '').slice(0, 7) === mesAntStr).length;

  // Série: últimos 14 dias
  const serieDias = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const chave = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    serieDias.push({
      rotulo: `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`,
      valor: tomadas.filter(t => (t.dataHora || '').slice(0, 10) === chave).length
    });
  }

  // Série: últimos 12 meses
  const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const serieMeses = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
    const chave = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
    serieMeses.push({
      rotulo: MESES[d.getMonth()],
      valor: tomadas.filter(t => (t.dataHora || '').slice(0, 7) === chave).length
    });
  }

  // Remédios por categoria
  const cats = {};
  medicamentos.forEach(m => {
    const c = m.categoria || 'Geral';
    cats[c] = (cats[c] || 0) + 1;
  });
  const categorias = Object.entries(cats)
    .map(([rotulo, valor]) => ({ rotulo, valor }))
    .sort((a, b) => b.valor - a.valor);

  // Top remédios mais tomados (soma das unidades)
  const top = {};
  tomadas.forEach(t => {
    top[t.medNome] = (top[t.medNome] || 0) + (Number(t.quantidade) || 0);
  });
  const topTomados = Object.entries(top)
    .map(([rotulo, valor]) => ({ rotulo, valor }))
    .sort((a, b) => b.valor - a.valor)
    .slice(0, 5);

  // Sugestões
  const sugPend = sugestoes.filter(s => s.status === 'pendente').length;
  const sugAprov = sugestoes.filter(s => s.status === 'aprovada').length;
  const sugRej = sugestoes.filter(s => s.status === 'rejeitada').length;

  return {
    total: medicamentos.length,
    seguros, atencao, urgentes, esgotados, vencidos, vencendo, estoqueTotal,
    tomadasHoje, tomadasMes, tomadasMesAnt,
    serieDias, serieMeses, categorias, topTomados,
    sugPend, sugAprov, sugRej
  };
}

// Renderizar todo o conteúdo da aba do dashboard
function renderizarDashboard() {
  const alvo = document.getElementById('dash-conteudo');
  if (!alvo) return;

  const d = calcularDadosDashboard();
  const pct = (n, total) => (total > 0 ? Math.round((n / total) * 100) : 0);

  const pctSaudavel = pct(d.seguros, d.total);
  const pctRepor = pct(d.urgentes + d.atencao, d.total);
  const pctEsgotados = pct(d.esgotados, d.total);
  const maxDias = Math.max(...d.serieDias.map(s => s.valor), 1);
  const pctHoje = pct(d.tomadasHoje, maxDias);

  // Linha 1: KPIs com donut
  const linha1 = `
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
      ${cardDonut('Remédios', d.total, pctSaudavel, '#38bdf8', `${pctSaudavel}% com estoque saudável`, 'text-white')}
      ${cardDonut('Precisam Repor', d.urgentes + d.atencao, pctRepor, '#f59e0b', `${d.urgentes} urgente(s) · ${d.atencao} em breve`, 'text-amber-300')}
      ${cardDonut('Esgotados', d.esgotados, pctEsgotados, '#ef4444', d.esgotados > 0 ? 'Repor imediatamente' : 'Nenhum zerado', 'text-red-300')}
      ${cardDonut('Tomadas Hoje', d.tomadasHoje, pctHoje, '#10b981', `Pico de ${maxDias} em um dia (14 dias)`, 'text-emerald-300')}
    </div>`;

  // Linha 2: destaque de tomadas + composição do estoque
  const deltaMes = d.tomadasMes - d.tomadasMesAnt;
  const deltaTxt = d.tomadasMesAnt > 0
    ? `${deltaMes >= 0 ? '+' : ''}${deltaMes} vs mês anterior (${d.tomadasMesAnt})`
    : (d.tomadasMes > 0 ? 'Primeiro mês com registros' : 'Sem registros no mês');
  const mediaDia = (d.tomadasMes / Math.max(new Date().getDate(), 1)).toFixed(1).replace('.', ',');

  const linha2 = `
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
      <div class="bg-[#17223b] p-5 rounded-2xl border border-[#2b395b] shadow-sm">
        <div class="flex items-center gap-3">
          <div class="w-11 h-11 rounded-full bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-white text-lg font-black shadow-lg shadow-emerald-500/25 shrink-0">T</div>
          <div class="flex-1 min-w-0">
            <div class="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Tomadas no mês</div>
            <div class="text-3xl font-black text-white leading-none mt-1">${d.tomadasMes}</div>
            <div class="text-[11px] text-slate-400 mt-1">${deltaTxt} · média ${mediaDia}/dia</div>
          </div>
        </div>
        <div class="mt-3">${gerarSparkline(d.serieDias.map(s => s.valor), '#34d399')}</div>
        <div class="flex justify-between text-[10px] text-slate-500 font-semibold mt-1">
          <span>${d.serieDias[0].rotulo}</span><span>últimos 14 dias</span><span>${d.serieDias[d.serieDias.length - 1].rotulo}</span>
        </div>
      </div>

      <div class="bg-[#17223b] p-5 rounded-2xl border border-[#2b395b] shadow-sm">
        <div class="flex items-center gap-3">
          <div class="w-11 h-11 rounded-full bg-gradient-to-tr from-sky-500 to-indigo-500 flex items-center justify-center text-white text-lg font-black shadow-lg shadow-sky-500/25 shrink-0">E</div>
          <div class="flex-1 min-w-0">
            <div class="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Estoque total</div>
            <div class="text-3xl font-black text-white leading-none mt-1">${d.estoqueTotal}</div>
            <div class="text-[11px] text-slate-400 mt-1">unidades somadas em ${d.total} remédio(s)</div>
          </div>
        </div>
        <div class="mt-4">
          ${barraEmpilhada([
            { rotulo: 'Seguro', valor: d.seguros, cor: 'bg-emerald-500' },
            { rotulo: 'Em breve', valor: d.atencao, cor: 'bg-amber-500' },
            { rotulo: 'Urgente', valor: Math.max(d.urgentes - d.esgotados, 0), cor: 'bg-red-500' },
            { rotulo: 'Esgotado', valor: d.esgotados, cor: 'bg-slate-500' }
          ])}
        </div>
      </div>
    </div>`;

  // Linha 3: gráfico de barras mensal + categorias
  const temTomadas = tomadas.length > 0;
  const linha3 = `
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
      <div class="lg:col-span-2 bg-[#17223b] p-5 rounded-2xl border border-[#2b395b] shadow-sm">
        <div class="flex items-center justify-between mb-4 gap-2">
          <h3 class="text-sm font-bold text-white">Tomadas por mês <span class="text-[11px] font-normal text-slate-400">(últimos 12 meses)</span></h3>
          <span class="text-[11px] font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-800/60 px-2 py-0.5 rounded-full shrink-0">${d.tomadasMes} neste mês</span>
        </div>
        ${temTomadas
          ? gerarBarras(d.serieMeses.map(s => s.rotulo), d.serieMeses.map(s => s.valor), 'bg-gradient-to-t from-indigo-600 via-sky-500 to-sky-400')
          : '<p class="text-xs text-slate-500 h-44 flex items-center justify-center">Nenhuma tomada registrada ainda — registre uma tomada para ver o gráfico.</p>'}
      </div>

      <div class="bg-[#17223b] p-5 rounded-2xl border border-[#2b395b] shadow-sm">
        <h3 class="text-sm font-bold text-white mb-4">Remédios por categoria</h3>
        ${gerarBarrasHorizontais(d.categorias.slice(0, 7), 'bg-sky-500')}
      </div>
    </div>`;

  // Linha 4: top tomados + sugestões
  const totalSug = d.sugPend + d.sugAprov + d.sugRej;
  const linha4 = `
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
      <div class="bg-[#17223b] p-5 rounded-2xl border border-[#2b395b] shadow-sm">
        <h3 class="text-sm font-bold text-white mb-4">Top 5 remédios mais tomados</h3>
        ${d.topTomados.length > 0
          ? listaTop(d.topTomados)
          : '<p class="text-xs text-slate-500">Nenhuma tomada registrada ainda.</p>'}
      </div>

      <div class="bg-[#17223b] p-5 rounded-2xl border border-[#2b395b] shadow-sm">
        <h3 class="text-sm font-bold text-white mb-4">Sugestões de remédios</h3>
        ${totalSug > 0 ? `
          <div class="grid grid-cols-3 gap-3">
            <div class="bg-[#0d1527] border border-amber-800/60 rounded-xl p-3 text-center">
              <div class="text-2xl font-black text-amber-300">${d.sugPend}</div>
              <div class="text-[10px] font-bold text-amber-400/80 uppercase mt-0.5">Pendentes</div>
            </div>
            <div class="bg-[#0d1527] border border-emerald-800/60 rounded-xl p-3 text-center">
              <div class="text-2xl font-black text-emerald-300">${d.sugAprov}</div>
              <div class="text-[10px] font-bold text-emerald-400/80 uppercase mt-0.5">Aprovadas</div>
            </div>
            <div class="bg-[#0d1527] border border-red-800/60 rounded-xl p-3 text-center">
              <div class="text-2xl font-black text-red-300">${d.sugRej}</div>
              <div class="text-[10px] font-bold text-red-400/80 uppercase mt-0.5">Rejeitadas</div>
            </div>
          </div>
          <div class="mt-4">${barraEmpilhada([
            { rotulo: 'Pendentes', valor: d.sugPend, cor: 'bg-amber-500' },
            { rotulo: 'Aprovadas', valor: d.sugAprov, cor: 'bg-emerald-500' },
            { rotulo: 'Rejeitadas', valor: d.sugRej, cor: 'bg-red-500' }
          ])}</div>
          <p class="text-[11px] text-slate-500 mt-3">Total recebido: <b class="text-slate-400">${totalSug}</b> sugestão(ões).</p>
        ` : '<p class="text-xs text-slate-500">Nenhuma sugestão registrada ainda.</p>'}
      </div>
    </div>`;

  alvo.innerHTML = linha1 + linha2 + linha3 + linha4;
}

// Mostrar a aba do Dashboard (somente administradores)
function mostrarDashboard() {
  if (!requerAdmin()) return;
  const lista = document.getElementById('conteudo-lista');
  const dash = document.getElementById('dashboard-aba');
  if (!lista || !dash) return;

  lista.classList.add('hidden');
  dash.classList.remove('hidden');

  const item = document.getElementById('item-dashboard');
  if (item) item.classList.add('sidebar-item-ativo');

  renderizarDashboard();
  if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
    window.scrollTo(0, 0);
  }
}

// Voltar para a lista de remédios
function mostrarLista() {
  const lista = document.getElementById('conteudo-lista');
  const dash = document.getElementById('dashboard-aba');
  if (lista) lista.classList.remove('hidden');
  if (dash) dash.classList.add('hidden');

  const item = document.getElementById('item-dashboard');
  if (item) item.classList.remove('sidebar-item-ativo');
}

// Clique no item do menu: alterna entre dashboard e lista
function alternarDashboard() {
  const dash = document.getElementById('dashboard-aba');
  if (dash && !dash.classList.contains('hidden')) {
    mostrarLista();
  } else {
    mostrarDashboard();
  }
}

// =====================================================
// BARRA LATERAL DE NAVEGAÇÃO
// =====================================================

// Abrir/fechar o menu lateral (celular e tablet)
function alternarMenuLateral() {
  const sidebar = document.getElementById('sidebar-lateral');
  const backdrop = document.getElementById('sidebar-backdrop');
  if (!sidebar) return;

  if (sidebar.classList.contains('mostrar')) {
    fecharMenuLateral();
  } else {
    sidebar.classList.add('mostrar');
    if (backdrop) backdrop.classList.remove('hidden');
  }
}

// Fechar o menu lateral (usado ao clicar em um item ou no fundo escuro)
function fecharMenuLateral() {
  const sidebar = document.getElementById('sidebar-lateral');
  const backdrop = document.getElementById('sidebar-backdrop');
  if (sidebar) sidebar.classList.remove('mostrar');
  if (backdrop) backdrop.classList.add('hidden');
}

// Abrir/fechar o submenu de Backup dentro da barra lateral
function alternarMenuBackup() {
  const menu = document.getElementById('menu-backup');
  if (menu) menu.classList.toggle('hidden');
}

// Exportar Backup JSON
function exportarBackup() {
  if (!requerAdmin()) return;
  const dataStr = 'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(medicamentos, null, 2));
  const downloadAnchor = document.createElement('a');
  const dataHoje = new Date().toISOString().split('T')[0];
  downloadAnchor.setAttribute('href', dataStr);
  downloadAnchor.setAttribute('download', `backup_remedios_${dataHoje}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
  mostrarToast('Backup exportado com sucesso!', 'success');
}

// Importar Backup JSON
function importarBackup(event) {
  if (!requerAdmin()) {
    event.target.value = '';
    return;
  }
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const importados = JSON.parse(e.target.result);
      if (Array.isArray(importados)) {
        // Valida e normaliza cada item antes de substituir os dados atuais
        const validos = importados
          .filter(m => m && typeof m === 'object' && typeof m.nome === 'string' && m.nome.trim())
          .map(m => ({
            ...m,
            id: m.id || 'med-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
            quantidadeAtual: Number(m.quantidadeAtual) || 0,
            consumoDiario: Number(m.consumoDiario) || 0,
            estoqueMinimo: Number(m.estoqueMinimo) || 0,
            tipoUso: m.tipoUso === 'sob_demanda' ? 'sob_demanda' : 'continuo',
            unidade: m.unidade || 'comprimidos',
            categoria: m.categoria || 'Geral'
          }));

        if (validos.length === 0) {
          mostrarToast('Nenhum medicamento válido encontrado no arquivo.', 'error');
          return;
        }

        medicamentos = validos;
        salvarMedicamentos();
        renderizarLista();
        mostrarToast(`${validos.length} medicamentos importados com sucesso!`, 'success');
      } else {
        mostrarToast('Arquivo de backup inválido.', 'error');
      }
    } catch (err) {
      mostrarToast('Erro ao ler arquivo JSON de backup.', 'error');
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}

// Feedback Visual (Toast Notification)
let toastTimeout;
function mostrarToast(mensagem, tipo = 'info') {
  const toast = document.getElementById('toast');
  const toastMsg = document.getElementById('toast-msg');
  const toastIcon = document.getElementById('toast-icon');

  toastMsg.textContent = mensagem;

  if (tipo === 'success') {
    toast.className = 'fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-semibold transition-all duration-300 transform translate-y-0 opacity-100 bg-emerald-600 text-white border-emerald-500';
    toastIcon.innerHTML = `<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>`;
  } else if (tipo === 'error') {
    toast.className = 'fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-semibold transition-all duration-300 transform translate-y-0 opacity-100 bg-red-600 text-white border-red-500';
    toastIcon.innerHTML = `<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>`;
  } else {
    toast.className = 'fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-semibold transition-all duration-300 transform translate-y-0 opacity-100 bg-slate-800 text-white border-slate-700';
    toastIcon.innerHTML = `<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>`;
  }

  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.classList.add('opacity-0', 'translate-y-4', 'pointer-events-none');
  }, 3500);
}

// Nomes amigáveis dos campos com validação nativa do navegador
const NOMES_CAMPOS = {
  'med-nome': 'Nome do Medicamento',
  'med-dosagem': 'Dosagem',
  'med-indicacao': 'Para que serve (indicação)',
  'med-quantidade': 'Quantidade em Estoque',
  'med-consumo': 'Consumo Diário',
  'med-minimo': 'Estoque Mínimo de Alerta',
  'repor-qtd-adicionar': 'Quantidade a repor',
  'sug-nome': 'Nome do Remédio',
  'sug-indicacao': 'Para que serve? (indicação)',
  'tom-med': 'Qual remédio você tomou',
  'tom-qtd': 'Quantidade tomada',
  'tom-data': 'Data da tomada',
  'tom-hora': 'Hora da tomada'
};

// A validação nativa do HTML bloqueia o envio do formulário em SILÊNCIO
// (o evento "submit" nem dispara, não há erro no console e o balão do
// navegador pode aparecer fora da área visível do modal).
// Este ouvinte converte essa bloqueio em um aviso visível no canto da tela.
function alertarCampoInvalido(e) {
  const campo = e.target;
  if (!campo) return;
  const nome = NOMES_CAMPOS[campo.id] || campo.placeholder || 'Campo obrigatório';
  const motivo = campo.validationMessage || 'valor inválido';
  mostrarToast(`${nome} — ${motivo}`, 'error');
  try { campo.focus(); } catch (_) { /* elemento pode não ser focável */ }
}

// Inicialização e Event Listeners
document.addEventListener('DOMContentLoaded', () => {
  // 1) PRIMEIRO os formulários: se a renderização falhar por qualquer motivo,
  //    o salvamento continua funcionando.
  const formMed = document.getElementById('form-medicamento');
  if (formMed) {
    formMed.addEventListener('submit', salvarFormMedicamento);
    formMed.addEventListener('invalid', alertarCampoInvalido, true);
  }

  const formRepor = document.getElementById('form-repor');
  if (formRepor) {
    formRepor.addEventListener('submit', salvarReporEstoque);
    formRepor.addEventListener('invalid', alertarCampoInvalido, true);
  }

  const formSugestao = document.getElementById('form-sugestao');
  if (formSugestao) {
    formSugestao.addEventListener('submit', enviarSugestao);
    formSugestao.addEventListener('invalid', alertarCampoInvalido, true);
  }

  const formTomada = document.getElementById('form-tomada');
  if (formTomada) {
    formTomada.addEventListener('submit', registrarTomada);
    formTomada.addEventListener('invalid', alertarCampoInvalido, true);
  }

  // 2) Depois a inicialização da interface (protegida para não derrubar o resto)
  try {
    carregarMedicamentos();
    carregarSugestoes();
    carregarTomadas();
    renderizarLista();
  } catch (err) {
    console.error('Erro ao inicializar a lista de medicamentos:', err);
  }

  // Busca em tempo real
  const inputBusca = document.getElementById('input-busca');
  inputBusca.addEventListener('input', (e) => {
    filtroTexto = e.target.value;
    renderizarLista();
  });

  // Filtro de Categoria
  const selectCategoria = document.getElementById('filtro-categoria');
  selectCategoria.addEventListener('change', (e) => {
    filtroCategoria = e.target.value;
    renderizarLista();
  });

  // Alternância de Telas: Cards / Lista Completa
  document.getElementById('btn-view-cards').addEventListener('click', () => {
    visualizacaoAtual = 'cards';
    document.getElementById('btn-view-cards').classList.add('bg-white', 'shadow-sm', 'text-sky-700');
    document.getElementById('btn-view-cards').classList.remove('text-slate-600');
    document.getElementById('btn-view-tabela').classList.remove('bg-white', 'shadow-sm', 'text-sky-700');
    document.getElementById('btn-view-tabela').classList.add('text-slate-600');
    renderizarLista();
  });

  document.getElementById('btn-view-tabela').addEventListener('click', () => {
    visualizacaoAtual = 'tabela';
    document.getElementById('btn-view-tabela').classList.add('bg-white', 'shadow-sm', 'text-sky-700');
    document.getElementById('btn-view-tabela').classList.remove('text-slate-600');
    document.getElementById('btn-view-cards').classList.remove('bg-white', 'shadow-sm', 'text-sky-700');
    document.getElementById('btn-view-cards').classList.add('text-slate-600');
    renderizarLista();
  });
});

// Definir filtro de status
function setFiltroStatus(status) {
  filtroStatus = status;

  // Atualizar visual dos botões de status
  const tabs = document.querySelectorAll('.tab-status');
  tabs.forEach(tab => {
    if (tab.dataset.status === status) {
      tab.classList.add('bg-sky-600', 'text-white', 'shadow-sm');
      tab.classList.remove('bg-[#0d1527]', 'text-slate-300', 'hover:bg-[#17223b]', 'border', 'border-[#253556]');
    } else {
      tab.classList.remove('bg-sky-600', 'text-white', 'shadow-sm');
      tab.classList.add('bg-[#0d1527]', 'text-slate-300', 'hover:bg-[#17223b]', 'border', 'border-[#253556]');
    }
  });

  renderizarLista();
}
