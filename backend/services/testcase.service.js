const fs = require('fs');
const path = require('path');
const { OUTPUT_DIR, MAX_TESTCASES, MAX_NUMBERS_PER_GROUP, PREVIEW_LINES } = require('../config/testcase.config');
const { randInt, randString } = require('../utils/random');
const logger = require('../utils/logger');

class TestcaseService {
  constructor() {
    if (!fs.existsSync(OUTPUT_DIR)) {
      fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    }
  }

  /**
   * Resolve a value that might be a number, string reference, or expression
   */
  resolveValue(value, vars) {
    // Handle undefined/null
    if (value === undefined || value === null) return 1;
    
    // If it's already a number, return it
    if (typeof value === 'number') {
      return isNaN(value) ? 1 : value;
    }
    
    // If it's a string
    if (typeof value === 'string') {
      // Try to parse as number first
      const parsed = Number(value);
      if (!isNaN(parsed)) return parsed;
      
      // Check if it's a variable reference
      if (vars && vars.hasOwnProperty(value)) {
        const val = vars[value];
        if (Array.isArray(val)) return val.length;
        const numVal = Number(val);
        return isNaN(numVal) ? 1 : numVal;
      }
    }
    
    return 1; // default fallback
  }

  /**
   * Generate a single testcase based on field definitions
   */
  generateSingleTestcase(fields) {
    const vars = {};
    const lines = [];
    const generatedSizes = {}; // Store generated sizes for reference

    for (let i = 0; i < fields.length; i++) {
      const field = fields[i];
      const type = (field.type || 'int').toLowerCase();
      const name = field.name || `field_${i}`;

      // Check if this field's size should equal another field's size
      let maxCount;
      if (field.sizeEqualTo && generatedSizes[field.sizeEqualTo] !== undefined) {
        maxCount = generatedSizes[field.sizeEqualTo];
        logger.info(`Field ${i} size constrained to ${maxCount} (from ${field.sizeEqualTo})`);
      } else {
        maxCount = this.resolveValue(field.count, vars);
        maxCount = Math.max(1, Math.min(maxCount, MAX_NUMBERS_PER_GROUP));
      }

      // Resolve min/max
      let actualMin = this.resolveValue(field.min ?? 1, vars);
      let actualMax = this.resolveValue(field.max ?? 10, vars);

      // Ensure min <= max
      if (actualMin > actualMax) {
        [actualMin, actualMax] = [actualMax, actualMin];
      }

      // Final NaN check
      if (isNaN(actualMin)) actualMin = 1;
      if (isNaN(actualMax)) actualMax = 10;

      try {
        switch (type) {
          case 'int': {
            // For single integer, just output the value
            const value = randInt(actualMin, actualMax);
            vars[name] = value;
            generatedSizes[`field_${i}`] = 1; // Single value has size 1
            lines.push(String(value));
            break;
          }

          case 'array': {
            // Generate size (either random or constrained)
            const actualSize = field.sizeEqualTo && generatedSizes[field.sizeEqualTo]
              ? generatedSizes[field.sizeEqualTo]
              : randInt(1, maxCount);
            
            generatedSizes[`field_${i}`] = actualSize; // Store for future reference
            lines.push(String(actualSize));
            
            const arr = Array.from({ length: actualSize }, () => randInt(actualMin, actualMax));
            vars[name] = arr;

            const perLine = field.perLine ?? 'all';
            if (perLine === 'all') {
              lines.push(arr.join(' '));
            } else {
              const per = Math.max(1, Number(perLine) || 1);
              for (let j = 0; j < arr.length; j += per) {
                lines.push(arr.slice(j, j + per).join(' '));
              }
            }
            break;
          }

          case 'string': {
            const maxStrLen = Math.max(1, this.resolveValue(field.strLen ?? 5, vars));
            const charset = field.charset || 'abcdefghijklmnopqrstuvwxyz';
            
            // Generate count (either random or constrained)
            const actualCount = field.sizeEqualTo && generatedSizes[field.sizeEqualTo]
              ? generatedSizes[field.sizeEqualTo]
              : randInt(1, maxCount);
            
            generatedSizes[`field_${i}`] = actualCount;
            lines.push(String(actualCount));
            
            const arr = Array.from({ length: actualCount }, () => {
              const randomLength = randInt(1, maxStrLen);
              return randString(randomLength, charset);
            });
            vars[name] = arr;

            const perLine = field.perLine ?? 'all';
            if (perLine === 'all') {
              lines.push(arr.join(' '));
            } else {
              const per = Math.max(1, Number(perLine) || 1);
              for (let j = 0; j < arr.length; j += per) {
                lines.push(arr.slice(j, j + per).join(' '));
              }
            }
            break;
          }

          case 'matrix':
          case '2darray': {
            let maxRows = this.resolveValue(field.rows ?? maxCount, vars);
            let maxCols = this.resolveValue(field.cols ?? 3, vars);
            
            maxRows = Math.min(Math.max(1, maxRows), MAX_NUMBERS_PER_GROUP);
            maxCols = Math.min(Math.max(1, maxCols), MAX_NUMBERS_PER_GROUP);

            // Generate random dimensions
            const actualRows = randInt(1, maxRows);
            const actualCols = randInt(1, maxCols);
            lines.push(`${actualRows} ${actualCols}`);

            const matrix = Array.from({ length: actualRows }, () =>
              Array.from({ length: actualCols }, () => randInt(actualMin, actualMax))
            );

            vars[name] = matrix;
            matrix.forEach(row => lines.push(row.join(' ')));
            break;
          }

          case 'graph': {
            const maxNodes = this.resolveValue(field.nodes ?? 5, vars);
            const maxEdges = this.resolveValue(field.edges ?? maxNodes - 1, vars);
            const weighted = field.weighted ?? false;

            // Generate random number of nodes and edges
            const n = randInt(1, maxNodes);
            const m = randInt(0, Math.min(maxEdges, n * (n - 1) / 2)); // Don't exceed max possible edges

            vars[name] = { nodes: n, edges: m };
            lines.push(`${n} ${m}`);

            for (let i = 0; i < m; i++) {
              const u = randInt(1, n);
              const v = randInt(1, n);
              if (weighted) {
                const w = randInt(actualMin, actualMax);
                lines.push(`${u} ${v} ${w}`);
              } else {
                lines.push(`${u} ${v}`);
              }
            }
            break;
          }

          default: {
            logger.warn(`Unknown type '${type}' for field '${name}'. Defaulting to int.`);
            const value = randInt(actualMin, actualMax);
            vars[name] = value;
            generatedSizes[`field_${i}`] = 1;
            lines.push(String(value));
          }
        }
      } catch (error) {
        logger.error(`Error generating field '${name}':`, error.message);
        throw error;
      }
    }

    return lines.join('\n') + '\n';
  }

