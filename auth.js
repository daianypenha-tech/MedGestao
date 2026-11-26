/**
 * MedGestão - Sistema de Autenticação e Controle de Acesso
 * Gerencia login, sessão e permissões de usuários.
 */

const AUTH_KEY = 'medgestao_usuarios_v1';
const SESSAO_KEY = 'medgestao_sessao';

// Usuário administrador padrão (não pode ser removido)
const ADMIN_PADRAO = {
  id: 'admin-001',
  nome: 'Administrador',
  usuario: 'admin',
  // Senha padrão: admin123 (hash simples para armazenamento local)
  senhaHash: btoa('admin123'),
  perfil: 'admin',
  ativo: true,
  criadoEm: new Date().toISOString()
};

// Sessão do usuário logado
let sessaoAtual = null;

// =====================================================
// GERENCIAMENTO DE USUÁRIOS
// =====================================================

function carregarUsuarios() {
  const dados = DataStore.usuarios.ler();
  if (dados) {
    try {
      const parsed = JSON.parse(dados);
      if (Array.isArray(parsed)) return parsed;
      throw new Error('Formato inválido');
    } catch (e) {
      // Dados corrompidos: restaura o admin padrão e persiste a correção
      salvarUsuarios([ADMIN_PADRAO]);
      return [ADMIN_PADRAO];
    }
  }
  // Inicializa com o admin padrão
  const usuarios = [ADMIN_PADRAO];
  salvarUsuarios(usuarios);
  return usuarios;
}

function salvarUsuarios(usuarios) {
  DataStore.usuarios.gravar(usuarios);
}

function hashSenha(senha) {
  return btoa(unescape(encodeURIComponent(senha)));
}

function verificarSenha(senha, hash) {
  return hashSenha(senha) === hash;
}

// =====================================================
// LOGIN / LOGOUT
// =====================================================

function fazerLogin(usuario, senha) {
  const usuarios = carregarUsuarios();
  const user = usuarios.find(u => u.usuario.toLowerCase() === usuario.toLowerCase() && u.ativo);

  if (!user) {
    return { sucesso: false, erro: 'Usuário não encontrado ou inativo.' };
  }

  if (!verificarSenha(senha, user.senhaHash)) {
    return { sucesso: false, erro: 'Senha incorreta. Tente novamente.' };
  }

  // Criar sessão
  sessaoAtual = {
    id: user.id,
    nome: user.nome,
    usuario: user.usuario,
    perfil: user.perfil,
    loginEm: new Date().toISOString()
  };

  DataStore.sessao.gravar(sessaoAtual);
  return { sucesso: true, usuario: sessaoAtual };
}

function fazerLogout() {
  sessaoAtual = null;
  DataStore.sessao.remover();
  mostrarTelaLogin();
}

function verificarSessao() {
  const dados = DataStore.sessao.ler();
  if (dados) {
    try {
      sessaoAtual = JSON.parse(dados);
      return true;
    } catch (e) {
      sessaoAtual = null;
      DataStore.sessao.remover();
      return false;
    }
  }
  return false;
}

// =====================================================
// PERMISSÕES
// =====================================================

function isAdmin() {
  return sessaoAtual && sessaoAtual.perfil === 'admin';
}

function isLogado() {
  return sessaoAtual !== null;
}

function getUsuarioAtual() {
  return sessaoAtual;
}

// Verifica se pode executar ação e bloqueia se não tiver permissão
function requerAdmin(callback) {
  if (!isAdmin()) {
    mostrarToast('⛔ Acesso negado! Apenas administradores podem realizar esta ação.', 'error');
    return false;
  }
  if (typeof callback === 'function') callback();
  return true;
}

// =====================================================
// INTERFACE DE LOGIN
// =====================================================

function mostrarTelaLogin() {
  document.getElementById('tela-app').classList.add('hidden');
  document.getElementById('tela-login').classList.remove('hidden');
  document.getElementById('login-usuario').value = '';
  document.getElementById('login-senha').value = '';
  document.getElementById('login-erro').classList.add('hidden');
  document.getElementById('login-usuario').focus();
}

function mostrarTelaApp() {
  document.getElementById('tela-login').classList.add('hidden');
  document.getElementById('tela-app').classList.remove('hidden');
  atualizarInterfacePorPerfil();
}

