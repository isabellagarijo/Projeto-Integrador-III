const pool = require('../config/db');

/**
 * Pacientes Model - Interação direta com DIM_PACIENTES, FAT_AGENDAMENTOS e FAT_EXAMES_FEITOS
 * SISMULHER - Versão Ajustada para PI III (Inteligência de Dados)
 */
const Paciente = {
    
    // 1. Dashboard: Lista pacientes e busca a data do último exame na tabela de fatos
    listarComUltimoExame: async () => {
        const query = `
            SELECT p.*, 
            (SELECT MAX(DT_REALIZACAO) FROM FAT_EXAMES_FEITOS WHERE ID_PACIENTE = p.ID_PACIENTE) as ULTIMO_EXAME
            FROM DIM_PACIENTES p 
            ORDER BY p.DS_NOME ASC`;
        const { rows } = await pool.query(query);
        return rows;
    },

    // 2. Selects: Lista apenas nomes e IDs
    listarNomes: async () => {
        const query = 'SELECT ID_PACIENTE, DS_NOME FROM DIM_PACIENTES ORDER BY DS_NOME ASC';
        const { rows } = await pool.query(query);
        return rows;
    },

    // 3. Demográficos: Busca dados de uma paciente específica
    buscarPorId: async (id) => {
        const query = 'SELECT * FROM DIM_PACIENTES WHERE ID_PACIENTE = $1';
        const { rows } = await pool.query(query, [id]);
        return rows[0];
    },

    // 4. Histórico de Exames (Prontuário): JOIN entre Fatos e Dimensão de Exames
    buscarHistoricoExames: async (id) => {
        const query = `
            SELECT 
                e.*, 
                d.ds_observacao as tipo_exame
            FROM fat_exames_feitos e
            JOIN dim_exames_disponiveis d ON e.id_tipo_exame = d.id_tipo_exame
            WHERE e.id_paciente = $1
            ORDER BY e.dt_realizacao DESC`;
        
        const { rows } = await pool.query(query, [id]);
        return rows;
    },

    // 5. Cadastro: Insere nova paciente (Default: Agudos/SP/Ativa)
    criar: async (dados) => {
        const { nome, dt_nascimento, cpf, nr_sus, telefone, email, nm_responsavel, ds_parentesco, tel_responsavel, endereco, numero, bairro, cep, cidade, uf, status_vital } = dados;
        const query = `INSERT INTO DIM_PACIENTES 
            (DS_NOME, DT_NASCIMENTO, DS_CPF, CD_CNS_SUS, DS_TELEFONE, DS_EMAIL, 
            DS_NOME_RESPONSAVEL, DS_PARENTESCO_RESPONSAVEL, DS_CONTATO_RESPONSAVEL, 
            DS_ENDERECO, DS_NUMERO, DS_BAIRRO, DS_CEP, DS_CIDADE, DS_UF, DS_STATUS) 
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16) RETURNING *`;
        
        const { rows } = await pool.query(query, [
            nome, dt_nascimento, cpf, nr_sus, telefone, email, 
            nm_responsavel, ds_parentesco, tel_responsavel, 
            endereco, numero, bairro, cep, 
            cidade || 'Agudos', uf || 'SP', status_vital || 'Ativa'
        ]);
        return rows[0];
    },

    // 6. Edição: Atualiza os dados cadastrais
    atualizar: async (id, dados) => {
        const { nome, dt_nascimento, cpf, nr_sus, telefone, email, nm_responsavel, ds_parentesco, tel_responsavel, endereco, numero, bairro, cep, cidade, uf, status_vital } = dados;
        const query = `
            UPDATE DIM_PACIENTES SET 
            DS_NOME=$1, DT_NASCIMENTO=$2, DS_CPF=$3, CD_CNS_SUS=$4, DS_TELEFONE=$5, DS_EMAIL=$6, 
            DS_NOME_RESPONSAVEL=$7, DS_PARENTESCO_RESPONSAVEL=$8, DS_CONTATO_RESPONSAVEL=$9, 
            DS_ENDERECO=$10, DS_NUMERO=$11, DS_BAIRRO=$12, DS_CEP=$13, DS_CIDADE=$14, DS_UF=$15,
            DS_STATUS=$16
            WHERE ID_PACIENTE=$17`;
        return await pool.query(query, [nome, dt_nascimento, cpf, nr_sus, telefone, email, nm_responsavel, ds_parentesco, tel_responsavel, endereco, numero, bairro, cep, cidade, uf, status_vital, id]);
    },

    // 7. Inteligência/KPIs: Dados para o dashboard de Busca Ativa
    obterDadosBuscaAtiva: async () => {
        // Busca o total de mulheres ativas na UBS
        const total = await pool.query("SELECT COUNT(*) FROM DIM_PACIENTES WHERE DS_STATUS = 'Ativa'");
        
        // Busca o total de mulheres que já realizaram exames
        const cobertura = await pool.query("SELECT COUNT(DISTINCT ID_PACIENTE) FROM FAT_EXAMES_FEITOS");

        // --- 🚀 CÁLCULO GLOBAL: MÉDIA EM DIA (Calcula para todas as concluídas, mesmo fora da lista) ---
        const queryMedia = `
            SELECT ROUND(AVG(EXTRACT(YEAR FROM AGE(p.DT_NASCIMENTO)))) as media
            FROM DIM_PACIENTES p
            INNER JOIN FAT_AGENDAMENTOS a ON p.ID_PACIENTE = a.ID_PACIENTE
            WHERE LOWER(a.DS_STATUS) = 'concluído'`;
        
        const resMedia = await pool.query(queryMedia);
        
        // --- 🚀 FILTRO DE RISCO: RETORNA APENAS QUEM PRECISA DE CONTATO ---
        const queryAlerta = `
            SELECT DISTINCT 
                p.ID_PACIENTE, 
                p.DS_NOME, 
                p.DS_TELEFONE, 
                p.DS_BAIRRO, 
                p.DT_NASCIMENTO,
                MAX(e.dt_realizacao) as dt_ultimo_exame, 
                a.DS_STATUS as DS_STATUS
            FROM DIM_PACIENTES p
            LEFT JOIN FAT_AGENDAMENTOS a ON p.ID_PACIENTE = a.ID_PACIENTE
            LEFT JOIN FAT_EXAMES_FEITOS e ON p.ID_PACIENTE = e.ID_PACIENTE
            WHERE p.DS_STATUS = 'Ativa'
            AND (LOWER(a.DS_STATUS) = 'faltoso' OR a.ID_PACIENTE IS NULL)
            GROUP BY p.ID_PACIENTE, p.DS_NOME, p.DS_TELEFONE, p.DS_BAIRRO, p.DT_NASCIMENTO, a.DS_STATUS
            ORDER BY p.DS_NOME ASC`;
            
        const listaPacientes = await pool.query(queryAlerta);

        return {
            total: total.rows[0].count,
            cobertura: cobertura.rows[0].count,
            media_idade_em_dia: resMedia.rows[0].media || 0, // Média global de quem está em dia
            pacientes: listaPacientes.rows // Lista filtrada apenas com as 4 pacientes de risco
        };
    }
};

module.exports = Paciente;