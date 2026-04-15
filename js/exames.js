/**
 * Exames.js - Gestão de Resultados e Agendamento de Retorno
 * UBS Agudos - Projeto Integrador III
 */

// 1. Controle do Dropdown de Busca de Pacientes
function toggleDropdown() {
    const lista = document.getElementById('listaOpcoes');
    lista.style.display = lista.style.display === 'block' ? 'none' : 'block';
}

function filtrarOpcoes(valor) {
    const lista = document.getElementById('listaOpcoes');
    lista.style.display = 'block';
    const itens = lista.getElementsByClassName('item-paciente');
    const busca = valor.toLowerCase();

    for (let i = 0; i < itens.length; i++) {
        const texto = itens[i].innerText.toLowerCase();
        itens[i].style.display = texto.includes(busca) ? "block" : "none";
    }
}

// 2. Carrega pacientes com status 'Realizado' (Prontas para receber o laudo)
async function carregarAgendamentosParaResultado() {
    try {
        const res = await fetch(`${API_URL}/lista-agendamentos`);
        const dados = await res.json();
        const lista = document.getElementById('listaOpcoes');
        
        // Filtra apenas quem já coletou o exame mas ainda não tem resultado finalizado
        const realizados = dados.filter(a => 
            (a.ds_status || a.DS_STATUS || '').toLowerCase() === 'realizado'
        );

        let htmlLista = `
            <div class="item-paciente" onclick="resetarFormularioExame()" style="color: #94a3b8; font-style: italic; border-bottom: 2px solid #f1f5f9;">
                <b>-- Limpar Seleção --</b>
            </div>`;

        htmlLista += realizados.map(a => {
            const idAgend = a.id_agendamentos || a.ID_AGENDAMENTOS;
            const idTipo = a.id_tipo_exame || a.ID_TIPO_EXAME;
            const idPac = a.id_paciente || a.ID_PACIENTE;
            const nome = a.ds_nome || a.DS_NOME;
            const fone = a.ds_telefone || a.DS_TELEFONE || '';
            const dataAgend = a.dt_agendamento || a.DT_AGENDAMENTO;
            const cpf = a.ds_cpf || a.DS_CPF || '---';

            return `
                <div class="item-paciente" 
                     onclick="selecionarPaciente('${nome}', '${idAgend}', '${idTipo}', '${idPac}', '${fone}', '${dataAgend}')">
                    <b>${nome}</b>
                    <small>CPF: ${cpf}</small>
                </div>`;
        }).join('');

        lista.innerHTML = htmlLista;
    } catch (err) {
        console.error("Erro ao carregar lista para resultados:", err);
    }
}

// 3. Seleciona a paciente e preenche os metadados do exame
function selecionarPaciente(nome, id, idTipo, idPac, fone, dataAgend) {
    document.getElementById('inputBuscaPaciente').value = nome;
    
    // Preenchimento dos IDs (Campos Hidden no HTML)
    document.getElementById('f_id_agendamento').value = id;
    document.getElementById('f_id_tipo_exame').value = idTipo;
    document.getElementById('f_id_paciente').value = idPac;
    document.getElementById('f_telefone_paciente').value = fone || "Não cadastrado";
    
    if (dataAgend) {
        const dataColeta = dataAgend.split('T')[0];
        document.getElementById('f_dt_realizacao').value = dataColeta;
        // Inteligência: Sugere data de resultado para 10 dias úteis após a coleta
        document.getElementById('f_dt_resultado').value = calcular10DiasUteis(dataColeta);
    }

    document.getElementById('listaOpcoes').style.display = 'none';
}

// 4. Lógica de Agendamento de Retorno (Filtro de Dias Úteis)
async function validarDiaUtil(valor) {
    if (!valor) return;
    const data = new Date(valor + 'T00:00:00');
    
    // 0 = Domingo, 6 = Sábado
    if (data.getDay() === 0 || data.getDay() === 6) {
        alert("⚠️ Atenção: A UBS Agudos não realiza atendimentos aos finais de semana. Por favor, escolha um dia útil.");
        document.getElementById('f_dt_retorno').value = "";
        return;
    }
    gerarGradeHorariosRetorno(valor);
}

