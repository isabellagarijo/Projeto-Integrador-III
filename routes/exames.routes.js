const express = require('express');
const router = express.Router();

// Importa o controller de exames para acessar a lógica de negócio
const examesController = require('../controllers/exames.controller');

/**
 * Rotas de Exames e Resultados - UBS Agudos
 */

// 1. Rota para buscar os tipos de exames (Ex: Papanicolaou)
router.get('/lista-exames-disponiveis', examesController.listarExamesDisponiveis);

// 2. Rota para registro rápido (confirmação na lista de chamada)
router.post('/registrar-exame', examesController.registrarExameSimples);

// 3. Rota principal para salvar resultado, anexo e agendar o retorno
router.post('/api/finalizar-exame-completo', examesController.finalizarExameCompleto);

// 4. Rota para verificar disponibilidade de horários para o retorno
router.get('/api/vagas-retorno', examesController.buscarVagasRetorno);

// Exporta as rotas para o servidor principal
module.exports = router;