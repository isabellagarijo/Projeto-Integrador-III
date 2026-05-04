/**
 * Lógica da Aba de Busca Ativa e Inteligência de Dados
 * SISMULHER - Versão Final de Produção
 */

async function carregarBuscaAtiva() {
    try {
        // Busca os dados consolidados do backend
        const res = await fetch(`${API_URL}/api/busca-ativa`);
        const data = await res.json();

        let contadorCriticos = 0;
        // Variáveis para cálculo das médias de idade
        let contadorRealizados = 0;
        let somaIdadeCriticos = 0;
        let somaIdadeRealizados = 0;

        // 1. Atualização dos Indicadores (KPIs)
        if (document.getElementById('stat-total')) {
            document.getElementById('stat-total').innerText = data.stats.total;
        }
        
        if (document.getElementById('stat-realizados')) {
            document.getElementById('stat-realizados').innerText = data.stats.cobertura;
        }
        
        if (document.getElementById('stat-alertas')) {
            document.getElementById('stat-alertas').innerText = data.pacientes.length;
        }

        // 2. Preenchimento da Tabela de Prioridade de Contato
        const corpoTabela = document.getElementById('corpoBuscaAtiva');
        if (!corpoTabela) return;
        
        if (!data.pacientes || data.pacientes.length === 0) {
            corpoTabela.innerHTML = '<tr><td colspan="5" style="text-align:center; padding: 30px; color: #94a3b8; font-style: italic;">Nenhuma paciente em alerta no momento. 🟢</td></tr>';
            if (document.getElementById('stat-critico')) document.getElementById('stat-critico').innerText = "0";
            return;
        }

        corpoTabela.innerHTML = data.pacientes.map(p => {
            // IDs e Campos sincronizados com o Banco de Dados (DT_REALIZACAO)
            const id = p.ID_PACIENTE || p.id_paciente;
            const nome = p.DS_NOME || p.ds_nome;
            const telefone = p.DS_TELEFONE || p.ds_telefone || 'Sem fone';
            const bairro = p.DS_BAIRRO || p.ds_bairro || '---';
            
            // Atribuição da data para cálculo da métrica
            const dtUltimoExame = p.DT_REALIZACAO || p.dt_realizacao || p.dt_ultimo_exame;

            // Lógica para calcular a idade baseada na DT_NASCIMENTO enviada pelo banco
            const dtNascimento = p.DT_NASCIMENTO || p.dt_nascimento;
            let idade = 0;

            if (dtNascimento) {
                const birth = new Date(dtNascimento);
                const today = new Date();
                idade = today.getFullYear() - birth.getFullYear();
                const m = today.getMonth() - birth.getMonth();
                if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
                    idade--;
                }
            }

            let statusRiscoHtml = '';
            let ehCritico = false;

            if (!dtUltimoExame) {
                statusRiscoHtml = '<span class="status-badge critico">NUNCA REALIZOU</span>';
                ehCritico = true;
            } else {
                const dataExame = new Date(dtUltimoExame);
                const hoje = new Date();
                
                if (isNaN(dataExame.getTime())) {
                    statusRiscoHtml = '<span class="status-badge critico">NUNCA REALIZOU</span>';
                    ehCritico = true;
                } else {
                    const diffTempo = Math.abs(hoje - dataExame);
                    const diffDias = Math.ceil(diffTempo / (1000 * 60 * 60 * 24));

                    // Métrica PI III: Atraso maior que 3 anos (1095 dias)
                    if (diffDias > 1095) {
                        statusRiscoHtml = '<span class="status-badge critico">Atraso 3 Anos+</span>';
                        ehCritico = true;
                    } else {
                        statusRiscoHtml = '<span class="status-badge pendente">PENDENTE</span>';
                    }
                }
            }

            // Acúmulo de dados para as estatísticas
            if (ehCritico) {
                contadorCriticos++;
                somaIdadeCriticos += idade;
            } else {
                contadorRealizados++;
                somaIdadeRealizados += idade;
            }

            return `
                <tr>
                    <td style="padding: 16px;"><b>${nome}</b></td>
                    <td>${telefone}</td>
                    <td>${bairro}</td>
                    <td style="text-align:center;">${statusRiscoHtml}</td>
                    <td style="text-align:right;">
                        <button class="btn-lupa-mini" onclick="abrirProntuario(${id})"
                                style="background:#f1f5f9; color:#475569; border: 1px solid #e2e8f0; padding:8px 14px; border-radius:10px; cursor:pointer; font-weight:600; font-size:0.8rem; display:inline-flex; align-items:center; gap:8px; transition: 0.2s;">
                            📁 Ver Histórico
                        </button>
                    </td>
                </tr>
            `;
        }).join('');

        // 3. Atualização do Indicador de Casos Críticos
        if (document.getElementById('stat-critico')) {
            document.getElementById('stat-critico').innerText = contadorCriticos;
        }

        // 4. Cálculo das Médias (Arredondado para número inteiro)
        // Mantemos suas linhas originais conforme pedido:
        let mediaRealizados = contadorRealizados > 0 ? Math.round(somaIdadeRealizados / contadorRealizados) : 0;
        const mediaCriticos = contadorCriticos > 0 ? Math.round(somaIdadeCriticos / contadorCriticos) : 0;

        // 🚀 ACRÉSCIMO: Se o backend enviou a média global, nós a usamos aqui
        if (data.stats.media_idade_em_dia !== undefined) {
            mediaRealizados = data.stats.media_idade_em_dia;
        }

        if (document.getElementById('stat-media-realizados')) {
            document.getElementById('stat-media-realizados').innerText = mediaRealizados;
        }
        if (document.getElementById('stat-media-criticos')) {
            document.getElementById('stat-media-criticos').innerText = mediaCriticos;
        }

    } catch (err) {
        console.error("Erro na busca ativa:", err);
    }
}