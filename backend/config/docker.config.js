module.exports = {
  LANGUAGE_IMAGES: {
    python: 'python:3.9-slim',
    javascript: 'node:18-alpine',
    java: 'openjdk:17-slim',
    cpp: 'gcc:latest'
  },
  
  CONTAINER_TIMEOUT: 10000, // 10 seconds (increased from 5)
  MEMORY_LIMIT: '256m',
  CPU_LIMIT: '0.5'
};
