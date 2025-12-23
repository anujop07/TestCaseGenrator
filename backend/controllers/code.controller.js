const dockerService = require('../services/docker.service');
const logger = require('../utils/logger');

class CodeController {
  async executeCode(req, res, next) {
    try {
      const { language, code, input } = req.body;

      if (!language || !code) {
        return res.status(400).json({
          success: false,
          error: 'Language and code are required'
        });
      }

      logger.info(`Executing ${language} code`);
      const result = await dockerService.executeCode(language, code, input || '');

      res.json({
        success: result.success,
        output: result.output,
        error: result.error
      });
    } catch (error) {
      logger.error('Execution error:', error);
      next(error);
    }
  }

  async healthCheck(req, res) {
    res.json({ status: 'ok', message: 'Code execution service is running' });
  }
}

module.exports = new CodeController();