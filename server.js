const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Configuração do Banco Neon
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
});

console.log("🛠️ Iniciando Servidor da UBS Agudos...");

// 1. TESTE DE CONEXÃO INICIAL
pool.query('SELECT NOW()', (err, res) => {
    if (err) {
        console.error("❌ ERRO AO CONECTAR NO NEON:", err.message);
    } else {
        console.log("✅ Conexão com o Neon estabelecida com sucesso!");
    }
});

// 2. ROTA PARA LISTAR PACIENTES (Para os seletores)
app.get('/lista-nomes-pacientes', async (req, res) => {
    try {
        const resultado = await pool.query('SELECT ID_PACIENTE, DS_NOME FROM DIM_PACIENTES ORDER BY DS_NOME ASC');
        res.json(resultado.rows);
    } catch (err) {
        res.status(500).send("Erro ao buscar pacientes: " + err.message);
    }
});

// 3. ROTA PARA LISTAR AGENDAMENTOS (Visualização)
app.get('/lista-agendamentos', async (req, res) => {
    try {
        const query = `
            SELECT 
                a.ID_AGENDAMENTOS, 
                a.ID_PACIENTE, -- ADICIONE ESTA LINHA AQUI!
                p.DS_NOME, 
                a.DT_AGENDAMENTO, 
                a.DS_STATUS 
            FROM FAT_AGENDAMENTOS a 
            JOIN DIM_PACIENTES p ON a.ID_PACIENTE = p.ID_PACIENTE 
            ORDER BY a.DT_AGENDAMENTO ASC`;
        const resultado = await pool.query(query);
        res.json(resultado.rows);
    } catch (err) {
        res.status(500).send("Erro ao buscar agendamentos: " + err.message);
    }
});

// 4. ROTA PARA AGENDAR EXAME (O que deu erro de id_ubs antes)
app.post('/agendar-exame', async (req, res) => {
    const { id_paciente, dt_agendamento, ds_status } = req.body;
    try {
        await pool.query(
            'INSERT INTO FAT_AGENDAMENTOS (ID_PACIENTE, DT_AGENDAMENTO, DS_STATUS) VALUES ($1, $2, $3)',
            [id_paciente, dt_agendamento, ds_status]
        );
        res.status(201).send("Agendamento salvo!");
    } catch (err) {
        console.error("ERRO NO INSERT AGENDAMENTO:", err.message);
        res.status(500).send(err.message);
    }
});

// 5. ROTA PARA REGISTRAR EXAME REALIZADO (O que já estava funcionando)
app.post('/registrar-exame', async (req, res) => {
    const { id_paciente, dt_realizacao, ds_resultado } = req.body;
    try {
        await pool.query(
            'INSERT INTO FAT_EXAMES_FEITOS (ID_PACIENTE, DT_REALIZACAO, DS_RESULTADO) VALUES ($1, $2, $3)',
            [id_paciente, dt_realizacao, ds_resultado]
        );
        res.status(201).send("Exame realizado registrado!");
    } catch (err) {
        console.error("ERRO NO INSERT EXAME:", err.message);
        res.status(500).send(err.message);
    }
});

// Confirmação de realização do exame (Rota para atualizar o status do agendamento)
app.patch('/atualizar-status-agendamento/:id', async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    try {
        await pool.query(
            'UPDATE FAT_AGENDAMENTOS SET DS_STATUS = $1 WHERE ID_AGENDAMENTOS = $2',
            [status, id]
        );
        res.send("Status atualizado com sucesso!");
    } catch (err) {
        console.error(err.message);
        res.status(500).send("Erro ao atualizar status.");
    }
});

// Rota para remover um registro de exame (caso tenha sido erro)
app.delete('/remover-exame-errado/:idPaciente', async (req, res) => {
    const { idPaciente } = req.params;
    try {
        // Remove o registro mais recente daquele paciente para limpar os dados
        await pool.query(
            'DELETE FROM FAT_EXAMES_FEITOS WHERE ID_PACIENTE = $1 AND DT_REALIZACAO = CURRENT_DATE',
            [idPaciente]
        );
        res.send("Registro removido.");
    } catch (err) {
        res.status(500).send(err.message);
    }
});

// Rota COMPLETA para o Dashboard
app.get('/lista-pacientes-completa', async (req, res) => {
    try {
        const query = 'SELECT ID_PACIENTE, DS_NOME, NR_CPF, DS_BAIRRO FROM DIM_PACIENTES ORDER BY DS_NOME ASC';
        const resultado = await pool.query(query);
        console.log("Dados enviados para o Dashboard:", resultado.rows.length); // Log para você ver no VS Code
        res.json(resultado.rows);
    } catch (err) {
        res.status(500).send(err.message);
    }
});

// LIGA O SERVIDOR
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`🚀 Servidor rodando em http://localhost:${PORT}`);
    console.log("Aguardando conexões...");
});