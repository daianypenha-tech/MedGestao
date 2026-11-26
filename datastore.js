/**
 * MedGestão - Camada de Acesso a Dados (Data Layer)
 *
 * Centraliza toda a persistência. Hoje usa localStorage (modo 'local').
 * Para migrar para o Supabase no futuro, basta:
 *   1. Preencher SUPABASE_CONFIG com url + anonKey
 *   2. Implementar os métodos marcados com TODO (supabase) em cada namespace
 *   3. Trocar DataStore.mode para 'supabase' (ou deixar a detecção automática)
 *
 * O restante do app (app.js, auth.js) NÃO acessa localStorage diretamente:
 * usa sempre DataStore.<namespace>.ler()/gravar(), o que torna a troca
 * de backend transparente.
 */

// Chaves usadas no modo 'local' (localStorage / sessionStorage)
const DATA_KEYS = {
  medicamentos: 'medgestao_medicamentos_v1',
  sugestoes: 'medgestao_sugestoes_v1',
  tomadas: 'medgestao_tomadas_v1',
  usuarios: 'medgestao_usuarios_v1',
  sessao: 'medgestao_sessao'
};

// Configuração do Supabase (deixe vazio para usar localStorage).
// NUNCA coloque a service_role key aqui — apenas a anon/public key.
const SUPABASE_CONFIG = {
  url: 'https://sffbppytcygqvgwovfvq.supabase.co',
  anonKey: 'sb_publishable_SwLawCFOyciVYAQGJ1l5uw_r32AAnP1'
};

const DataStore = {
  // Modo atual: 'local' (padrão) ou 'supabase' (quando configurado)
  mode: 'local', // TODO: ativar 'supabase' quando os métodos forem implementados

  medicamentos: {
    ler() {
      if (DataStore.mode === 'supabase') {
        // TODO(supabase): return await supabase.from('medicamentos').select('*')
        return null;
      }
      return localStorage.getItem(DATA_KEYS.medicamentos);
    },
    gravar(dados) {
      if (DataStore.mode === 'supabase') {
        // TODO(supabase): upsert em 'medicamentos'
        return;
      }
      localStorage.setItem(DATA_KEYS.medicamentos, JSON.stringify(dados));
    }
  },

  sugestoes: {
    ler() {
      if (DataStore.mode === 'supabase') {
        // TODO(supabase): return await supabase.from('sugestoes').select('*')
        return null;
      }
      return localStorage.getItem(DATA_KEYS.sugestoes);
    },
    gravar(dados) {
      if (DataStore.mode === 'supabase') {
        // TODO(supabase): upsert em 'sugestoes'
        return;
      }
      localStorage.setItem(DATA_KEYS.sugestoes, JSON.stringify(dados));
    }
  },

  tomadas: {
    ler() {
      if (DataStore.mode === 'supabase') {
        // TODO(supabase): return await supabase.from('tomadas').select('*')
        return null;
      }
      return localStorage.getItem(DATA_KEYS.tomadas);
    },
    gravar(dados) {
      if (DataStore.mode === 'supabase') {
        // TODO(supabase): upsert em 'tomadas'
        return;
      }
      localStorage.setItem(DATA_KEYS.tomadas, JSON.stringify(dados));
    }
  },

  usuarios: {
    ler() {
      if (DataStore.mode === 'supabase') {
        // TODO(supabase): return await supabase.from('usuarios').select('*')
        return null;
      }
      return localStorage.getItem(DATA_KEYS.usuarios);
    },
    gravar(dados) {
      if (DataStore.mode === 'supabase') {
        // TODO(supabase): upsert em 'usuarios'
        return;
      }
      localStorage.setItem(DATA_KEYS.usuarios, JSON.stringify(dados));
    }
  },

  sessao: {
    ler() {
      if (DataStore.mode === 'supabase') {
        // TODO(supabase): supabase.auth.getSession()
        return null;
      }
      return sessionStorage.getItem(DATA_KEYS.sessao);
    },
    gravar(dados) {
      if (DataStore.mode === 'supabase') {
        // TODO(supabase): handled by supabase.auth
        return;
      }
      sessionStorage.setItem(DATA_KEYS.sessao, JSON.stringify(dados));
    },
    remover() {
      if (DataStore.mode === 'supabase') {
        // TODO(supabase): supabase.auth.signOut()
        return;
      }
      sessionStorage.removeItem(DATA_KEYS.sessao);
    }
  }
};
