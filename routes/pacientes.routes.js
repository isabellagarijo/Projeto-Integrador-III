const express = require('express');
const router = express.Router();

// Importa o controller de pacientes para vincular às rotas
const pacientesController = require('../controllers/pacientes.controller');

/**
 * Rotas de Pacientes - UBS Agudos
 * Aqui definimos os caminhos (endpoints) para gerenciar o cadastro e indicadores.
 */

// 1. Rota para carregar o dashboard principal (Lista Completa)
router.get('/lista-pacientes-completa', pacientesController.listarCompleta);

// 2. Rota para carregar apenas nomes (usada em filtros e selects)
router.get('/lista-nomes-pacientes', pacientesController.listarNomes);

// 3. Rota para buscar detalhes de uma paciente e seu histórico (Prontuário)
router.get('/paciente-detalhes/:id', pacientesController.buscarDetalhes);

// 4. Rota para cadastrar uma nova paciente no sistema
router.post('/cadastrar-paciente', pacientesController.cadastrar);

// 5. Rota para editar os dados de uma paciente existente
router.put('/editar-paciente/:id', pacientesController.editar);

// 6. Rota para os indicadores de Inteligência de Dados (Busca Ativa)
router.get('/api/busca-ativa', pacientesController.getBuscaAtiva);

// Exporta o roteador para ser registrado no arquivo principal do servidor
module.exports = router;