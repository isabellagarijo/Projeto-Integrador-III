/**
 * Core.js - Orquestração e Navegação Global
 * UBS Agudos - PI III
 */

// Verifica acesso imediatamente ao carregar o script
(function verificarAcesso() {
    const id = localStorage.getItem('id_profissional');
    if (!id) {
        window.location.href = 'login.html';
    }
})();

// 1. Navegação entre Abas (Single Page Application Logic)
function mudarAba(idAba) {
    // Esconde todas as seções e limpa botões
    document.querySelectorAll('.view-section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));

    // Ativa a seção e o botão da sidebar
    const secaoDestino = document.getElementById(idAba);
    const btnAtivo = document.getElementById(`btn-${idAba}`);
    
    if (secaoDestino) secaoDestino.classList.add('active');
    if (btnAtivo) btnAtivo.classList.add('active');

    // GATILHOS DE CARREGAMENTO AUTOMÁTICO
    switch (idAba) {
        case 'gestao':
            if (typeof carregarDashboard === 'function') carregarDashboard();
            break;

        case 'agendamentos':
            // Sincronizado com a nova lógica de filtro por data de hoje
            if (typeof carregarAgendamentos === 'function') {
                const filtroData = document.getElementById('filtroDataAgendamento');
                if (filtroData) {
                    // Garante que ao clicar na aba, o filtro volte para "Hoje"
                    filtroData.value = new Date().toISOString().split('T')[0];
                }
                carregarAgendamentos();
            }
            break;

        case 'busca-ativa':
            if (typeof carregarBuscaAtiva === 'function') carregarBuscaAtiva();
            break;

        case 'agendar-novo':
            if (typeof carregarPacientesSelect === 'function') carregarPacientesSelect();
            if (typeof carregarUBSSelect === 'function') carregarUBSSelect();
            if (typeof carregarExamesSelect === 'function') carregarExamesSelect();
            break;

        case 'exames-feitos':
            if (typeof carregarAgendamentosParaResultado === 'function') carregarAgendamentosParaResultado();
            break;
    }
}

// 2. Utilitários de Dados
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

// 3. Gestão de Interface (Modais)
function fecharModal() {
    const modal = document.getElementById('modalCadastro');
    if (modal) modal.style.display = "none";
}

function fecharHistorico() {
    const modal = document.getElementById('modalHistorico');
    if (modal) modal.style.display = "none";
}

// 4. Inicialização do Sistema
document.addEventListener('DOMContentLoaded', () => {
    console.log("🚀 Sistema UBS Agudos - Dashboard de Saúde da Mulher Inicializado");

    // Exibe o nome do profissional logado no header
    const nome = localStorage.getItem('nome_usuario');
    const labelNome = document.getElementById('nomeProfissional');
    if (nome && labelNome) {
        labelNome.textContent = nome;
    }

    // Define a aba inicial padrão
    mudarAba('gestao');

    // Configuração inicial de estados
    const selectHorario = document.getElementById('selectHorario');
    if (selectHorario) selectHorario.disabled = true;
});

// Listener Global para fechar modais ao clicar fora
window.onclick = function(event) {
    const modalCad = document.getElementById('modalCadastro');
    const modalHist = document.getElementById('modalHistorico');
    if (event.target === modalCad) fecharModal();
    if (event.target === modalHist) fecharHistorico();
};

// 5. Autenticação
function realizarLogout() {
    if (confirm("Deseja realmente encerrar sua sessão?")) {
        localStorage.clear(); // Limpa tudo de uma vez por segurança
        window.location.href = 'login.html';
    }
}