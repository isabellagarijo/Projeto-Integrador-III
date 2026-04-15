const express = require('express');
const router = express.Router();

// Importa o controller de pacientes para vincular às rotas
const pacientesController = require('../controllers/pacientes.controller');

/**
 * Rotas de Pacientes - UBS Agudos
 * Definição dos endpoints para gestão de cadastro, prontuário e inteligência de dados.
 */

// 1. Dashboard Principal: Lista todas as pacientes com dados completos
router.get('/lista-pacientes-completa', pacientesController.listarCompleta);

// 2. Filtros/Selects: Lista apenas nomes e IDs das pacientes
router.get('/lista-nomes-pacientes', pacientesController.listarNomes);

// 3. Prontuário Base: Detalhes cadastrais e histórico resumido
router.get('/paciente-detalhes/:id', pacientesController.buscarDetalhes);

// 4. Prontuário Avançado: Busca o histórico específico da tabela fat_exames_feitos
router.get('/api/paciente/:id/historico', pacientesController.obterHistorico);

// 5. Cadastro: Insere uma nova paciente no sistema
router.post('/cadastrar-paciente', pacientesController.cadastrar);

// 6. Edição: Atualiza dados de uma paciente existente
router.put('/editar-paciente/:id', pacientesController.editar);

// 7. Inteligência de Dados: Rota para os indicadores de Busca Ativa (KPIs)
router.get('/api/busca-ativa', pacientesController.getBuscaAtiva);

// Exporta o roteador para ser registrado no arquivo principal (server.js)
module.exports = router;