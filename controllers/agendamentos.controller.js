// Importa o Model (ajuste o caminho se necessário)
const Agendamento = require('../models/agendamentos.model');

/**
 * Agendamentos Controller - UBS Agudos
 */

// 1. LISTAR
exports.listarAgendamentos = async (req, res) => {
    try {
        const dados = await Agendamento.listarTudo();
        res.json(dados);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// 2. AGENDAR (Essa é a função que o erro dizia estar faltando!)
exports.agendarExame = async (req, res) => {
    try {
        // req.body traz id_paciente, id_ubs, dt_agendamento, ds_status
        const novo = await Agendamento.criar(req.body);
        res.status(201).json(novo);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// 3. ATUALIZAR STATUS
exports.atualizarStatus = async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    try {
        await Agendamento.atualizarStatus(id, status);
        res.send("OK");
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// 4. BUSCAR DETALHE
exports.buscarDetalhe = async (req, res) => {
    const { id } = req.params;
    try {
        const dado = await Agendamento.buscarPorId(id);
        res.json(dado);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// 5. VAGAS OCUPADAS
exports.buscarVagasOcupadas = async (req, res) => {
    const { data, id_ubs, id_tipo_exame } = req.query;
    try {
        const rows = await Agendamento.contarVagasPorHorario(data, id_ubs, id_tipo_exame);
        const ocupacao = {};
        rows.forEach(r => { ocupacao[r.horario] = parseInt(r.total); });
        res.json(ocupacao);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Função que responde à requisição do frontend com a lista de UBS
exports.listarUBS = async (req, res) => {
    try {
        const unidades = await Agendamento.listarUBS();
        res.json(unidades);
    } catch (err) {
        res.status(500).json({ error: "Erro ao buscar UBS: " + err.message });
    }
};