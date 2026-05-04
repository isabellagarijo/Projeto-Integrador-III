// Importa o Model de Pacientes
const Paciente = require('../models/pacientes.model');

/**
 * Pacientes Controller - UBS Agudos
 * Gerencia a lógica de negócio entre as rotas e o banco de dados.
 */

// 1. GET /lista-pacientes-completa - Dados para o Dashboard principal
exports.listarCompleta = async (req, res) => {
    try {
        const dados = await Paciente.listarComUltimoExame();
        res.json(dados);
    } catch (err) {
        res.status(500).json({ error: "Erro ao carregar dashboard: " + err.message });
    }
};

// 2. GET /lista-nomes-pacientes - Apenas nomes e IDs para selects
exports.listarNomes = async (req, res) => {
    try {
        const nomes = await Paciente.listarNomes();
        res.json(nomes);
    } catch (err) {
        res.status(500).json({ error: "Erro ao carregar nomes: " + err.message });
    }
};

// 3. GET /paciente-detalhes/:id - Informações gerais do prontuário
exports.buscarDetalhes = async (req, res) => {
    const { id } = req.params;
    try {
        const info = await Paciente.buscarPorId(id);
        // Busca o histórico geral de agendamentos
        const historico = await Paciente.buscarHistoricoExames(id); 
        res.json({ info, historico });
    } catch (err) {
        res.status(500).json({ error: "Erro ao buscar prontuário: " + err.message });
    }
};

// 4. GET /api/paciente/:id/historico - Histórico específico da tabela fat_exames_feitos
exports.obterHistorico = async (req, res) => {
    try {
        const { id } = req.params;
        const historico = await Paciente.buscarHistoricoExames(id);
        res.json(historico);
    } catch (err) {
        res.status(500).json({ error: "Erro ao buscar histórico no servidor: " + err.message });
    }
};

// 5. POST /cadastrar-paciente - Criação de novo registro
exports.cadastrar = async (req, res) => {
    try {
        const novoPaciente = await Paciente.criar(req.body);
        res.status(201).json(novoPaciente);
    } catch (err) {
        res.status(500).json({ error: "Erro ao cadastrar: " + err.message });
    }
};

// 6. PUT /editar-paciente/:id - Atualização de cadastro
exports.editar = async (req, res) => {
    const { id } = req.params;
    try {
        await Paciente.atualizar(id, req.body);
        res.json({ message: "Cadastro atualizado com sucesso" });
    } catch (err) {
        res.status(500).json({ error: "Erro ao editar: " + err.message });
    }
};

// 7. GET /api/busca-ativa - Estatísticas e KPIs para o PI III
exports.getBuscaAtiva = async (req, res) => {
    try {
        const resultado = await Paciente.obterDadosBuscaAtiva();
        res.json({
            stats: { 
                total: resultado.total, 
                cobertura: resultado.cobertura,
                // Repassa a média calculada no Model para o Frontend
                media_idade_em_dia: resultado.media_idade_em_dia || 0 
            },
            pacientes: resultado.pacientes
        });
    } catch (err) {
        res.status(500).json({ error: "Erro na inteligência de dados: " + err.message });
    }
};