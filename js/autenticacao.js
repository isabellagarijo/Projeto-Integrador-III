// js/autenticacao.js

/**
 * 1. MÁSCARA DE ENTRADA (Apenas Números no CPF)
 */
[document.getElementById('usuario'), document.getElementById('reg_usuario')].forEach(el => {
    if (el) {
        el.addEventListener('input', (e) => {
            e.target.value = e.target.value.replace(/\D/g, ''); 
        });
    }
});

/**
 * 2. LÓGICA DE LOGIN
 */
async function realizarLogin(e) {
    e.preventDefault(); 
    console.log("🚀 Tentando login na UBS Agudos...");

    const loginDigitado = document.getElementById('usuario').value;
    const senhaDigitada = document.getElementById('senha').value;
    const errorDiv = document.getElementById('error');

    try {
        const res = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ login: loginDigitado, senha: senhaDigitada })
        });

        const dados = await res.json();
        console.log("Resposta do servidor:", dados);

        if (res.ok && dados.success) {
            // AJUSTE: Pegando as chaves em minúsculo conforme o novo Model
            localStorage.setItem('id_profissional', dados.id_profissional);
            localStorage.setItem('id_login', dados.id_login);
            localStorage.setItem('nome_usuario', dados.nome);
            
            console.log("✅ Sucesso! Indo para o Dashboard...");
            window.location.href = 'index.html';
        } else {
            if (errorDiv) errorDiv.style.display = 'block';
            alert(dados.error || "Usuário ou senha inválidos.");
        }
    } catch (err) {
        console.error("Erro na conexão:", err);
        alert("Servidor da UBS fora do ar.");
    }
}

document.getElementById('formLogin')?.addEventListener('submit', realizarLogin);

/**
 * 3. LÓGICA DO MODAL DE CADASTRO
 */
window.abrirModal = function() { 
    const modal = document.getElementById('modalCadastro');
    if (modal) {
        modal.style.display = 'flex'; 
        carregarProfissoes(); 
    }
}

window.fecharModal = function() { 
    const modal = document.getElementById('modalCadastro');
    if (modal) modal.style.display = 'none'; 
}

window.onclick = function(event) {
    const modal = document.getElementById('modalCadastro');
    if (event.target == modal) fecharModal();
}

/**
 * 4. BUSCA DE PROFISSÕES
 */
async function carregarProfissoes() {
    try {
        const res = await fetch(`${API_URL}/lista-profissoes`);
        const profissoes = await res.json();
        const select = document.getElementById('reg_profissao');
        if (!select) return;

        select.innerHTML = '<option value="">Selecione sua profissão...</option>';
        profissoes.forEach(p => {
            const option = document.createElement('option');
            // Aceita tanto id_profissao quanto ID_PROFISSAO por segurança
            option.value = p.id_profissao || p.ID_PROFISSAO;
            option.textContent = p.ds_profissao || p.DS_PROFISSAO;
            select.appendChild(option);
        });
    } catch (err) {
        console.error("Erro ao carregar profissões:", err);
    }
}

/**
 * 5. ENVIO DO CADASTRO
 */
document.getElementById('formCriarConta')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const dados = {
        nome: document.getElementById('reg_nome').value,
        usuario: document.getElementById('reg_usuario').value,
        registro: document.getElementById('reg_registro').value,
        id_profissao: document.getElementById('reg_profissao').value,
        senha: document.getElementById('reg_senha').value
    };

    if (dados.usuario.length !== 11) return alert("O CPF deve conter 11 dígitos.");

    try {
        const res = await fetch(`${API_URL}/registrar-login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(dados)
        });

        if (res.ok) {
            alert("✅ Cadastro realizado! Agora você pode entrar.");
            fecharModal();
            e.target.reset();
        } else {
            const erro = await res.json();
            alert("❌ Erro: " + (erro.error || "Falha ao cadastrar"));
        }
    } catch (err) {
        alert("Erro de conexão.");
    }
});