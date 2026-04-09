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

// Teste de conexão
pool.query('SELECT NOW()', (err) => {
    if (err) console.error("❌ ERRO NO BANCO NEON:", err.message);
    else console.log("✅ Conexão com o Neon OK!");
});

// --- ROTA 1: LISTA DE CHAMADA (AGENDAMENTOS) ---
app.get('/lista-agendamentos', async (req, res) => {
    try {
        const query = `
            SELECT 
                a.ID_AGENDAMENTOS, 
                a.ID_PACIENTE, 
                p.DS_NOME, 
                a.DT_AGENDAMENTO, 
                a.DS_STATUS 
            FROM FAT_AGENDAMENTOS a 
            JOIN DIM_PACIENTES p ON a.ID_PACIENTE = p.ID_PACIENTE 
            ORDER BY a.DT_AGENDAMENTO ASC`;
        const resultado = await pool.query(query);
        res.json(resultado.rows);
    } catch (err) {
        console.error("Erro nos agendamentos:", err.message);
        res.status(500).json({ error: err.message });
    }
});

// --- ROTA 2: GESTÃO DE PACIENTES (DASHBOARD) ---
app.get('/lista-pacientes-completa', async (req, res) => {
    try {
        const query = 'SELECT ID_PACIENTE, DS_NOME, DS_CPF, DS_BAIRRO, DS_TELEFONE FROM DIM_PACIENTES ORDER BY DS_NOME ASC';
        const resultado = await pool.query(query);
        res.json(resultado.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- ROTA 3: BUSCA ATIVA (KPIs + ALERTAS) ---
app.get('/api/busca-ativa', async (req, res) => {
    try {
        const totalP = await pool.query('SELECT COUNT(*) FROM DIM_PACIENTES');
        const realizados = await pool.query("SELECT COUNT(*) FROM FAT_AGENDAMENTOS WHERE DS_STATUS = 'Realizado'");
        
        const query = `
            SELECT p.ID_PACIENTE, p.DS_NOME, p.DS_TELEFONE, p.DS_BAIRRO, a.DS_STATUS 
            FROM DIM_PACIENTES p
            JOIN FAT_AGENDAMENTOS a ON p.ID_PACIENTE = a.ID_PACIENTE
            WHERE a.DS_STATUS = 'Faltoso' OR a.DT_AGENDAMENTO < CURRENT_DATE - INTERVAL '1 year'`;
            
        const criticas = await pool.query(query);
        res.json({
            stats: { 
                total: totalP.rows[0].count, 
                cobertura: realizados.rows[0].count 
            },
            pacientes: criticas.rows
        });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// ROTA DE DETALHES (Agora com campos de responsável e status vital)
app.get('/paciente-detalhes/:id', async (req, res) => {
    const { id } = req.params;
    try {
        const paciente = await pool.query('SELECT * FROM DIM_PACIENTES WHERE ID_PACIENTE = $1', [id]);
        const exames = await pool.query(`
            SELECT a.*, p.DS_NOME 
            FROM FAT_AGENDAMENTOS a 
            JOIN DIM_PACIENTES p ON a.ID_PACIENTE = p.ID_PACIENTE 
            WHERE a.ID_PACIENTE = $1 ORDER BY a.DT_AGENDAMENTO DESC`, [id]);
        
        res.json({ info: paciente.rows[0], historico: exames.rows });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// ROTA DE EDIÇÃO BLINDADA
app.put('/editar-paciente/:id', async (req, res) => {
    const { id } = req.params;
    // Extraímos os dados garantindo que nenhum venha como 'undefined' (trocamos por null se necessário)
    const { 
        nome, dt_nascimento, cpf, nr_sus, telefone, email, 
        nm_responsavel, ds_parentesco, tel_responsavel, 
        endereco, numero, bairro, cep, cidade, uf, status_vital 
    } = req.body;

    const query = `
        UPDATE DIM_PACIENTES SET 
        DS_NOME=$1, DT_NASCIMENTO=$2, DS_CPF=$3, CD_CNS_SUS=$4, DS_TELEFONE=$5, DS_EMAIL=$6, 
        DS_NOME_RESPONSAVEL=$7, DS_PARENTESCO_RESPONSAVEL=$8, DS_CONTATO_RESPONSAVEL=$9, 
        DS_ENDERECO=$10, DS_NUMERO=$11, DS_BAIRRO=$12, DS_CEP=$13, DS_CIDADE=$14, DS_UF=$15,
        DS_STATUS=$16
        WHERE ID_PACIENTE=$17`;

    const valores = [
        nome || null, dt_nascimento || null, cpf || null, nr_sus || null, 
        telefone || null, email || null, nm_responsavel || null, 
        ds_parentesco || null, tel_responsavel || null, 
        endereco || null, numero || null, bairro || null, 
        cep || null, cidade || 'Agudos', uf || 'SP', 
        status_vital || 'Ativa', id
    ];

    try {
        await pool.query(query, valores);
        res.json({ message: "Dados atualizados com sucesso!" });
    } catch (err) {
        console.error("❌ ERRO NO SQL DE EDIÇÃO:", err.message); // Veja o erro real no terminal!
        res.status(500).json({ error: "Erro ao atualizar: " + err.message });
    }
});

// --- ROTA 5: CADASTRO DE PACIENTE ---
app.post('/cadastrar-paciente', async (req, res) => {
    const { 
        nome, dt_nascimento, cpf, nr_sus, telefone, email, 
        nm_responsavel, ds_parentesco, tel_responsavel, 
        endereco, numero, bairro, cep, cidade, uf 
    } = req.body;

    const query = `
        INSERT INTO DIM_PACIENTES 
        (DS_NOME, DT_NASCIMENTO, DS_CPF, CD_CNS_SUS, DS_TELEFONE, DS_EMAIL, 
         DS_NOME_RESPONSAVEL, DS_PARENTESCO_RESPONSAVEL, DS_CONTATO_RESPONSAVEL, 
         DS_ENDERECO, DS_NUMERO, DS_BAIRRO, DS_CEP, DS_CIDADE, DS_UF) 
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)`;

    try {
        await pool.query(query, [nome, dt_nascimento, cpf, nr_sus, telefone, email, nm_responsavel, ds_parentesco, tel_responsavel, endereco, numero, bairro, cep, cidade, uf]);
        res.status(201).json({ message: "Sucesso!" });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- ROTA 6: AGENDAR EXAME ---
app.post('/agendar-exame', async (req, res) => {
    const { id_paciente, dt_agendamento, ds_status } = req.body;
    try {
        await pool.query('INSERT INTO FAT_AGENDAMENTOS (ID_PACIENTE, DT_AGENDAMENTO, DS_STATUS) VALUES ($1, $2, $3)', [id_paciente, dt_agendamento, ds_status]);
        res.status(201).json({ message: "Agendado!" });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- ROTA 7: NOMES PARA SELECT ---
app.get('/lista-nomes-pacientes', async (req, res) => {
    try {
        const resultado = await pool.query('SELECT ID_PACIENTE, DS_NOME FROM DIM_PACIENTES ORDER BY DS_NOME ASC');
        res.json(resultado.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- ROTA 8: ATUALIZAR STATUS ---
app.patch('/atualizar-status-agendamento/:id', async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    try {
        await pool.query('UPDATE FAT_AGENDAMENTOS SET DS_STATUS = $1 WHERE ID_AGENDAMENTOS = $2', [status, id]);
        res.json({ message: "Status atualizado!" });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- ROTA 9: REGISTRAR REALIZAÇÃO ---
app.post('/registrar-exame', async (req, res) => {
    const { id_paciente, dt_realizacao, ds_resultado } = req.body;
    try {
        await pool.query('INSERT INTO FAT_EXAMES_FEITOS (ID_PACIENTE, DT_REALIZACAO, DS_RESULTADO) VALUES ($1, $2, $3)', [id_paciente, dt_realizacao, ds_resultado]);
        res.status(201).json({ message: "Registrado!" });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- ROTA 10: REMOVER ERRO ---
app.delete('/remover-exame-errado/:idPaciente', async (req, res) => {
    const { idPaciente } = req.params;
    try {
        await pool.query('DELETE FROM FAT_EXAMES_FEITOS WHERE ID_PACIENTE = $1 AND DT_REALIZACAO = CURRENT_DATE', [idPaciente]);
        res.json({ message: "Removido!" });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

const PORT = 3000;
app.listen(PORT, () => console.log(`🚀 Servidor pronto em http://localhost:${PORT}`));