/**
 * Agendamentos.js - UBS Agudos
 * CORREÇÃO: Fuso Horário (UTC-3) e Renderização Local
 */

// 1. Inicialização: Define a data de HOJE considerando o fuso local
document.addEventListener('DOMContentLoaded', () => {
    const hojeLocal = new Date().toLocaleDateString('en-CA'); 
    
    const filtroAgend = document.getElementById('filtroDataAgendamento');
    const filtroRet = document.getElementById('filtroDataRetorno');

    if (filtroAgend) {
        filtroAgend.value = hojeLocal;
        carregarAgendamentos(); 
    }
    if (filtroRet) {
        filtroRet.value = hojeLocal;
        carregarRetornos();
    }
});

// 2. Carrega a Lista de Chamada (EXAMES)
async function carregarAgendamentos() {
    try {
        const inputData = document.getElementById('filtroDataAgendamento');
        if (!inputData) return;
        
        const dataSelecionada = inputData.value;
        const res = await fetch(`${API_URL}/lista-agendamentos`);
        const todosAgendamentos = await res.json();

        const agendamentosFiltrados = todosAgendamentos.filter(a => {
            const dataOriginal = a.dt_agendamento || a.DT_AGENDAMENTO;
            const dataLocal = new Date(dataOriginal).toLocaleDateString('en-CA');
            const status = (a.ds_status || a.DS_STATUS || '').toLowerCase();
            const desc = (a.tipo_exame || a.DS_OBSERVACAO || "").toLowerCase();
            
            return dataLocal === dataSelecionada && 
                   status !== 'concluído' && 
                   !desc.includes('retorno');
        });

        renderizarTabela(agendamentosFiltrados, 'corpoTabelaAgendamentos', false);
    } catch (err) { console.error("Erro exames:", err); }
}

// 3. Carrega a Lista de Retornos (Médico/Resultados)
async function carregarRetornos() {
    try {
        const inputData = document.getElementById('filtroDataRetorno');
        if (!inputData) return;
        
        const dataSelecionada = inputData.value;
        const res = await fetch(`${API_URL}/lista-agendamentos`);
        const todos = await res.json();

        const retornosFiltrados = todos.filter(a => {
            const dataOriginal = a.dt_agendamento || a.DT_AGENDAMENTO;
            const dataLocal = new Date(dataOriginal).toLocaleDateString('en-CA');
            const desc = (a.tipo_exame || a.DS_OBSERVACAO || "").toLowerCase();
            const status = (a.ds_status || a.DS_STATUS || '').toLowerCase();
            
            return dataLocal === dataSelecionada && 
                   (desc.includes('retorno') || status.includes('retorno')) && 
                   status !== 'concluído';
        });

        renderizarTabela(retornosFiltrados, 'corpoTabelaRetornos', true);
    } catch (err) { console.error("Erro ao carregar retornos:", err); }
}

