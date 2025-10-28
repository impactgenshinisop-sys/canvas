// Simple initialization system
let isInitialized = false;
let initializationAttempts = 0;
const MAX_ATTEMPTS = 10;

// Simple function to get element with retry
function getElement(selector) {
  return document.querySelector(selector);
}

  // Check if all required elements exist
function checkElements() {
  const requiredElements = [
    '#openSettings',
    '#answerAndHighlight',
    '#ocrQuestion',
    '#askAI',
    '#markAnswers',
    '#selectAnswers',
    '#answerWrongQuestions',
    '#solveEquations',
    '#shadowAnswer',
    '#shadow',
    '#analyzeAssignment',
    '#writeResponse',
    '#enableFloatingAI',
    '#extractQuizData',
    '#answerWrongQuestionsOnly',
    '#loadPreviousAnswers',
    '#errorBox',
    '#resultBox',
    '#answerInput',
    '#extractResult',
    '#extractError',
    '#extractContent',
    '#copyToClipboardBtn',
    // Edgenuity elements
    '#toggleSpeedControl',
    '#extractCaptions',
    '#downloadCaptions',
    '#copyCaptions',
    '#autoEnableEdgenuity',
    '#autoAnswerQuestion',
    '#questionResult',
    '#questionError',
    '#questionContent',
    '#captionResult',
    '#captionError',
    '#captionContent'
  ];
  
  for (const selector of requiredElements) {
    if (!getElement(selector)) {
      return false;
    }
  }
  return true;
}

// Initialize the extension
function initializeExtension() {
  if (isInitialized) return;
  
  console.log(`Initialization attempt ${initializationAttempts + 1}`);
  
  if (!checkElements()) {
    initializationAttempts++;
    if (initializationAttempts < MAX_ATTEMPTS) {
      setTimeout(initializeExtension, 100);
      return;
    } else {
      console.error('Failed to initialize after maximum attempts');
      const errorBox = getElement('#errorBox');
      if (errorBox) {
        errorBox.textContent = 'Failed to load extension. Please refresh the popup.';
        errorBox.style.display = 'block';
      }
      return;
    }
  }
  
  console.log('All elements found, initializing extension...');
  
  try {
    // Store elements globally
    window.extensionElements = {
      openSettings: getElement('#openSettings'),
      answerAndHighlight: getElement('#answerAndHighlight'),
      ocrQuestion: getElement('#ocrQuestion'),
      askAI: getElement('#askAI'),
      markAnswers: getElement('#markAnswers'),
      selectAnswers: getElement('#selectAnswers'),
      answerWrongQuestions: getElement('#answerWrongQuestions'),
      solveEquations: getElement('#solveEquations'),
      shadowAnswer: getElement('#shadowAnswer'),
      shadow: getElement('#shadow'),
      analyzeAssignment: getElement('#analyzeAssignment'),
      writeResponse: getElement('#writeResponse'),
      enableFloatingAI: getElement('#enableFloatingAI'),
      extractQuizData: getElement('#extractQuizData'),
      answerWrongQuestionsOnly: getElement('#answerWrongQuestionsOnly'),
      loadPreviousAnswers: getElement('#loadPreviousAnswers'),
      errorBox: getElement('#errorBox'),
      resultBox: getElement('#resultBox'),
      answerInput: getElement('#answerInput'),
      extractResult: getElement('#extractResult'),
      extractError: getElement('#extractError'),
      extractContent: getElement('#extractContent'),
      copyToClipboardBtn: getElement('#copyToClipboardBtn'),
      autoAnswerQuestion: getElement('#autoAnswerQuestion'),
      questionResult: getElement('#questionResult'),
      questionError: getElement('#questionError'),
      questionContent: getElement('#questionContent'),
      // Edgenuity elements
      skipForward: getElement('#skipForward'),
      skipBackward: getElement('#skipBackward'),
      toggleSpeedControl: getElement('#toggleSpeedControl'),
      extractCaptions: getElement('#extractCaptions'),
      downloadCaptions: getElement('#downloadCaptions'),
      copyCaptions: getElement('#copyCaptions'),
      unlockVideoControls: getElement('#unlockVideoControls'),
      removeRestrictions: getElement('#removeRestrictions'),
      autoSkipIntro: getElement('#autoSkipIntro'),
      autoEnableEdgenuity: getElement('#autoEnableEdgenuity'),
      captionResult: getElement('#captionResult'),
      captionError: getElement('#captionError'),
      captionContent: getElement('#captionContent')
    };
    
    setupEventListeners();
    
    isInitialized = true;
    console.log('Extension initialized successfully');
  } catch (error) {
    console.error('Error during initialization:', error);
    const errorBox = getElement('#errorBox');
    if (errorBox) {
      errorBox.textContent = 'Error initializing extension. Please refresh.';
      errorBox.style.display = 'block';
    }
  }
}

// Start initialization when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeExtension);
} else {
  // DOM is already loaded
  setTimeout(initializeExtension, 0);
}

// Also try initialization periodically as backup
setInterval(() => {
  if (!isInitialized) {
    initializeExtension();
  }
}, 200);

// Add a simple test to show the extension is working
console.log('Canvas Quiz Assistant Popup: Loading...');

// Edgenuity handler functions


async function handleToggleSpeedControl() {
  chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
    if (tabs && tabs[0] && tabs[0].id) {
      chrome.tabs.sendMessage(tabs[0].id, { 
        action: 'toggleSpeedControl'
      });
    }
  });
}

async function handleExtractCaptions() {
  const { captionResult, captionError, captionContent } = window.extensionElements || {};
  
  if (captionError) captionError.style.display = 'none';
  if (captionResult) captionResult.style.display = 'block';
  if (captionContent) captionContent.textContent = 'Extracting captions...';
  
  chrome.tabs.query({ active: true, currentWindow: true }, async tabs => {
    if (tabs && tabs[0] && tabs[0].id) {
      try {
        const response = await chrome.tabs.sendMessage(tabs[0].id, { 
          action: 'extractCaptions'
        });
        
        console.log('Popup: Extract captions response:', response);
        
        if (response && response.success) {
          if (captionContent) {
            captionContent.textContent = response.captions || 'No captions found';
            window.extractedCaptions = response.captions;
          }
          if (captionResult) {
            captionResult.style.display = 'block';
          }
        } else {
          if (captionError) {
            captionError.textContent = response.error || response.message || 'Failed to extract captions';
            captionError.style.display = 'block';
          }
          if (captionResult) {
            captionResult.style.display = 'none';
          }
        }
      } catch (error) {
        console.error('Popup: Error extracting captions:', error);
        if (captionError) {
          captionError.textContent = 'Error: ' + error.message;
          captionError.style.display = 'block';
        }
        if (captionResult) {
          captionResult.style.display = 'none';
        }
      }
    }
  });
}

async function handleDownloadCaptions() {
  if (!window.extractedCaptions) {
    alert('Please extract captions first');
    return;
  }
  
  const blob = new Blob([window.extractedCaptions], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'edgenuity_captions.txt';
  a.click();
  URL.revokeObjectURL(url);
}

async function handleCopyCaptions() {
  if (!window.extractedCaptions) {
    alert('Please extract captions first');
    return;
  }
  
  try {
    await navigator.clipboard.writeText(window.extractedCaptions);
    alert('Captions copied to clipboard!');
  } catch (error) {
    // Fallback for older browsers
    const textArea = document.createElement('textarea');
    textArea.value = window.extractedCaptions;
    document.body.appendChild(textArea);
    textArea.select();
    document.execCommand('copy');
    document.body.removeChild(textArea);
    alert('Captions copied to clipboard!');
  }
}



async function handleAutoEnableEdgenuity() {
  const { autoEnableEdgenuity } = window.extensionElements || {};
  const isEnabled = autoEnableEdgenuity ? autoEnableEdgenuity.checked : false;
  
  chrome.storage.local.set({ autoEnableEdgenuity: isEnabled });
  
  chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
    if (tabs && tabs[0] && tabs[0].id) {
      chrome.tabs.sendMessage(tabs[0].id, { 
        action: 'updateAutoEnable', 
        enabled: isEnabled 
      });
    }
  });
}

async function handleSolveEquations() {
  const { errorBox, resultBox } = window.extensionElements || {};
  
  try {
    if (errorBox) {
      errorBox.style.display = 'none';
      errorBox.textContent = '';
    }
    
    if (resultBox) {
      resultBox.style.display = 'block';
      resultBox.textContent = 'Solving equations and filling in answers...';
    }
    
    console.log('Solving equations and fill-in questions');
    
    chrome.tabs.query({ active: true, currentWindow: true }, async tabs => {
      if (!tabs || !tabs[0] || !tabs[0].id) {
        throw new Error('No active tab found');
      }
      
      const response = await chrome.tabs.sendMessage(tabs[0].id, { 
        action: 'solveEquationsAndFillIn'
      });
      
      if (response && response.success) {
        if (resultBox) {
          resultBox.textContent = `Success! ${response.message || 'Processed equations and fill-in questions'}`;
        }
      } else {
        throw new Error(response?.error || 'Failed to solve equations');
      }
    });
    
  } catch (error) {
    console.error('Error in handleSolveEquations:', error);
    if (errorBox) {
      errorBox.textContent = `Error: ${error.message}`;
      errorBox.style.display = 'block';
    }
  }
}

async function handleShadowAnswer() {
  const { errorBox, resultBox } = window.extensionElements || {};
  
  try {
    if (errorBox) {
      errorBox.style.display = 'none';
      errorBox.textContent = '';
    }
    
    if (resultBox) {
      resultBox.style.display = 'block';
      resultBox.textContent = 'Generating shadow answers...';
    }
    
    console.log('Generating shadow answers (overlay only)');
    
    chrome.tabs.query({ active: true, currentWindow: true }, async tabs => {
      if (!tabs || !tabs[0] || !tabs[0].id) {
        throw new Error('No active tab found');
      }
      
      const response = await chrome.tabs.sendMessage(tabs[0].id, { 
        action: 'shadowAnswer'
      });
      
      if (response && response.success) {
        if (resultBox) {
          resultBox.textContent = `Success! ${response.message || 'Shadow answers displayed (overlay only)'}`;
        }
      } else {
        throw new Error(response?.error || 'Failed to generate shadow answers');
      }
    });
    
  } catch (error) {
    console.error('Error generating shadow answers:', error);
    if (errorBox) {
      errorBox.textContent = error.message;
      errorBox.style.display = 'block';
    }
  }
}

async function handleShadow() {
  const { errorBox, resultBox } = window.extensionElements || {};
  
  try {
    if (errorBox) {
      errorBox.style.display = 'none';
      errorBox.textContent = '';
    }
    
    if (resultBox) {
      resultBox.style.display = 'block';
      resultBox.textContent = 'Processing all question types...';
    }
    
    console.log('Shadow mode: Processing multiple choice + fill-in questions');
    
    chrome.tabs.query({ active: true, currentWindow: true }, async tabs => {
      if (!tabs || !tabs[0] || !tabs[0].id) {
        throw new Error('No active tab found');
      }
      
      // First, do shadow answer for fill-in questions
      const shadowResponse = await chrome.tabs.sendMessage(tabs[0].id, { 
        action: 'shadowAnswer'
      });
      
      // Then, do answer & highlight for multiple choice
      await new Promise(resolve => setTimeout(resolve, 500)); // Small delay
      
      const answerHighlightResponse = await chrome.tabs.sendMessage(tabs[0].id, { 
        action: 'handleShadowAndHighlight'
      });
      
      if (answerHighlightResponse && answerHighlightResponse.success) {
        if (resultBox) {
          resultBox.textContent = `Success! Shadow answers displayed for all question types.`;
        }
      } else {
        throw new Error(answerHighlightResponse?.error || 'Failed to process shadow mode');
      }
    });
    
  } catch (error) {
    console.error('Error in shadow mode:', error);
    if (errorBox) {
      errorBox.textContent = error.message;
      errorBox.style.display = 'block';
    }
  }
}

