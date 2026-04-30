/**
 * Pacientes.js - Front-end de Gestão de Prontuário e Cadastro
 * SISMULHER - Sincronizado com o Histórico Cronológico
 */

let pacienteEmEdicao = null; // null = Cadastro / ID = Edição

// 1. Dashboard Principal
async function carregarDashboard() {
    try {
        const res = await fetch(`${API_URL}/lista-pacientes-completa`);
        let dados = await res.json();
        if (!Array.isArray(dados)) return;

        const filtroStatus = document.getElementById('filtroStatusVital').value;
        if (filtroStatus !== "TODAS") {
            dados = dados.filter(p => (p.ds_status || p.DS_STATUS || 'Ativa') === filtroStatus);
        }

        const corpoTabela = document.getElementById('corpoTabelaPacientes');
        corpoTabela.innerHTML = dados.map(p => {
            const id = p.id_paciente || p.ID_PACIENTE;
            const nasc = p.dt_nascimento || p.DT_NASCIMENTO;
            const idade = typeof calcularIdade === 'function' ? calcularIdade(nasc) : "--";
            const ultimo = p.ultimo_exame || p.ULTIMO_EXAME;

            let classeRisco = 'risco-vermelho';
            if (ultimo) {
                const meses = (new Date() - new Date(ultimo)) / (1000 * 60 * 60 * 24 * 30.44);
                classeRisco = meses <= 36 ? 'risco-verde' : 'risco-vermelho';
            }

            return `
                <tr>
                    <td style="padding: 16px;"><b>${p.ds_nome || p.DS_NOME}</b></td>
                    <td>${idade}</td>
                    <td>${p.ds_cpf || p.DS_CPF || '---'}</td>
                    <td>${p.ds_bairro || p.DS_BAIRRO || '---'}</td>
                    <td>${ultimo ? new Date(ultimo).toLocaleDateString('pt-BR') : 'Nunca'}</td>
                    <td style="text-align:center;"><span class="risco-ponto ${classeRisco}"></span></td>
                    <td style="text-align:right;">
                        <button onclick="abrirProntuario(${id})" 
                                class="btn-lupa-mini" 
                                style="background:var(--primary); color:white; border:none; padding:7px 12px; border-radius:8px; cursor:pointer; font-weight:600; box-shadow: 0 2px 4px rgba(99, 102, 241, 0.2);">
                            📁 Prontuário
                        </button>
                    </td>
                </tr>`;
        }).join('');
    } catch (err) { console.error("Erro ao carregar dashboard:", err); }
}

// 2. Prontuário e Histórico Cronológico (COM CORES SISMULHER)
async function abrirProntuario(idPaciente) {
    try {
        const modal = document.getElementById('modalHistorico');
        const listaExames = document.getElementById('modal-lista-exames');
        
        if (typeof fecharModal === 'function') fecharModal();
        
        modal.style.display = 'flex';
        listaExames.innerHTML = "<p>Carregando histórico clínico...</p>";

        const resP = await fetch(`${API_URL}/paciente-detalhes/${idPaciente}`);
        const dataP = await resP.json();
        const p = dataP.info;

        document.getElementById('modal-titulo').innerText = `Prontuário: ${p.ds_nome || p.DS_NOME}`;
        document.getElementById('modal-corpo-detalhes').innerHTML = `
            <div class="patient-details-box" style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; font-size: 0.9rem; background: #f8fafc; padding: 15px; border-radius: 12px; border: 1px solid #e2e8f0;">
                <div><p><b>Status:</b> ${p.ds_status || 'Ativa'}</p><p><b>CPF:</b> ${p.ds_cpf || '---'}</p></div>
                <div><p><b>Bairro:</b> ${p.ds_bairro || '---'}</p><p><b>SUS:</b> ${p.cd_cns_sus || p.nr_sus || '---'}</p></div>
            </div>`;

        const resH = await fetch(`${API_URL}/api/paciente/${idPaciente}/historico`);
        const exames = await resH.json();
        
        if (exames.length === 0) {
            listaExames.innerHTML = "<p style='color:#64748b; font-style:italic; padding:20px;'>Nenhum exame registrado nesta unidade.</p>";
            return;
        }

        exames.sort((a, b) => {
            const dataA = new Date(a.dt_agendamento || a.DT_AGENDAMENTO || a.dt_realizacao || 0);
            const dataB = new Date(b.dt_agendamento || b.DT_AGENDAMENTO || b.dt_realizacao || 0);
            return dataB - dataA;
        });

        listaExames.innerHTML = exames.map(e => {
            const dataRaw = e.dt_agendamento || e.DT_AGENDAMENTO || e.dt_realizacao || e.DT_REALIZACAO;
            let dataF = "Data Indisp.";

            if (dataRaw) {
                const dataString = String(dataRaw).replace(' ', 'T').split('.')[0];
                const d = new Date(dataString);
                if (!isNaN(d.getTime())) {
                    dataF = d.toLocaleDateString('pt-BR');
                }
            }

            const linkLimpo = (e.ds_resultado || "").replace(/\\/g, '/');
            const ehArquivo = linkLimpo.toLowerCase().includes('uploads');

            return `
                <div class="card-exame-historico" style="background:#fff; border-left:5px solid #10b981; padding:15px; margin-bottom:12px; border-radius:8px; box-shadow:0 2px 5px rgba(0,0,0,0.05); position:relative;">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                        <strong style="color:var(--primary);">${e.tipo_exame || 'Exame'}</strong>
                        <span style="background:#f1f5f9; color:#475569; padding:3px 10px; border-radius:12px; font-size:0.75rem; font-weight:bold;">📅 ${dataF}</span>
                    </div>
                    <p style="font-size:0.85rem; color:#4b5563;">
                        <b>Resultado:</b> ${ehArquivo ? 'Documento PDF Digitalizado' : (e.ds_resultado || 'Sem observações registradas.')}
                    </p>
                    ${ehArquivo ? `
                        <button onclick="window.open('${API_URL}/${linkLimpo}', '_blank')" 
                                style="width:100%; background:var(--primary); color:white; border:none; padding:8px; border-radius:6px; cursor:pointer; margin-top:10px; font-weight:bold; font-size:0.8rem; transition: 0.2s; box-shadow: 0 4px 6px rgba(99, 102, 241, 0.2);">
                            📥 BAIXAR PDF
                        </button>` : ''}
                </div>`;
        }).join('');
    } catch (err) { console.error("Erro prontuário:", err); }
}

