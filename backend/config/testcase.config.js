const path = require('path');

module.exports = {
  OUTPUT_DIR: path.join(__dirname, '..', 'generated_testcases'),
  MAX_TESTCASES: 2000,
  MAX_NUMBERS_PER_GROUP: 1000,
  DEFAULT_MIN: -1e9,
  DEFAULT_MAX: 1e9,
  PREVIEW_LINES: 120
};
