const debuggerService = require('../services/debugger.service');
const logger = require('../utils/logger');

class DebuggerController {
  async compareCode(req, res, next) {
    try {
      const { correctCode, wrongCode, language, numTestcases, fields } = req.body;

      // Validation
      if (!correctCode || !wrongCode) {
        return res.status(400).json({
          success: false,
          error: 'Both correct and wrong code are required'
        });
      }

      if (!language) {
        return res.status(400).json({
          success: false,
          error: 'Language is required'
        });
      }

      const testCount = parseInt(numTestcases) || 20;
      const inputFields = Array.isArray(fields) && fields.length
        ? fields
        : [{ type: 'int', count: 1, min: 1, max: 10 }];

      logger.info(`🔍 Comparing codes with ${testCount} testcases`);

      const result = await debuggerService.compareAndDebug(
        correctCode,
        wrongCode,
        language,
        testCount,
        inputFields
      );

      res.json(result);
    } catch (error) {
      logger.error('Error in compareCode:', error);
      next(error);
    }
  }
}

module.exports = new DebuggerController();
