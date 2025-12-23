const testcaseService = require('../services/testcase.service');
const logger = require('../utils/logger');

class TestcaseController {
  /**
   * POST /api/testcases
   * Generates random testcases based on the given configuration.
   */
  async generateTestcases(req, res, next) {
    try {
      const { numTestcases, fields, singleFile } = req.body || {};

      // ✅ Validation and fallbacks
      const testCount = Number(numTestcases) > 0 ? Number(numTestcases) : 1;
      const inputFields = Array.isArray(fields) && fields.length
        ? fields
        : [{ type: 'int', count: 1, min: 1, max: 10 }];
      const isSingleFile = singleFile === undefined ? true : Boolean(singleFile);

      logger.info(`🔹 Generating ${testCount} testcase(s) (singleFile: ${isSingleFile})`);

      // ✅ Generate testcases using the service
      const result = await testcaseService.generateTestcases(testCount, inputFields, isSingleFile);

      res.status(200).json({
        ok: true,
        message: 'Testcases generated successfully',
        result,
      });
    } catch (error) {
      logger.error('❌ Error generating testcases:', error);
      res.status(500).json({
        ok: false,
        error: 'Failed to generate testcases',
        details: error.message,
      });
      next(error);
    }
  }

  /**
   * GET /api/testcases/file
   * Returns the contents of the last generated testcase file.
   */
  async getTestcasesFile(req, res, next) {
    try {
      const content = await testcaseService.getTestcasesFile();

      if (!content) {
        return res.status(404).json({
          ok: false,
          error: 'No testcase file found. Generate testcases first.',
        });
      }

      res.setHeader('Content-Type', 'text/plain');
      res.status(200).send(content);
    } catch (error) {
      logger.error('❌ Error fetching testcase file:', error);
      res.status(500).json({
        ok: false,
        error: 'Failed to fetch testcase file',
        details: error.message,
      });
      next(error);
    }
  }
}

module.exports = new TestcaseController();
