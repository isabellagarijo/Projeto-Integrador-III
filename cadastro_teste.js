require('dotenv').config();
const { Pool } = require('pg');

// Configuração da conexão usando a URL do seu .env
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false // Necessário para conexões seguras no Neon
  }
});

async function cadastrarPacienteTeste() {
  const query = `
    INSERT INTO DIM_PACIENTES (
      ID_PACIENTE, DS_NOME, DT_NASCIMENTO, DS_CPF, CD_CNS_SUS, 
      DS_ENDERECO, DS_NUMERO, DS_BAIRRO, DS_CEP, DS_CIDADE, DS_UF
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
  `;

  const valores = [
    1, 
    'Maria da Silva', 
    '1985-05-20', 
    '123.456.789-00', 
    '700000000000001', 
    'Rua das Flores', 
    '123', 
    'Centro', 
    '17120-000', 
    'Agudos', 
    'SP'
  ];

  try {
    console.log("Iniciando cadastro na nuvem...");
    await pool.query(query, valores);
    console.log("✅ Paciente cadastrada com sucesso no Neon!");
  } catch (err) {
    console.error("❌ Erro ao cadastrar:", err.message);
  } finally {
    await pool.end();
  }
}

cadastrarPacienteTeste();