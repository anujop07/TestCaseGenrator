const express = require('express');
const router = express.Router();
const codeController = require('../controllers/code.controller');

router.post('/execute', codeController.executeCode);
router.get('/health', codeController.healthCheck);

module.exports = router;