async function gerarGradeHorariosRetorno(data) {
    const select = document.getElementById('f_hr_retorno');
    try {
        // Busca vagas específicas para retorno no servidor
        const res = await fetch(`${API_URL}/api/vagas-retorno?data=${data}`);
        const ocupacao = await res.json();
        
        select.innerHTML = '<option value="">Escolha o Horário...</option>';
        
        // Grade padrão UBS: 07:00 às 17:30
        for (let h = 7; h <= 17; h++) {
            for (let m = 0; m < 60; m += 30) {
                const hr = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
                const qtd = ocupacao[hr] || 0;
                const opt = document.createElement('option');
                opt.value = hr;
                
                if (qtd >= 2) { // Limite de 2 retornos por vaga
                    opt.textContent = `${hr} - 🚫 LOTADO`;
                    opt.disabled = true;
                } else {
                    opt.textContent = `${hr} - Disponível`;
                }
                select.appendChild(opt);
            }
        }
    } catch (err) { console.error("Erro ao gerar grade de retorno:", err); }
}

// 5. ENVIO DO FORMULÁRIO (Upload de PDF + Dados do Retorno)
document.getElementById('formFinalizarExame')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const idAgend = document.getElementById('f_id_agendamento').value;
    if (!idAgend) {
        alert("❌ Erro: Selecione uma paciente da lista antes de finalizar.");
        return;
    }

    // FormData é obrigatório para enviar arquivos (Multer)
    const formData = new FormData();
    formData.append('id_agendamento', idAgend);
    formData.append('id_tipo_exame', document.getElementById('f_id_tipo_exame').value);
    formData.append('id_paciente', document.getElementById('f_id_paciente').value);
    formData.append('dt_realizacao', document.getElementById('f_dt_realizacao').value);
    formData.append('dt_resultado', document.getElementById('f_dt_resultado').value);
    formData.append('ds_resultado', document.getElementById('f_ds_resultado').value);
    
    const dataRetorno = document.getElementById('f_dt_retorno').value;
    const horaRetorno = document.getElementById('f_hr_retorno').value;
    formData.append('dt_retorno', `${dataRetorno} ${horaRetorno}:00`);

    // Captura o PDF anexado
    const inputArquivo = document.getElementById('inputAnexoExame'); 
    if (inputArquivo && inputArquivo.files[0]) {
        formData.append('anexo', inputArquivo.files[0]);
    }

    try {
        const res = await fetch(`${API_URL}/api/exames/finalizar`, {
            method: 'POST',
            body: formData // O navegador define o Content-Type automaticamente como multipart/form-data
        });

        if (res.ok) {
            alert("✅ Sucesso! Exame digitalizado e retorno agendado para " + dataRetorno);
            resetarFormularioExame();
            // Volta para a gestão de pacientes para ver o prontuário atualizado
            if (typeof mudarAba === 'function') mudarAba('gestao');
        } else {
            const erro = await res.json();
            alert("❌ Erro no Servidor: " + (erro.error || "Erro desconhecido"));
        }
    } catch (err) {
        alert("❌ Erro de conexão. Verifique se o servidor está ativo.");
    }
});

/**
 * FUNÇÕES AUXILIARES
 */

// Calcula data de entrega (10 dias úteis) - Padrão de Saúde Pública
function calcular10DiasUteis(dataBase) {
    let data = new Date(dataBase + 'T00:00:00');
    let contagem = 0;
    while (contagem < 10) {
        data.setDate(data.getDate() + 1);
        if (data.getDay() !== 0 && data.getDay() !== 6) contagem++;
    }
    return data.toISOString().split('T')[0];
}

function resetarFormularioExame() {
    const form = document.getElementById('formFinalizarExame');
    if (form) form.reset();
    document.getElementById('f_id_agendamento').value = "";
    document.getElementById('f_id_paciente').value = "";
    document.getElementById('listaOpcoes').style.display = 'none';
}