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
    // Esconde todas as seções e limpa estados dos botões
    document.querySelectorAll('.view-section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));

    // Ativa a seção e o botão da sidebar correspondente
    const secaoDestino = document.getElementById(idAba);
    const btnAtivo = document.getElementById(`btn-${idAba}`);
    
    if (secaoDestino) secaoDestino.classList.add('active');
    if (btnAtivo) btnAtivo.classList.add('active');

    // GATILHOS DE CARREGAMENTO AUTOMÁTICO (Orquestração de Dados)
    switch (idAba) {
        case 'gestao':
            if (typeof carregarDashboard === 'function') carregarDashboard();
            break;

        case 'agendamentos':
            if (typeof carregarAgendamentos === 'function') {
                const filtroData = document.getElementById('filtroDataAgendamento');
                if (filtroData) {
                    // Sincronização: Sempre que entrar, foca no dia de hoje
                    // No core.js, dentro de mudarAba
                const hojeLocal = new Date().toLocaleDateString('en-CA');
                if (filtroData) filtroData.value = hojeLocal;
                }
                carregarAgendamentos();
            }
            break;

        // CASO AJUSTADO: Lista de Retorno com Filtro de Data Automático
        case 'retornos':
            if (typeof carregarRetornos === 'function') {
                const filtroDataRetorno = document.getElementById('filtroDataRetorno');
                if (filtroDataRetorno) {
                    // Sincronização: Define a data de hoje ao entrar na aba
                    filtroDataRetorno.value = new Date().toISOString().split('T')[0];
                }
                carregarRetornos();
            }
            break;

        case 'busca-ativa':
            if (typeof carregarBuscaAtiva === 'function') carregarBuscaAtiva();
            break;

        case 'agendar-novo':
            // Carrega todos os dropdowns necessários para um novo agendamento
            if (typeof carregarPacientesSelect === 'function') carregarPacientesSelect();
            if (typeof carregarUBSSelect === 'function') carregarUBSSelect();
            if (typeof carregarExamesSelect === 'function') carregarExamesSelect();
            break;

        case 'exames-feitos':
            // Carrega a lista de quem já colheu para poder lançar o resultado
            if (typeof carregarAgendamentosParaResultado === 'function') carregarAgendamentosParaResultado();
            break;
    }
}

// 2. Utilitários de Dados (Data Science Helpers)
function calcularIdade(data) {
    if (!data) return "--";
    const nasc = new Date(data);
    const hoje = new Date();
    let idade = hoje.getFullYear() - nasc.getFullYear();
    const m = hoje.getMonth() - nasc.getMonth();
    if (m < 0 || (m === 0 && hoje.getDate() < nasc.getDate())) {
        idade--;
    }
    return isNaN(idade) ? "--" : idade + " anos";
}

// 3. Gestão de Interface (Modais)
function fecharModal() {
    const modal = document.getElementById('modalCadastro');
    if (modal) modal.style.display = "none";
    // Limpa o estado global de edição ao fechar para evitar bugs
    if (typeof pacienteEmEdicao !== 'undefined') pacienteEmEdicao = null;
}

function fecharHistorico() {
    const modal = document.getElementById('modalHistorico');
    if (modal) modal.style.display = "none";
}

// 4. Inicialização do Sistema
document.addEventListener('DOMContentLoaded', () => {
    console.log("🚀 Hub de Saúde UBS Agudos - Inicializado");

    // Exibe o nome do profissional logado no header
    const nome = localStorage.getItem('nome_usuario');
    const labelNome = document.getElementById('nomeProfissional');
    if (nome && labelNome) {
        labelNome.textContent = nome;
    }

    // Define a aba inicial padrão
    mudarAba('gestao');

    // Desabilita o select de horário até que uma data seja escolhida
    const selectHorario = document.getElementById('selectHorario');
    if (selectHorario) selectHorario.disabled = true;
});

// Listener Global para fechar modais ao clicar no "vazio"
window.onclick = function(event) {
    const modalCad = document.getElementById('modalCadastro');
    const modalHist = document.getElementById('modalHistorico');
    if (event.target === modalCad) fecharModal();
    if (event.target === modalHist) fecharHistorico();
};

// 5. Autenticação e Sessão
function realizarLogout() {
    if (confirm("Deseja realmente encerrar sua sessão no sistema?")) {
        localStorage.clear(); 
        window.location.href = 'login.html';
    }
}