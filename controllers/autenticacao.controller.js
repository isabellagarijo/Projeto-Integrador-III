const Autenticacao = require('../models/autenticacao.model');

exports.login = async (req, res) => {
    const { login, senha } = req.body;
    
    // Log para saber se a requisição chegou aqui
    console.log(`\n🚀 Tentativa de login iniciada para o CPF: ${login}`);

    try {
        const usuario = await Autenticacao.validarUsuario(login, senha);
        
        if (usuario) {
            console.log("✅ Usuário autenticado com sucesso!");
            res.json({ 
                success: true, 
                id_login: usuario.id_login || usuario.ID_LOGIN, 
                id_profissional: usuario.id_profissional || usuario.ID_PROFISSIONAL, 
                nome: usuario.nome_real 
            });
        } else {
            console.warn("⚠️ Credenciais incorretas.");
            res.status(401).json({ success: false, error: "Credenciais inválidas." });
        }
    } catch (err) {
        // ESSA LINHA É O SEU GPS: Ela vai mostrar o erro exato no terminal do VS Code
        console.error("❌ ERRO NO LOGIN (CONTROLLER):", err);
        res.status(500).json({ success: false, error: "Erro interno no servidor: " + err.message });
    }
};

exports.listarProfissoes = async (req, res) => {
    try {
        const profissoes = await Autenticacao.listarProfissoes();
        res.json(profissoes);
    } catch (err) {
        console.error("❌ ERRO AO LISTAR PROFISSÕES:", err);
        res.status(500).json({ error: "Erro ao buscar profissões." });
    }
};

exports.registrarLogin = async (req, res) => {
    try {
        console.log("📝 Iniciando novo cadastro...");
        await Autenticacao.registrarUsuario(req.body);
        res.status(201).json({ success: true, message: "Cadastro realizado com sucesso!" });
    } catch (err) {
        console.error("❌ ERRO NO CADASTRO (CONTROLLER):", err);
        res.status(500).json({ error: "Erro ao realizar cadastro no banco da UBS: " + err.message });
    }
};

// controllers/autenticacao.controller.js

exports.login = async (req, res) => {
    const { login, senha } = req.body;
    try {
        const usuario = await Autenticacao.validarUsuario(login, senha);
        
        // Log para ver no VS Code o que o banco retornou
        console.log("Resultado da busca no banco:", usuario);

        if (usuario) {
            res.json({ 
                success: true, 
                id_login: usuario.id_login, 
                id_profissional: usuario.id_profissional, 
                nome: usuario.nome_real 
            });
        } else {
            res.status(401).json({ success: false, error: "Usuário ou senha incorretos." });
        }
    } catch (err) {
        console.error("ERRO NO LOGIN:", err.message);
        res.status(500).json({ error: "Erro interno: " + err.message });
    }
};