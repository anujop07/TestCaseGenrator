const express = require('express');
const router = express.Router();
const testcaseController = require('../controllers/testcase.controller');

router.post('/generate', testcaseController.generateTestcases);
router.get('/testcases-file', testcaseController.getTestcasesFile);

module.exports = router;
