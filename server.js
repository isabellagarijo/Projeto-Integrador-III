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

// 4. ROTA PARA LISTAR NOMES DAS PACIENTES (Corrigida)
app.get('/lista-nomes-pacientes', async (req, res) => {
    try {
        // Buscamos as colunas exatamente como estão no seu MER
        // Se o Neon der erro, tente remover as aspas duplas
        const resultado = await pool.query('SELECT ID_PACIENTE, DS_NOME FROM DIM_PACIENTES ORDER BY DS_NOME ASC');
        res.json(resultado.rows);
    } catch (err) {
        console.error("Erro na rota de nomes:", err);
        res.status(500).send("Erro ao buscar nomes das pacientes.");
    }
});

// 5. ROTA PARA REGISTRAR EXAME (POST)
app.post('/registrar-exame', async (req, res) => {
    const { id_paciente, dt_exame, ds_tipo } = req.body;
    
    // Alinhado com o seu MER: ID_PACIENTE (FK), DT_EXAME e DS_TIPO_EXAME
    const query = `
        INSERT INTO FAT_EXAMES_FEITOS (ID_PACIENTE, DT_EXAME, DS_TIPO_EXAME)
        VALUES ($1, $2, $3)
    `;
    
    try {
        await pool.query(query, [id_paciente, dt_exame, ds_tipo]);
        res.status(201).send("Exame registrado com sucesso!");
    } catch (err) {
        console.error("Erro ao registrar exame:", err);
        res.status(500).send("Erro no servidor ao salvar exame.");
    }
});

// Inicia o servidor na porta 3000
app.listen(3000, () => {
    console.log("🚀 Servidor da UBS Agudos rodando em http://localhost:3000");
});