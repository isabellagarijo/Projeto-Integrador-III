const express = require('express');
const cors = require('cors');
require('dotenv').config();

// Importação das Rotas Modulares
const pacientesRoutes = require('./routes/pacientes.routes');
const agendamentosRoutes = require('./routes/agendamentos.routes');
const examesRoutes = require('./routes/exames.routes');

const app = express();

/**
 * CONFIGURAÇÕES E MIDDLEWARES
 */

// Permite que o frontend acesse a API (essencial para o funcionamento do fetch)
app.use(cors());

// Permite que o Express entenda requisições com corpo em formato JSON
app.use(express.json());

// Log básico de inicialização técnica
console.log("🛠️ Configurando rotas do Hub de Saúde - UBS Agudos...");

/**
 * REGISTRO DAS ROTAS
 * Aqui o app.js conecta as URLs do navegador às lógicas de Controller/Model
 */

// Rotas relacionadas às pacientes e Busca Ativa
app.use(pacientesRoutes);

// Rotas relacionadas à agenda e marcação de exames
app.use(agendamentosRoutes);

// Rotas relacionadas aos resultados técnicos e agendamento de retorno
app.use(examesRoutes);

/**
 * TRATAMENTO DE ERROS GLOBAIS
 * Caso o frontend chame uma rota que não existe
 */
app.use((req, res) => {
    res.status(404).json({ error: "Rota não encontrada no servidor da UBS." });
});

// Exporta a configuração para que o server.js possa iniciar o servidor
module.exports = app;