// 4. Renderizador Unificado (Status simplificado e Identificação de Tipo)
function renderizarTabela(dados, idCorpo, ehAbaRetorno) {
    const corpo = document.getElementById(idCorpo);
    if (!corpo) return;

    if (dados.length === 0) {
        corpo.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:20px; color:#64748b;">Nenhum registro encontrado.</td></tr>`;
        return;
    }

    corpo.innerHTML = dados.map(a => {
        const idA = a.id_agendamentos || a.ID_AGENDAMENTOS;
        const idP = a.id_paciente || a.ID_PACIENTE; 
        const nomePac = a.ds_nome || a.DS_NOME || 'Paciente';
        
        // 1. Pegamos o status original do banco
        let stRaw = (a.ds_status || a.DS_STATUS || 'Pendente').toUpperCase();
        
        // 2. Lógica de Identificação de Tipo (para o Badge)
        const obs = (a.ds_observacao || a.DS_OBSERVACAO || "").toUpperCase();
        const tipoEx = (a.tipo_exame || "").toUpperCase();
        const ehRetornoRegistro = stRaw.includes("RETORNO") || obs.includes("RETORNO") || tipoEx.includes("RETORNO");

        // 3. LIMPEZA DO STATUS: Se for "RETORNO PENDENTE", mostramos apenas "PENDENTE"
        // Isso evita redundância já que a coluna TIPO já avisa que é Retorno.
        const stExibicao = stRaw.replace("RETORNO ", "");

        // Correção de Fuso para hora local de Agudos
        const hora = new Date(a.dt_agendamento || a.DT_AGENDAMENTO).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

        // Lógica de LAUDO / HISTÓRICO
        const caminhoAnexo = a.ds_resultado || a.DS_RESULTADO || "";
        const temArquivo = caminhoAnexo.toLowerCase().includes('uploads');
        const linkLimpo = caminhoAnexo.replace(/\\/g, '/');

        let btnLaudo = "";
        if (temArquivo) {
            btnLaudo = `<button onclick="window.open('${API_URL}/${linkLimpo}', '_blank')" 
                               style="background:#6366f1; color:white; border:none; padding:5px 10px; border-radius:6px; cursor:pointer; font-weight:bold; font-size:0.7rem;">
                        📥 BAIXAR
                       </button>`;
        } else if (ehRetornoRegistro) {
            btnLaudo = `<button onclick="abrirProntuario(${idP})" 
                               style="background:#94a3b8; color:white; border:none; padding:5px 10px; border-radius:6px; cursor:pointer; font-weight:bold; font-size:0.7rem;">
                        📁 VER HISTÓRICO
                       </button>`;
        } else {
            btnLaudo = '<span style="color:#cbd5e1; font-size:0.8rem;">---</span>';
        }

        // Badge de TIPO (Badge Roxo para Retorno / Azul para Exame)
        const badgeTipo = ehRetornoRegistro
            ? `<span class="status-badge" style="background:#ede9fe; color:#6d28d9; border: 1px solid #d8b4fe;">RETORNO</span>`
            : `<span class="status-badge" style="background:#e0f2fe; color:#0369a1; border: 1px solid #bae6fd;">EXAME</span>`;

        // Lógica de botões de ação (Aceita tanto 'PENDENTE' quanto 'RETORNO PENDENTE')
        let acoes = stRaw.includes('PENDENTE')
            ? `<div style="display:flex; gap:8px; justify-content: flex-end;">
                <button class="btn-circle" style="background:#dcfce7; color:#166534" onclick="confirmarPresenca(${idA}, '${nomePac}', ${ehAbaRetorno})">✅</button>
                <button class="btn-circle" style="background:#fee2e2; color:#991b1b" onclick="marcarFalta(${idA}, ${ehAbaRetorno})">❌</button>
               </div>`
            : `<button class="btn-circle" style="background:#f1f5f9" onclick="reverterStatus(${idA}, ${ehAbaRetorno})">🔄</button>`;

        return `<tr>
                    <td><b>${nomePac}</b></td>
                    <td>${hora}h</td>
                    <td><span class="status-badge ${stExibicao.toLowerCase()}">${stExibicao}</span></td>
                    <td class="text-center">${badgeTipo}</td>
                    <td class="text-center">${btnLaudo}</td>
                    <td class="text-right">${acoes}</td>
                </tr>`;
    }).join('');
}

// 5. Filtros de Busca
function filtrarAgendamentosPorNome() {
    const filtro = document.getElementById("buscaAgendamentoNome").value.toLowerCase();
    const linhas = document.querySelectorAll("#corpoTabelaAgendamentos tr");
    linhas.forEach(l => l.style.display = l.cells[0]?.innerText.toLowerCase().includes(filtro) ? "" : "none");
}

function filtrarRetornos() {
    const filtro = document.getElementById("buscaRetornoNome").value.toLowerCase();
    const linhas = document.querySelectorAll("#corpoTabelaRetornos tr");
    linhas.forEach(l => l.style.display = l.cells[0]?.innerText.toLowerCase().includes(filtro) ? "" : "none");
}

// 6. Carregamento de Dropdowns (Agendar Novo)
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
        select.innerHTML = '<option value="">Selecione o Exame...</option>' +
            exames.map(e => `<option value="${e.id_tipo_exame}">${e.ds_observacao}</option>`).join('');
    }
}

