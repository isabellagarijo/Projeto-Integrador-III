// Importa o Model de Exames
const Exame = require('../models/exames.model');

/**
 * Exames Controller - UBS Agudos (PI III UNIVESP)
 * Sincronizado com exames.routes.js e exames.js
 */

// 1. GET: Carrega os tipos de exames para o Select
exports.listarExamesDisponiveis = async (req, res) => {
    try {
        const exames = await Exame.listarTiposDisponiveis();
        res.json(exames);
    } catch (err) {
        console.error("❌ Erro ao buscar tipos de exames:", err.message);
        res.status(500).json({ error: "Erro ao carregar lista de exames" });
    }
};

// 2. POST: Salva Resultado, Agenda Retorno e Processa o Arquivo
exports.salvarResultado = async (req, res) => {
    try {
        // req.body contém os campos de texto vindos do FormData
        const dados = req.body;

        // "VACINA" CONTRA BARRAS DO WINDOWS
        if (req.file) {
            console.log("📂 Arquivo recebido pelo Multer:", req.file.filename);
            
            // Transformamos 'uploads\arquivo.pdf' em 'uploads/arquivo.pdf'
            // Isso garante que o pacientes.js consiga abrir o link em qualquer navegador
            const caminhoWeb = req.file.path.replace(/\\/g, '/');
            dados.ds_resultado = caminhoWeb; 
        } else {
            // Se não houve arquivo, mantemos o texto das observações (se houver)
            dados.ds_resultado = dados.ds_resultado || "Resultado lançado sem anexo digital.";
        }

        // Chamada ao Model para executar a transação (Update Agendamento + Insert Exame + Insert Retorno)
        await Exame.salvarResultadoERetorno(dados);
        
        res.status(201).json({ 
            message: "Exame finalizado e retorno agendado com sucesso!",
            caminho_salvo: dados.ds_resultado 
        });
    } catch (err) {
        console.error("❌ Erro na transação de finalização:", err.message);
        res.status(500).json({ error: "Erro ao processar dados no banco: " + err.message });
    }
};

// 3. GET: Busca ocupação de horários para a aba de Retorno
exports.buscarVagasRetorno = async (req, res) => {
    const { data } = req.query;
    if (!data) return res.status(400).json({ error: "Data é obrigatória para consulta de vagas." });

    try {
        const rows = await Exame.contarOcupacaoRetorno(data);
        
        // Data Science: Mapeamento de frequências para o frontend desabilitar horários lotados
        const mapaVagas = {};
        rows.forEach(row => { 
            if(row.hr_retorno) {
                // Remove os segundos (HH:MM:SS -> HH:MM)
                const horaSimples = row.hr_retorno.substring(0, 5);
                mapaVagas[horaSimples] = parseInt(row.qtd); 
            }
        });
        
        res.json(mapaVagas);
    } catch (err) {
        console.error("❌ Erro ao buscar vagas de retorno:", err.message);
        res.status(500).json({ error: "Erro interno ao processar vagas." });
    }
};

// 4. POST: Registro simples (Coleta do exame)
exports.registrarExameSimples = async (req, res) => {
    try {
        const novoFato = await Exame.registrarFatoExame(req.body);
        res.status(201).json(novoFato);
    } catch (err) {
        console.error("❌ Erro no registro simples:", err.message);
        res.status(500).json({ error: err.message });
    }
};