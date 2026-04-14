// Importa o Model de Pacientes
const Paciente = require('../models/pacientes.model');

/**
 * Pacientes Controller - UBS Agudos
 * Sincronizado com pacientes.routes.js
 */

// 1. GET /lista-pacientes-completa
exports.listarCompleta = async (req, res) => {
    try {
        const dados = await Paciente.listarComUltimoExame();
        res.json(dados);
    } catch (err) {
        res.status(500).json({ error: "Erro ao carregar dashboard: " + err.message });
    }
};

// 2. GET /lista-nomes-pacientes
exports.listarNomes = async (req, res) => {
    try {
        const nomes = await Paciente.listarNomes();
        res.json(nomes);
    } catch (err) {
        res.status(500).json({ error: "Erro ao carregar nomes: " + err.message });
    }
};

// 3. GET /paciente-detalhes/:id
exports.buscarDetalhes = async (req, res) => {
    const { id } = req.params;
    try {
        const info = await Paciente.buscarPorId(id);
        const historico = await Paciente.buscarHistorico(id);
        res.json({ info, historico });
    } catch (err) {
        res.status(500).json({ error: "Erro ao buscar prontuário: " + err.message });
    }
};

// 4. POST /cadastrar-paciente
exports.cadastrar = async (req, res) => {
    try {
        await Paciente.criar(req.body);
        res.status(201).send("OK");
    } catch (err) {
        res.status(500).json({ error: "Erro ao cadastrar: " + err.message });
    }
};

// 5. PUT /editar-paciente/:id
exports.editar = async (req, res) => {
    const { id } = req.params;
    try {
        await Paciente.atualizar(id, req.body);
        res.json({ message: "Cadastro atualizado com sucesso" });
    } catch (err) {
        res.status(500).json({ error: "Erro ao editar: " + err.message });
    }
};

// 6. GET /api/busca-ativa
exports.getBuscaAtiva = async (req, res) => {
    try {
        const resultado = await Paciente.obterDadosBuscaAtiva();
        res.json({
            stats: { 
                total: resultado.total, 
                cobertura: resultado.cobertura 
            },
            pacientes: resultado.pacientes
        });
    } catch (err) {
        res.status(500).json({ error: "Erro na inteligência de dados: " + err.message });
    }
};