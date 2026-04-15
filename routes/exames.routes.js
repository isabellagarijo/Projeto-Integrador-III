const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path'); // Necessário para manipular as extensões dos arquivos
const examesController = require('../controllers/exames.controller');

/**
 * CONFIGURAÇÃO DO MULTER (Storage Engine)
 * Garante que o arquivo mantenha a extensão original (ex: .pdf)
 */
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/'); // Define a pasta de destino
    },
    filename: function (req, file, cb) {
        // Gera um nome único: Timestamp + Número Aleatório + Extensão Original
        const extensao = path.extname(file.originalname);
        const nomeUnico = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, nomeUnico + extensao);
    }
});

const upload = multer({ storage: storage });

/**
 * Rotas de Exames e Resultados - UBS Agudos (PI III)
 */

// 1. GET: Lista os tipos de exames disponíveis
router.get('/lista-exames-disponiveis', examesController.listarExamesDisponiveis);

// 2. GET: Verifica horários disponíveis para o retorno
router.get('/api/vagas-retorno', examesController.buscarVagasRetorno);

// 3. POST: Registro simples
router.post('/registrar-exame', examesController.registrarExameSimples);

// 4. POST: Rota Principal com Upload de Arquivo
// O campo 'anexo' deve ser o mesmo nome usado no FormData do frontend
router.post('/api/exames/finalizar', upload.single('anexo'), examesController.salvarResultado);

module.exports = router;