// server.js — generate combined testcases file with support for numeric arrays and arrays of strings
const express = require('express');
const cors = require('cors');
const codeRoutes = require('./routes/code.routes');
const testcaseRoutes = require('./routes/testcase.routes');
const debuggerRoutes = require('./routes/debugger.routes');
const errorHandler = require('./middleware/errorHandler');
const logger = require('./utils/logger');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/code', codeRoutes);
app.use('/api', testcaseRoutes);
app.use('/api/debug', debuggerRoutes);

// Error handling
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
  logger.info(`Server running at http://localhost:${PORT}`);
});


