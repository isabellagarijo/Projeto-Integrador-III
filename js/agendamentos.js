/**
 * Agendamentos.js - UBS Agudos
 * Gestão da Lista de Chamada: Exames Iniciais e Retornos Centralizados
 */

// 1. Inicialização: Define a data do filtro como "Hoje" e carrega os dados
document.addEventListener('DOMContentLoaded', () => {
    const inputFiltroData = document.getElementById('filtroDataAgendamento');
    if (inputFiltroData) {
        const hoje = new Date().toISOString().split('T')[0];
        inputFiltroData.value = hoje;
        carregarAgendamentos(); 
    }
});

// 2. Carrega a Lista de Chamada filtrada por Data
async function carregarAgendamentos() {
    try {
        const inputData = document.getElementById('filtroDataAgendamento');
        if (!inputData) return;
        
        const dataSelecionada = inputData.value;
        const res = await fetch(`${API_URL}/lista-agendamentos`);
        const todosAgendamentos = await res.json();

        // Filtra pela data e oculta os que já foram totalmente concluídos
        const agendamentosFiltrados = todosAgendamentos.filter(a => {
            const dataAgend = (a.dt_agendamento || a.DT_AGENDAMENTO).split('T')[0];
            const status = (a.ds_status || a.DS_STATUS || '').toLowerCase();
            return dataAgend === dataSelecionada && status !== 'concluído';
        });

        const corpo = document.getElementById('corpoTabelaAgendamentos');
        if (!corpo) return;

        if (agendamentosFiltrados.length === 0) {
            corpo.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:30px; color:#64748b;">
                                  Nenhum agendamento pendente para este dia.
                               </td></tr>`;
            return;
        }

        corpo.innerHTML = agendamentosFiltrados.map(a => {
            const statusRaw = a.ds_status || a.DS_STATUS || 'Pendente';
            const st = statusRaw.toLowerCase();
            const idA = a.id_agendamentos || a.ID_AGENDAMENTOS;
            const idP = a.id_paciente || a.ID_PACIENTE;
            const nomePac = a.ds_nome || a.DS_NOME || 'Não identificado';
            const hora = (a.dt_agendamento || a.DT_AGENDAMENTO).split('T')[1].substring(0, 5);

            // LOGICA DE TIPO (Exame vs Retorno)
            const descricaoExame = (a.tipo_exame || a.DS_OBSERVACAO || "").toLowerCase();
            const ehRetorno = descricaoExame.includes('retorno');

            // LOGICA DE LAUDO (Botão de PDF)
            const caminhoAnexo = a.ds_resultado || a.DS_RESULTADO || "";
            const temArquivo = caminhoAnexo.toLowerCase().includes('uploads');
            
            const btnLaudo = (ehRetorno && temArquivo) 
                ? `<button onclick="window.open('${API_URL}/${caminhoAnexo.replace(/\\/g, '/')}', '_blank')" 
                           class="btn-lupa-mini" style="background:#6366f1; color:white; padding:4px 8px; border-radius:6px; font-size:0.7rem; border:none; cursor:pointer;">
                      📄 Abrir PDF
                   </button>` 
                : '<span style="color:#cbd5e1; font-size:0.7rem;">---</span>';

            const badgeTipo = ehRetorno 
                ? `<span class="status-badge" style="background:#ede9fe; color:#6d28d9;">RETORNO</span>`
                : `<span class="status-badge" style="background:#e0f2fe; color:#0369a1;">EXAME</span>`;

            // Botões de Ação
            let acoes = st === 'pendente' 
                ? `<div style="display:flex; gap:8px; justify-content: flex-end;">
                    <button class="btn-circle" style="background:#dcfce7; color:#166534" onclick="confirmarPresenca(${idA}, ${idP}, '${nomePac}')">✅</button>
                    <button class="btn-circle" style="background:#fee2e2; color:#991b1b" onclick="marcarFalta(${idA})">❌</button>
                   </div>`
                : `<div style="display:flex; gap:8px; justify-content: flex-end;">
                    <button class="btn-circle" style="background:#f1f5f9" onclick="reverterStatus(${idA})">🔄</button>
                   </div>`;

            return `
                <tr>
                    <td><b>${nomePac}</b></td>
                    <td>${hora}h</td>
                    <td><span class="status-badge ${st}">${statusRaw}</span></td>
                    <td class="text-center">${badgeTipo}</td>
                    <td class="text-center">${btnLaudo}</td>
                    <td class="text-right">${acoes}</td>
                </tr>`;
        }).join('');

    } catch (err) {
        console.error("Erro ao carregar lista de agendamentos:", err);
    }
}

// 3. Filtro de busca por nome
function filtrarAgendamentosPorNome() {
    const filtro = document.getElementById("buscaAgendamentoNome").value.toLowerCase();
    const linhas = document.querySelectorAll("#corpoTabelaAgendamentos tr");
    
    linhas.forEach(linha => {
        const colunaNome = linha.cells[0];
        if (colunaNome) {
            const nomeTexto = colunaNome.textContent.toLowerCase();
            linha.style.display = nomeTexto.includes(filtro) ? "" : "none";
        }
    });
}

// 4. Ações de Status
async function confirmarPresenca(idA, idP, nome) {
    if (!confirm(`Confirmar que ${nome} compareceu?`)) return;
    await atualizarStatus(idA, 'Realizado');
}

async function marcarFalta(idA) {
    if (confirm("Marcar falta para este agendamento?")) {
        await atualizarStatus(idA, 'Faltoso');
    }
}

async function reverterStatus(idA) {
    if (confirm("Deseja voltar para 'Pendente'?")) {
        await atualizarStatus(idA, 'Pendente');
    }
}

async function atualizarStatus(id, st) {
    try {
        const res = await fetch(`${API_URL}/atualizar-status-agendamento/${id}`, { 
            method: 'PATCH', 
            headers: {'Content-Type': 'application/json'}, 
            body: JSON.stringify({ status: st }) 
        });
        if (res.ok) carregarAgendamentos();
    } catch (err) {
        console.error("Erro ao atualizar status:", err);
    }
}

// 5. Carregamento de Dropdowns (Agendar Novo)
async function carregarPacientesSelect() {
    const res = await fetch(`${API_URL}/lista-nomes-pacientes`);
    const dados = await res.json();
    const select = document.getElementById('selectPaciente');
    if (select) {
        select.innerHTML = '<option value="">Selecione a Paciente...</option>' + 
            dados.map(p => `<option value="${p.id_paciente || p.ID_PACIENTE}">${p.ds_nome || p.DS_NOME}</option>`).join('');
    }
}

async function carregarUBSSelect() {
    const res = await fetch(`${API_URL}/lista-ubs`);
    const unidades = await res.json();
    const select = document.getElementById('localAgendamento');
    if (select) {
        select.innerHTML = '<option value="">Selecione a Unidade...</option>' +
            unidades.map(u => `<option value="${u.id_ubs}">${u.nome_ubs} (${u.ds_bairro})</option>`).join('');
    }
}

async function carregarExamesSelect() {
    const res = await fetch(`${API_URL}/lista-exames-disponiveis`);
    const exames = await res.json();
    const select = document.getElementById('tipoExameAgendamento');
    if (select) {
        select.innerHTML = '<option value="">Selecione o Tipo de Exame...</option>' +
            exames.map(e => `<option value="${e.id_tipo_exame}">${e.ds_observacao}</option>`).join('');
    }
}

// 6. Inteligência de Vagas e Horários
function atualizarHorariosAgendamento() {
    const dataBR = document.getElementById('inputData').value;
    const idUBS = document.getElementById('localAgendamento').value;
    const idExame = document.getElementById('tipoExameAgendamento').value;
    const selectHr = document.getElementById('selectHorario');

    if (!dataBR || !idUBS || !idExame) {
        selectHr.innerHTML = '<option value="">Aguardando Data, Local e Exame...</option>';
        selectHr.disabled = true;
        return;
    }

    const [dia, mes, ano] = dataBR.split('/');
    const dataISO = `${ano}-${mes}-${dia}`;
    gerarHorariosAgendamento(dataISO);
}

async function gerarHorariosAgendamento(dataFormatada) {
    const select = document.getElementById("selectHorario");
    const idUBS = document.getElementById('localAgendamento').value;
    const idExame = document.getElementById('tipoExameAgendamento').value;

    try {
        select.disabled = false;
        const res = await fetch(`${API_URL}/api/vagas-ocupadas?data=${dataFormatada}&id_ubs=${idUBS}&id_tipo_exame=${idExame}`);
        const ocupacao = await res.json();
        select.innerHTML = '<option value="">Escolha o horário...</option>';
        
        for (let h = 7; h <= 18; h++) {
            for (let m = 0; m < 60; m += 30) {
                if (h === 18 && m > 0) break;
                const hr = `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;
                const qtd = ocupacao[hr] || 0;
                const option = document.createElement("option");
                option.value = hr;
                
                if (qtd >= 2) {
                    option.textContent = `${hr} - 🚫 LOTADO`;
                    option.disabled = true;
                } else {
                    option.textContent = `${hr} - (${2 - qtd} vagas)`;
                }
                select.appendChild(option);
            }
        }
    } catch (err) { console.error(err); }
}

// 7. Submit Agendamento
document.getElementById('formAgendamento')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const dataBR = document.getElementById('inputData').value;
    const horario = document.getElementById('selectHorario').value;

    if (!dataBR || !horario) return alert("Selecione data e horário.");

    const [dia, mes, ano] = dataBR.split('/');
    const dados = {
        id_paciente: document.getElementById('selectPaciente').value,
        id_ubs: document.getElementById('localAgendamento').value,
        id_tipo_exame: document.getElementById('tipoExameAgendamento').value,
        id_profissional: localStorage.getItem('id_profissional') || 1,
        dt_agendamento: `${ano}-${mes}-${dia} ${horario}:00`,
        ds_status: 'Pendente'
    };

    const res = await fetch(`${API_URL}/agendar-exame`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dados)
    });

    if (res.ok) {
        alert("✅ Sucesso!");
        e.target.reset();
        mudarAba('agendamentos');
    }
});

// 8. Event Listeners
document.getElementById('localAgendamento')?.addEventListener('change', atualizarHorariosAgendamento);
document.getElementById('tipoExameAgendamento')?.addEventListener('change', atualizarHorariosAgendamento);
document.getElementById('inputData')?.addEventListener('change', atualizarHorariosAgendamento);