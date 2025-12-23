import React, { useState } from 'react';
import axios from 'axios';
import './CodeDebugger.css';

const CodeDebugger = () => {
  const [language, setLanguage] = useState('cpp');
  const [correctCode, setCorrectCode] = useState('');
  const [wrongCode, setWrongCode] = useState('');
  const [numTestcases, setNumTestcases] = useState(50);
  const [fields, setFields] = useState([
    { category: 'array', dataType: 'int', count: 10, min: 1, max: 100 }
  ]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const addField = () => {
    setFields([...fields, { 
      category: 'single',
      dataType: 'int',
      count: 1, 
      min: 1, 
      max: 10 
    }]);
  };

  const removeField = (index) => {
    setFields(fields.filter((_, i) => i !== index));
  };

  const updateField = (index, key, value) => {
    const newFields = [...fields];
    newFields[index][key] = value;
    
    // Reset dataType when category changes
    if (key === 'category') {
      if (value === 'single') {
        newFields[index].dataType = 'int';
      } else if (value === 'array') {
        newFields[index].dataType = 'int';
      } else if (value === '2darray') {
        newFields[index].dataType = 'int';
      } else if (value === 'graph') {
        newFields[index].dataType = 'unweighted';
      }
    }
    
    setFields(newFields);
  };

  const getTypeForBackend = (field) => {
    if (field.category === 'single') {
      return 'int';
    } else if (field.category === 'array') {
      if (field.dataType === 'string') return 'string';
      return 'array';
    } else if (field.category === '2darray') {
      return 'matrix';
    } else if (field.category === 'graph') {
      return 'graph';
    }
    return 'int';
  };

  const handleCompare = async () => {
    setLoading(true);
    setError('');
    setResult(null);

    try {
      // Transform fields for backend
      const backendFields = fields.map(field => {
        const backendField = {
          type: getTypeForBackend(field),
          count: field.count,
          min: field.min,
          max: field.max
        };

        if (field.category === 'array' && field.dataType === 'string') {
          backendField.strLen = field.strLen || 5;
          backendField.charset = field.charset || 'abcdefghijklmnopqrstuvwxyz';
        }

        if (field.category === '2darray') {
          backendField.rows = field.rows || 3;
          backendField.cols = field.cols || 3;
        }

        if (field.category === 'graph') {
          backendField.nodes = field.nodes || 5;
          backendField.edges = field.edges || 4;
          backendField.weighted = field.dataType === 'weighted';
        }

        return backendField;
      });

      const response = await axios.post('/api/debug/compare', {
        correctCode,
        wrongCode,
        language,
        numTestcases: parseInt(numTestcases),
        fields: backendFields
      });

      setResult(response.data);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Network error');
    } finally {
      setLoading(false);
    }
  };

  const renderDataTypeOptions = (category) => {
    switch (category) {
      case 'single':
        return (
          <>
            <option value="int">Integer</option>
            <option value="string">String</option>
            <option value="char">Character</option>
          </>
        );
      case 'array':
        return (
          <>
            <option value="int">Array of Integers</option>
            <option value="string">Array of Strings</option>
            <option value="char">Array of Characters</option>
          </>
        );
      case '2darray':
        return (
          <>
            <option value="int">2D Array of Integers</option>
            <option value="char">2D Array of Characters</option>
          </>
        );
      case 'graph':
        return (
          <>
            <option value="unweighted">Unweighted Graph</option>
            <option value="weighted">Weighted Graph</option>
          </>
        );
      default:
        return <option value="int">Integer</option>;
    }
  };

  const renderFieldInputs = (field, index) => {
    const { category, dataType } = field;

    if (category === 'single') {
      if (dataType === 'string') {
        return (
          <div className="field-inputs-grid">
            <div className="input-group">
              <label>Max String Length</label>
              <input
                type="number"
                value={field.strLen || 5}
                onChange={(e) => updateField(index, 'strLen', e.target.value)}
                min="1"
              />
            </div>
            <div className="input-group full-width">
              <label>Character Set</label>
              <input
                type="text"
                value={field.charset || 'abcdefghijklmnopqrstuvwxyz'}
                onChange={(e) => updateField(index, 'charset', e.target.value)}
              />
            </div>
            <span className="field-hint">Single string with random length 1 to {field.strLen || 5}</span>
          </div>
        );
      } else if (dataType === 'char') {
        return (
          <div className="field-inputs-grid">
            <div className="input-group full-width">
              <label>Character Set</label>
              <input
                type="text"
                value={field.charset || 'abcdefghijklmnopqrstuvwxyz'}
                onChange={(e) => updateField(index, 'charset', e.target.value)}
              />
            </div>
            <span className="field-hint">Single random character from the set</span>
          </div>
        );
      } else {
        return (
          <div className="field-inputs-grid">
            <div className="input-group">
              <label>Min Value</label>
              <input
                type="number"
                value={field.min}
                onChange={(e) => updateField(index, 'min', e.target.value)}
              />
            </div>
            <div className="input-group">
              <label>Max Value</label>
              <input
                type="number"
                value={field.max}
                onChange={(e) => updateField(index, 'max', e.target.value)}
              />
            </div>
            <span className="field-hint">Single integer between {field.min} and {field.max}</span>
          </div>
        );
      }
    }

    if (category === 'array') {
      if (dataType === 'string') {
        return (
          <div className="field-inputs-grid">
            <div className="input-group">
              <label>Max Count</label>
              <input
                type="number"
                value={field.count}
                onChange={(e) => updateField(index, 'count', e.target.value)}
                min="1"
              />
            </div>
            <div className="input-group">
              <label>Max String Length</label>
              <input
                type="number"
                value={field.strLen || 5}
                onChange={(e) => updateField(index, 'strLen', e.target.value)}
                min="1"
              />
            </div>
            <div className="input-group full-width">
              <label>Character Set</label>
              <input
                type="text"
                value={field.charset || 'abcdefghijklmnopqrstuvwxyz'}
                onChange={(e) => updateField(index, 'charset', e.target.value)}
              />
            </div>
            <span className="field-hint">
              1 to {field.count} strings, each with random length 1 to {field.strLen || 5}
            </span>
          </div>
        );
      } else if (dataType === 'char') {
        return (
          <div className="field-inputs-grid">
            <div className="input-group">
              <label>Max Count</label>
              <input
                type="number"
                value={field.count}
                onChange={(e) => updateField(index, 'count', e.target.value)}
                min="1"
              />
            </div>
            <div className="input-group full-width">
              <label>Character Set</label>
              <input
                type="text"
                value={field.charset || 'abcdefghijklmnopqrstuvwxyz'}
                onChange={(e) => updateField(index, 'charset', e.target.value)}
              />
            </div>
            <span className="field-hint">Array of 1 to {field.count} random characters</span>
          </div>
        );
      } else {
        return (
          <div className="field-inputs-grid">
            <div className="input-group">
              <label>Max Size</label>
              <input
                type="number"
                value={field.count}
                onChange={(e) => updateField(index, 'count', e.target.value)}
                min="1"
              />
            </div>
            <div className="input-group">
              <label>Min Value</label>
              <input
                type="number"
                value={field.min}
                onChange={(e) => updateField(index, 'min', e.target.value)}
              />
            </div>
            <div className="input-group">
              <label>Max Value</label>
              <input
                type="number"
                value={field.max}
                onChange={(e) => updateField(index, 'max', e.target.value)}
              />
            </div>
            <span className="field-hint">Array size: 1 to {field.count} elements</span>
          </div>
        );
      }
    }

    if (category === '2darray') {
      return (
        <div className="field-inputs-grid">
          <div className="input-group">
            <label>Max Rows</label>
            <input
              type="number"
              value={field.rows || 3}
              onChange={(e) => updateField(index, 'rows', e.target.value)}
              min="1"
            />
          </div>
          <div className="input-group">
            <label>Max Columns</label>
            <input
              type="number"
              value={field.cols || 3}
              onChange={(e) => updateField(index, 'cols', e.target.value)}
              min="1"
            />
          </div>
          {dataType === 'int' ? (
            <>
              <div className="input-group">
                <label>Min Value</label>
                <input
                  type="number"
                  value={field.min}
                  onChange={(e) => updateField(index, 'min', e.target.value)}
                />
              </div>
              <div className="input-group">
                <label>Max Value</label>
                <input
                  type="number"
                  value={field.max}
                  onChange={(e) => updateField(index, 'max', e.target.value)}
                />
              </div>
            </>
          ) : (
            <div className="input-group full-width">
              <label>Character Set</label>
              <input
                type="text"
                value={field.charset || 'abcdefghijklmnopqrstuvwxyz'}
                onChange={(e) => updateField(index, 'charset', e.target.value)}
              />
            </div>
          )}
          <span className="field-hint">
            Matrix: random 1-{field.rows || 3} rows × 1-{field.cols || 3} columns
          </span>
        </div>
      );
    }

    if (category === 'graph') {
      return (
        <div className="field-inputs-grid">
          <div className="input-group">
            <label>Max Nodes</label>
            <input
              type="number"
              value={field.nodes || 5}
              onChange={(e) => updateField(index, 'nodes', e.target.value)}
              min="1"
            />
          </div>
          <div className="input-group">
            <label>Max Edges</label>
            <input
              type="number"
              value={field.edges || 4}
              onChange={(e) => updateField(index, 'edges', e.target.value)}
              min="0"
            />
          </div>
          {dataType === 'weighted' && (
            <>
              <div className="input-group">
                <label>Min Weight</label>
                <input
                  type="number"
                  value={field.min || 1}
                  onChange={(e) => updateField(index, 'min', e.target.value)}
                />
              </div>
              <div className="input-group">
                <label>Max Weight</label>
                <input
                  type="number"
                  value={field.max || 100}
                  onChange={(e) => updateField(index, 'max', e.target.value)}
                />
              </div>
            </>
          )}
          <span className="field-hint">
            {dataType === 'weighted' ? 'Weighted graph' : 'Unweighted graph'}: 1-{field.nodes || 5} nodes, 0-{field.edges || 4} edges
          </span>
        </div>
      );
    }

    return null;
  };

  return (
    <div className="code-debugger">
      <h2>🐛 Code Debugger - Find Failing Testcase</h2>
      <p className="subtitle">Compare correct vs wrong code to find the smallest failing testcase</p>

      <div className="config-section">
        <div className="control-row">
          <div className="control-group">
            <label>Language</label>
            <select value={language} onChange={(e) => setLanguage(e.target.value)}>
              <option value="cpp">C++</option>
              <option value="python">Python</option>
              <option value="javascript">JavaScript</option>
              <option value="java">Java</option>
            </select>
          </div>

          <div className="control-group">
            <label>Number of Testcases</label>
            <input
              type="number"
              value={numTestcases}
              onChange={(e) => setNumTestcases(e.target.value)}
              min="1"
              max="200"
            />
          </div>
        </div>
      </div>

      <div className="fields-section">
        <div className="section-header">
          <h3>📋 Testcase Configuration</h3>
          <button onClick={addField} className="add-field-btn-small">
            ➕ Add Field
          </button>
        </div>
        
        {fields.map((field, index) => (
          <div key={index} className="field-card">
            <div className="field-header">
              <div className="field-type-group">
                <label>Category</label>
                <select
                  value={field.category}
                  onChange={(e) => updateField(index, 'category', e.target.value)}
                  className="type-select"
                >
                  <option value="single">Single Value</option>
                  <option value="array">Array</option>
                  <option value="2darray">2D Array / Matrix</option>
                  <option value="graph">Graph</option>
                </select>
              </div>
              
              <div className="field-type-group">
                <label>Data Type</label>
                <select
                  value={field.dataType}
                  onChange={(e) => updateField(index, 'dataType', e.target.value)}
                  className="type-select"
                >
                  {renderDataTypeOptions(field.category)}
                </select>
              </div>

              <button 
                onClick={() => removeField(index)} 
                className="remove-btn-small"
                title="Remove field"
              >
                🗑️
              </button>
            </div>

            {renderFieldInputs(field, index)}
          </div>
        ))}

        {fields.length === 0 && (
          <div className="empty-state">
            <p>No fields added yet. Click "Add Field" to start.</p>
          </div>
        )}
      </div>

      <div className="code-editors">
        <div className="editor-section">
          <label>✅ Correct Code</label>
          <textarea
            value={correctCode}
            onChange={(e) => setCorrectCode(e.target.value)}
            placeholder="Enter the correct/expected code here..."
            rows={15}
          />
        </div>

        <div className="editor-section">
          <label>❌ Wrong Code (To Debug)</label>
          <textarea
            value={wrongCode}
            onChange={(e) => setWrongCode(e.target.value)}
            placeholder="Enter the buggy code here..."
            rows={15}
          />
        </div>
      </div>

      <button 
        className="compare-btn" 
        onClick={handleCompare}
        disabled={loading || !correctCode || !wrongCode}
      >
        {loading ? '⏳ Testing...' : '🔍 Find Failing Testcase'}
      </button>

      {error && (
        <div className="result error">
          <h3>❌ Error</h3>
          <pre>{error}</pre>
        </div>
      )}

      {result && result.found && (
        <div className="result success">
          <h3>🎯 Found Failing Testcase!</h3>
          <div className="result-info">
            <p><strong>Session ID:</strong> <code>{result.sessionId}</code></p>
            <p><strong>Total Generated:</strong> {result.totalGenerated} testcases</p>
            <p><strong>Tested:</strong> {result.failedAt} testcases before finding failure</p>
            <p><strong>Passed:</strong> {result.passed} testcases</p>
            {result.skipped > 0 && (
              <p><strong>Skipped:</strong> {result.skipped} testcases (correct code failed/timeout)</p>
            )}
            <p><strong>Testcase Size:</strong> {result.testcaseLength} characters</p>
            <p className="hint-text">💡 This is the smallest testcase where the outputs differ</p>
          </div>

          <div className="comparison-grid">
            <div className="output-section full-width">
              <h4>📥 Failing Testcase (Input)</h4>
              <div className="copy-btn-container">
                <button 
                  className="copy-btn"
                  onClick={() => navigator.clipboard.writeText(result.testcase)}
                >
                  📋 Copy
                </button>
              </div>
              <pre className="testcase-box">{result.testcase}</pre>
            </div>

            <div className="output-section">
              <h4>✅ Correct Output</h4>
              <div className="copy-btn-container">
                <button 
                  className="copy-btn"
                  onClick={() => navigator.clipboard.writeText(result.correctOutput)}
                >
                  📋 Copy
                </button>
              </div>
              <pre className="output-box correct">{result.correctOutput}</pre>
            </div>

            <div className="output-section">
              <h4>❌ Wrong Output</h4>
              <div className="copy-btn-container">
                <button 
                  className="copy-btn"
                  onClick={() => navigator.clipboard.writeText(result.wrongOutput)}
                >
                  📋 Copy
                </button>
              </div>
              <pre className="output-box wrong">{result.wrongOutput}</pre>
            </div>
          </div>

          <div className="download-section">
            <p className="info-text">
              📂 Files saved to: <code>{result.sessionDir}</code>
            </p>
          </div>
        </div>
      )}

      {result && !result.found && (
        <div className="result info">
          <h3>✅ No Differences Found</h3>
          <div className="result-info">
            <p><strong>Session ID:</strong> <code>{result.sessionId}</code></p>
            <p><strong>Total Generated:</strong> {result.totalGenerated} testcases</p>
            <p><strong>Tested:</strong> {result.totalTested} testcases</p>
            <p><strong>Passed:</strong> {result.passed} testcases</p>
            {result.skipped > 0 && (
              <p><strong>Skipped:</strong> {result.skipped} testcases (due to errors/timeouts)</p>
            )}
            <p className="info-text">Both codes produced identical outputs on all successful testcases.</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default CodeDebugger;