async function handleAutoAnswerQuestion() {
  console.log('Auto-answer question button clicked');
  
  const { questionResult, questionError, questionContent } = window.extensionElements || {};
  
  // Hide previous results
  if (questionResult) questionResult.style.display = 'none';
  if (questionError) questionError.style.display = 'none';
  
  try {
    // Get current tab
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tabs || !tabs[0] || !tabs[0].id) {
      throw new Error('No active tab found');
    }
    
    console.log('Popup: Current tab info:', {
      id: tabs[0].id,
      url: tabs[0].url,
      title: tabs[0].title
    });
    
    // Send message to content script to extract question and get AI answer
    let response;
    let retryCount = 0;
    const maxRetries = 3;
    
    while (retryCount < maxRetries) {
      try {
        response = await chrome.tabs.sendMessage(tabs[0].id, { 
          action: 'autoAnswerEdgenuityQuestion'
        });
        break; // Success, exit retry loop
      } catch (error) {
        retryCount++;
        console.log(`Popup: Attempt ${retryCount} failed:`, error.message);
        
        if (retryCount >= maxRetries) {
          throw new Error(`Failed to connect to content script after ${maxRetries} attempts. Please refresh the page and try again.`);
        }
        
        // Wait before retrying
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
    
    console.log('Popup: Received response:', response);
    
    if (response && response.success) {
      // Display the result
      if (questionContent) {
        questionContent.innerHTML = `
          <div style="margin-bottom: 15px;">
            <h4 style="margin: 0 0 10px 0; color: #333;">Question Extracted:</h4>
            <div style="background: #f8f9fa; padding: 10px; border-radius: 4px; margin-bottom: 10px;">
              ${response.questionInfo}
            </div>
          </div>
          <div>
            <h4 style="margin: 0 0 10px 0; color: #333;">AI Answer:</h4>
            <div style="background: #e8f5e8; padding: 10px; border-radius: 4px; border-left: 4px solid #28a745;">
              ${response.aiAnswer}
            </div>
          </div>
          ${response.autoSelected ? '<div style="margin-top: 10px; color: #28a745; font-weight: bold;">✓ Answer auto-selected on page!</div>' : ''}
        `;
      }
      if (questionResult) questionResult.style.display = 'block';
    } else {
      let errorMessage = response?.error || 'Failed to get AI answer';
      if (response?.details) {
        errorMessage += `\n\nDebug Info:\nURL: ${response.details.url}\nTimestamp: ${response.details.timestamp}\nEnhancer Status: ${response.details.enhancerStatus}`;
      }
      throw new Error(errorMessage);
    }
    
  } catch (error) {
    console.error('Error in handleAutoAnswerQuestion:', error);
    console.error('Error details:', {
      message: error.message,
      stack: error.stack,
      name: error.name
    });
    
    if (questionError) {
      let errorText = `Error: ${error.message}`;
      
      // Add helpful troubleshooting info
      if (error.message.includes('Could not establish connection')) {
        errorText += '\n\nTroubleshooting:\n1. Make sure you are on an Edgenuity page\n2. Refresh the page and try again\n3. Check if the extension is enabled for this site';
      }
      
      questionError.textContent = errorText;
      questionError.style.display = 'block';
    }
    if (questionResult) questionResult.style.display = 'block';
  }
}

function loadSavedKeys() {
  try {
    const { openaiInput, geminiInput, modelSelect } = window.extensionElements || {};
    
    if (!openaiInput || !geminiInput || !modelSelect) {
      console.error('Required DOM elements not found for loading keys');
      return;
    }
    
    chrome.storage.local.get(['openaiKey', 'geminiKey', 'selectedModel'], function(result) {
      try {
        if (result.openaiKey && openaiInput) {
          openaiInput.value = result.openaiKey;
        }
        if (result.geminiKey && geminiInput) {
          geminiInput.value = result.geminiKey;
        }
        if (result.selectedModel && modelSelect) {
          modelSelect.value = result.selectedModel;
          updateKeyVisibility(result.selectedModel);
        }
      } catch (error) {
        console.error('Error loading saved keys:', error);
      }
    });
  } catch (error) {
    console.error('Error in loadSavedKeys:', error);
  }
}

function setupModelSelection() {
  const { modelSelect } = window.extensionElements || {};
  if (!modelSelect) {
    console.error('Model select element not found');
    return;
  }
  
  modelSelect.addEventListener('change', function() {
    const selectedModel = this.value;
    updateKeyVisibility(selectedModel);
    chrome.storage.local.set({ selectedModel: selectedModel });
  });
}

function updateKeyVisibility(selectedModel) {
  const openaiGroup = document.getElementById('openaiKeyGroup');
  const geminiGroup = document.getElementById('geminiKeyGroup');
  
  if (!openaiGroup || !geminiGroup) {
    console.error('API key group elements not found');
    return;
  }
  
  if (selectedModel === 'openai') {
    openaiGroup.style.display = 'block';
    geminiGroup.style.display = 'none';
  } else {
    openaiGroup.style.display = 'none';
    geminiGroup.style.display = 'block';
  }
}

function setupEventListeners() {
  console.log('Setting up event listeners...');
  
  // Setup tab switching
  setupTabSwitching();
  
  const { 
    openSettings, 
    answerAndHighlight,
    ocrQuestion,
    askAI, 
    markAnswers, 
    selectAnswers, 
    answerWrongQuestions, 
    analyzeAssignment, 
    writeResponse, 
    extractQuizData, 
    loadPreviousAnswers,
    answerWrongQuestionsOnly,
    copyToClipboardBtn,
    // Edgenuity elements
    toggleSpeedControl,
    extractCaptions,
    downloadCaptions,
    copyCaptions,
    autoEnableEdgenuity,
    autoAnswerQuestion
  } = window.extensionElements || {};
  
  // Copy to clipboard button
  if (copyToClipboardBtn) {
    copyToClipboardBtn.addEventListener('click', handleCopyToClipboard);
    console.log('Copy to clipboard button listener added');
  } else {
    console.error('Copy to clipboard button not found');
  }

  // Answer wrong questions only button
  if (answerWrongQuestionsOnly) {
    answerWrongQuestionsOnly.addEventListener('click', handleAnswerWrongQuestionsOnly);
    console.log('Answer wrong questions only button listener added');
  } else {
    console.error('Answer wrong questions only button not found');
  }
  
  // Answer+Highlight button (combines Ask AI + Highlight Answers)
  if (answerAndHighlight) {
    answerAndHighlight.addEventListener('click', handleAnswerAndHighlight);
    console.log('Answer+Highlight button listener added');
  } else {
    console.error('Answer+Highlight button not found');
  }
  
  // OCR Question button
  if (ocrQuestion) {
    ocrQuestion.addEventListener('click', handleOCRQuestion);
    console.log('OCR Question button listener added');
  } else {
    console.error('OCR Question button not found');
  }
  
  // Open settings button
  if (openSettings) {
    openSettings.addEventListener('click', function() {
      chrome.runtime.openOptionsPage();
    });
    console.log('Open settings button listener added');
  } else {
    console.error('Open settings button not found');
  }
  
  // Ask AI button (gets answers from AI)
  if (askAI) {
    askAI.addEventListener('click', handleAutoSelect);
    console.log('Ask AI button listener added');
  } else {
    console.error('Ask AI button not found');
  }
  
  // Highlight answers button (highlight only)
  if (markAnswers) {
    markAnswers.addEventListener('click', () => runAction('mark'));
    console.log('Highlight answers button listener added');
  } else {
    console.error('Highlight answers button not found');
  }
  
  // Auto select button (actually select/check)
  if (selectAnswers) {
    selectAnswers.addEventListener('click', () => runAction('select'));
    console.log('Auto select button listener added');
  } else {
    console.error('Auto select button not found');
  }
  
  // Answer wrong questions button (uses quizloader functionality)
  if (answerWrongQuestions) {
    answerWrongQuestions.addEventListener('click', handleAnswerWrongQuestions);
    console.log('Answer wrong questions button listener added');
  } else {
    console.error('Answer wrong questions button not found');
  }
  
  // Assignment assistance buttons
  if (analyzeAssignment) {
    analyzeAssignment.addEventListener('click', () => handleAssignmentAction('analyze'));
    console.log('Analyze assignment button listener added');
  } else {
    console.error('Analyze assignment button not found');
  }
  
  if (writeResponse) {
    writeResponse.addEventListener('click', () => handleAssignmentAction('write'));
    console.log('Write response button listener added');
  } else {
    console.error('Write response button not found');
  }
  
  // Extract quiz data button
  if (extractQuizData) {
    extractQuizData.addEventListener('click', handleExtractQuizData);
    console.log('Extract quiz data button listener added');
  } else {
    console.error('Extract quiz data button not found');
  }
  
  // Load previous answers button
  if (loadPreviousAnswers) {
    loadPreviousAnswers.addEventListener('click', handleLoadPreviousAnswers);
    console.log('Load previous answers button listener added');
  } else {
    console.error('Load previous answers button not found');
  }
  
  // Answer wrong questions only button
  if (answerWrongQuestionsOnly) {
    answerWrongQuestionsOnly.addEventListener('click', handleAnswerWrongQuestionsOnly);
    console.log('Answer wrong questions only button listener added');
  } else {
    console.error('Answer wrong questions only button not found');
  }
  
  // Solve equations button
  const solveEquations = getElement('#solveEquations');
  if (solveEquations) {
    solveEquations.addEventListener('click', handleSolveEquations);
    console.log('Solve equations button listener added');
  } else {
    console.error('Solve equations button not found');
  }
  
  // Shadow Answer button
  const shadowAnswer = getElement('#shadowAnswer');
  if (shadowAnswer) {
    shadowAnswer.addEventListener('click', handleShadowAnswer);
    console.log('Shadow answer button listener added');
  } else {
    console.error('Shadow answer button not found');
  }
  
  // Shadow button (combines shadow answer + answer & highlight)
  const shadow = getElement('#shadow');
  if (shadow) {
    shadow.addEventListener('click', handleShadow);
    console.log('Shadow button listener added');
  } else {
    console.error('Shadow button not found');
  }
  
  // Floating AI toggle
  const enableFloatingAI = getElement('#enableFloatingAI');
  if (enableFloatingAI) {
    // Load saved state
    chrome.storage.local.get(['enableFloatingAI'], function(result) {
      if (result.enableFloatingAI !== undefined) {
        enableFloatingAI.checked = result.enableFloatingAI;
      }
    });
    
    enableFloatingAI.addEventListener('change', function() {
      const isEnabled = this.checked;
      chrome.storage.local.set({ enableFloatingAI: isEnabled });
      
      // Send message to content script to update floating AI state
      chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
        if (tabs && tabs[0] && tabs[0].id) {
          chrome.tabs.sendMessage(tabs[0].id, { 
            action: 'updateFloatingAIState', 
            enabled: isEnabled 
          });
        }
      });
      
      console.log('Floating AI state updated:', isEnabled);
    });
    console.log('Floating AI toggle listener added');
  } else {
    console.error('Floating AI toggle not found');
  }
  
  // Edgenuity event listeners
  if (toggleSpeedControl) {
    toggleSpeedControl.addEventListener('click', handleToggleSpeedControl);
    console.log('Toggle speed control button listener added');
  }
  
  if (extractCaptions) {
    extractCaptions.addEventListener('click', handleExtractCaptions);
    console.log('Extract captions button listener added');
  }
  
  if (downloadCaptions) {
    downloadCaptions.addEventListener('click', handleDownloadCaptions);
    console.log('Download captions button listener added');
  }
  
  if (copyCaptions) {
    copyCaptions.addEventListener('click', handleCopyCaptions);
    console.log('Copy captions button listener added');
  }
  
  if (autoEnableEdgenuity) {
    autoEnableEdgenuity.addEventListener('change', handleAutoEnableEdgenuity);
    console.log('Auto enable Edgenuity toggle listener added');
  }
  
  if (autoAnswerQuestion) {
    autoAnswerQuestion.addEventListener('click', handleAutoAnswerQuestion);
    console.log('Auto answer question button listener added');
  }
  
  // Setup speed button listeners
  setupSpeedButtonListeners();
  
  console.log('Event listeners setup complete');
  
  // Check current speed status
  checkCurrentSpeedStatus();
}

