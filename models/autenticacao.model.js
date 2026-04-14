const pool = require('../config/db');

const Autenticacao = {
    // 1. Validar Login - Ajustado para dim_profissionais (plural)
    validarUsuario: async (login, senha) => {
        const query = `
            SELECT 
                l.id_login, 
                l.id_profissional, 
                p.ds_nome as nome_real 
            FROM dim_login l
            JOIN dim_profissionais p ON l.id_profissional = p.id_profissional
            WHERE l.ds_login = $1 AND l.ds_senha = $2 AND l.fl_ativo = 1`;
        
        try {
            const { rows } = await pool.query(query, [login, senha]);
            return rows[0]; 
        } catch (err) {
            console.error("❌ Erro na Query de Login:", err.message);
            throw err;
        }
    },

    // 2. Listar Profissões
    listarProfissoes: async () => {
        const query = 'SELECT id_profissao, ds_profissao FROM dim_profissao ORDER BY ds_profissao ASC';
        const { rows } = await pool.query(query);
        return rows;
    },

    // 3. Criar Novo Profissional e Login (Transação)
    registrarUsuario: async (dados) => {
        const client = await pool.connect();
        try {
            await client.query('BEGIN');

            // Primeiro: Insere em dim_profissionais
            const resProf = await client.query(
                `INSERT INTO dim_profissionais (ds_nome, nr_cpf, cd_registro, id_profissao) 
                 VALUES ($1, $2, $3, $4) RETURNING *`,
                [dados.nome, dados.usuario, dados.registro, dados.id_profissao]
            );

            const novoProfissional = resProf.rows[0];
            // Garante que pega o id independente de como o banco retorne
            const idProfissional = novoProfissional.id_profissional || novoProfissional.ID_PROFISSIONAL;

            // Segundo: Cria o Login vinculado em dim_login
            await client.query(
                `INSERT INTO dim_login (id_profissional, ds_login, ds_senha, fl_ativo) 
                 VALUES ($1, $2, $3, 1)`,
                [idProfissional, dados.usuario, dados.senha]
            );

            await client.query('COMMIT');
            return true;
        } catch (e) {
            await client.query('ROLLBACK');
            console.error("Erro detalhado no Model:", e.message);
            throw e;
        } finally {
            client.release();
        }
    }
};

module.exports = Autenticacao;