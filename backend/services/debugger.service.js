const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const dockerService = require('./docker.service');
const testcaseService = require('./testcase.service');
const logger = require('../utils/logger');

class DebuggerService {
  constructor() {
    this.tempDir = path.join(__dirname, '..', 'temp_runs');
    this.generatedDir = path.join(__dirname, '..', 'generated_testcases');
    if (!fs.existsSync(this.tempDir)) {
      fs.mkdirSync(this.tempDir, { recursive: true });
    }
    if (!fs.existsSync(this.generatedDir)) {
      fs.mkdirSync(this.generatedDir, { recursive: true });
    }
  }

  /**
   * Compare two code submissions and find the smallest failing testcase
   */
  async compareAndDebug(correctCode, wrongCode, language, numTestcases, fields) {
    const sessionId = crypto.randomBytes(4).toString('hex');
    const sessionDir = path.join(this.tempDir, sessionId);
    fs.mkdirSync(sessionDir, { recursive: true });

    logger.info(`🔍 Starting debug session ${sessionId}`);

    try {
      // Step 1: Generate testcases and save to file
      logger.info(`📝 Step 1: Generating ${numTestcases} testcases...`);
      const testcases = [];
      for (let i = 0; i < numTestcases; i++) {
        const tc = testcaseService.generateSingleTestcase(fields);
        testcases.push(tc.trim());
      }
      logger.info(`✅ Generated ${testcases.length} testcases`);

      // Sort testcases by length (to test smallest first)
      testcases.sort((a, b) => a.length - b.length);

      // Save all testcases to file (NO BLANK LINES between testcases for input)
      const testcasesFilePath = path.join(sessionDir, 'testcases.txt');
      const testcasesContent = testcases.join('\n'); // NO double newline
      fs.writeFileSync(testcasesFilePath, testcasesContent, 'utf8');
      logger.info(`✅ Saved all testcases to: ${testcasesFilePath}`);

      let smallestFailingTestcase = null;
      let failingTestcaseIndex = -1;
      let correctOutputs = []; // Array of outputs
      let wrongOutputs = []; // Array of outputs
      let skippedCount = 0;
      let passedCount = 0;

      // Step 2: Run both codes on each testcase
      logger.info(`🚀 Step 2: Running both codes on testcases...`);
      
      for (let i = 0; i < testcases.length; i++) {
        const testcase = testcases[i];
        logger.info(`\n${'='.repeat(50)}`);
        logger.info(`Testing testcase ${i + 1}/${testcases.length}`);
        logger.info(`Testcase length: ${testcase.length} characters`);
        logger.info(`Testcase content:\n${testcase}`);
        logger.info(`${'='.repeat(50)}`);

        try {
          // Prepare input with testcase count (1 testcase)
          const inputWithCount = `1\n${testcase}`;
          
          // Run correct code
          logger.info(`▶️ Running CORRECT code...`);
          const correctResult = await this.executeWithTimeout(
            language, 
            correctCode, 
            inputWithCount,
            'correct'
          );

          logger.info(`Correct code result: success=${correctResult.success}`);
          if (correctResult.success) {
            logger.info(`Correct output: "${correctResult.output}"`);
          } else {
            logger.warn(`Correct code failed: ${correctResult.error}`);
          }

          if (!correctResult.success) {
            logger.warn(`⚠️ Correct code failed on testcase ${i + 1}: ${correctResult.error}`);
            skippedCount++;
            correctOutputs.push(`SKIPPED: ${correctResult.error}`);
            wrongOutputs.push(`SKIPPED`);
            continue;
          }

          // Run wrong code
          logger.info(`▶️ Running WRONG code...`);
          const wrongResult = await this.executeWithTimeout(
            language, 
            wrongCode, 
            inputWithCount,
            'wrong'
          );

          logger.info(`Wrong code result: success=${wrongResult.success}`);
          if (wrongResult.success) {
            logger.info(`Wrong output: "${wrongResult.output}"`);
          } else {
            logger.warn(`Wrong code failed: ${wrongResult.error}`);
          }

          // Store outputs simply
          correctOutputs.push(correctResult.output || '');

          if (!wrongResult.success) {
            wrongOutputs.push(`ERROR: ${wrongResult.error}`);
            
            // Found difference - wrong code errored
            if (!smallestFailingTestcase) {
              smallestFailingTestcase = testcase;
              failingTestcaseIndex = i;
              logger.info(`❌ Wrong code failed with error on testcase ${i + 1}`);
            }
          } else {
            wrongOutputs.push(wrongResult.output || '');

            // Compare outputs
            const correctNorm = this.normalizeOutput(correctResult.output);
            const wrongNorm = this.normalizeOutput(wrongResult.output);
            
            logger.info(`Comparing outputs:`);
            logger.info(`  Correct (normalized): "${correctNorm}"`);
            logger.info(`  Wrong (normalized): "${wrongNorm}"`);
            logger.info(`  Match: ${correctNorm === wrongNorm}`);
            
            if (correctNorm !== wrongNorm) {
              // Found difference in outputs
              if (!smallestFailingTestcase) {
                smallestFailingTestcase = testcase;
                failingTestcaseIndex = i;
                logger.info(`❌ Outputs differ on testcase ${i + 1}`);
              }
            } else {
              passedCount++;
              logger.info(`✅ Testcase ${i + 1} passed`);
            }
          }
          
        } catch (error) {
          logger.error(`💥 Error testing testcase ${i + 1}:`, error.message);
          logger.error(error.stack);
          skippedCount++;
          correctOutputs.push(`ERROR`);
          wrongOutputs.push(`ERROR`);
          continue;
        }
      }

      // Step 3: Save outputs to separate files (simple format, separated by newlines)
      const outputCorrectPath = path.join(sessionDir, 'output_correct.txt');
      const outputWrongPath = path.join(sessionDir, 'output_wrong.txt');
      const output1Path = path.join(sessionDir, 'output1.txt');
      const output2Path = path.join(sessionDir, 'output2.txt');
      
      // Join with single newline (no blank lines)
      fs.writeFileSync(outputCorrectPath, correctOutputs.join('\n'), 'utf8');
      fs.writeFileSync(outputWrongPath, wrongOutputs.join('\n'), 'utf8');
      fs.writeFileSync(output1Path, correctOutputs.join('\n'), 'utf8');
      fs.writeFileSync(output2Path, wrongOutputs.join('\n'), 'utf8');
      
      logger.info(`✅ Saved correct code outputs to: ${outputCorrectPath}`);
      logger.info(`✅ Saved wrong code outputs to: ${outputWrongPath}`);

      // Step 4: Return results
      if (smallestFailingTestcase) {
        const failingTestcasePath = path.join(sessionDir, 'failing_testcase.txt');
        fs.writeFileSync(failingTestcasePath, smallestFailingTestcase, 'utf8');

        // Get specific outputs for the failing testcase
        const correctOutputForFailing = correctOutputs[failingTestcaseIndex] || '';
        const wrongOutputForFailing = wrongOutputs[failingTestcaseIndex] || '';

        logger.info(`🎯 Found failing testcase at index ${failingTestcaseIndex + 1}`);

        return {
          success: true,
          found: true,
          testcase: smallestFailingTestcase,
          testcaseLength: smallestFailingTestcase.length,
          testcaseIndex: failingTestcaseIndex + 1,
          correctOutput: correctOutputForFailing,
          wrongOutput: wrongOutputForFailing,
          failedAt: failingTestcaseIndex + 1,
          totalTested: testcases.length,
          totalGenerated: testcases.length,
          passed: passedCount,
          skipped: skippedCount,
          sessionId,
          sessionDir,
          files: {
            testcases: testcasesFilePath,
            outputCorrect: outputCorrectPath,
            outputWrong: outputWrongPath,
            output1: output1Path,
            output2: output2Path,
            failingTestcase: failingTestcasePath
          }
        };
      } else {
        logger.info(`✅ No differences found in ${passedCount} testcases`);
        return {
          success: true,
          found: false,
          message: `No differences found after testing ${passedCount} testcases`,
          totalTested: testcases.length,
          totalGenerated: testcases.length,
          passed: passedCount,
          skipped: skippedCount,
          sessionId,
          sessionDir,
          files: {
            testcases: testcasesFilePath,
            outputCorrect: outputCorrectPath,
            outputWrong: outputWrongPath,
            output1: output1Path,
            output2: output2Path
          }
        };
      }
    } catch (error) {
      logger.error('Error in compareAndDebug:', error);
      throw error;
    }
  }

  /**
   * Execute code with timeout handling
   */
  async executeWithTimeout(language, code, input, label = '') {
    try {
      const result = await dockerService.executeCode(language, code, input);
      return result;
    } catch (error) {
      if (error.message && error.message.includes('timeout')) {
        logger.warn(`⏱️ Timeout executing ${label} code`);
        return {
          success: false,
          error: 'TLE (Time Limit Exceeded)',
          output: null
        };
      }
      logger.error(`Error executing ${label} code:`, error.message);
      return {
        success: false,
        error: error.message || 'Execution Error',
        output: null
      };
    }
  }

  /**
   * Normalize output for comparison (trim whitespace, normalize line endings)
   */
  normalizeOutput(output) {
    if (!output) return '';
    return output
      .trim()
      .replace(/\r\n/g, '\n')
      .replace(/\s+$/gm, '')
      .toLowerCase();
  }

  /**
   * Clean up session directory
   */
  async cleanupSession(sessionId) {
    const sessionDir = path.join(this.tempDir, sessionId);
    if (fs.existsSync(sessionDir)) {
      fs.rmSync(sessionDir, { recursive: true, force: true });
      logger.info(`Cleaned up session ${sessionId}`);
    }
  }
}

module.exports = new DebuggerService();
