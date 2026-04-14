const pool = require('../config/db');

/**
 * Exames Model - Gerencia a tabela de Dimensão (Tipos) e Fatos (Resultados)
 */
const Exame = {
    // 1. Lista os tipos de exames cadastrados na rede (Ex: Papanicolaou)
    listarTiposDisponiveis: async () => {
        const query = 'SELECT id_tipo_exame, ds_observacao FROM DIM_EXAMES_DISPONIVEIS ORDER BY ds_observacao ASC';
        const { rows } = await pool.query(query);
        return rows;
    },

    // 2. Registra a execução de um exame (Fato)
    registrarFatoExame: async (dados) => {
        const { id_paciente, id_agendamento, dt_realizacao, ds_resultado } = dados;
        const query = `
            INSERT INTO FAT_EXAMES_FEITOS (ID_PACIENTE, ID_AGENDAMENTO, DT_REALIZACAO, DS_RESULTADO) 
            VALUES ($1, $2, $3, $4) RETURNING *`;
        const { rows } = await pool.query(query, [id_paciente, id_agendamento, dt_realizacao, ds_resultado]);
        return rows[0];
    },

    // 3. Finaliza o ciclo com resultado e data de retorno (Usa transação para garantir integridade)
    salvarResultadoERetorno: async (dados) => {
        const { id_agendamento, dt_realizacao, dt_resultado, ds_resultado, dt_retorno, id_profissional } = dados;
        
        // Iniciamos uma transação no banco Neon
        const client = await pool.connect();
        try {
            await client.query('BEGIN');

            // Insere ou atualiza o fato do exame com o resultado
            const queryExame = `
                INSERT INTO FAT_EXAMES_FEITOS 
                (ID_AGENDAMENTO, DT_REALIZACAO, DT_RESULTADO, DS_RESULTADO, DT_RETORNO, ID_PROFISSIONAL)
                VALUES ($1, $2, $3, $4, $5, $6)`;
            await client.query(queryExame, [id_agendamento, dt_realizacao, dt_resultado, ds_resultado, dt_retorno, id_profissional]);

            // Atualiza o agendamento original para 'Concluído'
            await client.query('UPDATE FAT_AGENDAMENTOS SET DS_STATUS = $1 WHERE ID_AGENDAMENTOS = $2', ['Concluído', id_agendamento]);

            await client.query('COMMIT');
            return true;
        } catch (err) {
            await client.query('ROLLBACK');
            throw err;
        } finally {
            client.release();
        }
    },

    // 4. Agrega a quantidade de retornos agendados por horário (Inteligência de Vagas)
    contarOcupacaoRetorno: async (dataISO) => {
        const query = `
            SELECT TO_CHAR(DT_RETORNO, 'HH24:MI') as hr_retorno, COUNT(*) as qtd 
            FROM FAT_EXAMES_FEITOS 
            WHERE DATE(DT_RETORNO) = $1 
            GROUP BY hr_retorno`;
        const { rows } = await pool.query(query, [dataISO]);
        return rows;
    }
};

module.exports = Exame;