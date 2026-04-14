/**
 * Lógica da Aba de Busca Ativa e Inteligência de Dados
 * Responsável por carregar KPIs e lista de pacientes em alerta.
 */

async function carregarBuscaAtiva() {
    try {
        // Busca os dados consolidados do backend usando a URL centralizada
        const res = await fetch(`${API_URL}/api/busca-ativa`);
        const data = await res.json();

        // 1. Atualização dos Indicadores (KPIs) superiores
        // 'stat-total' exibe o total de mulheres ativas no sistema
        document.getElementById('stat-total').innerText = data.stats.total;
        
        // 'stat-realizados' mostra a cobertura atual de exames
        document.getElementById('stat-realizados').innerText = data.stats.cobertura;
        
        // 'stat-alertas' indica o total de pacientes que precisam de contato urgente
        document.getElementById('stat-alertas').innerText = data.pacientes.length;

        // 2. Preenchimento da Tabela de Prioridade de Contato
        const corpoTabela = document.getElementById('corpoBuscaAtiva');
        
        // Validação caso a busca ativa tenha sido 100% concluída
        if (data.pacientes.length === 0) {
            corpoTabela.innerHTML = '<tr><td colspan="4" style="text-align:center;">Nenhuma paciente em alerta no momento. 🟢</td></tr>';
            return;
        }

        // Mapeia os dados das pacientes em situação de alerta (faltosas ou sem agendamento)
        corpoTabela.innerHTML = data.pacientes.map(p => {
            const id = p.id_paciente || p.ID_PACIENTE;
            const nome = p.ds_nome || p.DS_NOME;
            const telefone = p.ds_telefone || 'Sem fone';
            const bairro = p.ds_bairro || p.DS_BAIRRO || '---';

            return `
                <tr>
                    <td>${nome}</td>
                    <td>${telefone}</td>
                    <td>${bairro}</td>
                    <td>
                        <button class="btn-lupa-mini" onclick="verHistorico(${id})">
                            🔍 Ver Prontuário
                        </button>
                    </td>
                </tr>
            `;
        }).join('');

    } catch (err) {
        console.error("Erro crítico ao carregar dados da Busca Ativa:", err);
    }
}