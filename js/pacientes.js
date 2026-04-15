/**
 * Pacientes.js - Front-end de Gestão de Prontuário e Cadastro
 * UBS Agudos - Sincronizado com pacientes.routes.js e pacientes.model.js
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
            const fone = p.ds_telefone || p.DS_TELEFONE;

            let classeRisco = 'risco-vermelho';
            if (ultimo) {
                const meses = (new Date() - new Date(ultimo)) / (1000 * 60 * 60 * 24 * 30.44);
                classeRisco = meses <= 36 ? 'risco-verde' : 'risco-vermelho';
            }

            const numeroLimpo = fone ? fone.replace(/\D/g, '') : '';
            const linkZap = numeroLimpo 
                ? `<a href="https://wa.me/55${numeroLimpo}" target="_blank">💬</a>` 
                : '<span style="color:#ccc;">---</span>';

            return `
                <tr>
                    <td><b>${p.ds_nome || p.DS_NOME}</b></td>
                    <td>${idade}</td>
                    <td>${p.ds_cpf || p.DS_CPF || '---'}</td>
                    <td>${p.ds_bairro || p.DS_BAIRRO || '---'}</td>
                    <td>${ultimo ? new Date(ultimo).toLocaleDateString() : 'Nunca'}</td>
                    <td style="text-align:center;"><span class="risco-ponto ${classeRisco}"></span></td>
                    <td style="text-align:right;">
                        <button onclick="abrirProntuario(${id})" class="btn-lupa-mini" style="background:#3b82f6; color:white; border:none; padding:7px 12px; border-radius:6px; cursor:pointer;">📁 Prontuário</button>
                    </td>
                </tr>`;
        }).join('');
    } catch (err) { console.error("Erro ao carregar dashboard:", err); }
}

// 2. Prontuário e Histórico
async function abrirProntuario(idPaciente) {
    try {
        const modal = document.getElementById('modalHistorico');
        const listaExames = document.getElementById('modal-lista-exames');
        
        if (typeof fecharModal === 'function') fecharModal();
        
        modal.style.display = 'flex';
        listaExames.innerHTML = "<p>Carregando...</p>";

        const resP = await fetch(`${API_URL}/paciente-detalhes/${idPaciente}`);
        const dataP = await resP.json();
        const p = dataP.info;

        document.getElementById('modal-titulo').innerText = `Prontuário: ${p.ds_nome || p.DS_NOME}`;
        document.getElementById('modal-corpo-detalhes').innerHTML = `
            <div class="patient-details-box" style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; font-size: 0.9rem; background: #f8fafc; padding: 15px; border-radius: 10px;">
                <div><p><b>Status:</b> ${p.ds_status || 'Ativa'}</p><p><b>CPF:</b> ${p.ds_cpf || '---'}</p></div>
                <div><p><b>Bairro:</b> ${p.ds_bairro || '---'}</p><p><b>SUS:</b> ${p.nr_sus || p.NR_SUS || p.CD_CNS_SUS || '---'}</p></div>
            </div>`;

        const resH = await fetch(`${API_URL}/api/paciente/${idPaciente}/historico`);
        const exames = await resH.json();
        
        listaExames.innerHTML = exames.length === 0 ? "<p>Sem histórico.</p>" : exames.map(e => {
            const linkLimpo = (e.ds_resultado || "").replace(/\\/g, '/');
            const ehArquivo = linkLimpo.toLowerCase().includes('uploads');
            return `
                <div class="card-exame-historico" style="background:#fff; border-left:5px solid #22c55e; padding:15px; margin-bottom:10px; border-radius:8px; box-shadow:0 2px 4px rgba(0,0,0,0.05);">
                    <strong>${e.tipo_exame || 'Exame'}</strong>
                    <p>Resultado: ${ehArquivo ? '📄 PDF Digitalizado' : (e.ds_resultado || 'Sem observações')}</p>
                    ${ehArquivo ? `<button onclick="window.open('${API_URL}/${linkLimpo}', '_blank')" style="background:var(--primary); color:white; border:none; padding:5px 10px; border-radius:5px; cursor:pointer; margin-top:5px;">📥 Abrir PDF</button>` : ''}
                </div>`;
        }).join('');
    } catch (err) { console.error(err); }
}

// 3. Preparação para Edição - Corrigido para ler as colunas reais do Postgres
async function prepararEdicao() {
    const titulo = document.getElementById('modal-titulo').innerText;
    const nomePaciente = titulo.replace('Prontuário: ', '');

    try {
        const res = await fetch(`${API_URL}/lista-pacientes-completa`);
        const pacientes = await res.json();
        const p = pacientes.find(pac => (pac.ds_nome || pac.DS_NOME) === nomePaciente);

        if (!p) return alert("Erro ao localizar dados.");

        pacienteEmEdicao = p.id_paciente || p.ID_PACIENTE;

        fecharHistorico();
        document.getElementById('modalCadastro').style.display = 'flex';
        document.getElementById('tituloModalCadastro').innerText = "✏️ Editar Cadastro";

        // Preenchimento com "fallback" (tenta ler minúsculo, maiúsculo e o nome da coluna no banco)
        document.getElementById('nome').value = p.ds_nome || p.DS_NOME || "";
        document.getElementById('dt_nascimento').value = (p.dt_nascimento || p.DT_NASCIMENTO || "").split('T')[0];
        document.getElementById('cpf').value = p.ds_cpf || p.DS_CPF || "";
        
        // CORREÇÃO SUS: O banco Neon retorna como cd_cns_sus
        document.getElementById('nr_sus').value = p.cd_cns_sus || p.CD_CNS_SUS || p.nr_sus || "";
        
        document.getElementById('telefone').value = p.ds_telefone || p.DS_TELEFONE || "";
        document.getElementById('email').value = p.ds_email || p.DS_EMAIL || "";
        document.getElementById('status_vital').value = p.ds_status || p.DS_STATUS || "Ativa";
        document.getElementById('cep').value = p.ds_cep || p.DS_CEP || "";
        document.getElementById('endereco').value = p.ds_endereco || p.DS_ENDERECO || "";
        
        // CORREÇÃO NÚMERO: O banco Neon retorna como ds_numero
        document.getElementById('numero').value = p.ds_numero || p.DS_NUMERO || p.nr_endereco || "";
        
        document.getElementById('bairro').value = p.ds_bairro || p.DS_BAIRRO || "";
    } catch (err) { console.error(err); }
}

// 4. SALVAMENTO ÚNICO - Ajustado para o "const { ... } = dados" do seu Model
document.getElementById('formCadastro')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const dadosParaModel = {
        nome: document.getElementById('nome').value,
        dt_nascimento: document.getElementById('dt_nascimento').value,
        cpf: document.getElementById('cpf').value,
        nr_sus: document.getElementById('nr_sus').value, // Bate com o Model
        telefone: document.getElementById('telefone').value,
        email: document.getElementById('email').value,
        status_vital: document.getElementById('status_vital').value,
        cep: document.getElementById('cep').value,
        endereco: document.getElementById('endereco').value,
        numero: document.getElementById('numero').value, // Bate com o Model (antes estava nr_endereco)
        bairro: document.getElementById('bairro').value,
        cidade: "Agudos",
        uf: "SP",
        nm_responsavel: "",
        ds_parentesco: "",
        tel_responsavel: ""
    };

    const rota = pacienteEmEdicao 
        ? `${API_URL}/editar-paciente/${pacienteEmEdicao}` 
        : `${API_URL}/cadastrar-paciente`;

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
    } catch (err) {
        console.error(err);
        alert("Erro de conexão com o servidor da UBS.");
    }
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