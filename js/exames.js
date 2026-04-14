/**
 * Exames.js - Gestão de Resultados e Agendamento de Retorno
 * Responsável pelo dropdown de busca, cálculo de prazos e grade de horários.
 */

// 1. Dropdown Customizado de Busca de Pacientes
function toggleDropdown() {
    const lista = document.getElementById('listaOpcoes');
    lista.style.display = lista.style.display === 'block' ? 'none' : 'block';
}

function filtrarOpcoes(valor) {
    const lista = document.getElementById('listaOpcoes');
    lista.style.display = 'block';
    const itens = lista.getElementsByClassName('item-paciente');

    for (let i = 0; i < itens.length; i++) {
        const texto = itens[i].innerText.toLowerCase();
        itens[i].style.display = texto.includes(valor.toLowerCase()) ? "block" : "none";
    }

    if (valor === "") resetarFormularioExame();
}

async function carregarAgendamentosParaResultado() {
    try {
        const res = await fetch(`${API_URL}/lista-agendamentos`);
        const dados = await res.json();
        const lista = document.getElementById('listaOpcoes');
        
        // Filtra apenas quem já colheu o exame (status Realizado)
        const realizados = dados.filter(a => 
            (a.ds_status || a.DS_STATUS || '').toLowerCase() === 'realizado'
        );

        let htmlLista = `
            <div class="item-paciente" onclick="resetarFormularioExame()" style="color: #666; font-style: italic; border-bottom: 2px solid #eee;">
                <b>-- Selecionar Paciente --</b>
                <small>Clique para limpar</small>
            </div>`;

        htmlLista += realizados.map(a => `
            <div class="item-paciente" onclick="selecionarPaciente('${a.ds_nome}', '${a.id_agendamentos || a.ID_AGENDAMENTOS}', '${a.ds_telefone || ''}', '${a.dt_agendamento || a.DT_AGENDAMENTO}')">
                <b>${a.ds_nome}</b>
                <small>CPF: ${a.ds_cpf || '---'}</small>
            </div>
        `).join('');

        lista.innerHTML = htmlLista;
    } catch (err) {
        console.error("Erro ao carregar pacientes para resultado:", err);
    }
}

// 2. Lógica de Seleção e Cálculos de Data
function selecionarPaciente(nome, id, fone, dataAgend) {
    document.getElementById('inputBuscaPaciente').value = nome;
    document.getElementById('f_id_agendamento').value = id;
    document.getElementById('f_telefone_paciente').value = fone || "Não cadastrado";
    
    const dataLimpa = dataAgend.split('T')[0];
    document.getElementById('f_dt_realizacao').value = dataLimpa;

    // Cálculo automático de 10 dias úteis para o resultado
    document.getElementById('f_dt_resultado').value = calcular10DiasUteis(dataLimpa);
    document.getElementById('listaOpcoes').style.display = 'none';
}

function calcular10DiasUteis(dataBase) {
    let data = new Date(dataBase + 'T00:00:00');
    let diasUteisContados = 0;
    while (diasUteisContados < 10) {
        data.setDate(data.getDate() + 1);
        const diaSemana = data.getDay();
        if (diaSemana !== 0 && diaSemana !== 6) diasUteisContados++;
    }
    return data.toISOString().split('T')[0];
}

// 3. Validação de Vagas e Horários de Retorno
async function validarDiaUtil(dataString) {
    if (!dataString) return;
    const data = new Date(dataString + 'T00:00:00');
    if (data.getDay() === 0 || data.getDay() === 6) {
        alert("⚠️ Selecione apenas dias úteis.");
        document.getElementById('f_dt_retorno').value = "";
        return;
    }
    gerarGradeHorarios(dataString);
}

async function gerarGradeHorarios(data) {
    const select = document.getElementById('f_hr_retorno');
    try {
        const res = await fetch(`${API_URL}/api/vagas-retorno?data=${data}`);
        const ocupacao = await res.json();

        select.innerHTML = '<option value="">Escolha o Horário...</option>';
        for (let h = 7; h <= 18; h++) {
            for (let m = 0; m < 60; m += 30) {
                if (h === 18 && m > 0) break;
                const hr = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
                const qtd = ocupacao[hr] || 0;
                const opt = document.createElement('option');
                opt.value = hr;
                opt.textContent = qtd >= 2 ? `${hr} - LOTADO (2/2)` : `${hr} - (${2 - qtd} vagas)`;
                if (qtd >= 2) { opt.disabled = true; opt.style.backgroundColor = "#ffe3e3"; }
                select.appendChild(opt);
            }
        }
    } catch (err) {
        console.error("Erro ao gerar grade:", err);
    }
}

// 4. Envio do Resultado e Reset
document.getElementById('formFinalizarExame').addEventListener('submit', async (e) => {
    e.preventDefault();
    const dados = {
        id_agendamento: document.getElementById('f_id_agendamento').value,
        dt_realizacao: document.getElementById('f_dt_realizacao').value,
        dt_resultado: document.getElementById('f_dt_resultado').value,
        ds_resultado: document.getElementById('f_ds_resultado').value,
        dt_retorno: `${document.getElementById('f_dt_retorno').value} ${document.getElementById('f_hr_retorno').value}:00`,
        id_profissional: localStorage.getItem('id_usuario') // ID do profissional logado
    };

    const res = await fetch(`${API_URL}/api/finalizar-exame-completo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dados)
    });

    if (res.ok) {
        alert("✅ Resultado e Retorno registrados!");
        resetarFormularioExame();
        mudarAba('gestao');
    }
});

function resetarFormularioExame() {
    document.getElementById('formFinalizarExame').reset();
    document.getElementById('listaOpcoes').style.display = 'none';
}