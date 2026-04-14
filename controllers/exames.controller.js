// Importa o Model de Exames (o "braço" que mexe no banco)
const Exame = require('../models/exames.model');

/**
 * Exames Controller - UBS Agudos (PI III UNIVESP)
 */

// 1. Rota: GET /lista-exames-disponiveis
exports.listarExamesDisponiveis = async (req, res) => {
    try {
        const exames = await Exame.listarTiposDisponiveis();
        res.json(exames);
    } catch (err) {
        console.error("❌ Erro ao buscar tipos de exames:", err.message);
        res.status(500).json({ error: "Erro ao carregar lista de exames" });
    }
};

// 2. Rota: POST /registrar-exame (Confirmação rápida na lista)
exports.registrarExameSimples = async (req, res) => {
    try {
        // req.body: { id_paciente, dt_realizacao, ds_resultado }
        const novoFato = await Exame.registrarFatoExame(req.body);
        res.status(201).json(novoFato);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// 3. Rota: POST /api/finalizar-exame-completo (O formulário pesado)
exports.finalizarExameCompleto = async (req, res) => {
    try {
        // Chama o Model que faz o BEGIN/COMMIT (Transação)
        await Exame.salvarResultadoERetorno(req.body);
        res.status(201).json({ message: "Resultado e retorno registrados com sucesso!" });
    } catch (err) {
        console.error("❌ Erro ao finalizar exame completo:", err.message);
        res.status(500).json({ error: "Erro ao salvar resultado e retorno." });
    }
};

// 4. Rota: GET /api/vagas-retorno
exports.buscarVagasRetorno = async (req, res) => {
    const { data } = req.query;
    if (!data) return res.status(400).json({ error: "Data não informada" });

    try {
        const rows = await Exame.contarOcupacaoRetorno(data);
        
        // Transformamos o resultado do banco em um mapa fácil pro JS: { "08:00": 1 }
        const mapa = {};
        rows.forEach(row => { 
            if(row.hr_retorno) mapa[row.hr_retorno.substring(0,5)] = parseInt(row.qtd); 
        });
        
        res.json(mapa);
    } catch (err) {
        res.status(500).json({ error: "Erro ao buscar ocupação: " + err.message });
    }
};