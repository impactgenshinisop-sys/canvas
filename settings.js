// Settings page functionality
document.addEventListener('DOMContentLoaded', function() {
  loadSettings();
  setupEventListeners();
});

function loadSettings() {
  chrome.storage.local.get([
    'openaiKey', 'claudeKey', 'geminiKey', 'cohereKey',
    'primaryModel', 'fallbackModel', 'geminiModel',
    'smartValidation', 'imageSupport', 'smartCaching', 'contextAware', 'multiModelConsensus',
    'chunkedProcessing', 'chunkSize'
  ], function(result) {
    // Load API keys
    if (result.openaiKey) document.getElementById('openaiKey').value = result.openaiKey;
    if (result.claudeKey) document.getElementById('claudeKey').value = result.claudeKey;
    if (result.geminiKey) document.getElementById('geminiKey').value = result.geminiKey;
    if (result.cohereKey) document.getElementById('cohereKey').value = result.cohereKey;
    
    // Load model selections
    if (result.primaryModel) document.getElementById('primaryModel').value = result.primaryModel;
    if (result.fallbackModel) document.getElementById('fallbackModel').value = result.fallbackModel;
    if (result.geminiModel) document.getElementById('geminiModel').value = result.geminiModel;
    else document.getElementById('geminiModel').value = 'gemini-2.0-flash-exp'; // Set default to latest model
    
    // Load feature toggles
    if (result.smartValidation) document.getElementById('smartValidation').checked = result.smartValidation;
    if (result.imageSupport) document.getElementById('imageSupport').checked = result.imageSupport;
    if (result.smartCaching) document.getElementById('smartCaching').checked = result.smartCaching;
    if (result.contextAware) document.getElementById('contextAware').checked = result.contextAware;
    if (result.multiModelConsensus) document.getElementById('multiModelConsensus').checked = result.multiModelConsensus;
    if (result.chunkedProcessing) document.getElementById('chunkedProcessing').checked = result.chunkedProcessing;
    if (result.chunkSize) document.getElementById('chunkSize').value = result.chunkSize;
    
    // Show/hide chunk size selector based on chunked processing setting
    updateChunkSizeVisibility(result.chunkedProcessing);
  });
}

function setupEventListeners() {
  // Save API keys
  document.getElementById('saveKeys').addEventListener('click', saveAllKeys);
  
  // Test API keys
  document.getElementById('testOpenAI').addEventListener('click', () => testAPI('openai'));
  document.getElementById('testClaude').addEventListener('click', () => testAPI('claude'));
  document.getElementById('testGemini').addEventListener('click', () => testAPI('gemini'));
  document.getElementById('testCohere').addEventListener('click', () => testAPI('cohere'));
  
  // Model selection changes
  document.getElementById('primaryModel').addEventListener('change', saveModelSettings);
  document.getElementById('fallbackModel').addEventListener('change', saveModelSettings);
  document.getElementById('geminiModel').addEventListener('change', saveModelSettings);
  
  // Feature toggles
  document.getElementById('smartValidation').addEventListener('change', saveFeatureSettings);
  document.getElementById('imageSupport').addEventListener('change', saveFeatureSettings);
  document.getElementById('smartCaching').addEventListener('change', saveFeatureSettings);
  document.getElementById('contextAware').addEventListener('change', saveFeatureSettings);
  document.getElementById('multiModelConsensus').addEventListener('change', saveFeatureSettings);
  document.getElementById('chunkedProcessing').addEventListener('change', saveFeatureSettings);
  document.getElementById('chunkSize').addEventListener('change', saveFeatureSettings);
  
  // Data management
  document.getElementById('exportData').addEventListener('click', exportAnswerHistory);
  document.getElementById('importData').addEventListener('click', importAnswerHistory);
  document.getElementById('clearData').addEventListener('click', clearAllData);
}

function saveAllKeys() {
  const keys = {
    openaiKey: document.getElementById('openaiKey').value.trim(),
    claudeKey: document.getElementById('claudeKey').value.trim(),
    geminiKey: document.getElementById('geminiKey').value.trim(),
    cohereKey: document.getElementById('cohereKey').value.trim()
  };
  
  chrome.storage.local.set(keys, function() {
    showStatus(document.getElementById('saveStatus'), 'All API keys saved successfully!', 'success');
  });
}

function saveModelSettings() {
  const settings = {
    primaryModel: document.getElementById('primaryModel').value,
    fallbackModel: document.getElementById('fallbackModel').value,
    geminiModel: document.getElementById('geminiModel').value
  };
  
  chrome.storage.local.set(settings);
}

