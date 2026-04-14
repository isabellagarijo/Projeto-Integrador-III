/**
 * Agendamentos.js - Gestão da Lista de Chamada e Marcação de Consultas
 * Este arquivo controla a Fato de Agendamentos da UBS Agudos.
 */

// 1. Carrega a Lista de Chamada (Tabela Principal)
async function carregarLista() {
    try {
        const res = await fetch(`${API_URL}/lista-agendamentos`);
        const dados = await res.json();
        
        const corpoTabela = document.getElementById('corpoTabelaAgendamentos');
        if (!corpoTabela) return;

        corpoTabela.innerHTML = dados.map(a => {
            const statusRaw = a.ds_status || a.DS_STATUS || 'Pendente';
            const st = statusRaw.toLowerCase();
            const idA = a.id_agendamentos || a.ID_AGENDAMENTOS;
            const idP = a.id_paciente || a.ID_PACIENTE;
            const nomePac = a.ds_nome || a.DS_NOME || 'Paciente não identificado';
            
            // Lógica de botões dinâmicos baseada no status
            let acoes = st === 'pendente' 
                ? `<div style="display:flex;gap:5px">
                    <button class="btn-circle" style="background:#e2e8f0" onclick="verHistorico(${idP})" title="Ver Prontuário">🔍</button>
                    <button class="btn-circle" style="background:#dcfce7;color:#166534" onclick="confirmar(${idA}, ${idP}, '${nomePac}')" title="Confirmar Presença">✅</button>
                    <button class="btn-circle" style="background:#fee2e2;color:#991b1b" onclick="marcarFalta(${idA})" title="Marcar Falta">❌</button>
                   </div>`
                : `<div style="display:flex;gap:5px">
                    <button class="btn-circle" style="background:#e2e8f0" onclick="verHistorico(${idP})" title="Ver Prontuário">🔍</button>
                    <button class="btn-circle" style="background:#f1f5f9" onclick="desfazer(${idA}, ${idP}, '${st}')" title="Restaurar para Pendente">🔄</button>
                   </div>`;

            return `<tr>
                <td>${nomePac}</td>
                <td>${new Date(a.dt_agendamento || a.DT_AGENDAMENTO).toLocaleDateString()}</td>
                <td><span class="status-badge ${st}">${statusRaw}</span></td>
                <td>${acoes}</td>
            </tr>`;
        }).join('');
    } catch (err) {
        console.error("Erro ao carregar lista de agendamentos:", err);
    }
}

// 2. Ações da Lista de Chamada
async function confirmar(idA, idP, nome) {
    if (!confirm(`Confirmar presença de ${nome}?`)) return;

    // Registra o fato do exame como realizado
    await fetch(`${API_URL}/registrar-exame`, { 
        method: 'POST', 
        headers: {'Content-Type': 'application/json'}, 
        body: JSON.stringify({ 
            id_paciente: idP, 
            dt_realizacao: new Date().toISOString().split('T')[0], 
            ds_resultado: "Aguardando Laudo" 
        }) 
    });
    
    await atualizarStatus(idA, 'Realizado');
}

async function marcarFalta(idA) {
    if (confirm("Deseja marcar falta para este agendamento?")) {
        await atualizarStatus(idA, 'Faltoso');
    }
}

async function desfazer(idA, idP, st) {
    if (confirm("Deseja reverter este status para Pendente?")) {
        if(st === 'realizado') {
            // Rota opcional para limpeza de dados inseridos por erro
            await fetch(`${API_URL}/remover-exame-errado/${idP}`, { method: 'DELETE' }).catch(() => {});
        }
        await atualizarStatus(idA, 'Pendente');
    }
}

async function atualizarStatus(id, st) {
    await fetch(`${API_URL}/atualizar-status-agendamento/${id}`, { 
        method: 'PATCH', 
        headers: {'Content-Type': 'application/json'}, 
        body: JSON.stringify({ status: st }) 
    });
    carregarLista();
}

// 3. Preenchimento de Selects (Dropdowns)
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
        select.innerHTML = '<option value="">Selecione a Unidade...</option>';
        unidades.forEach(u => {
            const option = document.createElement('option');
            option.value = u.id_ubs;
            option.textContent = `${u.nome_ubs} (${u.ds_bairro})`;
            select.appendChild(option);
        });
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

// 4. Inteligência de Horários (Vagas)
function atualizarHorariosAgendamento() {
    const data = document.getElementById('inputData').value;
    const idUBS = document.getElementById('localAgendamento').value;
    const select = document.getElementById('selectHorario');

    if (!data || !idUBS) {
        select.innerHTML = '<option value="">Aguardando Data e Local...</option>';
        select.disabled = true;
        return;
    }

    const [dia, mes, ano] = data.split('/');
    gerarHorariosAgendamento(`${ano}-${mes}-${dia}`);
}

async function gerarHorariosAgendamento(dataFormatada) {
    const select = document.getElementById("selectHorario");
    const idUBS = document.getElementById('localAgendamento').value;
    const idExame = document.getElementById('tipoExameAgendamento').value;

    select.disabled = false;
    const res = await fetch(`${API_URL}/api/vagas-ocupadas?data=${dataFormatada}&id_ubs=${idUBS}&id_tipo_exame=${idExame}`);
    const ocupacao = await res.json();

    select.innerHTML = '<option value="">Escolha o horário...</option>';
    
    // Grade de 30 em 30 minutos (7h às 18h)
    for (let h = 7; h <= 18; h++) {
        for (let m = 0; m < 60; m += 30) {
            if (h === 18 && m > 0) break;
            const hr = `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;
            const qtd = ocupacao[hr] || 0;
            const option = document.createElement("option");
            option.value = hr;
            
            if (qtd >= 2) { // Limite de 2 pacientes por vaga em Agudos
                option.textContent = `${hr} - 🚫 LOTADO`;
                option.disabled = true;
            } else {
                option.textContent = `${hr} - (${2 - qtd} vagas disponíveis)`;
            }
            select.appendChild(option);
        }
    }
}

// 5. Submit do Formulário
const formAgendamento = document.getElementById('formAgendamento');
if (formAgendamento) {
    formAgendamento.addEventListener('submit', async (e) => {
        e.preventDefault();
        const dataBR = document.getElementById('inputData').value;
        const horario = document.getElementById('selectHorario').value;

        if (!dataBR || !horario) return alert("Por favor, selecione uma data e um horário.");

        const [dia, mes, ano] = dataBR.split('/');
        const dados = {
            id_paciente: document.getElementById('selectPaciente').value,
            id_ubs: document.getElementById('localAgendamento').value,
            id_tipo_exame: document.getElementById('tipoExameAgendamento').value,
            id_profissional: localStorage.getItem('id_profissional') || 1, // Fallback para o ID 1 caso não venha nada  
            dt_agendamento: `${ano}-${mes}-${dia} ${horario}:00`,
            ds_status: 'Pendente'
        };

        const res = await fetch(`${API_URL}/agendar-exame`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(dados)
        });

        if (res.ok) {
            alert("✅ Agendamento realizado com sucesso!");
            formAgendamento.reset();
            mudarAba('agendamentos');
        }
    });
}

// Event Listeners para revalidar horários
document.getElementById('localAgendamento')?.addEventListener('change', atualizarHorariosAgendamento);
document.getElementById('tipoExameAgendamento')?.addEventListener('change', atualizarHorariosAgendamento);