  /**
   * Generate multiple testcases
   */
  generateTestcases(numTestcases, fields, singleFile = true) {
    const count = Math.min(Math.max(Number(numTestcases || 20), 1), MAX_TESTCASES);
    const testcases = [];

    logger.info(`Generating ${count} testcases...`);

    for (let i = 0; i < count; i++) {
      try {
        const content = this.generateSingleTestcase(fields);
        testcases.push(content.trimEnd());
      } catch (error) {
        logger.error(`Failed to generate testcase ${i + 1}: ${error.message}`);
      }
    }

    logger.info(`✅ Successfully generated ${testcases.length} testcases`);

    return singleFile
      ? this.saveSingleFile(testcases)
      : this.saveMultipleFiles(testcases);
  }

  /**
   * Save all testcases into one file
   */
  saveSingleFile(testcases) {
    const all = [String(testcases.length), ...testcases].join('\n') + '\n';
    const outfile = path.join(OUTPUT_DIR, 'testcases.txt');
    fs.writeFileSync(outfile, all, 'utf8');

    const preview = all.split('\n').slice(0, PREVIEW_LINES).join('\n');
    const relativePath = path.relative(process.cwd(), outfile);

    logger.info(`📁 Saved to: ${relativePath}`);

    return {
      ok: true,
      singleFile: true,
      path: relativePath,
      generatedCount: testcases.length,
      preview
    };
  }

  /**
   * Save each testcase to separate files
   */
  saveMultipleFiles(testcases) {
    const generated = [];

    for (let i = 0; i < testcases.length; i++) {
      const fname = `testcase_${String(i + 1).padStart(3, '0')}.txt`;
      const fpath = path.join(OUTPUT_DIR, fname);
      fs.writeFileSync(fpath, testcases[i] + '\n', 'utf8');
      generated.push({ file: fname, path: fpath });
    }

    logger.info(`📁 Saved ${generated.length} files to: ${OUTPUT_DIR}`);

    return {
      ok: true,
      singleFile: false,
      generatedCount: generated.length,
      files: generated.map(g => g.file),
      previews: generated.slice(0, Math.min(10, generated.length)).map(g => ({
        file: g.file,
        content: fs.readFileSync(g.path, 'utf8')
      }))
    };
  }

  /**
   * Get the combined testcases file
   */
  getTestcasesFile() {
    const fpath = path.join(OUTPUT_DIR, 'testcases.txt');
    if (!fs.existsSync(fpath)) {
      throw new Error('❌ testcases.txt not found. Please generate testcases first.');
    }
    return fs.readFileSync(fpath, 'utf8');
  }

  /**
   * Parse natural language constraints (FUTURE: Use LLM or constraint grammar)
   */
  parseConstraints(constraintText) {
    // TODO: Implement constraint parsing from natural language
    // For now, return a basic structure
    logger.warn('Constraint parsing not yet implemented. Using default structure.');
    return [];
  }
}

module.exports = new TestcaseService();
