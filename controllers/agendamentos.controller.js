const Agendamento = require('../models/agendamentos.model');

/**
 * Agendamentos Controller - UBS Agudos (PI III UNIVESP)
 * Este arquivo faz a ponte entre as rotas e o banco de dados.
 */

// 1. LISTAR TODOS OS AGENDAMENTOS
exports.listarAgendamentos = async (req, res) => {
    try {
        const dados = await Agendamento.listarTudo();
        res.json(dados);
    } catch (err) {
        console.error("❌ Erro ao listar agendamentos:", err.message);
        res.status(500).json({ error: err.message });
    }
};

// 2. SALVAR NOVO AGENDAMENTO
exports.agendarExame = async (req, res) => {
    try {
        // O req.body contém: id_paciente, id_ubs, id_tipo_exame, id_profissional, dt_agendamento e ds_status
        const novo = await Agendamento.criar(req.body);
        res.status(201).json(novo);
    } catch (err) {
        console.error("❌ Erro ao criar agendamento no servidor:", err.message);
        res.status(500).json({ error: err.message });
    }
};

// 3. ATUALIZAR STATUS (Realizado / Faltoso / Pendente)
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

// 4. BUSCAR DETALHES DE UM AGENDAMENTO (Prontuário Rápido)
exports.buscarDetalhe = async (req, res) => {
    const { id } = req.params;
    try {
        const dado = await Agendamento.buscarPorId(id);
        res.json(dado);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// 5. INTELIGÊNCIA DE VAGAS (Busca ocupação por horário)
exports.buscarVagasOcupadas = async (req, res) => {
    const { data, id_ubs, id_tipo_exame } = req.query;
    try {
        const rows = await Agendamento.contarVagasPorHorario(data, id_ubs, id_tipo_exame);
        
        // Converte o array de linhas do banco em um objeto de consulta rápida { "08:00": 2 }
        const ocupacao = {};
        rows.forEach(r => { 
            ocupacao[r.horario] = parseInt(r.total); 
        });
        
        res.json(ocupacao);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// 6. LISTAR UNIDADES DE SAÚDE (Para o Dropdown do Frontend)
exports.listarUBS = async (req, res) => {
    try {
        const unidades = await Agendamento.listarUBS();
        res.json(unidades);
    } catch (err) {
        console.error("❌ Erro ao buscar unidades UBS:", err.message);
        res.status(500).json({ error: "Erro ao buscar UBS: " + err.message });
    }
};