function checkCurrentSpeedStatus() {
  // Check if we're on an Edgenuity page and get current speed
  chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
    if (tabs && tabs[0] && tabs[0].id) {
      chrome.tabs.sendMessage(tabs[0].id, { 
        action: 'getCurrentSpeed'
      }, response => {
        if (response && response.success) {
          const currentSpeedDisplay = document.getElementById('currentSpeedDisplay');
          const currentSpeedStatus = document.getElementById('currentSpeedStatus');
          if (currentSpeedDisplay && response.speed) {
            currentSpeedDisplay.textContent = response.speed + 'x';
          }
          if (currentSpeedStatus) {
            currentSpeedStatus.style.display = 'block';
          }
        }
      });
    }
  });
}

// Tab switching functionality
function setupTabSwitching() {
  const tabButtons = document.querySelectorAll('.tab-button');
  const tabContents = document.querySelectorAll('.tab-content');
  
  tabButtons.forEach(button => {
    button.addEventListener('click', () => {
      const targetTab = button.getAttribute('data-tab');
      
      // Remove active class from all buttons and contents
      tabButtons.forEach(btn => btn.classList.remove('active'));
      tabContents.forEach(content => content.classList.remove('active'));
      
      // Add active class to clicked button and corresponding content
      button.classList.add('active');
      document.getElementById(`${targetTab}-tab`).classList.add('active');
    });
  });
}

// Speed button functionality
function setupSpeedButtonListeners() {
  const speedButtons = document.querySelectorAll('.speed-btn');
  
  speedButtons.forEach(button => {
    button.addEventListener('click', () => {
      const speed = button.getAttribute('data-speed');
      
      // Remove active class from all speed buttons
      speedButtons.forEach(btn => btn.classList.remove('active'));
      
      // Add active class to clicked button
      button.classList.add('active');
      
      // Update speed display in popup
      const currentSpeedDisplay = document.getElementById('currentSpeedDisplay');
      const currentSpeedStatus = document.getElementById('currentSpeedStatus');
      if (currentSpeedDisplay) {
        currentSpeedDisplay.textContent = speed + 'x';
      }
      if (currentSpeedStatus) {
        currentSpeedStatus.style.display = 'block';
      }
      
      // Send speed change to content script
      chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
        if (tabs && tabs[0] && tabs[0].id) {
          chrome.tabs.sendMessage(tabs[0].id, { 
            action: 'setVideoSpeed', 
            speed: parseFloat(speed) 
          });
        }
      });
    });
  });
}

function parseAnswers(input) {
  const map = {};
  if (!input || typeof input !== 'string') return map;
  
  input.split('\n').forEach(line => {
    // Match both single answers (1. A) and multiple answers (1. A, B) for compatibility
    const match = line.trim().match(/^(\d+)\.\s*([A-D](?:\s*,\s*[A-D])*)$/i);
    if (match) {
      const answers = match[2].split(',').map(a => a.trim().toUpperCase());
      // Only take the first answer if multiple are provided
      map[parseInt(match[1])] = [answers[0]];
    }
  });
  return map;
}

// Enhanced API functions
async function getSettings() {
  return new Promise((resolve) => {
    chrome.storage.local.get([
      'openaiKey', 'claudeKey', 'geminiKey', 'cohereKey',
      'primaryModel', 'fallbackModel', 'geminiModel',
      'smartValidation', 'imageSupport', 'smartCaching', 'contextAware', 'multiModelConsensus',
      'chunkedProcessing', 'chunkSize'
    ], resolve);
  });
}

async function getGeminiModel() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['geminiModel'], (result) => {
      resolve(result.geminiModel || 'gemini-2.0-flash-exp');
    });
  });
}

function validateApiKey(apiKey, model) {
  if (model === 'openai') {
    return apiKey && apiKey.startsWith('sk-') && apiKey.length > 20;
  } else if (model === 'claude') {
    return apiKey && apiKey.startsWith('sk-ant-') && apiKey.length > 20;
  } else if (model === 'gemini') {
    return apiKey && apiKey.startsWith('AIzaSy') && apiKey.length >= 35;
  } else if (model === 'cohere') {
    return apiKey && apiKey.length > 20;
  }
  return false;
}

async function callMultiModelAPI(settings, prompt, context = {}) {
  const responses = [];
  const models = settings.multiModelConsensus ? 
    [settings.primaryModel, settings.fallbackModel] : 
    [settings.primaryModel];

  for (const model of models) {
    try {
      const apiKey = settings[model + 'Key'];
      if (!apiKey) continue;

      let response;
      switch (model) {
        case 'openai':
          response = await callOpenAIAPI(apiKey, prompt, context);
          break;
        case 'claude':
          response = await callClaudeAPI(apiKey, prompt, context);
          break;
        case 'gemini':
          response = await callGeminiAPI(apiKey, prompt, context);
          break;
        case 'cohere':
          response = await callCohereAPI(apiKey, prompt, context);
          break;
      }
      
      if (response) {
        responses.push({ model, response });
      }
    } catch (error) {
      console.error(`Error calling ${model} API:`, error);
    }
  }

  if (responses.length === 0) {
    throw new Error('No AI models responded successfully');
  }

  if (settings.multiModelConsensus && responses.length > 1) {
    return getConsensusAnswer(responses);
  }

  return responses[0].response;
}

async function callOpenAIAPI(apiKey, prompt, context = {}) {
  const enhancedPrompt = buildEnhancedPrompt(prompt, context);
  
  const response = await fetchWithTimeout('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'gpt-4',
      messages: [{ role: 'user', content: enhancedPrompt }],
      max_tokens: 1000,
      temperature: 0.1
    })
  }, 30000);

  if (!response.ok) {
    throw new Error(`OpenAI API error (${response.status}): ${response.statusText}`);
  }

  const data = await response.json();
  return data.choices[0].message.content.trim();
}

async function callClaudeAPI(apiKey, prompt, context = {}) {
  const enhancedPrompt = buildEnhancedPrompt(prompt, context);
  
  const response = await fetchWithTimeout('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: 'claude-3-sonnet-20240229',
      max_tokens: 1000,
      messages: [{ role: 'user', content: enhancedPrompt }]
    })
  }, 30000);

  if (!response.ok) {
    throw new Error(`Claude API error (${response.status}): ${response.statusText}`);
  }

  const data = await response.json();
  return data.content[0].text.trim();
}

async function callCohereAPI(apiKey, prompt, context = {}) {
  const enhancedPrompt = buildEnhancedPrompt(prompt, context);
  
  const response = await fetchWithTimeout('https://api.cohere.ai/v1/generate', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'command',
      prompt: enhancedPrompt,
      max_tokens: 1000,
      temperature: 0.1
    })
  }, 30000);

  if (!response.ok) {
    throw new Error(`Cohere API error (${response.status}): ${response.statusText}`);
  }

  const data = await response.json();
  return data.generations[0].text.trim();
}

function buildEnhancedPrompt(prompt, context) {
  let enhancedPrompt = prompt;
  
  if (context.courseName) {
    enhancedPrompt = `Course: ${context.courseName}\n\n${enhancedPrompt}`;
  }
  
  if (context.previousQuestions && context.previousQuestions.length > 0) {
    enhancedPrompt = `Previous questions context:\n${context.previousQuestions.join('\n')}\n\n${enhancedPrompt}`;
  }
  
  if (context.imageDescriptions && context.imageDescriptions.length > 0) {
    enhancedPrompt = `Image descriptions:\n${context.imageDescriptions.join('\n')}\n\n${enhancedPrompt}`;
  }
  
  enhancedPrompt += '\n\nPlease provide the most accurate answer possible. If you are unsure, indicate your confidence level.';
  
  return enhancedPrompt;
}

function getConsensusAnswer(responses) {
  // Simple consensus: if answers are similar, use the most common one
  const answers = responses.map(r => r.response.trim().toLowerCase());
  
  // Count occurrences
  const counts = {};
  answers.forEach(answer => {
    counts[answer] = (counts[answer] || 0) + 1;
  });
  
  // Find most common answer
  const mostCommon = Object.entries(counts).reduce((a, b) => counts[a] > counts[b] ? a : b);
  
  if (mostCommon[1] > 1) {
    return `Consensus (${mostCommon[1]}/${responses.length} models): ${mostCommon[0]}`;
  }
  
  // If no consensus, return the first response with a note
  return `No consensus - using ${responses[0].model}: ${responses[0].response}`;
}

function getPreviousQuestions(answerHistory, questionId) {
  if (!answerHistory || !questionId) return [];
  
  const previousQuestions = [];
  Object.values(answerHistory).forEach(attempts => {
    if (Array.isArray(attempts)) {
      attempts.forEach(attempt => {
        if (attempt.answers && attempt.answers[questionId]) {
          previousQuestions.push(`Previous answer: ${attempt.answers[questionId]}`);
        }
      });
    }
  });
  
  return previousQuestions;
}

function chunkArray(array, chunkSize) {
  const chunks = [];
  for (let i = 0; i < array.length; i += chunkSize) {
    chunks.push(array.slice(i, i + chunkSize));
  }
  return chunks;
}

