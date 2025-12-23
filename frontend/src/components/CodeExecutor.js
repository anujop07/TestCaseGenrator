import React, { useState } from 'react';
import axios from 'axios';
import './CodeExecutor.css';

const CodeExecutor = () => {
  const [language, setLanguage] = useState('cpp');
  const [code, setCode] = useState('');
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleExecute = async () => {
    setLoading(true);
    setError('');
    setOutput('');

    try {
      const response = await axios.post('/api/code/execute', {
        language,
        code,
        input
      });

      if (response.data.success) {
        setOutput(response.data.output);
      } else {
        setError(response.data.error || 'Execution failed');
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Network error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="code-executor">
      <h2>Code Executor</h2>
      
      <div className="control-group">
        <label>Language:</label>
        <select value={language} onChange={(e) => setLanguage(e.target.value)}>
          <option value="cpp">C++</option>
          <option value="python">Python</option>
          <option value="javascript">JavaScript</option>
          <option value="java">Java</option>
        </select>
      </div>

      <div className="control-group">
        <label>Code:</label>
        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Enter your code here..."
          rows={15}
        />
      </div>

      <div className="control-group">
        <label>Input (stdin):</label>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Enter input for your program..."
          rows={5}
        />
      </div>

      <button 
        className="execute-btn" 
        onClick={handleExecute}
        disabled={loading || !code}
      >
        {loading ? '⏳ Executing...' : '▶️ Execute Code'}
      </button>

      {error && (
        <div className="result error">
          <h3>❌ Error:</h3>
          <pre>{error}</pre>
        </div>
      )}

      {output && (
        <div className="result success">
          <h3>✅ Output:</h3>
          <pre>{output}</pre>
        </div>
      )}
    </div>
  );
};

export default CodeExecutor;
