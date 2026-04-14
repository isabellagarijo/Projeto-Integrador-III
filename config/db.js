const { Pool } = require('pg');
require('dotenv').config();

// Configuração centralizada da conexão com o banco de dados PostgreSQL
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { 
        rejectUnauthorized: false // Necessário para a conexão segura com o Neon.tech
    }
});

// Exporta o pool para ser utilizado pelos Models e Controllers
module.exports = pool;