import React, { useState } from 'react';
import './App.css';
import CodeExecutor from './components/CodeExecutor';
import TestcaseGenerator from './components/TestcaseGenerator';
import CodeDebugger from './components/CodeDebugger';

function App() {
  const [activeTab, setActiveTab] = useState('debugger');

  return (
    <div className="App">
      <header className="App-header">
        <h1>🐛 Code Debugger Project</h1>
        <div className="tabs">
          <button 
            className={activeTab === 'debugger' ? 'active' : ''}
            onClick={() => setActiveTab('debugger')}
          >
            Code Debugger
          </button>
          <button 
            className={activeTab === 'executor' ? 'active' : ''}
            onClick={() => setActiveTab('executor')}
          >
            Code Executor
          </button>
          <button 
            className={activeTab === 'generator' ? 'active' : ''}
            onClick={() => setActiveTab('generator')}
          >
            Testcase Generator
          </button>
        </div>
      </header>
      
      <main className="App-main">
        {activeTab === 'debugger' && <CodeDebugger />}
        {activeTab === 'executor' && <CodeExecutor />}
        {activeTab === 'generator' && <TestcaseGenerator />}
      </main>
    </div>
  );
}

export default App;