function atualizarInterfacePorPerfil() {
  const admin = isAdmin();
  const usuario = getUsuarioAtual();

  // Atualiza info do usuário no header
  const infoUsuario = document.getElementById('info-usuario-logado');
  if (infoUsuario) {
    infoUsuario.textContent = usuario ? `${usuario.nome} (${admin ? 'Admin' : 'Visualizador'})` : '';
  }

  // Badge do perfil
  const badgePerfil = document.getElementById('badge-perfil');
  if (badgePerfil) {
    if (admin) {
      badgePerfil.textContent = 'Admin';
      badgePerfil.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-950/80 text-sky-300 border border-sky-800/60';
    } else {
      badgePerfil.textContent = 'Visualizador';
      badgePerfil.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800/80 text-slate-300 border border-slate-600/60';
    }
  }

  // Mostrar/ocultar botões exclusivos de admin
  const elemAdmin = document.querySelectorAll('.somente-admin');
  elemAdmin.forEach(el => {
    if (admin) {
      el.classList.remove('hidden');
    } else {
      el.classList.add('hidden');
    }
  });
}

// Submit do formulário de login
function submitLogin(e) {
  if (e) e.preventDefault();

  const usuario = document.getElementById('login-usuario').value.trim();
  const senha = document.getElementById('login-senha').value;
  const btnLogin = document.getElementById('btn-login');
  const erroEl = document.getElementById('login-erro');

  if (!usuario || !senha) {
    erroEl.textContent = 'Preencha o usuário e a senha.';
    erroEl.classList.remove('hidden');
    return;
  }

  // Animação de carregamento
  btnLogin.disabled = true;
  btnLogin.innerHTML = `
    <svg class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
    Entrando...`;

  setTimeout(() => {
    const resultado = fazerLogin(usuario, senha);

    if (resultado.sucesso) {
      erroEl.classList.add('hidden');
      mostrarTelaApp();
      carregarMedicamentos();
      renderizarLista();
      mostrarToast(`Bem-vindo(a), ${resultado.usuario.nome}! ✅`, 'success');
    } else {
      erroEl.textContent = resultado.erro;
      erroEl.classList.remove('hidden');
      document.getElementById('login-senha').value = '';
      document.getElementById('login-senha').focus();
    }

    btnLogin.disabled = false;
    btnLogin.innerHTML = `
      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1"/>
      </svg>
      Entrar`;
  }, 600);
}

// =====================================================
// MODAL DE GERENCIAMENTO DE USUÁRIOS (apenas admin)
// =====================================================

function abrirModalUsuarios() {
  if (!requerAdmin()) return;
  renderizarListaUsuarios();
  document.getElementById('modal-usuarios').classList.remove('hidden');
}

function fecharModalUsuarios() {
  document.getElementById('modal-usuarios').classList.add('hidden');
  document.getElementById('form-novo-usuario').reset();
  document.getElementById('usuarios-form-erro').classList.add('hidden');
}

function renderizarListaUsuarios() {
  const usuarios = carregarUsuarios();
  const container = document.getElementById('lista-usuarios');

  container.innerHTML = usuarios.map(u => `
    <div class="flex items-center justify-between p-3 rounded-xl border ${u.ativo ? 'border-[#2b395b] bg-[#17223b]' : 'border-slate-700/40 bg-slate-800/30 opacity-60'} gap-3">
      <div class="flex items-center gap-3 flex-1 min-w-0">
        <div class="w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0 ${u.perfil === 'admin' ? 'bg-sky-700 text-white' : 'bg-slate-700 text-slate-200'}">
          ${u.nome.charAt(0).toUpperCase()}
        </div>
        <div class="min-w-0">
          <div class="text-sm font-bold text-white truncate">${u.nome}</div>
          <div class="text-xs text-slate-400">@${u.usuario} · <span class="${u.perfil === 'admin' ? 'text-sky-400' : 'text-slate-400'}">${u.perfil === 'admin' ? '⭐ Admin' : '👁 Visualizador'}</span></div>
        </div>
      </div>
      <div class="flex items-center gap-1 flex-shrink-0">
        ${u.id !== 'admin-001' ? `
          <button onclick="alternarStatusUsuario('${u.id}')" title="${u.ativo ? 'Desativar usuário' : 'Ativar usuário'}"
            class="p-1.5 rounded-lg text-xs font-bold transition-smooth ${u.ativo ? 'text-amber-400 hover:bg-amber-900/30' : 'text-emerald-400 hover:bg-emerald-900/30'}">
            ${u.ativo
              ? `<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"/></svg>`
              : `<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`
            }
          </button>
          <button onclick="abrirModalResetarSenha('${u.id}')" title="Resetar senha deste usuário"
            class="p-1.5 rounded-lg text-sky-400 hover:bg-sky-900/30 transition-smooth">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"/></svg>
          </button>
          <button onclick="excluirUsuario('${u.id}')" title="Excluir usuário"
            class="p-1.5 rounded-lg text-red-400 hover:bg-red-900/30 transition-smooth">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
          </button>
        ` : `<span class="text-[10px] text-slate-500 px-2">Padrão</span>`}
      </div>
    </div>
  `).join('');
}

