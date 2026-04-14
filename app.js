const express = require('express');
const cors = require('cors');
require('dotenv').config();

// 1. IMPORTAÇÃO DAS ROTAS (Todas aqui no topo)
const pacientesRoutes = require('./routes/pacientes.routes');
const agendamentosRoutes = require('./routes/agendamentos.routes');
const examesRoutes = require('./routes/exames.routes');
const autenticacaoRoutes = require('./routes/autenticacao.routes'); // <-- Movido para cá

const app = express();

/**
 * CONFIGURAÇÕES E MIDDLEWARES
 */
app.use(cors());
app.use(express.json());

// Serve os arquivos estáticos (HTML, CSS, JS do frontend)
app.use(express.static(__dirname)); 

console.log("🛠️ Configurando rotas do Hub de Saúde - UBS Agudos...");

/**
 * REGISTRO DAS ROTAS
 * A ordem importa: as rotas devem vir ANTES do tratamento de erro 404
 */

app.use(pacientesRoutes);
app.use(agendamentosRoutes);
app.use(examesRoutes);
app.use(autenticacaoRoutes); // <-- Agora ele está na linha de montagem!

/**
 * TRATAMENTO DE ERROS GLOBAIS
 * Este deve ser SEMPRE o último middleware de rota
 */
app.use((req, res) => {
    res.status(404).json({ error: "Rota não encontrada no servidor da UBS." });
});

// 2. EXPORTAÇÃO (Sempre a última linha do arquivo)
module.exports = app;