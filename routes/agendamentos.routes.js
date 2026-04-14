const express = require('express');
const router = express.Router();

// Importa o controller de agendamentos para ter acesso às funções
const agendamentosController = require('../controllers/agendamentos.controller');

/**
 * Definição das Rotas de Agendamentos
 * Estas rotas correspondem aos endereços que o seu frontend (JS) chama.
 */

// 1. Rota para listar todos os agendamentos na Tabela de Chamada
router.get('/lista-agendamentos', agendamentosController.listarAgendamentos);

// 2. Rota para salvar um novo agendamento no banco
router.post('/agendar-exame', agendamentosController.agendarExame);

// 3. Rota para atualizar status (Confirmar presença ou marcar falta)
router.patch('/atualizar-status-agendamento/:id', agendamentosController.atualizarStatus);

// 4. Rota para buscar detalhes de um agendamento específico
router.get('/api/detalhe-agendamento/:id', agendamentosController.buscarDetalhe);

// 5. Rota para verificar a disponibilidade de vagas por horário no calendário
router.get('/api/vagas-ocupadas', agendamentosController.buscarVagasOcupadas);

// 6. Rota para carregar as unidades de saúde
router.get('/lista-ubs', agendamentosController.listarUBS);

// Exporta o roteador para ser usado no seu arquivo principal (app.js ou server.js)
module.exports = router;