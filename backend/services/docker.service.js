const Docker = require('dockerode');
const { LANGUAGE_IMAGES, CONTAINER_TIMEOUT, MEMORY_LIMIT, CPU_LIMIT } = require('../config/docker.config');
const logger = require('../utils/logger');

const docker = new Docker();

class DockerService {
  async executeCode(language, code, input = '') {
    const image = LANGUAGE_IMAGES[language];
    if (!image) {
      throw new Error(`Unsupported language: ${language}`);
    }

    await this.pullImageIfNeeded(image);

    const cmd = this.getExecutionCommand(language, code);
    const container = await this.createContainer(image, cmd);

    try {
      await container.start();
      
      if (input) {
        await this.writeInput(container, input);
      }

      const result = await this.waitForExecution(container);
      return result;
    } finally {
      await this.cleanup(container);
    }
  }

  async pullImageIfNeeded(image) {
    try {
      await docker.getImage(image).inspect();
      logger.info(`Image ${image} already exists`);
    } catch (error) {
      logger.info(`Pulling image ${image}...`);
      await new Promise((resolve, reject) => {
        docker.pull(image, (err, stream) => {
          if (err) return reject(err);
          docker.modem.followProgress(stream, (err, res) => {
            if (err) return reject(err);
            resolve(res);
          });
        });
      });
    }
  }

  getExecutionCommand(language, code) {
    const commands = {
      python: ['python', '-c', code],
      javascript: ['node', '-e', code],
      java: ['bash', '-c', `echo '${code.replace(/'/g, "'\\''")}' > Main.java && javac Main.java && java Main`],
      cpp: ['bash', '-c', `echo '${code.replace(/'/g, "'\\''")}' > main.cpp && g++ main.cpp -o main && ./main`]
    };

    return commands[language];
  }

  async createContainer(image, cmd) {
    return await docker.createContainer({
      Image: image,
      Cmd: cmd,
      AttachStdin: true,
      AttachStdout: true,
      AttachStderr: true,
      OpenStdin: true,
      StdinOnce: true,
      Tty: false,
      HostConfig: {
        Memory: this.parseMemoryLimit(MEMORY_LIMIT),
        NanoCpus: this.parseCpuLimit(CPU_LIMIT),
        NetworkMode: 'none'
      }
    });
  }

  async writeInput(container, input) {
    try {
      const stream = await container.attach({
        stream: true,
        stdin: true,
        stdout: true,
        stderr: true,
        hijack: true
      });

      // Write input to container
      stream.write(input);
      stream.write('\n');
      stream.end();
      
      logger.info(`✅ Input written to container: ${input.substring(0, 50)}...`);
    } catch (error) {
      logger.error(`❌ Error writing input to container:`, error);
      throw error;
    }
  }

  async waitForExecution(container) {
    return new Promise(async (resolve, reject) => {
      let timedOut = false;
      
      const timeout = setTimeout(async () => {
        timedOut = true;
        logger.warn('⏱️ Container execution timeout - attempting to kill container');
        try {
          await container.kill();
        } catch (err) {
          logger.error('Error killing container:', err.message);
        }
      }, CONTAINER_TIMEOUT);

      try {
        // Start collecting logs immediately
        const logsStream = await container.logs({
          follow: true,
          stdout: true,
          stderr: true
        });

        let logOutput = '';
        logsStream.on('data', (chunk) => {
          logOutput += chunk.toString('utf8');
        });

        const statusCode = await container.wait();
        clearTimeout(timeout);

        // Get final logs
        const finalLogs = await container.logs({
          stdout: true,
          stderr: true
        });
        logOutput = finalLogs.toString('utf8');

        if (timedOut) {
          logger.warn('Container timed out but may have partial output');
          resolve({
            success: false,
            output: this.cleanOutput(logOutput) || null,
            error: 'Execution timeout'
          });
        } else {
          resolve({
            success: statusCode.StatusCode === 0,
            output: statusCode.StatusCode === 0 ? this.cleanOutput(logOutput) : null,
            error: statusCode.StatusCode !== 0 ? this.cleanOutput(logOutput) : null
          });
        }
      } catch (err) {
        clearTimeout(timeout);
        if (timedOut) {
          resolve({
            success: false,
            output: null,
            error: 'Execution timeout'
          });
        } else {
          reject(err);
        }
      }
    });
  }

  async cleanup(container) {
    try {
      await container.remove({ force: true });
      logger.info('Container cleaned up');
    } catch (err) {
      logger.error('Error cleaning up container:', err);
    }
  }

  cleanOutput(output) {
    return output.replace(/[\x00-\x08\x0B-\x0C\x0E-\x1F]/g, '').trim();
  }

  parseMemoryLimit(limit) {
    const units = { k: 1024, m: 1024 * 1024, g: 1024 * 1024 * 1024 };
    const match = limit.match(/^(\d+)([kmg]?)$/i);
    if (!match) return 256 * 1024 * 1024;
    return parseInt(match[1]) * (units[match[2].toLowerCase()] || 1);
  }

  parseCpuLimit(limit) {
    return parseFloat(limit) * 1e9;
  }
}

module.exports = new DockerService();
