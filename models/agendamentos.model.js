const pool = require('../config/db');

/**
 * Agendamento Model - Interação direta com FAT_AGENDAMENTOS e DIM_UBS
 */
const Agendamento = {
    // 1. Busca todos os agendamentos com dados da paciente (JOIN)
    // ADICIONADO: a.ID_PACIENTE e a.ID_TIPO_EXAME para que o resultado/retorno funcione!
    listarTudo: async () => {
        const query = `
            SELECT 
                a.ID_AGENDAMENTOS, 
                a.ID_PACIENTE,     -- Essencial para a tabela de fatos
                a.ID_TIPO_EXAME,   -- Essencial para saber qual exame foi feito
                a.DT_AGENDAMENTO, 
                a.DS_STATUS,
                p.DS_NOME, 
                p.DS_CPF, 
                p.DS_TELEFONE 
            FROM FAT_AGENDAMENTOS a
            JOIN DIM_PACIENTES p ON a.ID_PACIENTE = p.ID_PACIENTE
            ORDER BY a.DT_AGENDAMENTO DESC`;
        const { rows } = await pool.query(query);
        return rows;
    },

    // 2. Insere um novo agendamento
    criar: async (dados) => {
        const { id_paciente, id_ubs, id_tipo_exame, id_profissional, dt_agendamento, ds_status } = dados;
        const query = `
            INSERT INTO FAT_AGENDAMENTOS 
            (ID_PACIENTE, ID_UBS, ID_TIPO_EXAME, ID_PROFISSIONAL, DT_AGENDAMENTO, DS_STATUS) 
            VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`;
        
        const { rows } = await pool.query(query, [
            id_paciente, 
            id_ubs, 
            id_tipo_exame, 
            id_profissional,
            dt_agendamento, 
            ds_status
        ]);
        return rows[0];
    },

    // 3. Atualiza apenas o status
    atualizarStatus: async (id, status) => {
        const query = 'UPDATE FAT_AGENDAMENTOS SET DS_STATUS = $1 WHERE ID_AGENDAMENTOS = $2';
        return await pool.query(query, [status, id]);
    },

    // 4. Busca detalhes específicos
    buscarPorId: async (id) => {
        const query = `
            SELECT a.DT_AGENDAMENTO, a.ID_PACIENTE, p.DS_TELEFONE 
            FROM FAT_AGENDAMENTOS a
            JOIN DIM_PACIENTES p ON a.ID_PACIENTE = p.ID_PACIENTE
            WHERE a.ID_AGENDAMENTOS = $1`;
        const { rows } = await pool.query(query, [id]);
        return rows[0];
    },

    // 5. Conta vagas ocupadas
    contarVagasPorHorario: async (data, id_ubs, id_tipo_exame) => {
        let query = `
            SELECT 
                TO_CHAR(DT_AGENDAMENTO, 'HH24:MI') AS horario,
                COUNT(*) as total
            FROM FAT_AGENDAMENTOS
            WHERE DATE(DT_AGENDAMENTO) = $1 `;
        
        const params = [data];
        
        if (id_ubs) {
            params.push(id_ubs);
            query += `AND ID_UBS = $${params.length} `;
        }
        
        if (id_tipo_exame) {
            params.push(id_tipo_exame);
            query += `AND ID_TIPO_EXAME = $${params.length} `;
        }

        query += `GROUP BY horario`;
        
        const { rows } = await pool.query(query, params);
        return rows;
    },

    // 6. Lista UBS
    listarUBS: async () => {
        const query = 'SELECT id_ubs, nome_ubs, ds_bairro FROM DIM_UBS ORDER BY nome_ubs ASC';
        const { rows } = await pool.query(query);
        return rows;
    }
};

module.exports = Agendamento;