const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
require('dotenv').config();

const app = express();

// --- CONFIGURAÇÕES ---
app.use(cors());
app.use(express.json());

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
});

console.log("🛠️ Servidor UBS Agudos On-line");

// --- ROTAS DE PACIENTES ---

app.get('/lista-pacientes-completa', async (req, res) => {
    try {
        const query = `
            SELECT p.*, (SELECT MAX(DT_REALIZACAO) FROM FAT_EXAMES_FEITOS WHERE ID_PACIENTE = p.ID_PACIENTE) as ULTIMO_EXAME
            FROM DIM_PACIENTES p ORDER BY p.DS_NOME ASC`;
        const r = await pool.query(query);
        res.json(r.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/lista-nomes-pacientes', async (req, res) => {
    try {
        const r = await pool.query('SELECT ID_PACIENTE, DS_NOME FROM DIM_PACIENTES ORDER BY DS_NOME ASC');
        res.json(r.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/paciente-detalhes/:id', async (req, res) => {
    try {
        const p = await pool.query('SELECT * FROM DIM_PACIENTES WHERE ID_PACIENTE = $1', [req.params.id]);
        const e = await pool.query('SELECT * FROM FAT_AGENDAMENTOS WHERE ID_PACIENTE = $1 ORDER BY DT_AGENDAMENTO DESC', [req.params.id]);
        res.json({ info: p.rows[0], historico: e.rows });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/cadastrar-paciente', async (req, res) => {
    const { nome, dt_nascimento, cpf, nr_sus, telefone, email, nm_responsavel, ds_parentesco, tel_responsavel, endereco, numero, bairro, cep, cidade, uf, status_vital } = req.body;
    const q = `INSERT INTO DIM_PACIENTES 
        (DS_NOME, DT_NASCIMENTO, DS_CPF, CD_CNS_SUS, DS_TELEFONE, DS_EMAIL, 
        DS_NOME_RESPONSAVEL, DS_PARENTESCO_RESPONSAVEL, DS_CONTATO_RESPONSAVEL, 
        DS_ENDERECO, DS_NUMERO, DS_BAIRRO, DS_CEP, DS_CIDADE, DS_UF, DS_STATUS) 
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`;
    try {
        await pool.query(q, [nome, dt_nascimento, cpf, nr_sus, telefone, email, nm_responsavel, ds_parentesco, tel_responsavel, endereco, numero, bairro, cep, cidade || 'Agudos', uf || 'SP', status_vital || 'Ativa']);
        res.status(201).send("OK");
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// ROTA PARA REGISTRAR NOVO LOGIN
app.post('/api/registrar-login', async (req, res) => {
    const { usuario, senha, id_profissao, nome, registro } = req.body;

    try {
        const client = await pool.connect();
        try {
            await client.query('BEGIN');

            // 1. Inserção na DIM_PROFISSIONAIS usando suas colunas exatas
            const profQuery = `
                INSERT INTO DIM_PROFISSIONAIS (DS_NOME, DS_CPF, CD_REGISTRO, ID_PROFISSAO, DT_INSERIDO)
                VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
                RETURNING ID_PROFISSIONAL`;
            
            const profRes = await client.query(profQuery, [nome, usuario, registro, id_profissao]);
            const idProfissional = profRes.rows[0].id_profissional;

            // 2. Inserção na DIM_LOGIN vinculando ao ID_PROFISSIONAL recém-gerado
            const loginQuery = `
                INSERT INTO DIM_LOGIN (DS_LOGIN, DS_SENHA, FL_ATIVO, FL_ADMINISTRADOR, DT_INSERIDO, ID_PROFISSIONAL)
                VALUES ($1, $2, 1, 0, CURRENT_TIMESTAMP, $3)`;
            
            await client.query(loginQuery, [usuario, senha, idProfissional]);

            await client.query('COMMIT');
            res.status(201).json({ message: "Cadastro realizado com sucesso!" });
        } catch (err) {
            await client.query('ROLLBACK');
            throw err;
        } finally {
            client.release();
        }
    } catch (err) {
        console.error("Erro no Banco:", err.message);
        res.status(500).json({ error: "Erro ao salvar: " + err.message });
    }
});

app.put('/editar-paciente/:id', async (req, res) => {
    const { id } = req.params;
    const { nome, dt_nascimento, cpf, nr_sus, telefone, email, nm_responsavel, ds_parentesco, tel_responsavel, endereco, numero, bairro, cep, cidade, uf, status_vital } = req.body;
    const query = `
        UPDATE DIM_PACIENTES SET 
        DS_NOME=$1, DT_NASCIMENTO=$2, DS_CPF=$3, CD_CNS_SUS=$4, DS_TELEFONE=$5, DS_EMAIL=$6, 
        DS_NOME_RESPONSAVEL=$7, DS_PARENTESCO_RESPONSAVEL=$8, DS_CONTATO_RESPONSAVEL=$9, 
        DS_ENDERECO=$10, DS_NUMERO=$11, DS_BAIRRO=$12, DS_CEP=$13, DS_CIDADE=$14, DS_UF=$15,
        DS_STATUS=$16
        WHERE ID_PACIENTE=$17`;
    try {
        await pool.query(query, [nome, dt_nascimento, cpf, nr_sus, telefone, email, nm_responsavel, ds_parentesco, tel_responsavel, endereco, numero, bairro, cep, cidade, uf, status_vital, id]);
        res.json({ message: "Atualizado" });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- DEMAIS ROTAS ---
app.get('/lista-agendamentos', async (req, res) => {
    try {
        const query = `
            SELECT 
                a.ID_AGENDAMENTOS, 
                a.DT_AGENDAMENTO, 
                a.DS_STATUS,
                p.DS_NOME, 
                p.DS_CPF, 
                p.DS_TELEFONE 
            FROM FAT_AGENDAMENTOS a
            JOIN DIM_PACIENTES p ON a.ID_PACIENTE = p.ID_PACIENTE
            ORDER BY p.DS_NOME ASC`;
        
        const resultado = await pool.query(query);
        res.json(resultado.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- ROTAS DE AGENDAMENTOS E EXAMES ---
app.get('/api/busca-ativa', async (req, res) => {
    try {
        // 1. Estatísticas para os cards superiores
        const totalPacientes = await pool.query("SELECT COUNT(*) FROM DIM_PACIENTES WHERE DS_STATUS = 'Ativa'");
        const examesRealizados = await pool.query("SELECT COUNT(DISTINCT ID_PACIENTE) FROM FAT_EXAMES_FEITOS");
        
        // 2. Lista de Alerta (Busca Ativa)
        // Buscamos pacientes Ativas que:
        // - Ou têm agendamento como 'Faltoso' (usando LOWER para evitar erro de digitação)
        // - Ou NUNCA tiveram um agendamento (IS NULL)
        const queryLista = `
            SELECT DISTINCT p.ID_PACIENTE, p.DS_NOME, p.DS_TELEFONE, p.DS_BAIRRO
            FROM DIM_PACIENTES p
            LEFT JOIN FAT_AGENDAMENTOS a ON p.ID_PACIENTE = a.ID_PACIENTE
            WHERE p.DS_STATUS = 'Ativa'
            AND (LOWER(a.DS_STATUS) = 'faltoso' OR a.ID_PACIENTE IS NULL)
            ORDER BY p.DS_NOME ASC`;
            
        const listaAlerta = await pool.query(queryLista);

        res.json({
            stats: { 
                total: totalPacientes.rows[0].count, 
                cobertura: examesRealizados.rows[0].count 
            },
            pacientes: listaAlerta.rows
        });
    } catch (err) { 
        console.error(err.message);
        res.status(500).json({ error: err.message }); 
    }
});

app.post('/agendar-exame', async (req, res) => {
    // Adicionamos o id_ubs aqui, vindo do corpo da requisição (body)
    const { id_paciente, id_ubs, dt_agendamento, ds_status } = req.body;
    
    // Agora incluímos a coluna ID_UBS e o parâmetro $4 na query
    const q = `
        INSERT INTO FAT_AGENDAMENTOS (ID_PACIENTE, ID_UBS, DT_AGENDAMENTO, DS_STATUS) 
        VALUES ($1, $2, $3, $4)`;
    
    try {
        await pool.query(q, [id_paciente, id_ubs, dt_agendamento, ds_status || 'Pendente']);
        res.status(201).send("OK");
    } catch (err) {
        console.error("Erro ao inserir:", err.message);
        res.status(500).json({ error: err.message });
    }
});

app.patch('/atualizar-status-agendamento/:id', async (req, res) => {
    try {
        await pool.query('UPDATE FAT_AGENDAMENTOS SET DS_STATUS = $1 WHERE ID_AGENDAMENTOS = $2', [req.body.status, req.params.id]);
        res.send("OK");
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/registrar-exame', async (req, res) => {
    try {
        await pool.query('INSERT INTO FAT_EXAMES_FEITOS (ID_PACIENTE, DT_REALIZACAO, DS_RESULTADO) VALUES ($1, $2, $3)', [req.body.id_paciente, req.body.dt_realizacao, req.body.ds_resultado]);
        res.status(201).send("OK");
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- ROTA DE APOIO ---

app.get('/lista-ubs', async (req, res) => {
    try {
        const query = 'SELECT id_ubs, nome_ubs, ds_bairro FROM DIM_UBS ORDER BY nome_ubs ASC';
        const resultado = await pool.query(query);
        res.json(resultado.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- ROTA DE LOGIN ---
app.post('/api/login', async (req, res) => {
    const { usuario, senha } = req.body;

    try {
        // Busca na tabela DIM_LOGIN se existe o usuário e senha
        // Importante: FL_ATIVO garante que usuários desativados não entrem
        const query = `
            SELECT ID_LOGIN, DS_LOGIN, FL_ADMINISTRADOR 
            FROM DIM_LOGIN 
            WHERE DS_LOGIN = $1 AND DS_SENHA = $2 AND FL_ATIVO = 1`;
        
        const r = await pool.query(query, [usuario, senha]);

        if (r.rows.length > 0) {
            // Se encontrou, retorna os dados básicos
            res.json({
                message: "Acesso autorizado",
                id_login: r.rows[0].id_login,
                ds_login: r.rows[0].ds_login,
                admin: r.rows[0].fl_administrador
            });
        } else {
            res.status(401).json({ error: "Credenciais inválidas" });
        }
    // O corpo da rota permanece similar, mas a mensagem de erro fica mais específica
        } catch (err) {
            console.error(err.message);
            if (err.code === '23505') { // Código de erro do Postgres para violação de UNIQUE
                return res.status(400).json({ error: "Este CPF já possui um acesso cadastrado." });
            }
            res.status(500).json({ error: "Erro interno ao registrar login." });
        }
});

// Rota para buscar os tipos de exames disponíveis (Ex: Papanicolaou)
app.get('/lista-exames-disponiveis', async (req, res) => {
    try {
        const query = 'SELECT id_tipo_exame, ds_observacao FROM DIM_EXAMES_DISPONIVEIS ORDER BY ds_observacao ASC';
        const resultado = await pool.query(query);
        res.json(resultado.rows);
    } catch (err) {
        console.error("❌ Erro ao buscar tipos de exames:", err.message);
        res.status(500).json({ error: "Erro ao carregar lista de exames" });
    }
});

// Rota para carregar a lista de profissões no cadastro
app.get('/api/lista-profissoes', async (req, res) => {
    try {
        const r = await pool.query('SELECT ID_PROFISSAO, DS_PROFISSAO FROM DIM_PROFISSAO ORDER BY DS_PROFISSAO ASC');
        res.json(r.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// RETIRA HORÁRIOS LOTADOS DA GRADE DE AGENDAMENTOS
app.get('/api/detalhe-agendamento/:id', async (req, res) => {
    const query = `
        SELECT a.DT_AGENDAMENTO, p.DS_TELEFONE 
        FROM FAT_AGENDAMENTOS a
        JOIN DIM_PACIENTES p ON a.ID_PACIENTE = p.ID_PACIENTE
        WHERE a.ID_AGENDAMENTOS = $1`;
    const r = await pool.query(query, [req.params.id]);
    res.json(r.rows[0]);
});

// Rota para contar vagas ocupadas
app.get('/api/vagas-retorno', async (req, res) => {
    const { data } = req.query;
    const query = `
        SELECT HR_RETORNO, COUNT(*) as qtd 
        FROM FAT_EXAMES_FEITOS 
        WHERE DT_RETORNO = $1 
        GROUP BY HR_RETORNO`;
    const r = await pool.query(query, [data]);
    
    // Transforma o array em um objeto fácil para o JS ler: { "08:00": 2 }
    const mapa = {};
    r.rows.forEach(row => { mapa[row.hr_retorno.substring(0,5)] = parseInt(row.qtd); });
    res.json(mapa);
});

app.listen(3000, () => console.log("🚀 Server Agudos OK"));