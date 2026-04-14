const pool = require('../config/db');

const Exame = {
    // 1. Lista os tipos de exames disponíveis para o frontend
    listarTiposDisponiveis: async () => {
        const query = 'SELECT id_tipo_exame, ds_observacao FROM dim_exames_disponiveis ORDER BY ds_observacao ASC';
        const { rows } = await pool.query(query);
        return rows;
    },

    // 2. Finaliza o ciclo: Salva o exame realizado e agenda o retorno
    salvarResultadoERetorno: async (dados) => {
        const { id_agendamento, id_tipo_exame, id_paciente, dt_realizacao, dt_resultado, ds_resultado, dt_retorno } = dados;
        
        // Inicializamos o client como null para o bloco finally não quebrar
        let client = null;

        try {
            // Conversão e validação de tipos (Data Science: Garantindo integridade)
            const idAgendamentoInt = parseInt(id_agendamento);
            const idTipoExameInt = parseInt(id_tipo_exame);
            const idPacienteInt = parseInt(id_paciente);

            if (isNaN(idAgendamentoInt) || isNaN(idTipoExameInt) || isNaN(idPacienteInt)) {
                throw new Error("IDs inválidos recebidos (NaN). Verifique a seleção do paciente.");
            }

            client = await pool.connect();
            await client.query('BEGIN');

            // 1. Busca o id_profissional que realizou o agendamento original
            const resAgend = await client.query(
                'SELECT id_profissional FROM fat_agendamentos WHERE id_agendamentos = $1',
                [idAgendamentoInt]
            );

            if (resAgend.rows.length === 0) {
                throw new Error("Agendamento original não encontrado no banco.");
            }

            const id_profissional = resAgend.rows[0].id_profissional;

            // 2. Inserção na fat_exames_feitos (Tabela de Fatos do PI III)
            const queryExame = `
                INSERT INTO "fat_exames_feitos" 
                ("id_agendamentos", "id_tipo_exame", "id_paciente", "id_profissional", "dt_realizacao", "dt_resultado", "ds_resultado", "dt_retorno")
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`;
            
            await client.query(queryExame, [
                idAgendamentoInt, 
                idTipoExameInt, 
                idPacienteInt,
                id_profissional, 
                dt_realizacao, 
                dt_resultado, 
                ds_resultado, 
                dt_retorno
            ]);

            // 3. Atualiza o status do agendamento original para 'Concluído'
            await client.query(
                'UPDATE "fat_agendamentos" SET "ds_status" = $1 WHERE "id_agendamentos" = $2', 
                ['Concluído', idAgendamentoInt]
            );

            await client.query('COMMIT');
            return true;

        } catch (err) {
            if (client) await client.query('ROLLBACK');
            console.error("❌ Erro detalhado no Model Exame:", err.message);
            throw err;
        } finally {
            if (client) client.release();
        }
    },

    // 3. Inteligência de Vagas: Conta quantos retornos existem para cada horário
    contarOcupacaoRetorno: async (dataISO) => {
        const query = `
            SELECT TO_CHAR(dt_retorno, 'HH24:MI') as hr_retorno, COUNT(*) as qtd 
            FROM fat_exames_feitos 
            WHERE DATE(dt_retorno) = $1 
            GROUP BY hr_retorno`;
        const { rows } = await pool.query(query, [dataISO]);
        return rows;
    }
};

module.exports = Exame;