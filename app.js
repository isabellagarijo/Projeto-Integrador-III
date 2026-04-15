const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

// 1. IMPORTAÇÃO DAS ROTAS
const pacientesRoutes = require('./routes/pacientes.routes');
const agendamentosRoutes = require('./routes/agendamentos.routes');
const examesRoutes = require('./routes/exames.routes');
const autenticacaoRoutes = require('./routes/autenticacao.routes');

const app = express();

/**
 * CONFIGURAÇÕES E MIDDLEWARES
 */
app.use(cors());
app.use(express.json());
// Middleware extra para processar dados de formulários simples (bom ter por segurança)
app.use(express.urlencoded({ extended: true }));

/**
 * SERVIR ARQUIVOS ESTÁTICOS
 */

// 1. Servir a pasta 'uploads' como pública (CRUCIAL para abrir os PDFs no navegador)
// Quando você acessar http://localhost:3000/uploads/arquivo.pdf, o Express saberá onde buscar.
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// 2. Servir os arquivos do frontend (HTML, CSS, JS do cliente)
// Colocamos por último para não dar conflito com as rotas da API
app.use(express.static(path.join(__dirname))); 

console.log("🛠️ Configurando rotas do Hub de Saúde - UBS Agudos...");

/**
 * REGISTRO DAS ROTAS DA API
 */
app.use(pacientesRoutes);
app.use(agendamentosRoutes);
app.use(examesRoutes);
app.use(autenticacaoRoutes);

/**
 * TRATAMENTO DE ERROS GLOBAIS
 */
app.use((req, res) => {
    res.status(404).json({ error: "Rota não encontrada no servidor da UBS Agudos." });
});

// 2. EXPORTAÇÃO
module.exports = app;