async function processQuestionsInChunks(questions, settings, quizContext, answerHistory, tabs, errorBox, resultBox) {
  const chunkSize = parseInt(settings.chunkSize) || 5;
  const chunks = chunkArray(questions, chunkSize);
  let allAnswers = "";
  let processedCount = 0;
  
  resultBox.textContent = `Processing ${questions.length} questions in ${chunks.length} chunks...`;
  resultBox.style.display = "block";
  
  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    const chunkNumber = i + 1;
    
    // Update progress
    resultBox.textContent = `Processing chunk ${chunkNumber}/${chunks.length} (${processedCount + 1}-${processedCount + chunk.length} of ${questions.length})...`;
    
    try {
      // Process each question in the chunk individually for better accuracy
      for (const question of chunk) {
        // Build context for this question
        const context = {
          courseName: quizContext.context?.courseName,
          previousQuestions: getPreviousQuestions(answerHistory, question.questionId),
          imageDescriptions: question.images.map(img => `Image ${img.index + 1}: ${img.alt || 'No description'}`)
        };
        
        const prompt = `CRITICAL: You must return the answer with the EXACT question number from the prompt.

Question ${question.number}: ${question.question}\n\nOptions:\n${question.options.map((opt, idx) => `${String.fromCharCode(65 + idx)}. ${opt}`).join('\n')}\n\nPlease provide the answer as: ${question.number}. [LETTER]\nExample: ${question.number}. A\n\nCRITICAL: Use the EXACT question number shown above (${question.number}). Do NOT change it.`;
        
        let answer = await callMultiModelAPI(settings, prompt, context);
        
        // Validate answer if smart validation is enabled
        if (settings.smartValidation) {
          const validation = await new Promise((resolve) => {
            chrome.tabs.sendMessage(tabs[0].id, { 
              action: 'validateAnswer', 
              questionId: question.questionId, 
              answer: answer 
            }, resolve);
          });
          
          if (!validation.valid) {
            answer += ` (⚠️ ${validation.reason})`;
          } else if (validation.confidence > 0.8) {
            answer += ` (✅ High confidence)`;
          }
        }
        
        allAnswers += `${question.number}. ${answer}\n`;
        processedCount++;
      }
      
      // Small delay between chunks to avoid rate limiting
      if (i < chunks.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
      
    } catch (error) {
      console.error(`Error processing chunk ${chunkNumber}:`, error);
      resultBox.textContent += `\nError in chunk ${chunkNumber}: ${error.message}`;
    }
  }
  
  return allAnswers;
}

async function processQuestionsAllAtOnce(questions, settings, quizContext, answerHistory, tabs, errorBox, resultBox) {
  let allAnswers = "";
  
  resultBox.textContent = `Processing all ${questions.length} questions at once...`;
  resultBox.style.display = "block";
  
  for (const question of questions) {
    // Build context for this question
    const context = {
      courseName: quizContext.context?.courseName,
      previousQuestions: getPreviousQuestions(answerHistory, question.questionId),
      imageDescriptions: question.images.map(img => `Image ${img.index + 1}: ${img.alt || 'No description'}`)
    };
    
    const prompt = `Question ${question.number}: ${question.question}\n\nOptions:\n${question.options.map((opt, idx) => `${String.fromCharCode(65 + idx)}. ${opt}`).join('\n')}\n\nPlease provide the most accurate answer as a single letter (A, B, C, or D). Only respond with the letter.`;
    
    let answer = await callMultiModelAPI(settings, prompt, context);
    
    // Validate answer if smart validation is enabled
    if (settings.smartValidation) {
      const validation = await new Promise((resolve) => {
        chrome.tabs.sendMessage(tabs[0].id, { 
          action: 'validateAnswer', 
          questionId: question.questionId, 
          answer: answer 
        }, resolve);
      });
      
      if (!validation.valid) {
        answer += ` (⚠️ ${validation.reason})`;
      } else if (validation.confidence > 0.8) {
        answer += ` (✅ High confidence)`;
      }
    }
    
    allAnswers += `${question.number}. ${answer}\n`;
  }
  
  return allAnswers;
}

async function handleAssignmentAction(action) {
  const { errorBox, resultBox } = window.extensionElements || {};
  
  if (!errorBox || !resultBox) {
    console.error("Required DOM elements not found");
    return;
  }
  
  errorBox.textContent = "";
  resultBox.textContent = "";
  errorBox.style.display = "none";
  resultBox.style.display = "none";
  
  // Get settings from storage
  const settings = await getSettings();
  
  if (!settings.primaryModel || !settings[settings.primaryModel + 'Key']) {
    errorBox.textContent = "Please configure API keys in Advanced Settings";
    errorBox.style.display = "block";
    return;
  }
  
  chrome.tabs.query({ active: true, currentWindow: true }, async tabs => {
    if (!tabs || !tabs[0] || !tabs[0].id) {
      errorBox.textContent = "No active tab found";
      errorBox.style.display = "block";
      return;
    }
    
    try {
      // Get assignment context from content script
      const assignmentContext = await new Promise((resolve) => {
        chrome.tabs.sendMessage(tabs[0].id, { action: 'getAssignmentContext' }, resolve);
      });
      
      if (!assignmentContext) {
        errorBox.textContent = "Unable to get page context. Please make sure you're on a Canvas page.";
        errorBox.style.display = "block";
        return;
      }
      
      // Handle unknown assignment types by treating them as general page analysis
      if (assignmentContext.assignmentType === 'unknown') {
        assignmentContext.assignmentType = 'page';
        assignmentContext.title = assignmentContext.title || 'Canvas Page';
      }
      
      resultBox.textContent = `Analyzing ${assignmentContext.assignmentType}...`;
      resultBox.style.display = "block";
      
      let response;
      switch (action) {
        case 'analyze':
          response = await analyzeAssignment(assignmentContext, settings);
          break;
        case 'write':
          response = await writeAssignmentResponse(assignmentContext, settings);
          break;
        default:
          errorBox.textContent = "Unknown action";
          errorBox.style.display = "block";
          return;
      }
      
      resultBox.textContent = response;
      resultBox.style.display = "block";
      
    } catch (error) {
      errorBox.textContent = "Error: " + error.message;
      errorBox.style.display = "block";
    }
  });
}

async function analyzeAssignment(assignmentContext, settings) {
  let prompt;
  
  if (assignmentContext.assignmentType === 'page') {
    // General page analysis
    prompt = `Please analyze this Canvas page and provide a comprehensive breakdown:

Page Title: ${assignmentContext.title}
Page URL: ${assignmentContext.pageUrl}
Page Content: ${assignmentContext.pageContent}
Course Name: ${assignmentContext.courseName}

Please provide:
1. Summary of the page content and purpose
2. Key information and requirements found
3. Important points to note
4. Suggested actions or next steps
5. How this page relates to the course

Format your response clearly with headings and bullet points.`;
  } else {
    // Specific assignment analysis
    prompt = `Please analyze this ${assignmentContext.assignmentType} assignment and provide a comprehensive breakdown:

Assignment Title: ${assignmentContext.title}
Instructions: ${assignmentContext.instructions}
Requirements: ${assignmentContext.requirements}
Due Date: ${assignmentContext.dueDate}
Points: ${assignmentContext.points}

Please provide:
1. Key requirements and expectations
2. Suggested approach and structure
3. Important points to address
4. Potential challenges or areas of focus
5. Tips for success

Format your response clearly with headings and bullet points.`;
  }
  
  return await callMultiModelAPI(settings, prompt, { courseName: assignmentContext.courseName });
}



async function writeAssignmentResponse(assignmentContext, settings) {
  const prompt = `Write a comprehensive response for this ${assignmentContext.assignmentType} assignment:

Assignment Title: ${assignmentContext.title}
Instructions: ${assignmentContext.instructions}
Requirements: ${assignmentContext.requirements}
Word Count: ${assignmentContext.wordCount || '200+ words'}

Please write a well-structured response that:
1. Addresses all requirements and prompts
2. Uses appropriate academic tone
3. Includes relevant examples or evidence
4. Meets the word count requirement
5. Is ready for submission

Write the complete response in a clear, professional format.`;
  
  return await callMultiModelAPI(settings, prompt, { courseName: assignmentContext.courseName });
}



function runAction(type) {
  const { answerInput, errorBox, resultBox } = window.extensionElements || {};
  
  if (!answerInput || !errorBox || !resultBox) {
    console.error("Required DOM elements not found");
    return;
  }
  
  const answerMap = parseAnswers(answerInput.value);
  
  errorBox.textContent = "";
  resultBox.textContent = "";
  errorBox.style.display = "none";
  resultBox.style.display = "none";
  
  if (Object.keys(answerMap).length === 0) {
    errorBox.textContent = "No valid answers found. Format should be like: 1. A or 2. B, C";
    errorBox.style.display = "block";
    return;
  }

  chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
    if (!tabs || !tabs[0] || !tabs[0].id) {
      errorBox.textContent = "No active tab found";
      errorBox.style.display = "block";
      return;
    }
    
    chrome.scripting.executeScript({
      target: { tabId: tabs[0].id },
      func: type === "mark" ? markAnswers : type === "select" ? selectAnswers : autoSelectAnswers,
      args: [answerMap]
    }, (results) => {
      if (chrome.runtime.lastError) {
        errorBox.textContent = "Script execution error: " + chrome.runtime.lastError.message;
        errorBox.style.display = "block";
        return;
      }
      if (results && results[0] && results[0].result) {
        resultBox.textContent = results[0].result;
        resultBox.style.display = "block";
      }
    });
  });
}

async function fetchWithTimeout(url, options, timeout = 30000) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);
  
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal
    });
    clearTimeout(timeoutId);
    return response;
  } catch (error) {
    clearTimeout(timeoutId);
    throw error;
  }
}

async function callGeminiAPI(apiKey, prompt) {
  try {
    console.log('Calling Gemini API with key:', apiKey.substring(0, 10) + '...');
    
    // Get the selected Gemini model from settings
    const geminiModel = await getGeminiModel();
    console.log('Using Gemini model:', geminiModel);
    
    const response = await fetchWithTimeout(`https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: prompt
          }]
        }],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 500,
        }
      })
    }, 30000);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Gemini API error response:', errorText);
      throw new Error(`Gemini API error (${response.status}): ${response.statusText}. Please check your API key and ensure it's valid.`);
    }

    const data = await response.json();
    console.log('Gemini API response:', data);
    
    if (!data.candidates || !data.candidates[0] || !data.candidates[0].content || !data.candidates[0].content.parts || !data.candidates[0].content.parts[0]) {
      throw new Error('Invalid response format from Gemini API');
    }

    return data.candidates[0].content.parts[0].text.trim();
  } catch (error) {
    console.error('Gemini API call failed:', error);
    throw error;
  }
}

