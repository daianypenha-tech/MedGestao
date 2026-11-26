# 💊 MedGestão - Sistema de Controle e Reposição de Remédios

Um sistema moderno, intuitivo e completo para organizar seus medicamentos em casa, saber com clareza **para que serve cada remédio**, controlar o **estoque disponível** e ser alertado automaticamente de **quando precisa repor cada um deles**.

---

## 🚀 Como Abrir e Usar

1. Dê um duplo clique no arquivo **`iniciar.bat`** ou abra diretamente o arquivo **`index.html`** em qualquer navegador de internet (Google Chrome, Microsoft Edge, Firefox, etc.).
2. O sistema funciona 100% offline e salva seus dados automaticamente no próprio computador/navegador (`localStorage`).

---

## ✨ Principais Funcionalidades

### 1. 📋 Lista Simplificada vs. Modo Cartões
Você pode alternar entre duas telas a qualquer momento pelo botão no topo:
- **🎴 Modo Cartões:** Visual moderno em blocos com cartões individuais.
- **📋 Lista Simplificada:** Uma lista direta, limpa e corrida (sem tabelas pesadas ou barras de rolagem infinitas), onde cada remédio ocupa uma linha organizada com:
  - Nome, dosagem e categoria;
  - **Para que serve** (indicação em destaque);
  - **Estoque atual** e quando precisa repor;
  - **Como tomar** (frequência e horários);
  - Botões rápidos (**Tomei**, **+ Repor**, Editar e Excluir);
  - **Botão "Imprimir Relatório":** Gera uma folha impressa limpa e direta para consultas ou geladeira.
- Cada cartão de medicamento possui uma seção visual azul destacada informando claramente a sua finalidade (ex: *"Alívio de dores de cabeça e febre"*, *"Controle da pressão arterial"*).
- **Busca inteligente:** Você pode pesquisar tanto pelo nome do remédio quanto pelo sintoma (ex: digite "febre", "dor" ou "pressão" na barra de busca e o sistema encontrará os remédios certos).

### 2. 📦 Controle de Quantidade e Estoque
- Registro da quantidade exata atual (comprimidos, cápsulas, gotas, ml, sachês, etc.).
- Barra de progresso visual do estoque em tempo real.
- Suporta dois modos de medicação:
  - **Uso Contínuo (diário):** Você define quantos toma por dia (ex: 2 ao dia).
  - **Sob Demanda (ocasional):** Remédios tomados apenas em caso de crise, dor ou febre.

### 3. 🚨 Alerta Inteligente de Reposição (Quando precisa repor)
O sistema calcula automaticamente quantos dias de tratamento você ainda tem e quando precisará comprar novamente:
- 🔴 **Repor Urgente:** Quando o estoque estiver zerado ou durar **3 dias ou menos** (com aviso pulsante na tela).
- 🟡 **Repor em Breve / Atenção:** Quando o estoque durar **entre 4 e 7 dias** ou atingir o limite mínimo estipulado.
- 🟢 **Estoque Seguro:** Quando houver mais de 7 dias de medicação disponível.
- **Data exata estimada:** Mostra a data do calendário em que o remédio vai acabar (ex: *"Acaba em 3 dias (13/11/2026)"*).

### 4. ⚡ Ações Rápidas do Dia a Dia
- **Botão "Tomei":** Dá baixa rápida de 1 dose do remédio com apenas 1 clique, sem precisar abrir formulários.
- **Botão "Repor":** Abre uma janela rápida para adicionar as unidades que você comprou (com atalhos rápidos de +10, +20, +30 ou +60 unidades).

### 5. 🛒 Lista de Compras para a Farmácia
- Um botão na barra superior que lista todos os medicamentos que estão em alerta ou acabando.
- Mostra a **sugestão de quantidade para comprar** para suprir os próximos 30 dias de uso.
- **Botão "Copiar p/ WhatsApp":** Gera um texto organizado com emojis pronto para colar no WhatsApp da farmácia ou levar no celular.
- **Botão "Imprimir":** Imprime a lista em folha A4 limpa e organizada.

### 6. 📅 Controle de Validade
- Cadastro opcional da data de validade de cada caixa.
- Alerta visual específico caso algum remédio esteja vencido ou a menos de 30 dias de vencer.

### 7. 💾 Backup e Segurança
- Seus dados ficam salvos de forma segura no seu navegador.
- Menu **Backup** permite:
  - **Exportar Arquivo (.json):** Baixar uma cópia de segurança de todos os remédios.
  - **Importar Backup:** Restaurar ou transferir seus remédios para outro computador ou celular.

### 8. 🔐 Login e Controle de Usuários
- **Tela de login obrigatória** antes de acessar o sistema.
- Dois perfis de acesso:
  - **Administrador:** acesso total (cadastrar/editar/excluir remédios, backup e usuários).
  - **Visualizador:** apenas consulta, sem os botões de edição.
- **Gerenciamento de usuários** (menu **Usuários**, apenas para administradores):
  - Criar usuários com nome, login, senha e perfil;
  - Ativar/desativar ou excluir usuários;
  - O administrador padrão (`admin`) não pode ser removido.
- A sessão é mantida enquanto a aba do navegador estiver aberta (`sessionStorage`).
- **Acesso inicial:** usuário `admin` · senha `admin123` (recomenda-se criar um usuário próprio).
- Dados de usuários salvos em `medgestao_usuarios_v1`; sessão em `medgestao_sessao`.

---

## 🛠️ Tecnologias Utilizadas
- **HTML5 & CSS3 Moderno** com design responsivo (computador, tablet e celular).
- **Tailwind CSS & Google Fonts (Plus Jakarta Sans)** para tipografia e interface elegante.
- **JavaScript (ES6+)** para cálculos de dias restantes, filtros em tempo real e persistência local.