function salvarNovoUsuario(e) {
  if (e) e.preventDefault();
  if (!requerAdmin()) return;

  const nome = document.getElementById('novo-user-nome').value.trim();
  const usuario = document.getElementById('novo-user-usuario').value.trim().toLowerCase();
  const senha = document.getElementById('novo-user-senha').value;
  const perfil = document.getElementById('novo-user-perfil').value;
  const erroEl = document.getElementById('usuarios-form-erro');

  if (!nome || !usuario || !senha) {
    erroEl.textContent = 'Preencha todos os campos obrigatórios.';
    erroEl.classList.remove('hidden');
    return;
  }

  if (senha.length < 4) {
    erroEl.textContent = 'A senha deve ter pelo menos 4 caracteres.';
    erroEl.classList.remove('hidden');
    return;
  }

  const usuarios = carregarUsuarios();
  if (usuarios.find(u => u.usuario === usuario)) {
    erroEl.textContent = 'Já existe um usuário com esse nome de login.';
    erroEl.classList.remove('hidden');
    return;
  }

  const novoUser = {
    id: 'user-' + Date.now(),
    nome,
    usuario,
    senhaHash: hashSenha(senha),
    perfil,
    ativo: true,
    criadoEm: new Date().toISOString()
  };

  usuarios.push(novoUser);
  salvarUsuarios(usuarios);
  document.getElementById('form-novo-usuario').reset();
  erroEl.classList.add('hidden');
  renderizarListaUsuarios();
  mostrarToast(`Usuário "${nome}" criado com sucesso! ✅`, 'success');
}

function alternarStatusUsuario(id) {
  if (!requerAdmin()) return;
  const usuarios = carregarUsuarios();
  const user = usuarios.find(u => u.id === id);
  if (!user) return;

  // O usuário padrão (admin) não pode ser desativado
  if (user.id === 'admin-001') {
    mostrarToast('O usuário padrão (admin) não pode ser desativado.', 'error');
    return;
  }

  user.ativo = !user.ativo;
  salvarUsuarios(usuarios);
  renderizarListaUsuarios();
  mostrarToast(`Usuário "${user.nome}" ${user.ativo ? 'ativado' : 'desativado'}.`, 'success');
}

function excluirUsuario(id) {
  if (!requerAdmin()) return;
  if (id === 'admin-001') return;

  let usuarios = carregarUsuarios();
  const user = usuarios.find(u => u.id === id);
  if (!user) return;

  if (!confirm(`Deseja realmente excluir o usuário "${user.nome}"?`)) return;

  usuarios = usuarios.filter(u => u.id !== id);
  salvarUsuarios(usuarios);
  renderizarListaUsuarios();
  mostrarToast(`Usuário "${user.nome}" removido.`, 'success');
}

// =====================================================
// ALTERAÇÃO / RESET DE SENHA
// =====================================================