async function handleAutoSelect() {
  const { errorBox, resultBox } = window.extensionElements || {};
  
  if (!errorBox || !resultBox) {
    console.error("Required DOM elements not found");
    return;
  }
  
  errorBox.textContent = "";
  resultBox.textContent = "";
  errorBox.style.display = "none";
  resultBox.style.display = "none";
  
  // AI is now enabled by default
    // Get settings from storage
    const settings = await getSettings();
    
    if (!settings.primaryModel || !settings[settings.primaryModel + 'Key']) {
      errorBox.textContent = "Please configure API keys in Advanced Settings";
      errorBox.style.display = "block";
      return;
    }
    
    chrome.tabs.query({ active: true, currentWindow: true }, async tabs => {
      if (!tabs || !tabs[0] || !tabs[0].id) {
        errorBox.textContent = "No active tab found";
        errorBox.style.display = "block";
        return;
      }
      
      try {
        // Get quiz context from content script
        const quizContext = await new Promise((resolve) => {
          chrome.tabs.sendMessage(tabs[0].id, { action: 'getQuizContext' }, resolve);
        });
        
        // Get answer history for validation
        const answerHistory = await new Promise((resolve) => {
          chrome.tabs.sendMessage(tabs[0].id, { action: 'getAnswerHistory' }, resolve);
        });
        
        chrome.scripting.executeScript({
          target: { tabId: tabs[0].id },
          func: () => {
            try {
              const questionBlocks = document.querySelectorAll('.display_question');
              if (!questionBlocks || questionBlocks.length === 0) {
                return { error: "No questions found on this page" };
              }
              
              const questions = [];
              questionBlocks.forEach((block, index) => {
                let qText = '';
                const qTextDiv = block.querySelector('.question_text');
                if (qTextDiv) qText = qTextDiv.innerText.trim();
                
                if (!qText) return;
                
                const options = [];
                const labels = block.querySelectorAll('label');
                labels.forEach((label, idx) => {
                  const optDiv = label.querySelector('.answer_label');
                  if (optDiv) {
                    const optionText = optDiv.innerText.trim();
                    if (optionText) options.push(optionText);
                  }
                });
                
                // Check for images in the question
                const images = block.querySelectorAll('img');
                const imageInfo = [];
                images.forEach((img, imgIdx) => {
                  imageInfo.push({
                    src: img.src,
                    alt: img.alt,
                    index: imgIdx
                  });
                });
                
                // Skip if no multiple choice options (don't return error)
                if (options.length === 0) {
                  console.log(`Skipping question ${index + 1} (no multiple choice options)`);
                  return;
                }
                
                // Extract equations/Latex content
                const equations = [];
                block.querySelectorAll('[data-equation-content]').forEach(el => {
                  const eq = el.getAttribute('data-equation-content');
                  if (eq) equations.push(eq);
                });
                
                block.querySelectorAll('script[type="math/tex"], script[type="math/mml"]').forEach(el => {
                  if (el.textContent && el.textContent.trim()) {
                    equations.push(el.textContent.trim());
                  }
                });
                
                const questionData = {
                  number: index + 1, // Keep original question number
                  question: qText + (equations.length > 0 ? '\n\nEquations:\n' + equations.join('\n') : ''),
                  options: options,
                  images: imageInfo,
                  equations: equations,
                  questionId: block.getAttribute('data-question-id') || index.toString()
                };
                
                questions.push(questionData);
              });
              
              if (questions.length === 0) {
                return { error: "No multiple choice questions found" };
              }
              
              return { questions: questions };
            } catch (error) {
              return { error: "Error extracting questions: " + error.message };
            }
          }
        }, async (results) => {
          if (chrome.runtime.lastError) {
            errorBox.textContent = "Script execution error: " + chrome.runtime.lastError.message;
            errorBox.style.display = "block";
            return;
          }
          
          if (results && results[0] && results[0].result) {
            const result = results[0].result;
            
            if (result.error) {
              errorBox.textContent = result.error;
              errorBox.style.display = "block";
              return;
            }
            
            if (result.questions && result.questions.length > 0) {
              try {
                let allAnswers = "";
                
                // Choose processing method based on settings
                if (settings.chunkedProcessing) {
                  allAnswers = await processQuestionsInChunks(
                    result.questions, 
                    settings, 
                    quizContext, 
                    answerHistory, 
                    tabs, 
                    errorBox, 
                    resultBox
                  );
                } else {
                  allAnswers = await processQuestionsAllAtOnce(
                    result.questions, 
                    settings, 
                    quizContext, 
                    answerHistory, 
                    tabs, 
                    errorBox, 
                    resultBox
                  );
                }
                
                resultBox.textContent = allAnswers;
                resultBox.style.display = "block";
                
                // Also store the answers in the answerInput for Auto Select functionality
                const { answerInput } = window.extensionElements || {};
                if (answerInput) {
                  answerInput.value = allAnswers;
                }
                
                // Show success message
                resultBox.textContent += "\n\n[✓] AI answers generated successfully! You can now click 'Auto Select' to apply them.";
                
              } catch (error) {
                errorBox.textContent = "AI API error: " + error.message;
                errorBox.style.display = "block";
              }
            } else {
              errorBox.textContent = "No questions found or extracted";
              errorBox.style.display = "block";
            }
          }
        });
      } catch (error) {
        errorBox.textContent = "Error: " + error.message;
        errorBox.style.display = "block";
      }
    });
}

function autoSelectAnswers(answerMap) {
  try {
    const questionBlocks = document.querySelectorAll('.display_question');
    let successCount = 0;
    let totalQuestions = 0;
    
    questionBlocks.forEach((block, index) => {
      const questionNumber = index + 1;
      const answers = answerMap[questionNumber];
      
      if (answers && answers.length > 0) {
        totalQuestions++;
        const labels = block.querySelectorAll('label');
        let found = false;
        
        labels.forEach((label, labelIndex) => {
          const input = label.querySelector('input[type="radio"], input[type="checkbox"]');
          if (input) {
            const optionLetter = String.fromCharCode(65 + labelIndex);
            if (answers.includes(optionLetter)) {
              input.checked = true;
              input.click();
              found = true;
            }
          }
        });
        
        if (found) successCount++;
      }
    });
    
    return `Auto-selected ${successCount} out of ${totalQuestions} questions successfully.`;
  } catch (error) {
    return `Error during auto-selection: ${error.message}`;
  }
}

function markAnswers(answerMap) {
  try {
    const questionBlocks = document.querySelectorAll('.display_question');
    let markedCount = 0;
    let totalQuestions = 0;
    
    questionBlocks.forEach((block, index) => {
      const questionNumber = index + 1;
      const answers = answerMap[questionNumber];
      
      if (answers && answers.length > 0) {
        totalQuestions++;
        const labels = block.querySelectorAll('label');
        let found = false;
        
        labels.forEach((label, labelIndex) => {
          const input = label.querySelector('input[type="radio"], input[type="checkbox"]');
          if (input) {
            const optionLetter = String.fromCharCode(65 + labelIndex);
            if (answers.includes(optionLetter)) {
              // Add a very subtle green outline around the radio/checkbox button
              input.style.outline = '1px solid rgba(76, 175, 80, 0.3)';
              input.style.outlineOffset = '1px';
              
              found = true;
            }
          }
        });
        
        if (found) markedCount++;
      }
    });
    
    return `Subtly marked ${markedCount} out of ${totalQuestions} questions successfully.`;
  } catch (error) {
    return `Error during marking: ${error.message}`;
  }
}

function selectAnswers(answerMap) {
  try {
    const questionBlocks = document.querySelectorAll('.display_question');
    let selectedCount = 0;
    let totalQuestions = 0;
    
    questionBlocks.forEach((block, index) => {
      const questionNumber = index + 1;
      const answers = answerMap[questionNumber];
      
      if (answers && answers.length > 0) {
        totalQuestions++;
        const labels = block.querySelectorAll('label');
        let found = false;
        
        // First, uncheck all options for this question
        labels.forEach((label) => {
          const input = label.querySelector('input[type="radio"], input[type="checkbox"]');
          if (input) {
            input.checked = false;
          }
        });
        
        // Then check the correct answers
        labels.forEach((label, labelIndex) => {
          const input = label.querySelector('input[type="radio"], input[type="checkbox"]');
          if (input) {
            const optionLetter = String.fromCharCode(65 + labelIndex);
            if (answers.includes(optionLetter)) {
              input.checked = true;
              // Trigger change event to ensure Canvas registers the selection
              input.dispatchEvent(new Event('change', { bubbles: true }));
              input.dispatchEvent(new Event('click', { bubbles: true }));
              found = true;
            }
          }
        });
        
        if (found) selectedCount++;
      }
    });
    
    return `Selected ${selectedCount} out of ${totalQuestions} questions successfully.`;
  } catch (error) {
    return `Error during selection: ${error.message}`;
  }
}

// Quiz Loader functionality
async function fetchPreviousAttempts() {
  try {
    const url = window.location.href;
    const courseId = parseInt(url.split("courses/")[1].split("/")[0]);
    const quizId = parseInt(url.split("quizzes/")[1].split("/")[0]);
    const baseUrl = url.split("/").slice(0, 3).join("/") + "/";
    
    if (!courseId || !quizId) {
      throw new Error("Unable to retrieve course or quiz ID");
    }
    
    const quizUrl = `${baseUrl}api/v1/courses/${courseId}/quizzes/${quizId}/`;
    const submissionsUrl = quizUrl + "submissions";
    
    const [quizResponse, submissionsResponse] = await Promise.all([
      fetch(quizUrl),
      fetch(submissionsUrl)
    ]);
    
    const [quizData, submissionsData] = await Promise.all([
      quizResponse.text(),
      submissionsResponse.text()
    ]);
    
    const quiz = JSON.parse(quizData);
    const submissions = JSON.parse(submissionsData).quiz_submissions;
    
    if (!submissions || submissions.length === 0) {
      return [];
    }
    
    const assignmentId = quiz.assignment_id;
    const userId = submissions[submissions.length - 1].user_id;
    
    if (!assignmentId) {
      console.log("No assignment id found. This is a practice quiz");
      return [];
    }
    
    if (!userId) {
      throw new Error("Unable to retrieve userId");
    }
    
    const submissionHistoryResponse = await fetch(
      `${baseUrl}api/v1/courses/${courseId}/assignments/${assignmentId}/submissions/${userId}?include[]=submission_history`
    );
    
    const submissionHistoryData = await submissionHistoryResponse.text();
    const submissionHistory = JSON.parse(submissionHistoryData).submission_history;
    
    return submissionHistory || [];
  } catch (error) {
    console.error("Error fetching previous attempts:", error);
    throw error;
  }
}

function analyzePreviousAnswers(submissionHistory) {
  if (!submissionHistory || submissionHistory.length === 0) {
    return null;
  }
  
  const firstSubmission = submissionHistory[0];
  if (!firstSubmission.submission_data) {
    return null;
  }
  
  const questionAnalysis = {};
  
  for (let i = 0; i < submissionHistory.length; i++) {
    const submission = submissionHistory[i];
    
    for (let questionData of submission.submission_data) {
      const questionId = questionData.question_id;
      const isCorrect = questionData.correct === 1;
      const isPartiallyCorrect = questionData.correct === "partial";
      const points = questionData.points;
      const text = questionData.text;
      
      if (!questionAnalysis[questionId]) {
        questionAnalysis[questionId] = {
          attempts: [],
          bestAnswer: null,
          latestAnswer: null,
          isCorrect: false,
          wrongAnswers: []
        };
      }
      
      const analysis = questionAnalysis[questionId];
      const attempt = {
        correct: isCorrect ? "true" : isPartiallyCorrect ? "partial" : "false",
        text: text,
        points: points,
        dynamicFields: questionData
      };
      
      analysis.attempts.push(attempt);
      analysis.latestAnswer = attempt;
      
      if (isCorrect || (analysis.bestAnswer && analysis.bestAnswer.points < points)) {
        analysis.bestAnswer = attempt;
      }
      
      if (!isCorrect && text) {
        analysis.wrongAnswers.push(text);
      }
      
      if (isCorrect) {
        analysis.isCorrect = true;
      }
    }
  }
  
  return questionAnalysis;
}