function saveFeatureSettings() {
  const settings = {
    smartValidation: document.getElementById('smartValidation').checked,
    imageSupport: document.getElementById('imageSupport').checked,
    smartCaching: document.getElementById('smartCaching').checked,
    contextAware: document.getElementById('contextAware').checked,
    multiModelConsensus: document.getElementById('multiModelConsensus').checked,
    chunkedProcessing: document.getElementById('chunkedProcessing').checked,
    chunkSize: document.getElementById('chunkSize').value
  };
  
  chrome.storage.local.set(settings);
  updateChunkSizeVisibility(settings.chunkedProcessing);
}

function updateChunkSizeVisibility(chunkedProcessing) {
  const chunkSizeGroup = document.getElementById('chunkSizeGroup');
  if (chunkSizeGroup) {
    chunkSizeGroup.style.display = chunkedProcessing ? 'block' : 'none';
  }
}

async function testAPI(model) {
  const keyInput = document.getElementById(model + 'Key');
  const statusElement = document.getElementById(model + 'Status');
  const apiKey = keyInput.value.trim();
  
  if (!apiKey) {
    showStatus(statusElement, 'Please enter an API key first', 'error');
    return;
  }
  
  showStatus(statusElement, 'Testing API connection...', 'success');
  
  try {
    let response;
    const testPrompt = "Please respond with 'OK' if you can read this message.";
    
    switch (model) {
      case 'openai':
        response = await testOpenAI(apiKey, testPrompt);
        break;
      case 'claude':
        response = await testClaude(apiKey, testPrompt);
        break;
      case 'gemini':
        response = await testGemini(apiKey, testPrompt);
        break;
      case 'cohere':
        response = await testCohere(apiKey, testPrompt);
        break;
    }
    
    if (response && response.includes('OK')) {
      showStatus(statusElement, 'API connection successful!', 'success');
    } else {
      showStatus(statusElement, 'API responded but format unexpected', 'error');
    }
  } catch (error) {
    showStatus(statusElement, 'API test failed: ' + error.message, 'error');
  }
}

async function testOpenAI(apiKey, prompt) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 50
    })
  });
  
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }
  
  const data = await response.json();
  return data.choices[0].message.content;
}

async function testClaude(apiKey, prompt) {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: 'claude-3-haiku-20240307',
      max_tokens: 50,
      messages: [{ role: 'user', content: prompt }]
    })
  });
  
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }
  
  const data = await response.json();
  return data.content[0].text;
}

async function testGemini(apiKey, prompt) {
  // Get the selected Gemini model
  const geminiModel = document.getElementById('geminiModel').value || 'gemini-1.5-pro';
  
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${apiKey}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      contents: [{
        parts: [{ text: prompt }]
      }],
      generationConfig: {
        temperature: 0.1,
        maxOutputTokens: 50
      }
    })
  });
  
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }
  
  const data = await response.json();
  return data.candidates[0].content.parts[0].text;
}

async function testCohere(apiKey, prompt) {
  const response = await fetch('https://api.cohere.ai/v1/generate', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'command',
      prompt: prompt,
      max_tokens: 50,
      temperature: 0.1
    })
  });
  
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }
  
  const data = await response.json();
  return data.generations[0].text;
}

function showStatus(element, message, type) {
  element.textContent = message;
  element.className = `status ${type}`;
  element.style.display = 'block';
  
  setTimeout(() => {
    element.style.display = 'none';
  }, 5000);
}

function exportAnswerHistory() {
  chrome.storage.local.get(['answerHistory', 'quizCache'], function(result) {
    const data = {
      answerHistory: result.answerHistory || {},
      quizCache: result.quizCache || {},
      exportDate: new Date().toISOString()
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `canvas-quiz-data-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    
    URL.revokeObjectURL(url);
    showStatus(document.getElementById('dataStatus'), 'Data exported successfully!', 'success');
  });
}

function importAnswerHistory() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json';
  
  input.onchange = function(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(e) {
      try {
        const data = JSON.parse(e.target.result);
        
        chrome.storage.local.set({
          answerHistory: data.answerHistory || {},
          quizCache: data.quizCache || {}
        }, function() {
          showStatus(document.getElementById('dataStatus'), 'Data imported successfully!', 'success');
        });
      } catch (error) {
        showStatus(document.getElementById('dataStatus'), 'Invalid file format', 'error');
      }
    };
    reader.readAsText(file);
  };
  
  input.click();
}

function clearAllData() {
  if (confirm('Are you sure you want to clear all answer history and cache data? This cannot be undone.')) {
    chrome.storage.local.remove(['answerHistory', 'quizCache'], function() {
      showStatus(document.getElementById('dataStatus'), 'All data cleared successfully!', 'success');
    });
  }
} 