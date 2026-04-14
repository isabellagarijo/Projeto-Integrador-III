/**
 * Exames.js - Versão Final PI III
 * Gestão de Resultados e Agendamento de Retorno
 */

// 1. Dropdown e Filtro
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
}

// 2. Carregar Lista de Agendamentos Realizados
async function carregarAgendamentosParaResultado() {
    try {
        const res = await fetch(`${API_URL}/lista-agendamentos`);
        const dados = await res.json();
        const lista = document.getElementById('listaOpcoes');
        
        const realizados = dados.filter(a => 
            (a.ds_status || a.DS_STATUS || '').toLowerCase() === 'realizado'
        );

        let htmlLista = `<div class="item-paciente" onclick="resetarFormularioExame()" style="color: #666; font-style: italic; border-bottom: 2px solid #eee; padding: 10px;">
                            <b>-- Selecionar Paciente --</b>
                         </div>`;

        htmlLista += realizados.map(a => {
            // Captura segura de todas as chaves necessárias para a tabela de fatos
            const idAgend = a.id_agendamentos || a.ID_AGENDAMENTOS;
            const idTipo = a.id_tipo_exame || a.ID_TIPO_EXAME;
            const idPac = a.id_paciente || a.ID_PACIENTE;
            const nome = a.ds_nome || a.DS_NOME;
            const fone = a.ds_telefone || a.DS_TELEFONE || '';
            const dataAgend = a.dt_agendamento || a.DT_AGENDAMENTO;

            return `
                <div class="item-paciente" style="cursor:pointer; padding:10px; border-bottom:1px solid #eee;" 
                     onclick="selecionarPaciente('${nome}', '${idAgend}', '${idTipo}', '${idPac}', '${fone}', '${dataAgend}')">
                    <b>${nome}</b><br>
                    <small>CPF: ${a.ds_cpf || a.DS_CPF || '---'}</small>
                </div>
            `;
        }).join('');

        lista.innerHTML = htmlLista;
    } catch (err) {
        console.error("Erro ao carregar lista:", err);
    }
}

// 3. Seleção do Paciente e Preenchimento do Form
function selecionarPaciente(nome, id, idTipo, idPac, fone, dataAgend) {
    console.log("📍 Capturando dados do clique:", { nome, id, idTipo, idPac });

    document.getElementById('inputBuscaPaciente').value = nome;
    
    // Injeta os IDs nos campos hidden do seu index.html
    document.getElementById('f_id_agendamento').value = id;
    document.getElementById('f_id_tipo_exame').value = idTipo;
    document.getElementById('f_id_paciente').value = idPac;

    document.getElementById('f_telefone_paciente').value = fone || "Não cadastrado";
    
    if (dataAgend) {
        const dataLimpa = dataAgend.split('T')[0];
        document.getElementById('f_dt_realizacao').value = dataLimpa;
        document.getElementById('f_dt_resultado').value = calcular10DiasUteis(dataLimpa);
    }

    document.getElementById('listaOpcoes').style.display = 'none';
}

// 4. Lógica de Horários de Retorno
async function validarDiaUtil(valor) {
    if (!valor) return;
    const data = new Date(valor + 'T00:00:00');
    if (data.getDay() === 0 || data.getDay() === 6) {
        alert("⚠️ Selecione um dia útil (Segunda a Sexta).");
        document.getElementById('f_dt_retorno').value = "";
        return;
    }
    gerarGradeHorarios(valor);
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
                opt.textContent = qtd >= 2 ? `${hr} - LOTADO` : `${hr} - Vago`;
                if (qtd >= 2) opt.disabled = true;
                select.appendChild(opt);
            }
        }
    } catch (err) { console.error(err); }
}

// 5. Envio Final com Validação de Integridade
document.getElementById('formFinalizarExame')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const idAgend = document.getElementById('f_id_agendamento').value;
    const idTipo = document.getElementById('f_id_tipo_exame').value;
    const idPac = document.getElementById('f_id_paciente').value;

    // Verificação de segurança para a Isabella não ter erro de NaN no banco
    if (!idAgend || idAgend === "undefined" || !idTipo || idTipo === "undefined" || !idPac || idPac === "undefined") {
        console.error("❌ ERRO DE INTEGRIDADE:", { idAgend, idTipo, idPac });
        alert("❌ Erro: Dados do paciente incompletos. Por favor, selecione o paciente novamente na lista.");
        return;
    }

    const dados = {
        id_agendamento: idAgend,
        id_tipo_exame: idTipo,
        id_paciente: idPac,
        dt_realizacao: document.getElementById('f_dt_realizacao').value,
        dt_resultado: document.getElementById('f_dt_resultado').value,
        ds_resultado: document.getElementById('f_ds_resultado').value,
        dt_retorno: `${document.getElementById('f_dt_retorno').value} ${document.getElementById('f_hr_retorno').value}:00`
    };

    try {
        const res = await fetch(`${API_URL}/api/finalizar-exame-completo`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(dados)
        });

        if (res.ok) {
            alert("✅ Sucesso! Exame e Retorno registrados.");
            resetarFormularioExame();
            mudarAba('gestao');
        } else {
            const erro = await res.json();
            alert("❌ Erro no Servidor: " + erro.error);
        }
    } catch (err) {
        alert("Erro de conexão com o servidor.");
    }
});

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

function resetarFormularioExame() {
    const form = document.getElementById('formFinalizarExame');
    if (form) form.reset();
    document.getElementById('f_id_agendamento').value = "";
    document.getElementById('f_id_tipo_exame').value = "";
    document.getElementById('f_id_paciente').value = "";
    document.getElementById('listaOpcoes').style.display = 'none';
}