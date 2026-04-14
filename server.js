// Importa a configuração do Express e das rotas
const app = require('./app');

/**
 * CONFIGURAÇÃO DO SERVIDOR
 * Define a porta de execução (preferencialmente vinda do .env ou 3000 por padrão)
 */
const PORT = process.env.PORT || 3000;

/**
 * INICIALIZAÇÃO
 * O método listen coloca o servidor da UBS Agudos on-line
 */
app.listen(PORT, () => {
    console.log(`
    =========================================
    🚀 SERVIDOR UBS AGUDOS ON-LINE
    📡 Porta: ${PORT}
    🏠 Endereço: http://localhost:${PORT}
    📈 Projeto: PI III - UNIVESP
    =========================================
    `);
});