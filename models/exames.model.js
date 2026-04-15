const pool = require('../config/db');

const Exame = {
    // 1. Lista os tipos de exames disponíveis (Ex: Papanicolau, Mamografia)
    listarTiposDisponiveis: async () => {
        const query = 'SELECT id_tipo_exame, ds_observacao FROM dim_exames_disponiveis ORDER BY ds_observacao ASC';
        const { rows } = await pool.query(query);
        return rows;
    },

    // 2. Salva o resultado do exame e agenda o retorno
    salvarResultadoERetorno: async (dados) => {
        const { id_agendamento, id_tipo_exame, id_paciente, dt_realizacao, dt_resultado, ds_resultado, dt_retorno } = dados;
        
        let client = null;

        try {
            // Conversão de IDs para Integer (Garante que o Postgres não reclame de tipos)
            const idAgendamentoInt = parseInt(id_agendamento);
            const idTipoExameInt = parseInt(id_tipo_exame);
            const idPacienteInt = parseInt(id_paciente);

            if (isNaN(idAgendamentoInt) || isNaN(idTipoExameInt) || isNaN(idPacienteInt)) {
                throw new Error("IDs inválidos recebidos. Verifique os dados da paciente.");
            }

            client = await pool.connect();
            await client.query('BEGIN');

            // Busca o profissional que atendeu originalmente
            const resAgend = await client.query(
                'SELECT id_profissional FROM fat_agendamentos WHERE id_agendamentos = $1',
                [idAgendamentoInt]
            );

            if (resAgend.rows.length === 0) {
                throw new Error("Agendamento original não encontrado.");
            }

            const id_profissional = resAgend.rows[0].id_profissional;

            // Inserção na fat_exames_feitos (Usando ds_resultado para o texto ou link do PDF)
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

            // Atualiza o agendamento original para 'Concluído'
            await client.query(
                'UPDATE "fat_agendamentos" SET "ds_status" = $1 WHERE "id_agendamentos" = $2', 
                ['Concluído', idAgendamentoInt]
            );

            await client.query('COMMIT');
            return true;

        } catch (err) {
            if (client) await client.query('ROLLBACK');
            console.error("❌ Erro no Model Exame:", err.message);
            throw err;
        } finally {
            if (client) client.release();
        }
    },

    // 3. Busca Ativa: Lista exames que possuem retorno agendado para o futuro
    listarRetornosPendentes: async () => {
        const query = `
            SELECT 
                p.DS_NOME, 
                e.dt_retorno, 
                e.ds_resultado,
                d.ds_observacao as tipo_exame
            FROM fat_exames_feitos e
            JOIN dim_pacientes p ON e.id_paciente = p.id_paciente
            JOIN dim_exames_disponiveis d ON e.id_tipo_exame = d.id_tipo_exame
            WHERE e.dt_retorno >= CURRENT_DATE
            ORDER BY e.dt_retorno ASC`;
        const { rows } = await pool.query(query);
        return rows;
    },

    // 4. Inteligência de Vagas: Agrupa retornos por horário para o dashboard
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