async function handleAnswerAndHighlight() {
  const { errorBox, resultBox } = window.extensionElements || {};
  
  if (!errorBox || !resultBox) {
    console.error("Required DOM elements not found");
    return;
  }
  
  errorBox.textContent = "";
  resultBox.textContent = "";
  errorBox.style.display = "none";
  resultBox.style.display = "none";
  
  try {
    // First, get AI answers (same as Ask AI button)
    resultBox.textContent = "Getting AI answers...";
    resultBox.style.display = "block";
    
    // Get settings from storage
    const settings = await getSettings();
    
    if (!settings.primaryModel || !settings[settings.primaryModel + 'Key']) {
      errorBox.textContent = "Please configure API keys in Advanced Settings";
      errorBox.style.display = "block";
      return;
    }
    
    chrome.tabs.query({ active: true, currentWindow: true }, async tabs => {
      if (!tabs || !tabs[0] || !tabs[0].id) {
        errorBox.textContent = "No active tab found";
        errorBox.style.display = "block";
        return;
      }
      
      try {
        // Get quiz context from content script
        const quizContext = await new Promise((resolve) => {
          chrome.tabs.sendMessage(tabs[0].id, { action: 'getQuizContext' }, resolve);
        });
        
        // Get answer history for validation
        const answerHistory = await new Promise((resolve) => {
          chrome.tabs.sendMessage(tabs[0].id, { action: 'getAnswerHistory' }, resolve);
        });
        
        chrome.scripting.executeScript({
          target: { tabId: tabs[0].id },
          func: () => {
            try {
              const questionBlocks = document.querySelectorAll('.display_question');
              if (!questionBlocks || questionBlocks.length === 0) {
                return { error: "No questions found on this page" };
              }
              
              const questions = [];
              questionBlocks.forEach((block, index) => {
                let qText = '';
                const qTextDiv = block.querySelector('.question_text');
                if (qTextDiv) qText = qTextDiv.innerText.trim();
                
                if (!qText) return;
                
                const options = [];
                const labels = block.querySelectorAll('label');
                labels.forEach((label, idx) => {
                  const optDiv = label.querySelector('.answer_label');
                  if (optDiv) {
                    const optionText = optDiv.innerText.trim();
                    if (optionText) options.push(optionText);
                  }
                });
                
                // Check for images in the question
                const images = block.querySelectorAll('img');
                const imageInfo = [];
                images.forEach((img, imgIdx) => {
                  imageInfo.push({
                    src: img.src,
                    alt: img.alt,
                    index: imgIdx
                  });
                });
                
                // Skip if no multiple choice options (don't return error)
                if (options.length === 0) {
                  console.log(`Skipping question ${index + 1} (no multiple choice options)`);
                  return;
                }
                
                // Extract equations/Latex content
                const equations = [];
                block.querySelectorAll('[data-equation-content]').forEach(el => {
                  const eq = el.getAttribute('data-equation-content');
                  if (eq) equations.push(eq);
                });
                
                block.querySelectorAll('script[type="math/tex"], script[type="math/mml"]').forEach(el => {
                  if (el.textContent && el.textContent.trim()) {
                    equations.push(el.textContent.trim());
                  }
                });
                
                const questionData = {
                  number: index + 1, // Keep original question number
                  question: qText + (equations.length > 0 ? '\n\nEquations:\n' + equations.join('\n') : ''),
                  options: options,
                  images: imageInfo,
                  equations: equations,
                  questionId: block.getAttribute('data-question-id') || index.toString()
                };
                
                questions.push(questionData);
              });
              
              if (questions.length === 0) {
                return { error: "No multiple choice questions found" };
              }
              
              return { questions: questions };
            } catch (error) {
              return { error: "Error extracting questions: " + error.message };
            }
          }
        }, async (results) => {
          if (chrome.runtime.lastError) {
            errorBox.textContent = "Script execution error: " + chrome.runtime.lastError.message;
            errorBox.style.display = "block";
            return;
          }
          
          if (results && results[0] && results[0].result) {
            const result = results[0].result;
            
            if (result.error) {
              errorBox.textContent = result.error;
              errorBox.style.display = "block";
              return;
            }
            
            if (result.questions && result.questions.length > 0) {
              try {
                let allAnswers = "";
                
                // Choose processing method based on settings
                if (settings.chunkedProcessing) {
                  allAnswers = await processQuestionsInChunks(
                    result.questions, 
                    settings, 
                    quizContext, 
                    answerHistory, 
                    tabs, 
                    errorBox, 
                    resultBox
                  );
                } else {
                  allAnswers = await processQuestionsAllAtOnce(
                    result.questions, 
                    settings, 
                    quizContext, 
                    answerHistory, 
                    tabs, 
                    errorBox, 
                    resultBox
                  );
                }
                
                // Store the answers in the answerInput for highlighting
                const { answerInput } = window.extensionElements || {};
                if (answerInput) {
                  answerInput.value = allAnswers;
                }
                
                // Now highlight the answers (same as Highlight Answers button)
                resultBox.textContent = "AI answers generated! Now highlighting answers...";
                resultBox.style.display = "block";
                
                const answerMap = parseAnswers(allAnswers);
                
                if (Object.keys(answerMap).length === 0) {
                  errorBox.textContent = "No valid answers found to highlight. Format should be like: 1. A or 2. B, C";
                  errorBox.style.display = "block";
                  return;
                }
                
                chrome.scripting.executeScript({
                  target: { tabId: tabs[0].id },
                  func: markAnswers,
                  args: [answerMap]
                }, (highlightResults) => {
                  if (chrome.runtime.lastError) {
                    errorBox.textContent = "Highlighting error: " + chrome.runtime.lastError.message;
                    errorBox.style.display = "block";
                    return;
                  }
                  
                  if (highlightResults && highlightResults[0] && highlightResults[0].result) {
                    resultBox.textContent = `✅ AI Answers Generated and Highlighted!\n\n${allAnswers}\n\n${highlightResults[0].result}`;
                    resultBox.style.display = "block";
                  } else {
                    resultBox.textContent = `✅ AI Answers Generated!\n\n${allAnswers}\n\nNote: Highlighting completed but no result message received.`;
                    resultBox.style.display = "block";
                  }
                });
                
              } catch (error) {
                errorBox.textContent = "AI API error: " + error.message;
                errorBox.style.display = "block";
              }
            } else {
              errorBox.textContent = "No questions found or extracted";
              errorBox.style.display = "block";
            }
          }
        });
      } catch (error) {
        errorBox.textContent = "Error: " + error.message;
        errorBox.style.display = "block";
      }
    });
    
  } catch (error) {
    console.error('Error in handleAnswerAndHighlight:', error);
    errorBox.textContent = "Error: " + error.message;
    errorBox.style.display = "block";
  }
}






async function handleLoadPreviousAnswers() {
  try {
    // Get current tab
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tabs || !tabs[0]) {
      throw new Error('No active tab found');
    }

    // Check if we're on a quiz take page
    if (!tabs[0].url.includes('/take')) {
      alert('This feature only works on quiz take pages. Please navigate to a quiz and try again.');
      return;
    }

    // Send message to content script to load previous answers
    const response = await chrome.tabs.sendMessage(tabs[0].id, { 
      action: 'loadPreviousAnswers' 
    });

    if (response && response.success) {
      alert('Previous answers loaded successfully! Check your quiz for auto-selected answers and visual indicators.');
    } else {
      throw new Error(response?.error || 'Failed to load previous answers');
    }

  } catch (error) {
    console.error('Error loading previous answers:', error);
    alert(`Error: ${error.message}`);
  }
}

async function handleCopyToClipboard() {
  if (!window.extractedQuizData) {
    console.error('No quiz data to copy');
    return;
  }
  
  try {
    await navigator.clipboard.writeText(window.extractedQuizData);
    
    // Show success feedback
    const copyBtn = document.getElementById('copyToClipboardBtn');
    if (copyBtn) {
      const originalText = copyBtn.textContent;
      copyBtn.textContent = '✅ Copied!';
      copyBtn.style.background = '#28a745';
      
      setTimeout(() => {
        copyBtn.textContent = originalText;
        copyBtn.style.background = '';
      }, 2000);
    }
  } catch (error) {
    console.error('Failed to copy to clipboard:', error);
    
    // Fallback: try using a temporary textarea
    try {
      const textarea = document.createElement('textarea');
      textarea.value = window.extractedQuizData;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      
      // Show success feedback
      const copyBtn = document.getElementById('copyToClipboardBtn');
      if (copyBtn) {
        const originalText = copyBtn.textContent;
        copyBtn.textContent = '✅ Copied!';
        copyBtn.style.background = '#28a745';
        
        setTimeout(() => {
          copyBtn.textContent = originalText;
          copyBtn.style.background = '';
        }, 2000);
      }
    } catch (fallbackError) {
      console.error('Fallback copy also failed:', fallbackError);
      alert('Failed to copy to clipboard. Please select and copy the text manually.');
    }
  }
}