// 3. Preparação para Edição
async function prepararEdicao() {
    const titulo = document.getElementById('modal-titulo').innerText;
    const nomePaciente = titulo.replace('Prontuário: ', '');

    try {
        const res = await fetch(`${API_URL}/lista-pacientes-completa`);
        const pacientes = await res.json();
        const p = pacientes.find(pac => (pac.ds_nome || pac.DS_NOME) === nomePaciente);

        if (!p) return alert("Erro ao localizar dados para edição.");

        pacienteEmEdicao = p.id_paciente || p.ID_PACIENTE;

        fecharHistorico();
        document.getElementById('modalCadastro').style.display = 'flex';
        document.getElementById('tituloModalCadastro').innerText = "✏️ Editar Cadastro";

        document.getElementById('nome').value = p.ds_nome || p.DS_NOME || "";
        document.getElementById('dt_nascimento').value = (p.dt_nascimento || p.DT_NASCIMENTO || "").split('T')[0];
        document.getElementById('cpf').value = p.ds_cpf || p.DS_CPF || "";
        document.getElementById('nr_sus').value = p.cd_cns_sus || p.CD_CNS_SUS || p.nr_sus || "";
        document.getElementById('telefone').value = p.ds_telefone || p.DS_TELEFONE || "";
        document.getElementById('email').value = p.ds_email || p.DS_EMAIL || "";
        document.getElementById('status_vital').value = p.ds_status || p.DS_STATUS || "Ativa";
        document.getElementById('cep').value = p.ds_cep || p.DS_CEP || "";
        document.getElementById('endereco').value = p.ds_endereco || p.DS_ENDERECO || "";
        document.getElementById('numero').value = p.ds_numero || p.DS_NUMERO || p.nr_endereco || "";
        document.getElementById('bairro').value = p.ds_bairro || p.DS_BAIRRO || "";
    } catch (err) { console.error(err); }
}

// 4. Salvamento Único (POST/PUT)
document.getElementById('formCadastro')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const dadosParaModel = {
        nome: document.getElementById('nome').value,
        dt_nascimento: document.getElementById('dt_nascimento').value,
        cpf: document.getElementById('cpf').value,
        nr_sus: document.getElementById('nr_sus').value,
        telefone: document.getElementById('telefone').value,
        email: document.getElementById('email').value,
        status_vital: document.getElementById('status_vital').value,
        cep: document.getElementById('cep').value,
        endereco: document.getElementById('endereco').value,
        numero: document.getElementById('numero').value,
        bairro: document.getElementById('bairro').value,
        cidade: "Agudos",
        uf: "SP",
        nm_responsavel: "",
        ds_parentesco: "",
        tel_responsavel: ""
    };

    const rota = pacienteEmEdicao ? `${API_URL}/editar-paciente/${pacienteEmEdicao}` : `${API_URL}/cadastrar-paciente`;
    const metodo = pacienteEmEdicao ? 'PUT' : 'POST';

    try {
        const res = await fetch(rota, {
            method: metodo,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(dadosParaModel)
        });

        if (res.ok) {
            alert(pacienteEmEdicao ? "✅ Cadastro atualizado!" : "✅ Paciente cadastrada!");
            pacienteEmEdicao = null;
            fecharModal();
            carregarDashboard();
        } else {
            const erro = await res.json();
            alert("❌ Erro ao salvar: " + (erro.error || "Verifique os dados"));
        }
    } catch (err) { alert("Erro de conexão com o servidor."); }
});

// 5. Utilitários
async function buscarEndereco(cep) {
    const valor = cep.replace(/\D/g, '');
    if (valor.length !== 8) return;
    try {
        const res = await fetch(`https://viacep.com.br/ws/${valor}/json/`);
        const data = await res.json();
        if (!data.erro) {
            document.getElementById('endereco').value = data.logradouro;
            document.getElementById('bairro').value = data.bairro;
        }
    } catch (err) { console.error(err); }
}

function filtrarTabelaPacientes() {
    const filtro = document.getElementById("inputBuscaTabela").value.toLowerCase();
    const linhas = document.querySelectorAll("#corpoTabelaPacientes tr");
    linhas.forEach(linha => {
        const nome = linha.cells[0].textContent.toLowerCase();
        linha.style.display = nome.includes(filtro) ? "" : "none";
    });
}

function fecharHistorico() {
    document.getElementById('modalHistorico').style.display = 'none';
}

function abrirModalCadastro() {
    pacienteEmEdicao = null;
    const form = document.getElementById('formCadastro');
    if (form) form.reset();
    document.getElementById('tituloModalCadastro').innerText = "Novo Cadastro";
    document.getElementById('modalCadastro').style.display = 'flex';
}