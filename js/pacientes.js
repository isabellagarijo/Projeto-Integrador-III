/**
 * Pacientes.js - Gestão de Cadastro e Prontuário
 * Controla o dashboard de pacientes, edição e busca de CEP.
 */

// 1. Carrega o Dashboard Principal de Pacientes
async function carregarDashboard() {
    try {
        const res = await fetch(`${API_URL}/lista-pacientes-completa`);
        let dados = await res.json();
        if (!Array.isArray(dados)) return;

        // Filtro de Status Vital (Ativas, Falecidas, etc)
        const filtro = document.getElementById('filtroStatusVital').value;
        if (filtro !== "TODAS") {
            dados = dados.filter(p => (p.ds_status || p.DS_STATUS || 'Ativa') === filtro);
        }

        document.getElementById('corpoTabelaPacientes').innerHTML = dados.map(p => {
            const id = p.id_paciente || p.ID_PACIENTE;
            const nasc = p.dt_nascimento || p.DT_NASCIMENTO;
            const idade = typeof calcularIdade === 'function' ? calcularIdade(nasc) : "--";
            const ultimo = p.ultimo_exame || p.ULTIMO_EXAME;
            const statusV = p.ds_status || p.DS_STATUS || 'Ativa';
            const fone = p.ds_telefone || p.DS_TELEFONE;

            // Lógica de Risco Baseada em Ciência de Dados (3 anos de validade)
            let classeRisco = 'risco-vermelho';
            if (ultimo) {
                const meses = (new Date() - new Date(ultimo)) / (1000 * 60 * 60 * 24 * 30.44);
                classeRisco = meses <= 36 ? 'risco-verde' : 'risco-vermelho';
            }

            // Link dinâmico para WhatsApp
            const numeroLimpo = fone ? fone.replace(/\D/g, '') : '';
            const linkZap = numeroLimpo 
                ? `<a href="https://wa.me/55${numeroLimpo}" target="_blank" title="WhatsApp">💬</a>` 
                : '<span style="color:#ccc; font-size:0.8rem;">S/ Fone</span>';

            return `<tr>
                <td>${p.ds_nome || p.DS_NOME} ${statusV === 'Falecida' ? '💀' : ''}</td>
                <td>${idade}</td>
                <td>${p.ds_cpf || p.DS_CPF || '---'}</td>
                <td>${p.ds_bairro || p.DS_BAIRRO || '---'}</td>
                <td>${ultimo ? new Date(ultimo).toLocaleDateString() : 'Nunca'}</td>
                <td style="text-align:center;"><span class="risco-ponto ${classeRisco}"></span></td>
                <td style="text-align:center;">${linkZap}</td>
                <td style="text-align:right;"><button class="btn-lupa-mini" onclick="verHistorico(${id})">🔍</button></td>
            </tr>`;
        }).join('');
    } catch (err) {
        console.error("Erro ao carregar dashboard:", err);
    }
}

// 2. Prontuário e Histórico
async function verHistorico(id) {
    try {
        const res = await fetch(`${API_URL}/paciente-detalhes/${id}`);
        const data = await res.json();
        const p = data.info;
        
        document.getElementById('modal-titulo').innerText = `Prontuário: ${p.ds_nome || p.DS_NOME}`;
        document.getElementById('btn-abrir-edicao').onclick = () => prepararEdicao(id);
        
        document.getElementById('modal-corpo-detalhes').innerHTML = `
            <div>
                <p><b>Status:</b> ${p.ds_status || p.DS_STATUS}</p>
                <p><b>CPF:</b> ${p.ds_cpf || p.DS_CPF}</p>
                <p><b>SUS:</b> ${p.cd_cns_sus || p.CD_CNS_SUS}</p>
            </div>
            <div>
                <p><b>Bairro:</b> ${p.ds_bairro}</p>
                <p><b>Responsável:</b> ${p.ds_nome_responsavel || 'N/A'}</p>
            </div>`;
            
        document.getElementById('modal-lista-exames').innerHTML = data.historico.length > 0 
            ? data.historico.map(e => `<div style="padding:8px; border-bottom:1px solid #eee;">📅 ${new Date(e.dt_agendamento || e.DT_AGENDAMENTO).toLocaleDateString()} - 📍 ${e.ds_local || 'UBS'}</div>`).join('') 
            : "Sem histórico.";
            
        document.getElementById('modalHistorico').style.display = 'block';
    } catch (err) {
        console.error("Erro ao carregar histórico:", err);
    }
}

