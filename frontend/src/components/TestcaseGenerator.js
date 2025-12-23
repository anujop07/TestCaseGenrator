import React, { useState } from 'react';
import axios from 'axios';
import './TestcaseGenerator.css';

const TestcaseGenerator = () => {
  const [numTestcases, setNumTestcases] = useState(5);
  const [fields, setFields] = useState([
    { category: 'single', dataType: 'int', count: 1, min: 1, max: 10 }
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
      return 'int'; // Single values use 'int' type
    } else if (field.category === 'array') {
      if (field.dataType === 'string') return 'string';
      return 'array'; // Integer/character arrays
    } else if (field.category === '2darray') {
      return 'matrix';
    } else if (field.category === 'graph') {
      return 'graph';
    }
    return 'int';
  };

  const handleGenerate = async () => {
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

        // Add specific properties based on type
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

      const response = await axios.post('/api/generate', {
        numTestcases: parseInt(numTestcases),
        fields: backendFields,
        singleFile: true
      });

      if (response.data.ok) {
        setResult(response.data.result);
      } else {
        setError(response.data.error || 'Generation failed');
      }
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

    // Common size input with "Equal To" option
    const renderSizeInput = (label, value, fieldKey) => (
      <div className="input-group">
        <label>{label}</label>
        <div className="size-input-wrapper">
          <input
            type="number"
            value={value}
            onChange={(e) => updateField(index, fieldKey, e.target.value)}
            min="1"
            disabled={field.sizeEqualTo && field.sizeEqualTo !== ''}
          />
          <select
            className="size-equal-select"
            value={field.sizeEqualTo || ''}
            onChange={(e) => updateField(index, 'sizeEqualTo', e.target.value)}
          >
            <option value="">Fixed Size</option>
            {fields.map((f, i) => 
              i < index && (f.category === 'array' || f.category === 'single') ? (
                <option key={i} value={`field_${i}`}>
                  = Field {i + 1} size
                </option>
              ) : null
            )}
          </select>
        </div>
        {field.sizeEqualTo && (
          <span className="size-hint">
            Size will match Field {parseInt(field.sizeEqualTo.split('_')[1]) + 1}
          </span>
        )}
      </div>
    );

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
            {renderSizeInput('Max Count', field.count, 'count')}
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
              {field.sizeEqualTo ? `Size = Field ${parseInt(field.sizeEqualTo.split('_')[1]) + 1}` : `1 to ${field.count} strings`}
            </span>
          </div>
        );
      } else if (dataType === 'char') {
        return (
          <div className="field-inputs-grid">
            {renderSizeInput('Max Count', field.count, 'count')}
            <div className="input-group full-width">
              <label>Character Set</label>
              <input
                type="text"
                value={field.charset || 'abcdefghijklmnopqrstuvwxyz'}
                onChange={(e) => updateField(index, 'charset', e.target.value)}
              />
            </div>
            <span className="field-hint">
              {field.sizeEqualTo ? `Size = Field ${parseInt(field.sizeEqualTo.split('_')[1]) + 1}` : `Array of 1 to ${field.count} characters`}
            </span>
          </div>
        );
      } else {
        return (
          <div className="field-inputs-grid">
            {renderSizeInput('Max Size', field.count, 'count')}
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
            <span className="field-hint">
              {field.sizeEqualTo ? `Size = Field ${parseInt(field.sizeEqualTo.split('_')[1]) + 1}` : `Array size: 1 to ${field.count} elements`}
            </span>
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
    <div className="testcase-generator">
      <h2>🎲 Testcase Generator</h2>

      <div className="control-group">
        <label>Number of Testcases</label>
        <input
          type="number"
          value={numTestcases}
          onChange={(e) => setNumTestcases(e.target.value)}
          min="1"
          max="100"
        />
      </div>

      <div className="fields-section">
        <div className="section-header">
          <h3>📋 Fields Configuration</h3>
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

      <button 
        className="generate-btn" 
        onClick={handleGenerate}
        disabled={loading || fields.length === 0}
      >
        {loading ? '⏳ Generating...' : '🚀 Generate Testcases'}
      </button>

      {error && (
        <div className="result error">
          <h3>❌ Error</h3>
          <pre>{error}</pre>
        </div>
      )}

      {result && (
        <div className="result success">
          <h3>✅ Success!</h3>
          <p><strong>Generated:</strong> {result.generatedCount} testcases</p>
          <p><strong>Saved to:</strong> <code>{result.path}</code></p>
          <details className="preview-details">
            <summary>📄 View Preview</summary>
            <pre>{result.preview}</pre>
          </details>
        </div>
      )}
    </div>
  );
};

export default TestcaseGenerator;