// Abrir modal para o usuário alterar a própria senha
function abrirModalAlterarSenha() {
  if (!isLogado()) return;
  document.getElementById('senha-modo').value = 'propria';
  document.getElementById('senha-alvo-id').value = '';
  document.getElementById('senha-titulo').textContent = 'Alterar minha senha';
  document.getElementById('campo-senha-atual').classList.remove('hidden');
  ['senha-atual', 'senha-nova', 'senha-confirmar'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  const erro = document.getElementById('senha-erro');
  if (erro) erro.classList.add('hidden');
  document.getElementById('modal-senha').classList.remove('hidden');
}

// Abrir modal para o admin resetar a senha de um usuário
function abrirModalResetarSenha(userId) {
  if (!requerAdmin()) return;
  const usuarios = carregarUsuarios();
  const u = usuarios.find(x => x.id === userId);
  if (!u) return;

  document.getElementById('senha-modo').value = 'reset';
  document.getElementById('senha-alvo-id').value = userId;
  document.getElementById('senha-titulo').textContent = 'Resetar senha de ' + u.nome;
  document.getElementById('campo-senha-atual').classList.add('hidden');
  ['senha-atual', 'senha-nova', 'senha-confirmar'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  const erro = document.getElementById('senha-erro');
  if (erro) erro.classList.add('hidden');
  document.getElementById('modal-senha').classList.remove('hidden');
}

function fecharModalSenha() {
  document.getElementById('modal-senha').classList.add('hidden');
  ['senha-atual', 'senha-nova', 'senha-confirmar'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  const erro = document.getElementById('senha-erro');
  if (erro) erro.classList.add('hidden');
}

function salvarNovaSenha(e) {
  if (e) e.preventDefault();
  if (!isLogado()) return;

  const modo = document.getElementById('senha-modo').value;
  const alvoId = document.getElementById('senha-alvo-id').value;
  const senhaAtual = document.getElementById('senha-atual').value;
  const nova = document.getElementById('senha-nova').value;
  const conf = document.getElementById('senha-confirmar').value;
  const erroEl = document.getElementById('senha-erro');

  const mostrarErro = (msg) => {
    if (erroEl) { erroEl.textContent = msg; erroEl.classList.remove('hidden'); }
    else mostrarToast(msg, 'error');
  };

  if (!nova || nova.length < 4) {
    mostrarErro('A nova senha deve ter pelo menos 4 caracteres.');
    return;
  }
  if (nova !== conf) {
    mostrarErro('A confirmação não confere com a nova senha.');
    return;
  }

  const usuarios = carregarUsuarios();

  if (modo === 'propria') {
    const u = usuarios.find(x => x.id === sessaoAtual.id);
    if (!u) { mostrarErro('Usuário não encontrado.'); return; }
    if (!verificarSenha(senhaAtual, u.senhaHash)) {
      mostrarErro('A senha atual está incorreta.');
      return;
    }
    u.senhaHash = hashSenha(nova);
    salvarUsuarios(usuarios);
    fecharModalSenha();
    mostrarToast('Senha alterada com sucesso! ✅', 'success');
    return;
  }

  // Modo reset (admin)
  if (!isAdmin()) {
    mostrarErro('Apenas administradores podem resetar senhas.');
    return;
  }
  const u = usuarios.find(x => x.id === alvoId);
  if (!u) { mostrarErro('Usuário não encontrado.'); return; }
  u.senhaHash = hashSenha(nova);
  salvarUsuarios(usuarios);
  fecharModalSenha();
  mostrarToast(`Senha de "${u.nome}" resetada com sucesso! ✅`, 'success');
}

// =====================================================
// INICIALIZAÇÃO
// =====================================================
document.addEventListener('DOMContentLoaded', () => {
  // Verifica se tem sessão ativa
  if (verificarSessao()) {
    mostrarTelaApp();
  } else {
    mostrarTelaLogin();
  }

  // Event listener do formulário de login
  const formLogin = document.getElementById('form-login');
  if (formLogin) {
    formLogin.addEventListener('submit', submitLogin);
  }

  // Enter no campo de senha também faz login
  const senhaInput = document.getElementById('login-senha');
  if (senhaInput) {
    senhaInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') submitLogin(e);
    });
  }

  // Form de novo usuário
  const formNovoUser = document.getElementById('form-novo-usuario');
  if (formNovoUser) {
    formNovoUser.addEventListener('submit', salvarNovoUsuario);
  }

  // Form de alteração/reset de senha
  const formSenha = document.getElementById('form-senha');
  if (formSenha) {
    formSenha.addEventListener('submit', salvarNovaSenha);
  }
});