async function handleExtractQuizData() {
  const extractResult = document.getElementById('extractResult');
  const extractError = document.getElementById('extractError');
  const extractContent = document.getElementById('extractContent');
  const copyToClipboardBtn = document.getElementById('copyToClipboardBtn');
  
  if (!extractResult || !extractError || !extractContent || !copyToClipboardBtn) {
    console.error('Required elements not found for extract quiz data');
    return;
  }
  
  try {
    extractError.style.display = 'none';
    extractResult.style.display = 'block';
    extractContent.textContent = 'Extracting quiz data...\n\n[Note: Images will be analyzed for content type and patterns automatically.]';
    copyToClipboardBtn.style.display = 'none';
    
    // Get current tab
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tabs || !tabs[0]) {
      throw new Error('No active tab found');
    }
    
    // Send message to content script to extract quiz data
    const response = await chrome.tabs.sendMessage(tabs[0].id, { 
      action: 'extractQuizData' 
    });
    
    if (response && response.success) {
      const quizData = response.data;
      
      // Clean function to remove encoding issues
      const cleanText = (text) => {
        if (!text) return '';
        return text
          .replace(/âœ…/g, '')
          .replace(/âœ"/g, '')
          .replace(/âœ/g, '')
          .replace(/œ…/g, '')
          .replace(/œ"/g, '')
          .replace(/â/g, '')
          .replace(/œ/g, '')
          .replace(/"/g, '')
          .replace(/…/g, '')
          .replace(/\[âœ"\]/g, '') // Remove the specific symbol you mentioned
          .replace(/âœ"/g, '') // Remove the symbol without brackets
          .replace(/\s+/g, ' ')
          .replace(/^\s+|\s+$/g, '');
      };

      // Format the extracted data
      let formattedData = `QUIZ EXTRACTION RESULTS\n`;
      formattedData += `========================\n\n`;
      formattedData += `Quiz Title: ${cleanText(quizData.title)}\n`;
      formattedData += `Score: ${cleanText(quizData.score)}\n`;
      formattedData += `Total Questions: ${quizData.questions.length}\n`;
      formattedData += `Correct Answers: ${quizData.correctCount}\n`;
      formattedData += `Incorrect Answers: ${quizData.incorrectCount}\n\n`;
      
      formattedData += `QUESTIONS AND ANSWERS:\n`;
      formattedData += `=======================\n\n`;
      
      quizData.questions.forEach((question, index) => {
        // Show points earned vs total points
        const pointsInfo = question.pointsTotal > 0 ? 
          `(${question.pointsEarned}/${question.pointsTotal} pts)` : 
          `(${question.pointsTotal} pts)`;
        
        formattedData += `Question ${question.number} ${pointsInfo}:\n`;
        formattedData += `${cleanText(question.text)}\n\n`;
        
        if (question.answers && question.answers.length > 0) {
          formattedData += `Answer options:\n`;
          question.answers.forEach(answer => {
            let status = '';
            if (answer.isSelected) {
              status = answer.isCorrect ? ' [SELECTED - CORRECT]' : ' [SELECTED - INCORRECT]';
            } else if (answer.isCorrect) {
              status = ' [CORRECT ANSWER]';
            }
            formattedData += `  ${answer.letter}) ${cleanText(answer.text)}${status}\n`;
          });
        }
        
        // Add question result summary
        if (question.wasCorrect) {
          formattedData += `\n[✓] Question ${question.number}: CORRECT (${question.pointsEarned}/${question.pointsTotal} points)\n`;
        } else {
          formattedData += `\n[X] Question ${question.number}: INCORRECT (${question.pointsEarned}/${question.pointsTotal} points)\n`;
        }
        
        formattedData += `\n`;
      });
      
      extractContent.textContent = formattedData;
      copyToClipboardBtn.style.display = 'block';
      
      // Store the formatted data for copying
      window.extractedQuizData = formattedData;
      
    } else {
      throw new Error(response?.error || 'Failed to extract quiz data');
    }
    
  } catch (error) {
    console.error('Error extracting quiz data:', error);
    extractError.textContent = `Error: ${error.message}`;
    extractError.style.display = 'block';
    extractResult.style.display = 'none';
  }
}

async function handleAnswerWrongQuestions() {
  const { errorBox, resultBox, modelSelect, openaiInput, geminiInput } = window.extensionElements || {};
  
  if (!errorBox || !resultBox) {
    console.error("Required DOM elements not found");
    return;
  }
  
  errorBox.textContent = "";
  resultBox.textContent = "";
  errorBox.style.display = "none";
  resultBox.style.display = "none";
  
  try {
    resultBox.textContent = "Analyzing previous quiz attempts...";
    resultBox.style.display = "block";
    
    // First try to get previous attempts from Canvas API (for completed quiz pages)
    let submissionHistory = [];
    let questionAnalysis = null;
    
    try {
      submissionHistory = await fetchPreviousAttempts();
      if (submissionHistory.length > 0) {
        questionAnalysis = analyzePreviousAnswers(submissionHistory);
      }
    } catch (apiError) {
      console.log("Could not fetch from Canvas API, trying local storage...");
    }
    
    // If no API data, try to get from local storage (for new quiz pages)
    if (!questionAnalysis || Object.keys(questionAnalysis).length === 0) {
      const currentQuizId = await getCurrentQuizId();
      if (currentQuizId) {
        const storedData = await getStoredQuizAttempts(currentQuizId);
        if (storedData && storedData.length > 0) {
          questionAnalysis = analyzeStoredAttempts(storedData);
        }
      }
    }
    
    if (!questionAnalysis || Object.keys(questionAnalysis).length === 0) {
      errorBox.textContent = "No previous attempts found for this quiz. Please submit a quiz first to build up answer history.";
      errorBox.style.display = "block";
      resultBox.style.display = "none";
      return;
    }
    
    if (!questionAnalysis) {
      errorBox.textContent = "Unable to analyze previous answers.";
      errorBox.style.display = "block";
      resultBox.style.display = "none";
      return;
    }
    
    // Find wrong questions
    const wrongQuestions = [];
    Object.entries(questionAnalysis).forEach(([questionId, analysis]) => {
      if (!analysis.isCorrect && analysis.wrongAnswers.length > 0) {
        wrongQuestions.push({
          id: questionId,
          analysis: analysis
        });
      }
    });
    
    if (wrongQuestions.length === 0) {
      resultBox.textContent = "No wrong questions found! All questions were answered correctly.";
      resultBox.style.display = "block";
      return;
    }
    
    resultBox.textContent = `Found ${wrongQuestions.length} wrong questions. Getting AI help...`;
    resultBox.style.display = "block";
    
    // Get current questions from the page
    const currentQuestions = await getCurrentQuestions();
    
    // Create prompt for wrong questions
    let prompt = `You are helping me with quiz questions I got wrong. Please provide the correct answers for these questions.

IMPORTANT RULES:
- Choose ONLY ONE answer per question (A, B, C, or D)
- Do NOT give multiple answers like "A,C" or "B,D"
- Be as accurate as possible based on the question content
- Reply ONLY in this exact format: 1. A\\n2. B\\n3. C\\n

Questions I got wrong:
`;
    
    wrongQuestions.forEach(wrongQ => {
      const currentQ = currentQuestions.find(q => q.id === wrongQ.id);
      if (currentQ) {
        prompt += `\nQuestion ${currentQ.number}: ${currentQ.text}\n`;
        currentQ.options.forEach((opt, idx) => {
          prompt += `${String.fromCharCode(65 + idx)}. ${opt}\n`;
        });
        
        // Add the wrong answers I gave
        if (wrongQ.analysis.wrongAnswers.length > 0) {
          prompt += `\nMy wrong answers: ${wrongQ.analysis.wrongAnswers.join(', ')}\n`;
        }
        prompt += "\n";
      }
    });
    
    // Get AI response
    if (!modelSelect) {
      errorBox.textContent = "Model select element not found";
      errorBox.style.display = "block";
      return;
    }
    
    let apiKey;
    let apiKeyInput;
    
    if (modelSelect.value === 'openai') {
      apiKeyInput = openaiInput;
    } else {
      apiKeyInput = geminiInput;
    }
    
    if (!apiKeyInput) {
      errorBox.textContent = "API key input element not found";
      errorBox.style.display = "block";
      return;
    }
    
    apiKey = apiKeyInput.value.trim();
    
    if (!validateApiKey(apiKey, modelSelect.value)) {
      const modelName = modelSelect.value === 'openai' ? 'OpenAI' : 'Gemini';
      errorBox.textContent = `Please enter a valid ${modelName} API key`;
      errorBox.style.display = "block";
      return;
    }
    
    let answerText;
    
    if (modelSelect.value === 'openai') {
      const response = await fetchWithTimeout("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: "gpt-3.5-turbo",
          messages: [{ role: "user", content: prompt }],
          max_tokens: 500,
          temperature: 0
        })
      }, 30000);
      
      if (!response.ok) {
        errorBox.textContent = `OpenAI API error (${response.status}): ${response.statusText}`;
        errorBox.style.display = "block";
        resultBox.style.display = "none";
        return;
      }
      
      const data = await response.json();
      if (!data.choices || !data.choices[0] || !data.choices[0].message) {
        errorBox.textContent = "Invalid response from OpenAI API";
        errorBox.style.display = "block";
        resultBox.style.display = "none";
        return;
      }
      
      answerText = data.choices[0].message.content.trim();
    } else {
      answerText = await callGeminiAPI(apiKey, prompt);
    }
    
    if (!answerText) {
      errorBox.textContent = `Empty response from ${modelSelect.value === 'openai' ? 'ChatGPT' : 'Gemini'}`;
      errorBox.style.display = "block";
      resultBox.style.display = "none";
      return;
    }
    
    // Parse and validate answers
    const answerMap = parseAnswers(answerText);
    if (Object.keys(answerMap).length === 0) {
      errorBox.textContent = `${modelSelect.value === 'openai' ? 'ChatGPT' : 'Gemini'} response format is invalid.`;
      resultBox.textContent = "Response received but format is invalid.";
      const { answerInput } = window.extensionElements || {};
      if (answerInput) {
        answerInput.value = answerText;
      }
      resultBox.style.display = "block";
      return;
    }
    
    // Auto-fill the answer input
    const { answerInput } = window.extensionElements || {};
    if (answerInput) {
      answerInput.value = answerText;
    }
    
    resultBox.textContent = `AI has provided answers for ${Object.keys(answerMap).length} wrong questions. Click "Auto Select" to apply them.`;
    resultBox.style.display = "block";
    
  } catch (error) {
    console.error('Error handling wrong questions:', error);
    errorBox.textContent = `Error: ${error.message}`;
    errorBox.style.display = "block";
    resultBox.style.display = "none";
  }
}

async function getCurrentQuizId() {
  return new Promise((resolve) => {
    chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
      if (!tabs || !tabs[0] || !tabs[0].id) {
        resolve(null);
        return;
      }
      
      chrome.scripting.executeScript({
        target: { tabId: tabs[0].id },
        func: () => {
          try {
            // Try to get quiz ID from URL
            const url = window.location.href;
            const quizMatch = url.match(/quizzes\/(\d+)/);
            if (quizMatch) {
              return quizMatch[1];
            }
            
            // Try to get from page elements
            const quizIdElement = document.querySelector('[data-quiz-id]');
            if (quizIdElement) {
              return quizIdElement.getAttribute('data-quiz-id');
            }
            
            return null;
          } catch (error) {
            return null;
          }
        }
      }, (results) => {
        if (results && results[0] && results[0].result) {
          resolve(results[0].result);
        } else {
          resolve(null);
        }
      });
    });
  });
}

async function getStoredQuizAttempts(quizId) {
  return new Promise((resolve) => {
    chrome.storage.local.get(['quizAttempts'], (result) => {
      const attempts = result.quizAttempts || {};
      resolve(attempts[quizId] || []);
    });
  });
}

function analyzeStoredAttempts(storedData) {
  if (!storedData || storedData.length === 0) {
    return null;
  }
  
  const questionAnalysis = {};
  
  storedData.forEach(attempt => {
    if (attempt.questions) {
      attempt.questions.forEach(question => {
        const questionId = question.number.toString();
        
        if (!questionAnalysis[questionId]) {
          questionAnalysis[questionId] = {
            attempts: [],
            bestAnswer: null,
            latestAnswer: null,
            isCorrect: false,
            wrongAnswers: []
          };
        }
        
        const analysis = questionAnalysis[questionId];
        const attemptData = {
          correct: question.wasCorrect ? "true" : "false",
          text: question.selectedAnswer || '',
          points: question.pointsEarned,
          questionText: question.text
        };
        
        analysis.attempts.push(attemptData);
        analysis.latestAnswer = attemptData;
        
        if (question.wasCorrect) {
          analysis.isCorrect = true;
          if (!analysis.bestAnswer || analysis.bestAnswer.points < question.pointsEarned) {
            analysis.bestAnswer = attemptData;
          }
        } else {
          // Add wrong answers
          if (question.answers) {
            question.answers.forEach(answer => {
              if (answer.isSelected && !answer.isCorrect) {
                analysis.wrongAnswers.push(answer.text);
              }
            });
          }
        }
      });
    }
  });
  
  return questionAnalysis;
}

async function getCurrentQuestions() {
  return new Promise((resolve) => {
    chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
      if (!tabs || !tabs[0] || !tabs[0].id) {
        resolve([]);
        return;
      }
      
      chrome.scripting.executeScript({
        target: { tabId: tabs[0].id },
        func: () => {
          try {
            const questionBlocks = document.querySelectorAll('.display_question');
            const questions = [];
            
            questionBlocks.forEach((block, index) => {
              let qText = '';
              const qTextDiv = block.querySelector('.question_text');
              if (qTextDiv) qText = qTextDiv.innerText.trim();
              
              if (!qText) return;
              
              const options = [];
              const labels = block.querySelectorAll('label');
              labels.forEach((label, idx) => {
                const optDiv = label.querySelector('.answer_label');
                if (optDiv) {
                  const optionText = optDiv.innerText.trim();
                  if (optionText) options.push(optionText);
                }
              });
              
              if (options.length > 0) {
                questions.push({ 
                  id: (index + 1).toString(), 
                  number: index + 1, 
                  text: qText, 
                  options 
                });
              }
            });
            
            return questions;
          } catch (error) {
            return [];
          }
        }
      }, (results) => {
        if (results && results[0] && results[0].result) {
          resolve(results[0].result);
        } else {
          resolve([]);
        }
      });
    });
  });
}