// 3. Cadastro e Edição
function abrirModalCadastro() { 
    document.getElementById('tituloModalCadastro').innerText = "Novo Cadastro";
    document.getElementById('formCadastro').reset();
    document.getElementById('status_vital').value = "Ativa";
    delete document.getElementById('formCadastro').dataset.idEdicao;
    document.getElementById('modalCadastro').style.display = "block"; 
}

async function prepararEdicao(id) {
    fecharHistorico(); // Função no core.js
    const res = await fetch(`${API_URL}/paciente-detalhes/${id}`);
    const data = await res.json();
    const p = data.info;

    document.getElementById('tituloModalCadastro').innerText = "Editar Cadastro";
    document.getElementById('nome').value = p.ds_nome || p.DS_NOME || '';
    document.getElementById('dt_nascimento').value = (p.dt_nascimento || p.DT_NASCIMENTO || '').split('T')[0];
    document.getElementById('cpf').value = p.ds_cpf || p.DS_CPF || '';
    document.getElementById('nr_sus').value = p.cd_cns_sus || p.CD_CNS_SUS || '';
    document.getElementById('telefone').value = p.ds_telefone || p.DS_TELEFONE || '';
    document.getElementById('cep').value = p.ds_cep || p.DS_CEP || '';
    document.getElementById('endereco').value = p.ds_endereco || p.DS_ENDERECO || '';
    document.getElementById('bairro').value = p.ds_bairro || p.DS_BAIRRO || '';
    document.getElementById('status_vital').value = p.ds_status || p.DS_STATUS || 'Ativa';

    document.getElementById('formCadastro').dataset.idEdicao = id;
    document.getElementById('modalCadastro').style.display = "block";
}

// 4. Integração ViaCEP
async function buscarEndereco(cep) {
    const valorLimpado = cep.replace(/\D/g, '');
    if (valorLimpado.length !== 8) return;

    try {
        const res = await fetch(`https://viacep.com.br/ws/${valorLimpado}/json/`);
        const d = await res.json();
        if (!d.erro) {
            document.getElementById('endereco').value = d.logradouro;
            document.getElementById('bairro').value = d.bairro;
            document.getElementById('cidade').value = d.localidade;
            document.getElementById('uf').value = d.uf;
            document.getElementById('numero').focus();
        }
    } catch (err) {
        console.error("Erro ViaCEP:", err);
    }
}

// 5. Submit Listener (Salvar/Editar)
document.getElementById('formCadastro').addEventListener('submit', async (e) => {
    e.preventDefault();
    const idEdicao = e.target.dataset.idEdicao;
    const ids = ['nome', 'dt_nascimento', 'cpf', 'nr_sus', 'telefone', 'email', 'nm_responsavel', 'ds_parentesco', 'tel_responsavel', 'cep', 'endereco', 'numero', 'bairro', 'cidade', 'uf', 'status_vital'];
    const dados = {}; 
    ids.forEach(id => { dados[id] = document.getElementById(id)?.value || null; });

    const url = idEdicao ? `${API_URL}/editar-paciente/${idEdicao}` : `${API_URL}/cadastrar-paciente`;
    const res = await fetch(url, { 
        method: idEdicao ? 'PUT' : 'POST', 
        headers: {'Content-Type': 'application/json'}, 
        body: JSON.stringify(dados) 
    });

    if(res.ok) { 
        alert("Paciente salva com sucesso!"); 
        fecharModal(); // Função no core.js
        carregarDashboard(); 
    }
});