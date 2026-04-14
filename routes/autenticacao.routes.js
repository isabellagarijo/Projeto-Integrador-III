const express = require('express');
const router = express.Router();
const autenticacaoController = require('../controllers/autenticacao.controller');

// Rota para o login
router.post('/login', autenticacaoController.login);

// Rota para carregar as profissões no Modal
router.get('/lista-profissoes', autenticacaoController.listarProfissoes);

// Rota para salvar o novo cadastro (A QUE ESTAVA FALTANDO!)
router.post('/registrar-login', autenticacaoController.registrarLogin);

module.exports = router;