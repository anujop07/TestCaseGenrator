const express = require('express');
const router = express.Router();
const debuggerController = require('../controllers/debugger.controller');

router.post('/compare', debuggerController.compareCode);

module.exports = router;
