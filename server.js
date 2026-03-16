require('dotenv').config();
const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');

const app = express();
app.use(express.json());
app.use(cors()); 

// Configuração do Banco de Dados na Nuvem (Neon)
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

// 1. ROTA DE CADASTRO (POST)
// Agora o ID_PACIENTE é automático no banco, então não enviamos ele aqui!
app.post('/pacientes', async (req, res) => {
    const { nome, cpf, cns, nascimento, bairro } = req.body;
    
    // Note que não incluímos ID_PACIENTE no INSERT, o Neon cuida disso agora
    const query = `
        INSERT INTO DIM_PACIENTES (DS_NOME, DS_CPF, CD_CNS_SUS, DT_NASCIMENTO, DS_BAIRRO, DS_ENDERECO, DS_NUMERO, DS_CEP, DS_CIDADE, DS_UF)
        VALUES ($1, $2, $3, $4, $5, 'A definir', '0', '17120-000', 'Agudos', 'SP')
    `;
    
    try {
        await pool.query(query, [nome, cpf, cns, nascimento, bairro]);
        res.status(201).send("Paciente cadastrada com sucesso!");
    } catch (err) {
        console.error("Erro no cadastro:", err);
        res.status(500).send("Erro ao salvar no banco de dados.");
    }
});

// 2. ROTA DO DASHBOARD (GET)
// Busca a lista de pacientes para exibir na tabela
app.get('/dashboard-dados', async (req, res) => {
    try {
        const resultado = await pool.query(`
            SELECT ID_PACIENTE, DS_NOME, DS_CPF, DS_BAIRRO 
            FROM DIM_PACIENTES 
            ORDER BY ID_PACIENTE DESC
        `);
        res.json(resultado.rows);
    } catch (err) {
        console.error("Erro na busca:", err);
        res.status(500).send("Erro ao buscar dados para o dashboard.");
    }
});

// 3. ROTA DE EXCLUSÃO (DELETE)
// Remove uma paciente específica pelo ID
app.delete('/pacientes/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await pool.query('DELETE FROM DIM_PACIENTES WHERE ID_PACIENTE = $1', [id]);
        res.send("Paciente excluída com sucesso");
    } catch (err) {
        console.error("Erro ao excluir:", err);
        // Nota: Se a paciente tiver exames ou agendamentos vinculados, o banco pode bloquear a exclusão
        res.status(500).send("Erro ao excluir: verifique se há dependências vinculadas.");
    }
});

// 4. ROTA PARA LISTAR NOMES (Para o seletor de exames)
app.get('/lista-nomes-pacientes', async (req, res) => {
    try {
        const resultado = await pool.query('SELECT id_paciente, ds_nome FROM dim_pacientes ORDER BY ds_nome ASC');
        res.json(resultado.rows);
    } catch (err) {
        console.error("Erro na lista:", err.message);
        res.status(500).send("Erro ao carregar pacientes.");
    }
});

// 5. ROTA PARA REGISTRAR EXAME (POST)
app.post('/registrar-exame', async (req, res) => {
    // Recebemos os dados do formulário
    const { id_paciente, dt_realizacao, ds_resultado } = req.body;
    
    // Query adequada ao seu MER
    // Note: Usei ID_PACIENTE assumindo que ele é a sua Chave Estrangeira (FK)
    const query = `
        INSERT INTO FAT_EXAMES_FEITOS (ID_PACIENTE, DT_REALIZACAO, DS_RESULTADO)
        VALUES ($1, $2, $3)
    `;
    
    try {
        await pool.query(query, [id_paciente, dt_realizacao, ds_resultado]);
        res.status(201).send("Exame registrado com sucesso!");
    } catch (err) {
        // Se der erro, o console vai nos avisar exatamente qual coluna o banco não reconheceu
        console.error("ERRO NO BANCO:", err.message);
        res.status(500).send("Erro ao salvar: " + err.message);
    }
});

// 6. ROTA PARA LISTAR EXAMES AGENDADOS
app.get('/lista-agendamentos', async (req, res) => {
    try {
        // SQL unindo Agendamentos com Pacientes
        const query = `
            SELECT 
                a.ID_AGENDAMENTOS, 
                p.DS_NOME, 
                a.DT_AGENDAMENTO, 
                a.DS_PROCEDIMENTO
            FROM FAT_AGENDAMENTOS a
            JOIN DIM_PACIENTES p ON a.ID_PACIENTE = p.ID_PACIENTE
            ORDER BY a.DT_AGENDAMENTO ASC
        `;
        const resultado = await pool.query(query);
        res.json(resultado.rows);
    } catch (err) {
        console.error("Erro ao buscar agendamentos:", err.message);
        res.status(500).send("Erro ao carregar lista.");
    }
});

// 7. ROTA PARA CRIAR NOVO AGENDAMENTO (POST)
app.post('/agendar-exame', async (req, res) => {
    const { id_paciente, dt_agendamento, ds_status } = req.body;
    
    // Query seguindo fielmente o seu MER: ID_PACIENTE, DT_AGENDAMENTO e DS_STATUS
    const query = `
        INSERT INTO FAT_AGENDAMENTOS (ID_PACIENTE, DT_AGENDAMENTO, DS_STATUS)
        VALUES ($1, $2, $3)
    `;
    
    try {
        await pool.query(query, [id_paciente, dt_agendamento, ds_status]);
        res.status(201).send("Agendamento realizado com sucesso!");
    } catch (err) {
        console.error("ERRO AO AGENDAR NO TERMINAL:", err.message);
        res.status(500).send("Erro ao salvar: " + err.message);
    }
});

// Inicia o servidor na porta 3000
app.listen(3000, () => {
    console.log("🚀 Servidor da UBS Agudos rodando em http://localhost:3000");
});