// 7. Função de Horários
async function atualizarHorariosAgendamento() {
    const dataBR = document.getElementById('inputData').value;
    const idUBS = document.getElementById('localAgendamento').value;
    const idExame = document.getElementById('tipoExameAgendamento').value;
    const selectHr = document.getElementById('selectHorario');

    if (!dataBR || !idUBS || !idExame || !dataBR.includes('/')) return;
    const [dia, mes, ano] = dataBR.split('/');
    const dataISO = `${ano}-${mes}-${dia}`;

    try {
        if (selectHr) {
            selectHr.disabled = false;
            selectHr.innerHTML = '<option value="">Buscando vagas...</option>';
            const res = await fetch(`${API_URL}/api/vagas-ocupadas?data=${dataISO}&id_ubs=${idUBS}&id_tipo_exame=${idExame}`);
            const ocupacao = await res.json();
            
            selectHr.innerHTML = '<option value="">Escolha o horário...</option>';
            for (let h = 7; h <= 17; h++) {
                for (let m = 0; m < 60; m += 30) {
                    const hr = `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;
                    const qtd = ocupacao[hr] || 0;
                    const opt = document.createElement("option");
                    opt.value = hr;
                    opt.textContent = qtd >= 2 ? `${hr} - 🚫 LOTADO` : `${hr} - (${2-qtd} vagas)`;
                    opt.disabled = (qtd >= 2);
                    selectHr.appendChild(opt);
                }
            }
        }
    } catch (err) { console.error(err); }
}

// 8. Submit Agendamento (Com Lógica da Checkbox de Retorno)
document.getElementById('formAgendamento')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const dataBR = document.getElementById('inputData').value;
    const horario = document.getElementById('selectHorario').value;
    const checkRetorno = document.getElementById('checkRetorno').checked;

    if (!dataBR || !horario) return alert("Selecione data e horário.");

    const [dia, mes, ano] = dataBR.split('/');
    const selectExame = document.getElementById('tipoExameAgendamento');
    const nomeExame = selectExame.options[selectExame.selectedIndex].text;

    const dados = {
        id_paciente: document.getElementById('selectPaciente').value,
        id_ubs: document.getElementById('localAgendamento').value,
        id_tipo_exame: selectExame.value,
        id_profissional: localStorage.getItem('id_profissional') || 1,
        dt_agendamento: `${ano}-${mes}-${dia} ${horario}:00`,
        ds_status: checkRetorno ? 'Retorno Pendente' : 'Pendente',
        ds_observacao: checkRetorno ? `RETORNO: ${nomeExame}` : nomeExame 
    };

    const res = await fetch(`${API_URL}/agendar-exame`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dados)
    });

    if (res.ok) {
        alert(checkRetorno ? "✅ Retorno agendado!" : "✅ Agendamento realizado!");
        e.target.reset();
        mudarAba(checkRetorno ? 'retornos' : 'agendamentos');
    }
});

// 9. Ações de Status e Listeners
async function atualizarStatus(id, st, ehRet) {
    const res = await fetch(`${API_URL}/atualizar-status-agendamento/${id}`, { method: 'PATCH', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({ status: st }) });
    if (res.ok) ehRet ? carregarRetornos() : carregarAgendamentos();
}

async function confirmarPresenca(idA, nome, ehRet) { if(confirm(`Confirmar ${nome}?`)) await atualizarStatus(idA, 'Realizado', ehRet); }
async function marcarFalta(idA, ehRet) { if(confirm("Marcar falta?")) await atualizarStatus(idA, 'Faltoso', ehRet); }
async function reverterStatus(idA, ehRet) { await atualizarStatus(idA, 'Pendente', ehRet); }

document.getElementById('localAgendamento')?.addEventListener('change', atualizarHorariosAgendamento);
document.getElementById('tipoExameAgendamento')?.addEventListener('change', atualizarHorariosAgendamento);

setInterval(() => {
    const dataVal = document.getElementById('inputData')?.value;
    const selectHr = document.getElementById('selectHorario');
    if (dataVal && dataVal.length === 10 && selectHr?.disabled) {
        atualizarHorariosAgendamento();
    }
}, 1000);