async function handleOCRQuestion() {
  const { errorBox, resultBox } = window.extensionElements || {};
  
  if (!errorBox || !resultBox) {
    console.error("Required DOM elements not found");
    return;
  }
  
  errorBox.textContent = "";
  resultBox.textContent = "";
  errorBox.style.display = "none";
  resultBox.style.display = "none";
  
  try {
    // Get settings from storage
    const settings = await getSettings();
    
    if (!settings.primaryModel || !settings[settings.primaryModel + 'Key']) {
      errorBox.textContent = "Please configure API keys in Advanced Settings";
      errorBox.style.display = "block";
      return;
    }
    
    chrome.tabs.query({ active: true, currentWindow: true }, async tabs => {
      if (!tabs || !tabs[0] || !tabs[0].id) {
        errorBox.textContent = "No active tab found";
        errorBox.style.display = "block";
        return;
      }
      
      try {
        resultBox.textContent = "Starting OCR selection mode...";
        resultBox.style.display = "block";
        
        // Inject selection overlay into the page
        chrome.scripting.executeScript({
          target: { tabId: tabs[0].id },
          func: () => {
            // Remove any existing overlay
            const existingOverlay = document.getElementById('ocr-selection-overlay');
            if (existingOverlay) {
              existingOverlay.remove();
            }
            
            // Create overlay
            const overlay = document.createElement('div');
            overlay.id = 'ocr-selection-overlay';
            overlay.style.cssText = `
              position: fixed;
              top: 0;
              left: 0;
              width: 100vw;
              height: 100vh;
              background: rgba(0, 0, 0, 0.3);
              z-index: 999999;
              cursor: crosshair;
              user-select: none;
            `;
            
            // Create selection box
            const selectionBox = document.createElement('div');
            selectionBox.style.cssText = `
              position: absolute;
              border: 2px solid #4CAF50;
              background: rgba(76, 175, 80, 0.1);
              display: none;
              pointer-events: none;
            `;
            
            // Create instructions
            const instructions = document.createElement('div');
            instructions.style.cssText = `
              position: fixed;
              top: 20px;
              left: 50%;
              transform: translateX(-50%);
              background: rgba(0, 0, 0, 0.8);
              color: white;
              padding: 10px 20px;
              border-radius: 8px;
              font-family: Arial, sans-serif;
              font-size: 14px;
              z-index: 1000000;
            `;
            instructions.textContent = 'Drag to select area for OCR. Press ESC to cancel.';
            
            overlay.appendChild(selectionBox);
            overlay.appendChild(instructions);
            document.body.appendChild(overlay);
            
            let isSelecting = false;
            let startX, startY, endX, endY;
            
            // Function to extract text from area
            function extractTextFromArea(x, y, width, height) {
              const elements = document.querySelectorAll('*');
              let extractedText = '';
              
              elements.forEach(element => {
                const rect = element.getBoundingClientRect();
                
                // Check if element is within the selection area
                if (rect.left < x + width && rect.right > x && 
                    rect.top < y + height && rect.bottom > y) {
                  
                  const text = element.innerText || element.textContent;
                  if (text && text.trim() && !extractedText.includes(text.trim())) {
                    extractedText += text.trim() + '\n';
                  }
                }
              });
              
              return extractedText.trim();
            }
            
            // Mouse events
            overlay.addEventListener('mousedown', (e) => {
              isSelecting = true;
              startX = e.clientX;
              startY = e.clientY;
              selectionBox.style.left = startX + 'px';
              selectionBox.style.top = startY + 'px';
              selectionBox.style.width = '0px';
              selectionBox.style.height = '0px';
              selectionBox.style.display = 'block';
            });
            
            overlay.addEventListener('mousemove', (e) => {
              if (!isSelecting) return;
              
              endX = e.clientX;
              endY = e.clientY;
              
              const left = Math.min(startX, endX);
              const top = Math.min(startY, endY);
              const width = Math.abs(endX - startX);
              const height = Math.abs(endY - startY);
              
              selectionBox.style.left = left + 'px';
              selectionBox.style.top = top + 'px';
              selectionBox.style.width = width + 'px';
              selectionBox.style.height = height + 'px';
            });
            
            overlay.addEventListener('mouseup', async (e) => {
              if (!isSelecting) return;
              isSelecting = false;
              
              const width = Math.abs(endX - startX);
              const height = Math.abs(endY - startY);
              
              if (width < 10 || height < 10) {
                overlay.remove();
                return;
              }
              
              // Extract text from the selected area
              try {
                const left = Math.min(startX, endX);
                const top = Math.min(startY, endY);
                
                const extractedText = extractTextFromArea(left, top, width, height);
                
                if (extractedText) {
                  // Send to background script for processing
                  chrome.runtime.sendMessage({
                    action: 'ocrSelectionComplete',
                    imageData: { textContent: extractedText },
                    width: width,
                    height: height
                  });
                }
                
              } catch (error) {
                console.error('Error extracting text:', error);
              }
              
              overlay.remove();
            });
            
            // ESC key to cancel
            const handleKeyDown = (e) => {
              if (e.key === 'Escape') {
                overlay.remove();
                document.removeEventListener('keydown', handleKeyDown);
              }
            };
            document.addEventListener('keydown', handleKeyDown);
          }
        }, async (results) => {
          if (chrome.runtime.lastError) {
            errorBox.textContent = "Failed to create selection overlay: " + chrome.runtime.lastError.message;
            errorBox.style.display = "block";
            return;
          }
          
          // Listen for selection completion
          const listener = (message, sender, sendResponse) => {
            if (message.action === 'ocrSelectionComplete') {
              chrome.runtime.onMessage.removeListener(listener);
              processOCRSelection(message.imageData, settings, errorBox, resultBox);
            }
          };
          
          chrome.runtime.onMessage.addListener(listener);
        });
        
      } catch (error) {
        console.error('OCR Error:', error);
        errorBox.textContent = `OCR Error: ${error.message}`;
        errorBox.style.display = "block";
      }
    });
    
  } catch (error) {
    console.error('Error in handleOCRQuestion:', error);
    errorBox.textContent = "Error: " + error.message;
    errorBox.style.display = "block";
  }
}

function showOCRPopup(extractedText, aiAnswer) {
  // Create a small popup overlay
  const popup = document.createElement('div');
  popup.style.cssText = `
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    background: white;
    border: 2px solid #4CAF50;
    border-radius: 8px;
    padding: 20px;
    box-shadow: 0 4px 20px rgba(0,0,0,0.3);
    z-index: 10000;
    max-width: 400px;
    max-height: 300px;
    overflow-y: auto;
    font-family: Arial, sans-serif;
  `;
  
  popup.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
      <h3 style="margin: 0; color: #4CAF50;">📷 OCR Result</h3>
      <button id="closeOCRPopup" style="background: #f44336; color: white; border: none; border-radius: 4px; padding: 5px 10px; cursor: pointer;">✕</button>
    </div>
    <div style="margin-bottom: 15px;">
      <strong>Extracted Text:</strong>
      <div style="background: #f5f5f5; padding: 10px; border-radius: 4px; margin-top: 5px; font-size: 12px; max-height: 100px; overflow-y: auto;">
        ${extractedText.substring(0, 500)}${extractedText.length > 500 ? '...' : ''}
      </div>
    </div>
    <div style="background: #e8f5e8; padding: 10px; border-radius: 4px; border-left: 4px solid #4CAF50;">
      <strong>AI Answer:</strong> <span style="font-size: 18px; font-weight: bold; color: #2e7d32;">${aiAnswer}</span>
    </div>
  `;
  
  document.body.appendChild(popup);
  
  // Close button functionality
  popup.querySelector('#closeOCRPopup').addEventListener('click', () => {
    document.body.removeChild(popup);
  });
  
  // Auto-close after 10 seconds
  setTimeout(() => {
    if (document.body.contains(popup)) {
      document.body.removeChild(popup);
    }
  }, 10000);
}

async function processOCRSelection(imageData, settings, errorBox, resultBox) {
  try {
    resultBox.textContent = "Processing OCR text...";
    resultBox.style.display = "block";
    
    // Use the extracted text directly (no need for actual OCR API)
    const extractedText = imageData.textContent;
    
    if (!extractedText) {
      throw new Error('No text found in selected area');
    }
    
    resultBox.textContent = "Getting AI answer...";
    
    // Send extracted text to AI for answer
    const prompt = `Based on this quiz question and options, provide the correct answer as a single letter (A, B, C, or D). Only respond with the letter.

Question text:
${extractedText}

Please analyze this question and provide the most accurate answer.`;
    
    let aiAnswer;
    if (settings.primaryModel === 'gemini') {
      aiAnswer = await callGeminiAPI(settings.geminiKey, prompt);
    } else if (settings.primaryModel === 'openai') {
      aiAnswer = await callOpenAIAPI(settings.openaiKey, prompt);
    } else {
      throw new Error('Unsupported AI model for OCR');
    }
    
    // Show result in a small popup
    showOCRPopup(extractedText, aiAnswer);
    
    resultBox.textContent = "OCR processing complete!";
    resultBox.style.display = "block";
    
  } catch (error) {
    console.error('OCR Processing Error:', error);
    errorBox.textContent = `OCR Error: ${error.message}`;
    errorBox.style.display = "block";
  }
}

async function handleAnswerWrongQuestionsOnly() {
  try {
    // Get current tab
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tabs || !tabs[0]) {
      throw new Error('No active tab found');
    }

    // Check if we're on a quiz take page
    if (!tabs[0].url.includes('/take')) {
      alert('This feature only works on quiz take pages. Please navigate to a quiz and try again.');
      return;
    }

    // Send message to content script to answer wrong questions only
    const response = await chrome.tabs.sendMessage(tabs[0].id, { 
      action: 'answerWrongQuestionsOnly' 
    });

    if (response && response.success) {
      alert('AI has analyzed your wrong questions and provided answers. Check your quiz for auto-selected answers.');
    } else {
      throw new Error(response?.error || 'Failed to answer wrong questions');
    }

  } catch (error) {
    console.error('Error answering wrong questions:', error);
    alert(`Error: ${error.message}`);
  }
}

async function handleLoadPreviousAnswers() {
  try {
    // Get current tab
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tabs || !tabs[0]) {
      throw new Error('No active tab found');
    }

    // Check if we're on a quiz take page
    if (!tabs[0].url.includes('/take')) {
      alert('This feature only works on quiz take pages. Please navigate to a quiz and try again.');
      return;
    }

    // Send message to content script to load previous answers
    const response = await chrome.tabs.sendMessage(tabs[0].id, { 
      action: 'loadPreviousAnswers' 
    });

    if (response && response.success) {
      alert('Previous answers loaded successfully! Check your quiz for auto-selected answers.');
    } else {
      throw new Error(response?.error || 'Failed to load previous answers');
    }

  } catch (error) {
    console.error('Error loading previous answers:', error);
    alert(`Error: ${error.message}`);
  }
}

// Listen for keyboard shortcut triggers
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'triggerAnswerAndHighlight') {
    console.log('Popup: Keyboard shortcut triggered Answer+Highlight');
    // Trigger the Answer+Highlight function
    if (typeof handleAnswerAndHighlight === 'function') {
      handleAnswerAndHighlight();
    }
    sendResponse({ success: true });
  }
}); 