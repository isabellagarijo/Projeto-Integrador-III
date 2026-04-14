/**
 * Core.js - Orquestração e Navegação Global
 * Este arquivo gerencia o estado da interface e inicialização.
 */
// Verifica se o usuário está logado logo que a página abre
(function verificarAcesso() {
    const id = localStorage.getItem('id_profissional');
    if (!id) {
        // Se não tiver ID salvo, manda de volta para a tela de login
        window.location.href = 'login.html';
    }
})();

// 1. Navegação entre Abas (Views)
function mudarAba(idAba) {
    // Esconde todas as seções e remove o estado ativo dos botões
    document.querySelectorAll('.view-section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));

    // Ativa a seção solicitada
    const secaoDestino = document.getElementById(idAba);
    if (secaoDestino) secaoDestino.classList.add('active');

    // Destaca o botão correspondente na sidebar
    const btnAtivo = document.getElementById(`btn-${idAba}`);
    if (btnAtivo) btnAtivo.classList.add('active');

    // Gatilhos de carregamento de dados (Invocam funções de outros arquivos .js)
    switch (idAba) {
        case 'gestao':
            if (typeof carregarDashboard === 'function') carregarDashboard();
            break;
        case 'agendamentos':
            if (typeof carregarLista === 'function') carregarLista();
            break;
        case 'busca-ativa':
            if (typeof carregarBuscaAtiva === 'function') carregarBuscaAtiva();
            break;
        case 'agendar-novo':
            // Carrega os dados necessários para o formulário de agendamento
            if (typeof carregarPacientesSelect === 'function') carregarPacientesSelect();
            if (typeof carregarUBSSelect === 'function') carregarUBSSelect();
            if (typeof carregarExamesSelect === 'function') carregarExamesSelect();
            break;
        case 'exames-feitos':
            // Prepara a aba de resultados e retornos
            if (typeof carregarAgendamentosParaResultado === 'function') carregarAgendamentosParaResultado();
            break;
    }
}

// 2. Utilitários Globais
function calcularIdade(data) {
    if (!data) return "--";
    const nasc = new Date(data);
    const hoje = new Date();
    let idade = hoje.getFullYear() - nasc.getFullYear();
    if (hoje.getMonth() < nasc.getMonth() || (hoje.getMonth() === nasc.getMonth() && hoje.getDate() < nasc.getDate())) {
        idade--;
    }
    return isNaN(idade) ? "--" : idade + " anos";
}

// 3. Gestão de Modais
function fecharModal() {
    const modal = document.getElementById('modalCadastro');
    if (modal) modal.style.display = "none";
}

function fecharHistorico() {
    const modal = document.getElementById('modalHistorico');
    if (modal) modal.style.display = "none";
}

// 4. Inicialização do Sistema
window.addEventListener('DOMContentLoaded', () => {
    console.log("🚀 Sistema UBS Agudos Inicializado");
    
    // Define a aba inicial padrão
    mudarAba('gestao');

    // Bloqueia o select de horário até que uma data seja escolhida no agendamento
    const selectHorario = document.getElementById('selectHorario');
    if (selectHorario) selectHorario.disabled = true;
});

// Fecha modais ao clicar fora da área de conteúdo
window.onclick = function(event) {
    const modalCad = document.getElementById('modalCadastro');
    const modalHist = document.getElementById('modalHistorico');
    if (event.target === modalCad) fecharModal();
    if (event.target === modalHist) fecharHistorico();

};

function realizarLogout() {
    // Um aviso simples antes de fechar tudo
    const confirmar = confirm("Encerrar sessão na UBS Agudos?");
    
    if (confirmar) {
        // Limpa as credenciais do navegador
        localStorage.removeItem('id_profissional');
        localStorage.removeItem('id_login');
        localStorage.removeItem('nome_usuario');

        // Redireciona para o login
        window.location.href = 'login.html';
    }
}

// Aproveite para garantir que o nome apareça ao carregar a página
document.addEventListener('DOMContentLoaded', () => {
    const nome = localStorage.getItem('nome_usuario');
    if (nome && document.getElementById('nomeProfissional')) {
        document.getElementById('nomeProfissional').textContent = nome;
    }
});