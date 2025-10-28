// Content script for enhanced Canvas quiz features
class CanvasQuizEnhancer {
  constructor() {
    this.answerHistory = {};
    this.quizCache = {};
    this.currentQuizId = null;
    this.init();
  }

  async init() {
    console.log('Canvas Quiz Assistant: Initializing...');
    
    await this.loadData();
    this.setupObservers();
    this.detectQuizPage();
    
    // Inject CSS for styling
    this.injectStyles();
    
    // Automatically load previous answers if on quiz take page (quizloader feature)
    if (window.location.href.includes('/take')) {
      console.log('Canvas Quiz Assistant: Quiz take page detected, automatically loading previous answers...');
      // Wait for questions to load and retry if needed
      this.waitForQuestionsAndLoadAnswers();
    }
    
    // Setup message listeners for popup communication
    this.setupMessageListeners();
    
    console.log('Canvas Quiz Assistant: Initialization complete');
  }

  async loadData() {
    return new Promise((resolve) => {
      chrome.storage.local.get(['answerHistory', 'quizCache'], (result) => {
        this.answerHistory = result.answerHistory || {};
        this.quizCache = result.quizCache || {};
        resolve();
      });
    });
  }

  injectStyles() {
    const style = document.createElement('style');
    style.textContent = `
      .incorrect-answer {
        background-color: #ffebee !important;
        border: 2px solid #f44336 !important;
        color: #d32f2f !important;
      }
      
      .correct-answer {
        background-color: #e8f5e8 !important;
        border: 2px solid #4caf50 !important;
        color: #2e7d32 !important;
      }
      
      .previous-attempt-points {
        position: absolute;
        top: 10px;
        right: 10px;
        padding: 4px 8px;
        border-radius: 4px;
        font-weight: bold;
        font-size: 12px;
        z-index: 1000;
      }
      
      .fill-in-blank-correct {
        background-color: #e8f5e8 !important;
        border: 2px solid #4caf50 !important;
        color: #2e7d32 !important;
      }
      
      .fill-in-blank-incorrect {
        background-color: #ffebee !important;
        border: 2px solid #f44336 !important;
        color: #d32f2f !important;
      }
    `;
    document.head.appendChild(style);
  }

  async waitForQuestionsAndLoadAnswers(maxRetries = 10, delay = 1000) {
    console.log('Canvas Quiz Assistant: Waiting for questions to load...');
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      console.log(`Canvas Quiz Assistant: Attempt ${attempt}/${maxRetries} to load previous answers`);
      
      // Check if questions are loaded
      const questionBlocks = document.querySelectorAll('.display_question');
      const radioButtons = document.querySelectorAll('input[type="radio"]');
      
      console.log(`Found ${questionBlocks.length} question blocks and ${radioButtons.length} radio buttons`);
      
      if (questionBlocks.length > 0 && radioButtons.length > 0) {
        console.log('Canvas Quiz Assistant: Questions detected, loading previous answers...');
        await this.loadPreviousAnswers();
        return;
      }
      
      if (attempt < maxRetries) {
        console.log(`Canvas Quiz Assistant: Waiting ${delay}ms before retry...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
    
    console.log('Canvas Quiz Assistant: Failed to load questions after all retries');
  }

  setupObservers() {
    // Watch for quiz submission to capture results
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === 'childList') {
          mutation.addedNodes.forEach((node) => {
            if (node.nodeType === Node.ELEMENT_NODE) {
              this.handleQuizSubmission(node);
            }
          });
        }
      });
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
    
    // Ensure floating AI assistant is set up even on dynamic page changes
    setTimeout(() => {
      if (!document.getElementById('canvas-ai-assistant')) {
        console.log('Canvas Quiz Assistant: Re-initializing floating AI assistant after page change');
        this.setupFloatingAIAssistant();
      }
    }, 1000);
  }

  setupMessageListeners() {
    // Listen for messages from popup
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      console.log('Canvas Quiz Assistant: Received message:', request);
      
      switch (request.action) {
        case 'extractQuizData':
          this.extractQuizData().then(data => {
            sendResponse({ success: true, data: data });
          }).catch(error => {
            sendResponse({ success: false, error: error.message });
          });
          return true;
          
        case 'loadPreviousAnswers':
          this.loadPreviousAnswers().then(() => {
            sendResponse({ success: true });
          }).catch(error => {
            sendResponse({ success: false, error: error.message });
          });
          return true;
          
        case 'answerWrongQuestionsOnly':
          this.answerWrongQuestionsOnly().then(() => {
            sendResponse({ success: true });
          }).catch(error => {
            sendResponse({ success: false, error: error.message });
          });
          return true;
          
        case 'askAI':
          // Handle AI requests
          sendResponse({ success: true, message: 'AI request received' });
          break;
          
        case 'markAnswers':
          // Handle answer marking
          sendResponse({ success: true, message: 'Answer marking received' });
          break;
          
        case 'selectAnswers':
          // Handle answer selection
          sendResponse({ success: true, message: 'Answer selection received' });
          break;
          
        case 'analyzeAssignment':
          // Handle assignment analysis
          sendResponse({ success: true, message: 'Assignment analysis received' });
          break;
          
        case 'writeResponse':
          // Handle response writing
          sendResponse({ success: true, message: 'Response writing received' });
          break;
          
        default:
          sendResponse({ success: false, error: 'Unknown action' });
      }
    });
  }

  detectQuizPage() {
    console.log('Canvas Quiz Assistant: Detecting page type...');
    
    // Check if we're on a quiz page
    if (window.location.href.includes('/quizzes/') && window.location.href.includes('/take')) {
      this.currentQuizId = this.extractQuizId();
      this.enhanceQuizPage();
    }
    
    // Check if we're on an assignment page
    if (window.location.href.includes('/assignments/') || 
        window.location.href.includes('/discussion_topics/') ||
        window.location.href.includes('/pages/')) {
      this.enhanceAssignmentPage();
    }
    
    // Enable floating AI assistant and gather context on ANY Canvas page
    if (window.location.href.includes('instructure.com')) {
      console.log('Canvas Quiz Assistant: Setting up floating AI assistant for all pages...');
      this.setupFloatingAIAssistant();
      
      // Always gather assignment context for any Canvas page
      console.log('Canvas Quiz Assistant: Gathering context for any Canvas page...');
      this.gatherAssignmentContext();
    }
  }

  extractQuizId() {
    const match = window.location.href.match(/\/quizzes\/(\d+)/);
    return match ? match[1] : null;
  }

  enhanceQuizPage() {
    if (!this.currentQuizId) return;

    // Add image analysis capabilities
    this.setupImageAnalysis();
    
    // Add smart caching indicators
    this.showCachedAnswers();
    
    // Add context gathering
    this.gatherContext();
  }

  enhanceAssignmentPage() {
    // Add assignment assistance features
    this.setupAssignmentAssistance();
    
    // Add context gathering for assignments
    this.gatherAssignmentContext();
  }

  setupImageAnalysis() {
    // Find all images in questions
    const questionImages = document.querySelectorAll('.display_question img, .question_text img');
    
    questionImages.forEach((img, index) => {
      if (img.complete) {
        this.analyzeImage(img, index);
      } else {
        img.addEventListener('load', () => this.analyzeImage(img, index));
      }
    });
  }

  async analyzeImage(img, index) {
    try {
      // Create canvas to get image data
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      // Set canvas size to image size
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      
      // Draw image to canvas
      ctx.drawImage(img, 0, 0);
      
      // Get image data for analysis
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      
      // Store image data for AI analysis
      const imageInfo = {
        src: img.src,
        alt: img.alt,
        width: img.naturalWidth,
        height: img.naturalHeight,
        index: index,
        questionId: this.getQuestionId(img)
      };
      
      // Store in cache for AI processing
      if (!this.quizCache[this.currentQuizId]) {
        this.quizCache[this.currentQuizId] = {};
      }
      
      if (!this.quizCache[this.currentQuizId].images) {
        this.quizCache[this.currentQuizId].images = {};
      }
      
      this.quizCache[this.currentQuizId].images[index] = imageInfo;
      
      // Add visual indicator for image analysis
      this.addImageIndicator(img, index);
      
    } catch (error) {
      console.error('Error analyzing image:', error);
    }
  }

  getQuestionId(img) {
    const questionBlock = img.closest('.display_question');
    if (questionBlock) {
      const questionId = questionBlock.getAttribute('data-question-id') || 
                        questionBlock.querySelector('[data-question-id]')?.getAttribute('data-question-id');
      return questionId;
    }
    return null;
  }

  addImageIndicator(img, index) {
    // Add a small badge to indicate image analysis is available
    const badge = document.createElement('div');
    badge.style.cssText = `
      position: absolute;
      top: 5px;
      right: 5px;
      background: rgba(102, 126, 234, 0.9);
      color: white;
      padding: 2px 6px;
      border-radius: 10px;
      font-size: 10px;
      font-weight: bold;
      z-index: 1000;
    `;
    badge.textContent = 'AI';
    
    const container = img.parentElement;
    if (container && container.style.position !== 'absolute') {
      container.style.position = 'relative';
    }
    
    container.appendChild(badge);
  }

  showCachedAnswers() {
    if (!this.currentQuizId || !this.quizCache[this.currentQuizId]) return;

    const cachedAnswers = this.quizCache[this.currentQuizId].answers;
    if (!cachedAnswers) return;

    // Highlight questions that have cached answers
    Object.keys(cachedAnswers).forEach(questionId => {
      const questionElement = document.querySelector(`[data-question-id="${questionId}"]`);
      if (questionElement) {
        this.highlightCachedQuestion(questionElement, cachedAnswers[questionId]);
      }
    });
  }

  highlightCachedQuestion(questionElement, cachedAnswer) {
    // Add visual indicator for cached answer
    const indicator = document.createElement('div');
    indicator.style.cssText = `
      position: absolute;
      top: 10px;
      left: 10px;
      background: rgba(40, 167, 69, 0.9);
      color: white;
      padding: 4px 8px;
      border-radius: 12px;
      font-size: 11px;
      font-weight: bold;
      z-index: 1000;
    `;
    indicator.textContent = `Cached: ${cachedAnswer}`;
    
    if (questionElement.style.position !== 'relative') {
      questionElement.style.position = 'relative';
    }
    
    questionElement.appendChild(indicator);
  }

  gatherContext() {
    // Gather course context for better AI responses
    const context = {
      courseName: this.extractCourseName(),
      quizTitle: this.extractQuizTitle(),
      questionTypes: this.analyzeQuestionTypes(),
      totalQuestions: this.countQuestions(),
      timestamp: new Date().toISOString()
    };

    if (!this.quizCache[this.currentQuizId]) {
      this.quizCache[this.currentQuizId] = {};
    }
    
    this.quizCache[this.currentQuizId].context = context;
    this.saveCache();
  }

  extractCourseName() {
    const breadcrumb = document.querySelector('.breadcrumb');
    if (breadcrumb) {
      const courseLink = breadcrumb.querySelector('a[href*="/courses/"]');
      return courseLink ? courseLink.textContent.trim() : null;
    }
    return null;
  }

  extractQuizTitle() {
    const titleElement = document.querySelector('h1, .quiz-title, .quiz_header h1');
    return titleElement ? titleElement.textContent.trim() : null;
  }

  analyzeQuestionTypes() {
    const questions = document.querySelectorAll('.display_question');
    const types = {};
    
    questions.forEach(question => {
      const type = this.getQuestionType(question);
      types[type] = (types[type] || 0) + 1;
    });
    
    return types;
  }

  getQuestionType(question) {
    if (question.querySelector('input[type="radio"]')) return 'multiple_choice';
    if (question.querySelector('input[type="checkbox"]')) return 'multiple_answer';
    if (question.querySelector('input[type="text"]')) return 'fill_in_blank';
    if (question.querySelector('textarea')) return 'essay';
    if (question.querySelector('.numerical_question_input')) return 'numerical_question';
    if (question.querySelector('.fill_in_multiple_blanks_question')) return 'fill_in_multiple_blanks';
    return 'unknown';
  }

  countQuestions() {
    return document.querySelectorAll('.display_question').length;
  }

  async solveEquationsAndFillIn() {
    console.log('Canvas Quiz Assistant: Solving equations and filling in answers with AI...');

    let processedCount = 0;
    let solvedCount = 0;

    // Find all questions
    const questions = document.querySelectorAll('.question, .display_question');

    for (const question of questions) {
      // Look for numerical/fill-in inputs
      const numericalInput = question.querySelector('.numerical_question_input');
      const fillInInput = question.querySelector('input[type="text"].question_input');
      const input = numericalInput || fillInInput;

      if (input) {
        console.log(`Processing fill-in question ${processedCount + 1}`);

        // Get entire question content (including equations, images, etc.)
        const questionData = await this.extractFullQuestionContent(question);

        if (questionData) {
          // Send to AI for solving
          const answer = await this.getAIAnswerForQuestion(questionData);

          if (answer) {
            input.value = answer;
            input.setAttribute('data-detected', 'true');
            console.log(`AI provided answer: ${answer}`);
            solvedCount++;
          } else {
            input.setAttribute('data-detected', 'error');
            console.log('Could not get AI answer');
          }
        }

        processedCount++;
      }
    }

    return `Processed ${processedCount} fill-in questions, ${solvedCount} solved by AI.`;
  }

  async shadowAnswer() {
    console.log('Canvas Quiz Assistant: Generating shadow answers (overlay only)...');

    let processedCount = 0;
    let solvedCount = 0;

    // Find all questions
    const questions = document.querySelectorAll('.question, .display_question');

    for (const question of questions) {
      // Look for numerical/fill-in inputs
      const numericalInput = question.querySelector('.numerical_question_input');
      const fillInInput = question.querySelector('input[type="text"].question_input');
      const input = numericalInput || fillInInput;

      if (input) {
        console.log(`Processing shadow answer for question ${processedCount + 1}`);

        // Skip if already has shadow answer
        if (input.parentNode.querySelector('.shadow-answer-overlay')) {
          continue;
        }

        // Get entire question content (including equations, images, etc.)
        const questionData = await this.extractFullQuestionContent(question);

        if (questionData) {
          // Send to AI for solving
          const answer = await this.getAIAnswerForQuestion(questionData);

          if (answer) {
            // Make sure input's parent has relative positioning
            const parent = input.parentNode;
            const parentPosition = window.getComputedStyle(parent).position;
            if (parentPosition === 'static') {
              parent.style.position = 'relative';
            }
            
            // Create shadow overlay positioned exactly over the input
            const overlay = document.createElement('div');
            overlay.className = 'shadow-answer-overlay';
            overlay.textContent = answer;
            
            overlay.style.cssText = `
              position: absolute;
              left: ${input.offsetLeft}px;
              top: ${input.offsetTop}px;
              width: ${input.offsetWidth}px;
              height: ${input.offsetHeight}px;
              pointer-events: none;
              color: rgba(100, 100, 100, 0.4) !important;
              font-size: ${window.getComputedStyle(input).fontSize};
              font-family: ${window.getComputedStyle(input).fontFamily};
              line-height: ${window.getComputedStyle(input).lineHeight};
              padding: ${window.getComputedStyle(input).padding};
              border: none;
              background: transparent;
              z-index: 999;
              overflow: hidden;
              text-overflow: ellipsis;
              white-space: nowrap;
              display: flex;
              align-items: center;
            `;
            
            parent.appendChild(overlay);
            
            console.log(`Shadow answer displayed: ${answer}`);
            solvedCount++;
          }
        }

        processedCount++;
      }
    }

    return `Generated ${solvedCount} shadow answers (overlay only).`;
  }
  
  async extractFullQuestionContent(question) {
    let content = '';
    let hasImage = false;
    let imageUrl = null;

    // Get question text - use textContent to avoid HTML tags
    const questionTextElem = question.querySelector('.question_text, .original_question_text');
    if (questionTextElem) {
      content = questionTextElem.textContent || questionTextElem.innerText || '';
    }

    // Check for images in the question
    const images = question.querySelectorAll('img');
    if (images.length > 0) {
      hasImage = true;
      console.log(`Found ${images.length} image(s) in question`);
      
      // Get the main image (usually the first one or the largest one)
      const mainImage = images[0];
      imageUrl = mainImage.src;
      
      console.log('Image URL:', imageUrl);
      
      // Try to extract text from image using OCR
      if (!content || content.trim().length < 10) {
        try {
          console.log('Attempting OCR on image...');
          const ocrText = await this.extractTextFromImage(imageUrl);
          if (ocrText && ocrText.trim()) {
            content = 'Question (extracted from image):\n' + ocrText;
            console.log('OCR Result:', ocrText);
          } else {
            content = '[Image-based question - attempting to solve from visual content]';
          }
        } catch (error) {
          console.error('OCR error:', error);
          content = '[Image-based question - please analyze and solve]';
        }
      }
    }

    // Extract LaTeX equations - look for data-equation-content attribute
    const equations = [];
    question.querySelectorAll('*').forEach(el => {
      if (el.getAttribute('data-equation-content')) {
        const eq = el.getAttribute('data-equation-content');
        if (eq && !equations.includes(eq)) {
          equations.push(eq);
        }
      }
    });

    // Also check script tags with math content
    const mathScripts = question.querySelectorAll('script[type="math/tex"], script[type="math/mml"]');
    mathScripts.forEach(el => {
      if (el.textContent && el.textContent.trim()) {
        const eq = el.textContent.trim();
        if (!equations.includes(eq)) {
          equations.push(eq);
        }
      }
    });

    // Add equations to content
    if (equations.length > 0) {
      content += '\n\nEquations:\n' + equations.join('\n');
    }

    // Clean up: remove extra whitespace and HTML remnants
    content = content.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();

    console.log('Extracted question content:', content);
    
    return {
      text: content,
      hasImage: hasImage,
      imageUrl: imageUrl
    };
  }

  async extractTextFromImage(imageUrl) {
    try {
      let imageData = null;
      
      // Try to get the image element from the DOM
      const imageElement = document.querySelector(`img[src="${imageUrl}"]`);
      
      if (imageElement) {
        console.log('Found image element in DOM, using canvas to extract');
        // Use canvas to get image data from the already-loaded image
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        // Set canvas dimensions to match image
        canvas.width = imageElement.naturalWidth || imageElement.width;
        canvas.height = imageElement.naturalHeight || imageElement.height;
        
        try {
          // Draw the image to canvas
          ctx.drawImage(imageElement, 0, 0);
          
          // Get the data URL
          const dataURL = canvas.toDataURL('image/png');
          imageData = dataURL;
          console.log('Successfully extracted image data from DOM');
        } catch (canvasError) {
          console.log('Canvas approach failed, trying background script:', canvasError);
          // Fallback to background script
          const response = await chrome.runtime.sendMessage({
            action: 'fetchImageAsBase64',
            imageUrl: imageUrl
          });
          
          if (response && response.success && response.base64) {
            imageData = `data:image/png;base64,${response.base64}`;
            console.log('Got image data from background script');
          } else {
            throw new Error('Failed to fetch image via background script');
          }
        }
      } else {
        // Image element not found, try background script
        console.log('Image element not found, trying background script');
        const response = await chrome.runtime.sendMessage({
          action: 'fetchImageAsBase64',
          imageUrl: imageUrl
        });
        
        if (response && response.success && response.base64) {
          imageData = `data:image/png;base64,${response.base64}`;
          console.log('Got image data from background script');
        } else {
          throw new Error('Failed to fetch image');
        }
      }
      
      if (!imageData) {
        throw new Error('Could not extract image data');
      }
      
      // Load Tesseract.js dynamically
      const Tesseract = await this.loadTesseract();
      
      // Perform OCR on the image
      const { data: { text } } = await Tesseract.recognize(
        imageData,
        'eng',
        {
          logger: m => {
            if (m.status === 'recognizing text') {
              console.log('OCR Progress:', Math.round(m.progress * 100) + '%');
            }
          }
        }
      );
      
      console.log('OCR extracted text:', text);
      return text.trim();
    } catch (error) {
      console.error('Error in extractTextFromImage:', error);
      return '';
    }
  }

  async loadTesseract() {
    // Check if Tesseract is already loaded
    if (window.Tesseract) {
      return window.Tesseract;
    }
    
    // Load Tesseract.js from CDN
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
      script.onload = () => {
        if (window.Tesseract) {
          console.log('Tesseract.js loaded successfully');
          resolve(window.Tesseract);
        } else {
          reject(new Error('Tesseract.js failed to load'));
        }
      };
      script.onerror = () => {
        reject(new Error('Failed to load Tesseract.js script'));
      };
      document.head.appendChild(script);
    });
  }
  
  async getAIAnswerForQuestion(questionData) {
    // questionData can be either a string (old format) or an object with {text, hasImage, imageUrl}
    const questionContent = typeof questionData === 'string' ? questionData : questionData.text;
    const hasImage = typeof questionData === 'object' && questionData.hasImage;
    const imageUrl = typeof questionData === 'object' && questionData.imageUrl;
    try {
      // Get API settings - including geminiModel!
      const settings = await chrome.storage.local.get(['openaiKey', 'geminiKey', 'primaryModel', 'claudeKey', 'geminiModel']);

      const openaiKey = settings.openaiKey;
      const geminiKey = settings.geminiKey;
      const claudeKey = settings.claudeKey;
      const geminiModel = settings.geminiModel || 'gemini-2.0-flash-exp'; // Default to latest
      
      console.log('Settings loaded:', { primaryModel: settings.primaryModel, geminiModel: geminiModel });
      
      // Determine which model to use
      let model = settings.primaryModel;
      let apiKey = null;
      
      if (model === 'openai' || model === 'gpt-4' || model === 'gpt-4o' || model === 'gpt-4o-mini') {
        apiKey = openaiKey;
      } else if (model === 'gemini' || model === 'gemini-pro' || model?.startsWith('gemini')) {
        apiKey = geminiKey;
        // If primary model is set to 'gemini', use the selected geminiModel
        if (model === 'gemini') {
          model = geminiModel;
        }
      } else if (model === 'claude' || model?.includes('claude')) {
        apiKey = claudeKey;
      } else {
        // Auto-select based on available keys
        if (openaiKey) {
          apiKey = openaiKey;
          model = 'openai';
        } else if (geminiKey) {
          apiKey = geminiKey;
          model = geminiModel; // Use the selected Gemini model
        } else if (claudeKey) {
          apiKey = claudeKey;
          model = 'claude';
        }
      }
      
      if (!apiKey) {
        console.error('No API key found in settings');
        return null;
      }
      
      // Clean up the question content - remove HTML tags
      const cleanContent = questionContent.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

      // Prepare the prompt
      const prompt = `Solve this math problem and return ONLY the numerical answer.

Question: ${cleanContent}

Answer (number only):`;

      console.log('Sending to AI with model:', model);
      console.log('Has image:', hasImage);
      console.log('Image URL:', imageUrl);

      // Call AI based on available keys
      // Gemini supports images via URL or base64, so use it if we have an image and Gemini is available
      if (hasImage && imageUrl && geminiKey) {
        console.log('Sending image question to Gemini with image URL');
        return await this.callGemini(geminiKey, prompt, geminiModel, imageUrl);
      }

      try {
        if (openaiKey && (model === 'openai' || model.startsWith('gpt'))) {
          return await this.callOpenAI(openaiKey, prompt);
        } else if (geminiKey && (model === 'gemini' || model.startsWith('gemini'))) {
          return await this.callGemini(geminiKey, prompt, model);
        } else if (claudeKey && (model === 'claude' || model.includes('claude'))) {
          return await this.callClaude(claudeKey, prompt);
        } else if (openaiKey) {
          return await this.callOpenAI(openaiKey, prompt);
        }
      } catch (error) {
        console.error('First AI attempt failed:', error);
        // Try fallback APIs
        if (geminiKey && model !== 'gemini' && !model.startsWith('gemini')) {
          console.log('Trying Gemini as fallback...');
          return await this.callGemini(geminiKey, prompt, geminiModel);
        }
        if (claudeKey && model !== 'claude' && !model.includes('claude')) {
          console.log('Trying Claude as fallback...');
          return await this.callClaude(claudeKey, prompt);
        }
        throw error;
      }
      
    } catch (error) {
      console.error('Error getting AI answer:', error);
      return null;
    }
  }
  
  async callOpenAI(apiKey, prompt) {
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [
            { role: 'system', content: 'You are a helpful assistant that solves math problems. Return ONLY the numerical answer, nothing else.' },
            { role: 'user', content: prompt }
          ],
          temperature: 0,
          max_tokens: 50
        })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`OpenAI API error: ${response.status} - ${JSON.stringify(errorData)}`);
      }
      
      const data = await response.json();
      if (data.choices && data.choices[0]) {
        const answer = data.choices[0].message.content.trim();
        console.log('OpenAI response:', answer);
        // Extract just the number if there's extra text
        const numberMatch = answer.match(/\d+(?:\.\d+)?/);
        if (numberMatch) return numberMatch[0];
        return answer;
      }
      return null;
    } catch (error) {
      console.error('OpenAI API error:', error);
      throw error;
    }
  }
  
  async callGemini(apiKey, prompt, model = 'gemini-2.0-flash-exp', imageUrl = null) {
    try {
      console.log(`Calling Gemini API with model: ${model}`);
      
      // Prepare contents with text and optionally image
      const contents = {
        contents: [{
          parts: [
            { text: prompt }
          ]
        }]
      };

      // Add image if provided
      if (imageUrl) {
        console.log('Adding image to Gemini request:', imageUrl);
        
        // Fetch image through background script to avoid CORS
        try {
          const fetchResponse = await chrome.runtime.sendMessage({
            action: 'fetchImageAsBase64',
            imageUrl: imageUrl
          });
          
          if (fetchResponse && fetchResponse.success && fetchResponse.base64) {
            console.log('Successfully fetched image via background script');
            // Add image data to Gemini request
            contents.contents[0].parts.push({
              inline_data: {
                mime_type: 'image/png',
                data: fetchResponse.base64
              }
            });
            console.log('Added image data to Gemini request');
          } else {
            throw new Error('Failed to fetch image');
          }
        } catch (error) {
          console.error('Error fetching image via background script:', error);
          // If we can't get the image data, include the URL in the prompt
          const enhancedPrompt = `${prompt}\n\nNote: The question contains an image at: ${imageUrl}`;
          contents.contents[0].parts[0].text = enhancedPrompt;
          console.log('Using URL in prompt instead of inline image data');
        }
      }

      // Determine which API version to use based on model
      // Newer models (2.0, 2.5) use v1, older models (1.5) use v1beta
      let useV1 = false;
      if (model.includes('2.0') || model.includes('2.5')) {
        useV1 = true;
      }
      
      // Try v1 API for newer models first
      if (useV1) {
        try {
          const response = await fetch(`https://generativelanguage.googleapis.com/v1/models/${model}:generateContent?key=${apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(contents)
          });
          
          if (response.ok) {
            const data = await response.json();
            console.log('Gemini full response:', data);
            
            if (data.candidates && data.candidates[0]) {
              const answer = data.candidates[0].content.parts[0].text.trim();
              console.log('Gemini response:', answer);
              // Extract just the number if there's extra text
              const numberMatch = answer.match(/\d+(?:\.\d+)?/);
              if (numberMatch) return numberMatch[0];
              return answer;
            }
          } else {
            console.log(`v1 API failed for ${model}, trying v1beta...`);
          }
        } catch (error) {
          console.log(`v1 API error for ${model}:`, error);
        }
      }
      
      // Try v1beta API (for older models or fallback)
      let response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(contents)
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Gemini API error response:', errorText);
        throw new Error(`Gemini API error: ${response.status} - ${errorText}`);
      }
      
      const data = await response.json();
      console.log('Gemini full response:', data);
      
      if (data.candidates && data.candidates[0]) {
        const answer = data.candidates[0].content.parts[0].text.trim();
        console.log('Gemini response:', answer);
        // Extract just the number if there's extra text
        const numberMatch = answer.match(/\d+(?:\.\d+)?/);
        if (numberMatch) return numberMatch[0];
        return answer;
      }
      return null;
    } catch (error) {
      console.error('Gemini API error:', error);
      throw error;
    }
  }
  
  async callClaude(apiKey, prompt) {
    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: 'claude-3-5-sonnet-20241022',
          max_tokens: 50,
          messages: [{ role: 'user', content: prompt }]
        })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`Claude API error: ${response.status} - ${JSON.stringify(errorData)}`);
      }
      
      const data = await response.json();
      if (data.content && data.content[0]) {
        const answer = data.content[0].text.trim();
        console.log('Claude response:', answer);
        // Extract just the number if there's extra text
        const numberMatch = answer.match(/\d+(?:\.\d+)?/);
        if (numberMatch) return numberMatch[0];
        return answer;
      }
      return null;
    } catch (error) {
      console.error('Claude API error:', error);
      throw error;
    }
  }
  

  handleQuizSubmission(node) {
    // Check if this is a quiz results page
    if (node.querySelector && (
      node.querySelector('.quiz_score') ||
      node.querySelector('.submission_details') ||
      node.querySelector('.quiz_results')
    )) {
      this.captureQuizResults();
    }
  }

  captureQuizResults() {
    if (!this.currentQuizId) return;

    const results = {
      timestamp: new Date().toISOString(),
      score: this.extractScore(),
      answers: this.extractAnswers(),
      correctAnswers: this.extractCorrectAnswers()
    };

    // Store in answer history
    if (!this.answerHistory[this.currentQuizId]) {
      this.answerHistory[this.currentQuizId] = [];
    }
    
    this.answerHistory[this.currentQuizId].push(results);
    
    // Update cache with correct answers
    if (!this.quizCache[this.currentQuizId]) {
      this.quizCache[this.currentQuizId] = {};
    }
    
    this.quizCache[this.currentQuizId].correctAnswers = results.correctAnswers;
    this.quizCache[this.currentQuizId].lastAttempt = results;
    
    this.saveData();
  }

  extractScore() {
    const scoreElement = document.querySelector('.quiz_score, .score, [data-testid="quiz-score"]');
    if (scoreElement) {
      const scoreText = scoreElement.textContent;
      const match = scoreText.match(/(\d+(?:\.\d+)?)/);
      return match ? parseFloat(match[1]) : null;
    }
    return null;
  }

  extractAnswers() {
    const answers = {};
    const questionBlocks = document.querySelectorAll('.display_question, .question');
    
    questionBlocks.forEach((block, index) => {
      const questionId = block.getAttribute('data-question-id') || index.toString();
      const selectedAnswer = this.getSelectedAnswer(block);
      if (selectedAnswer) {
        answers[questionId] = selectedAnswer;
      }
    });
    
    return answers;
  }

  getSelectedAnswer(questionBlock) {
    const selectedRadio = questionBlock.querySelector('input[type="radio"]:checked');
    if (selectedRadio) {
      return selectedRadio.value;
    }
    
    const selectedCheckboxes = questionBlock.querySelectorAll('input[type="checkbox"]:checked');
    if (selectedCheckboxes.length > 0) {
      return Array.from(selectedCheckboxes).map(cb => cb.value);
    }
    
    const textInput = questionBlock.querySelector('input[type="text"], textarea');
    if (textInput) {
      return textInput.value;
    }
    
    return null;
  }

  extractCorrectAnswers() {
    const correctAnswers = {};
    const questionBlocks = document.querySelectorAll('.display_question, .question');
    
    questionBlocks.forEach((block, index) => {
      const questionId = block.getAttribute('data-question-id') || index.toString();
      const correctAnswer = this.getCorrectAnswer(block);
      if (correctAnswer) {
        correctAnswers[questionId] = correctAnswer;
      }
    });
    
    return correctAnswers;
  }

  getCorrectAnswer(questionBlock) {
    // Look for correct answer indicators
    const correctElement = questionBlock.querySelector('.correct_answer, .correct, [data-correct="true"]');
    if (correctElement) {
      return correctElement.textContent.trim();
    }
    
    // Look for green highlighting (usually indicates correct answers)
    const greenElements = questionBlock.querySelectorAll('.answer, .answer_label');
    const correctAnswers = [];
    
    greenElements.forEach(element => {
      const style = window.getComputedStyle(element);
      if (style.color.includes('green') || style.backgroundColor.includes('green')) {
        correctAnswers.push(element.textContent.trim());
      }
    });
    
    return correctAnswers.length > 0 ? correctAnswers : null;
  }

  async saveData() {
    return new Promise((resolve) => {
      chrome.storage.local.set({
        answerHistory: this.answerHistory,
        quizCache: this.quizCache
      }, resolve);
    });
  }

  saveCache() {
    chrome.storage.local.set({
      quizCache: this.quizCache
    });
  }

  // Public methods for popup communication
  getQuizContext() {
    return this.quizCache[this.currentQuizId] || {};
  }

  getAnswerHistory() {
    return this.answerHistory;
  }

  getAssignmentContext() {
    // If assignment context doesn't exist, gather it now
    if (!this.assignmentContext) {
      console.log('Canvas Quiz Assistant: Assignment context not found, gathering now...');
      this.gatherAssignmentContext();
    }
    
    // Ensure we always return a valid object with required properties
    const context = this.assignmentContext || {};
    return {
      assignmentType: context.assignmentType || 'unknown',
      title: context.title || 'Canvas Page',
      instructions: context.instructions || 'No instructions found',
      requirements: context.requirements || 'No specific requirements found',
      dueDate: context.dueDate || 'No due date specified',
      points: context.points || 'Points not specified',
      wordCount: context.wordCount || null,
      courseName: context.courseName || 'Unknown Course',
      pageUrl: context.pageUrl || window.location.href,
      pageContent: context.pageContent || 'No content available'
    };
  }

  validateAnswer(questionId, proposedAnswer) {
    if (!this.currentQuizId || !this.answerHistory[this.currentQuizId]) {
      return { valid: true, confidence: 0.5 };
    }

    const attempts = this.answerHistory[this.currentQuizId];
    const wrongAnswers = new Set();
    const correctAnswers = new Set();

    attempts.forEach(attempt => {
      if (attempt.answers && attempt.correctAnswers) {
        const userAnswer = attempt.answers[questionId];
        const correctAnswer = attempt.correctAnswers[questionId];
        
        if (userAnswer && correctAnswer) {
          if (userAnswer !== correctAnswer) {
            wrongAnswers.add(userAnswer);
          } else {
            correctAnswers.add(userAnswer);
          }
        }
      }
    });

    // If this answer was wrong before, flag it
    if (wrongAnswers.has(proposedAnswer)) {
      return { valid: false, confidence: 0.1, reason: 'Previously incorrect' };
    }

    // If this answer was correct before, boost confidence
    if (correctAnswers.has(proposedAnswer)) {
      return { valid: true, confidence: 0.9, reason: 'Previously correct' };
    }

    return { valid: true, confidence: 0.5 };
  }

  setupAssignmentAssistance() {
    // Add visual indicators for assignment assistance
    const assignmentElements = document.querySelectorAll('.assignment, .discussion, .page');
    
    assignmentElements.forEach(element => {
      const indicator = document.createElement('div');
      indicator.style.cssText = `
        position: absolute;
        top: 10px;
        right: 10px;
        background: rgba(102, 126, 234, 0.9);
        color: white;
        padding: 4px 8px;
        border-radius: 12px;
        font-size: 11px;
        font-weight: bold;
        z-index: 1000;
      `;
      indicator.textContent = 'AI Ready';
      
      if (element.style.position !== 'relative') {
        element.style.position = 'relative';
      }
      
      element.appendChild(indicator);
    });
  }

  gatherAssignmentContext() {
    // Always gather context, even on pages that aren't specific assignments
    const context = {
      assignmentType: this.detectAssignmentType(),
      title: this.extractAssignmentTitle(),
      instructions: this.extractAssignmentInstructions(),
      requirements: this.extractAssignmentRequirements(),
      dueDate: this.extractAssignmentDueDate(),
      points: this.extractAssignmentPoints(),
      wordCount: this.extractWordCount(),
      courseName: this.extractCourseName(),
      pageUrl: window.location.href,
      pageContent: this.extractPageContent()
    };

    this.assignmentContext = context;
    
    // Debug logging
    console.log('Canvas Quiz Assistant: Assignment context gathered:', context);
  }

  detectAssignmentType() {
    // Check URL patterns first
    const url = window.location.href;
    console.log('Canvas Quiz Assistant: Checking URL:', url);
    
    if (url.includes('/discussion_topics/')) {
      console.log('Canvas Quiz Assistant: Detected discussion from URL');
      return 'discussion';
    } else if (url.includes('/assignments/') && !url.includes('/discussion_topics/')) {
      console.log('Canvas Quiz Assistant: Detected assignment from URL');
      return 'assignment';
    } else if (url.includes('/pages/')) {
      console.log('Canvas Quiz Assistant: Detected page from URL');
      return 'page';
    }
    
    // Check for specific page elements
    const discussionContainer = document.querySelector('[data-testid="discussion-topic-container"]');
    const discussionLayout = document.querySelector('.discussion-redesign-layout');
    const messageTitle = document.querySelector('[data-testid="message_title"]');
    
    if (discussionContainer || discussionLayout || messageTitle) {
      console.log('Canvas Quiz Assistant: Detected discussion from page elements');
      return 'discussion';
    }
    
    if (document.querySelector('#assignment_show') || 
        document.querySelector('.assignment')) {
      console.log('Canvas Quiz Assistant: Detected assignment from page elements');
      return 'assignment';
    }
    
    if (document.querySelector('#wiki_page_show') || 
        document.querySelector('.wiki_page')) {
      console.log('Canvas Quiz Assistant: Detected page from page elements');
      return 'page';
    }
    
    console.log('Canvas Quiz Assistant: No assignment type detected');
    return 'unknown';
  }

  extractAssignmentTitle() {
    // Try multiple selectors for different page types
    const titleSelectors = [
      '[data-testid="message_title"]',
      'h1',
      '.title',
      '.assignment_title',
      '.discussion_title',
      '.page_title'
    ];
    
    for (const selector of titleSelectors) {
      const element = document.querySelector(selector);
      if (element) {
        return element.textContent.trim();
      }
    }
    
    return 'Untitled Assignment';
  }

  extractAssignmentInstructions() {
    const instructionSelectors = [
      '.user_content.enhanced',
      '.user_content',
      '.description',
      '.instructions',
      '.assignment_description',
      '.discussion_description',
      '.content',
      '[data-resource-type="discussion_topic.body"]'
    ];
    
    for (const selector of instructionSelectors) {
      const element = document.querySelector(selector);
      if (element) {
        return element.textContent.trim();
      }
    }
    
    return 'No instructions found';
  }

  extractAssignmentRequirements() {
    const requirements = [];
    
    // Look for requirements in various formats
    const requirementElements = document.querySelectorAll('li, p, .requirement');
    requirementElements.forEach(element => {
      const text = element.textContent.trim();
      if (text.includes('word') || text.includes('minimum') || text.includes('required') || text.includes('must')) {
        requirements.push(text);
      }
    });
    
    return requirements.join('; ');
  }

  extractAssignmentDueDate() {
    const dueDateSelectors = [
      '.due_date',
      '.due',
      '[data-testid="due-date"]',
      '.css-1ctvu2o-text' // Canvas discussion due date class
    ];
    
    for (const selector of dueDateSelectors) {
      const element = document.querySelector(selector);
      if (element && element.textContent.includes('Due')) {
        return element.textContent.trim();
      }
    }
    
    return 'No due date specified';
  }

  extractAssignmentPoints() {
    const pointsSelectors = [
      '.points',
      '.score',
      '[data-testid="points"]',
      '.css-1ctvu2o-text' // Canvas discussion points class
    ];
    
    for (const selector of pointsSelectors) {
      const element = document.querySelector(selector);
      if (element && element.textContent.includes('points')) {
        return element.textContent.trim();
      }
    }
    
    return 'Points not specified';
  }

  extractWordCount() {
    const text = document.body.textContent;
    const wordCountMatch = text.match(/(\d+)\s*words?/i);
    return wordCountMatch ? wordCountMatch[1] : null;
  }

  extractPageContent() {
    // Extract main content from the page
    const mainContentSelectors = [
      '.user_content',
      '.content',
      '.main-content',
      '.page-content',
      '.discussion-entry',
      '.entry-content',
      'main',
      '.main'
    ];
    
    for (const selector of mainContentSelectors) {
      const element = document.querySelector(selector);
      if (element) {
        return element.textContent.trim().substring(0, 1000); // Limit to 1000 chars
      }
    }
    
    // Fallback to body content
    return document.body.textContent.trim().substring(0, 1000);
  }

  async extractQuizData() {
    // Check if we're on a completed quiz page
    const questionsContainer = document.querySelector('#questions');
    if (!questionsContainer) {
      throw new Error('No completed quiz found on this page. Please navigate to a completed quiz submission.');
    }

    // Extract quiz title
    const titleElement = document.querySelector('h1, .title, .quiz_title');
    const title = titleElement ? this.cleanText(titleElement.textContent.trim()) : 'Unknown Quiz';

    // Extract score
    const scoreElement = document.querySelector('.quiz_score .score_value, .score');
    const score = scoreElement ? scoreElement.textContent.trim() : 'N/A';

    // Extract all questions
    const questionElements = document.querySelectorAll('.display_question');
    const questions = [];

    for (let index = 0; index < questionElements.length; index++) {
      const questionElement = questionElements[index];
      try {
        // Extract question number
        const questionNameElement = questionElement.querySelector('.question_name');
        const questionNumber = questionNameElement ? 
          parseInt(questionNameElement.textContent.match(/\d+/)?.[0] || (index + 1)) : 
          (index + 1);

        // Extract points earned vs total points
        const pointsHolder = questionElement.querySelector('.question_points_holder');
        let pointsEarned = 0;
        let pointsTotal = 0;
        
        if (pointsHolder) {
          const userPoints = pointsHolder.querySelector('.user_points');
          if (userPoints) {
            const pointsText = userPoints.textContent.trim();
            const pointsMatch = pointsText.match(/(\d+)\s*\/\s*(\d+)/);
            if (pointsMatch) {
              pointsEarned = parseInt(pointsMatch[1]);
              pointsTotal = parseInt(pointsMatch[2]);
            }
          }
        }
        
        // Fallback: try to extract from question_points element
        if (pointsTotal === 0) {
          const pointsElement = questionElement.querySelector('.question_points');
          if (pointsElement) {
            const pointsText = pointsElement.textContent.trim();
            const pointsMatch = pointsText.match(/(\d+)/);
            if (pointsMatch) {
              pointsTotal = parseInt(pointsMatch[1]);
              // If we can't determine earned points, assume full points if question looks correct
              pointsEarned = pointsTotal;
            }
          }
        }

        // Extract question text
        const questionTextElement = questionElement.querySelector('.question_text');
        let questionText = questionTextElement ? 
          this.cleanText(questionTextElement.textContent.trim()) : 
          'No question text found';

        // Extract and describe images in the question using clipboard API
        const questionImages = questionElement.querySelectorAll('img');
        if (questionImages.length > 0) {
          const imageDescriptions = [];
          for (const img of questionImages) {
            try {
              const description = await this.getImageDescriptionFromClipboard(img);
              if (description) {
                imageDescriptions.push(description);
              }
            } catch (error) {
              console.error('Error getting image description:', error);
              // Fallback: try to get alt text or title
              const altText = img.alt || img.title || '';
              if (altText) {
                imageDescriptions.push(`[Image: ${altText}]`);
              } else {
                imageDescriptions.push('[Image: No description available]');
              }
            }
          }
          
          if (imageDescriptions.length > 0) {
            questionText += '\n\n[IMAGES IN QUESTION]:\n' + imageDescriptions.join('\n\n');
          }
        }

        // Extract answer options in correct order (A, B, C, D)
        const answerElements = questionElement.querySelectorAll('.answer');
        const answers = [];

        // Sort answers by their position to maintain A,B,C,D order
        const sortedAnswers = Array.from(answerElements).sort((a, b) => {
          const aIndex = Array.from(a.parentElement.children).indexOf(a);
          const bIndex = Array.from(b.parentElement.children).indexOf(b);
          return aIndex - bIndex;
        });

        sortedAnswers.forEach((answerElement, answerIndex) => {
          const answerTextElement = answerElement.querySelector('.answer_text');
          const answerText = answerTextElement ? this.cleanText(answerTextElement.textContent.trim()) : '';
          
          // Check if this answer was selected
          const isSelected = answerElement.classList.contains('selected_answer') || 
                           answerElement.querySelector('input[type="radio"]:checked') ||
                           answerElement.querySelector('input[type="checkbox"]:checked');

          // Determine if this answer is correct based on points earned
          let isCorrect = false;
          if (pointsEarned === pointsTotal && pointsTotal > 0) {
            // Full points = correct answer
            isCorrect = isSelected;
          } else if (pointsEarned === 0 && pointsTotal > 0) {
            // Zero points = incorrect answer
            isCorrect = !isSelected;
          }

          // Assign letter based on position (A, B, C, D, etc.)
          const answerLetter = String.fromCharCode(65 + answerIndex);

          if (answerText) {
            answers.push({
              letter: answerLetter,
              text: answerText,
              isSelected: !!isSelected,
              isCorrect: isCorrect
            });
          }
        });

        questions.push({
          number: questionNumber,
          pointsEarned: pointsEarned,
          pointsTotal: pointsTotal,
          text: questionText,
          answers: answers,
          wasCorrect: pointsEarned === pointsTotal && pointsTotal > 0
        });

      } catch (error) {
        console.error(`Error extracting question ${index + 1}:`, error);
        // Add a placeholder question to maintain numbering
        questions.push({
          number: index + 1,
          pointsEarned: 0,
          pointsTotal: 0,
          text: 'Error extracting question',
          answers: [],
          wasCorrect: false
        });
      }
    }

    // Calculate statistics
    const correctCount = questions.filter(q => q.wasCorrect).length;
    const incorrectCount = questions.length - correctCount;

    return {
      title: title,
      score: score,
      questions: questions,
      correctCount: correctCount,
      incorrectCount: incorrectCount
    };
  }

  cleanText(text) {
    if (!text) return '';
    
    // Remove common encoding issues and special characters
    return text
      .replace(/âœ…/g, '') // Remove the specific symbol you mentioned
      .replace(/âœ"/g, '') // Remove another variant
      .replace(/âœ/g, '') // Remove the basic variant
      .replace(/œ…/g, '') // Remove partial matches
      .replace(/œ"/g, '') // Remove partial matches
      .replace(/â/g, '') // Remove â character
      .replace(/œ/g, '') // Remove œ character
      .replace(/"/g, '') // Remove " character
      .replace(/…/g, '') // Remove … character
      .replace(/[\u00A0\u200B\u200C\u200D\uFEFF]/g, '') // Remove zero-width spaces and non-breaking spaces
      .replace(/\s+/g, ' ') // Normalize whitespace
      .replace(/^\s+|\s+$/g, '') // Trim whitespace
      .replace(/[^\x00-\x7F]/g, (char) => {
        // Simple character replacements for common issues
        const charCode = char.charCodeAt(0);
        
        // Handle common Unicode characters
        if (charCode === 0x2022) return '•'; // bullet
        if (charCode === 0x2013) return '-'; // en dash
        if (charCode === 0x2014) return '-'; // em dash
        if (charCode === 0x2018) return "'"; // left single quote
        if (charCode === 0x2019) return "'"; // right single quote
        if (charCode === 0x201C) return '"'; // left double quote
        if (charCode === 0x201D) return '"'; // right double quote
        if (charCode === 0x2026) return '...'; // ellipsis
        if (charCode === 0x2122) return '(TM)'; // trademark
        if (charCode === 0x00A9) return '(C)'; // copyright
        if (charCode === 0x00AE) return '(R)'; // registered
        if (charCode === 0x00B0) return ' degrees'; // degree
        if (charCode === 0x00B1) return '+/-'; // plus-minus
        if (charCode === 0x00B2) return '^2'; // superscript 2
        if (charCode === 0x00B3) return '^3'; // superscript 3
        if (charCode === 0x00BC) return '1/4'; // fraction 1/4
        if (charCode === 0x00BD) return '1/2'; // fraction 1/2
        if (charCode === 0x00BE) return '3/4'; // fraction 3/4
        if (charCode === 0x00D7) return 'x'; // multiplication
        if (charCode === 0x00F7) return '/'; // division
        
        // Remove any other non-ASCII characters
        return '';
      });
  }



  setupFloatingAIAssistant() {
    console.log('Canvas Quiz Assistant: Creating floating AI button...');
    
    // Add CSS styles for quizloader features
    if (!document.getElementById('quizloader-styles')) {
      const style = document.createElement('style');
      style.id = 'quizloader-styles';
      style.textContent = `
        .incorrect-answer {
          color: red !important;
        }

        .correct-answer {
          color: #00db00 !important;
        }

        .fill-in-multiple-blank-extra-info {
          margin-top: 1em;
        }

        .answers-panel {
          border: 1px solid #ccc;
          padding: 0.75em;
          margin-top: 0.5em;
          background-color: #f9f9f9;
        }

        .answers-panel h4 {
          margin: 0 0 0.25em;
        }

        .answer-list {
          margin: 0;
          padding-left: 0.5em;
        }

        .answer-list li {
          list-style-type: none;
          padding-left: 20px;
          position: relative;
        }

        li.checkmark::before {
          content: '✔';
          color: green;
          font-size: 16px;
          position: absolute;
          left: 0;
          top: 0;
        }

        li.cross::before {
          content: '✖';
          color: red;
          font-size: 16px;
          position: absolute;
          left: 0;
          top: 0;
        }
      `;
      document.head.appendChild(style);
    }
    
    // Remove existing button if it exists
    const existingButton = document.getElementById('canvas-ai-assistant');
    if (existingButton) {
      existingButton.remove();
      console.log('Canvas Quiz Assistant: Removed existing floating AI button');
    }
    
    // Create floating AI button
    this.floatingAIButton = document.createElement('div');
    this.floatingAIButton.id = 'canvas-ai-assistant';
    this.floatingAIButton.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      background: transparent;
      color: #333;
      padding: 8px;
      border-radius: 50%;
      font-size: 20px;
      font-weight: normal;
      cursor: pointer;
      z-index: 99999;
      display: none;
      transition: all 0.3s ease;
      user-select: none;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      pointer-events: auto;
      border: none;
      opacity: 0.7;
    `;
    this.floatingAIButton.innerHTML = `🤖`;
    
    // Add CSS animation for pulse effect
    const style = document.createElement('style');
    style.textContent = `
      @keyframes pulse {
        0% { transform: scale(1); }
        50% { transform: scale(1.05); }
        100% { transform: scale(1); }
      }
    `;
    document.head.appendChild(style);
    
    // Add hover effects
    this.floatingAIButton.addEventListener('mouseenter', () => {
      this.floatingAIButton.style.opacity = '1';
      this.floatingAIButton.style.transform = 'scale(1.1)';
    });
    
    this.floatingAIButton.addEventListener('mouseleave', () => {
      this.floatingAIButton.style.opacity = '0.7';
      this.floatingAIButton.style.transform = 'scale(1)';
    });
    
    // Add click handler
    this.floatingAIButton.addEventListener('click', () => {
      this.handleAIAssistantClick();
    });
    
    // Add to page
    document.body.appendChild(this.floatingAIButton);
    console.log('Canvas Quiz Assistant: Floating AI button added to page');
    
    // Listen for text selection with multiple event types
    document.addEventListener('mouseup', (e) => {
      this.handleTextSelection(e);
    });
    
    document.addEventListener('selectionchange', (e) => {
      // Fallback for selection changes
      setTimeout(() => {
        const selection = window.getSelection();
        const selectedText = selection.toString().trim();
        if (selectedText.length > 5) {
          console.log('Canvas Quiz Assistant: Selection change detected, showing button');
          this.showFloatingAI(e.clientX || 100, e.clientY || 100, selectedText);
        }
      }, 100);
    });
    
    // Hide on scroll or click outside (but not when clicking the button itself)
    document.addEventListener('scroll', () => {
      this.hideFloatingAI();
    });
    
    document.addEventListener('click', (e) => {
      // Only hide if clicking outside the button AND not on selected text
      if (e.target !== this.floatingAIButton && !this.isClickOnSelectedText(e)) {
        this.hideFloatingAI();
      }
    });
    
    console.log('Canvas Quiz Assistant: Floating AI assistant setup complete');
  }

  handleTextSelection(event) {
    // Check if floating AI is enabled
    chrome.storage.local.get(['enableFloatingAI'], (result) => {
      const isEnabled = result.enableFloatingAI !== false; // Default to true if not set
      
      if (!isEnabled) {
        console.log('Canvas Quiz Assistant: Floating AI is disabled');
        return;
      }
      
      const selection = window.getSelection();
      const selectedText = selection.toString().trim();
      
      console.log('Canvas Quiz Assistant: Text selection detected:', selectedText.length, 'characters');
      console.log('Canvas Quiz Assistant: Selected text:', selectedText.substring(0, 50) + '...');
      
      if (selectedText.length > 5) { // Lowered threshold for testing
        console.log('Canvas Quiz Assistant: Showing floating AI button');
        this.showFloatingAI(event.clientX, event.clientY, selectedText);
      } else {
        console.log('Canvas Quiz Assistant: Hiding floating AI button (selection too short)');
        this.hideFloatingAI();
      }
    });
  }

  showFloatingAI(x, y, selectedText) {
    console.log('Canvas Quiz Assistant: showFloatingAI called with:', x, y, selectedText.length);
    
    if (!this.floatingAIButton) {
      console.log('Canvas Quiz Assistant: Floating AI button not found, recreating...');
      this.setupFloatingAIAssistant();
      return;
    }
    
    // Store selected text for AI processing
    this.selectedText = selectedText;
    
    // Position the button in top-right corner
    const buttonWidth = 140;
    const buttonHeight = 50;
    const margin = 20;
    
    const left = window.innerWidth - buttonWidth - margin;
    const top = margin;
    
    this.floatingAIButton.style.left = left + 'px';
    this.floatingAIButton.style.top = top + 'px';
    this.floatingAIButton.style.display = 'block';
    this.floatingAIButton.style.zIndex = '99999';
    this.floatingAIButton.style.visibility = 'visible';
    this.floatingAIButton.style.opacity = '1';
    
    console.log('Canvas Quiz Assistant: Floating AI button shown in corner at', left, top, 'for text length:', selectedText.length);
    console.log('Canvas Quiz Assistant: Button display style:', this.floatingAIButton.style.display);
    console.log('Canvas Quiz Assistant: Button visibility:', this.floatingAIButton.style.visibility);
  }

  hideFloatingAI() {
    if (this.floatingAIButton) {
      this.floatingAIButton.style.display = 'none';
    }
  }

  isClickOnSelectedText(event) {
    const selection = window.getSelection();
    if (!selection.rangeCount) return false;
    
    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    
    // Check if click is within the selected text bounds
    return event.clientX >= rect.left && 
           event.clientX <= rect.right && 
           event.clientY >= rect.top && 
           event.clientY <= rect.bottom;
  }

  async handleAIAssistantClick() {
    if (!this.selectedText) return;
    
    // Show loading state
    this.floatingAIButton.innerHTML = `⏳`;
    this.floatingAIButton.style.cursor = 'wait';
    
    try {
      // Get settings from storage
      const settings = await this.getSettings();
      
      if (!settings.primaryModel || !settings[settings.primaryModel + 'Key']) {
        this.showError('Please configure API keys in Advanced Settings');
        return;
      }
      
      // Get context from the page
      const context = this.getAssignmentContext();
      
      // Create prompt for AI
      const prompt = `Answer this question or solve this problem. For math problems, show your work and step-by-step solution. Return ONLY plain text with no formatting, no symbols, no markdown, no LaTeX, no asterisks, no bold, no italics, no fractions, no special formatting. Just the solution as simple readable text.

Question/Text: "${this.selectedText}"

Page Context:
- Type: ${context.assignmentType}
- Title: ${context.title}
- Instructions: ${context.instructions}

CRITICAL INSTRUCTIONS:
- For math problems: Show all work, explain each step, then give the final answer
- For other questions: Provide a complete answer
- Use ONLY plain text - no ** symbols, no $ symbols, no markdown formatting, no fractions or special math notation
- Write fractions as "3/4" not fancy notation
- Write the answer like you would type it into a simple text box
- Use simple words to describe math operations (multiply by, add, subtract, divide)`;
      
      // Call AI API
      const response = await this.callAIAPI(settings, prompt);
      
      // Show response in a modal
      this.showAIResponse(response);
      
    } catch (error) {
      console.error('AI Assistant error:', error);
      this.showError('Error: ' + error.message);
    } finally {
      // Reset button
      this.floatingAIButton.innerHTML = `🤖`;
      this.floatingAIButton.style.cursor = 'pointer';
    }
  }

  async getSettings() {
    return new Promise((resolve) => {
      chrome.storage.local.get([
        'openaiKey', 'claudeKey', 'geminiKey', 'cohereKey',
        'primaryModel', 'fallbackModel', 'geminiModel'
      ], resolve);
    });
  }

  async getGeminiModel() {
    return new Promise((resolve) => {
      chrome.storage.local.get(['geminiModel'], (result) => {
        resolve(result.geminiModel || 'gemini-2.0-flash-exp');
      });
    });
  }

  async getImageDescriptionFromClipboard(img) {
    try {
      // First try to get alt text or title (works on all platforms)
      const altText = img.alt || img.title || '';
      if (altText && altText.trim()) {
        return `[Image: ${altText}]`;
      }

      // For Windows, we can try to extract text from images using canvas
      // This works for images with text, charts, graphs, etc.
      const textFromImage = await this.extractTextFromImage(img);
      if (textFromImage) {
        return `[Image Content: ${textFromImage}]`;
      }

      // If no text found, try to analyze the image type
      const imageType = this.analyzeImageType(img);
      if (imageType) {
        return `[Image: ${imageType}]`;
      }

      return '[Image: No description available]';
      
    } catch (error) {
      console.error('Error getting image description:', error);
      return '[Image: Error analyzing image]';
    }
  }

  async extractTextFromImage(img) {
    try {
      // Create canvas to analyze the image
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      // Set canvas size to image size
      canvas.width = img.naturalWidth || img.width;
      canvas.height = img.naturalHeight || img.height;
      
      // Draw image to canvas
      ctx.drawImage(img, 0, 0);
      
      // Get image data for analysis
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;
      
      // Simple analysis to detect common patterns
      let analysis = [];
      
      // Check if it's a chart/graph (look for grid patterns, bars, lines)
      if (this.detectChartPattern(data, canvas.width, canvas.height)) {
        analysis.push('Chart or graph detected');
      }
      
      // Check if it's a diagram (look for shapes, lines, text areas)
      if (this.detectDiagramPattern(data, canvas.width, canvas.height)) {
        analysis.push('Diagram or schematic detected');
      }
      
      // Check if it's a photo (look for natural color variations)
      if (this.detectPhotoPattern(data, canvas.width, canvas.height)) {
        analysis.push('Photograph detected');
      }
      
      // Check for text-like patterns (high contrast areas)
      if (this.detectTextPattern(data, canvas.width, canvas.height)) {
        analysis.push('Text content detected');
      }
      
      if (analysis.length > 0) {
        return analysis.join(', ');
      }
      
      return null;
      
    } catch (error) {
      console.error('Error extracting text from image:', error);
      return null;
    }
  }

  detectChartPattern(data, width, height) {
    // Look for grid patterns, bars, or lines that indicate charts
    let gridLines = 0;
    let bars = 0;
    
    // Sample pixels to detect patterns
    for (let y = 0; y < height; y += 10) {
      for (let x = 0; x < width; x += 10) {
        const idx = (y * width + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        
        // Look for dark lines (grid)
        if (r < 100 && g < 100 && b < 100) {
          gridLines++;
        }
        
        // Look for colored bars
        if (r > 150 || g > 150 || b > 150) {
          bars++;
        }
      }
    }
    
    return gridLines > 50 || bars > 100;
  }

  detectDiagramPattern(data, width, height) {
    // Look for geometric shapes and lines
    let lines = 0;
    let shapes = 0;
    
    for (let y = 0; y < height; y += 5) {
      for (let x = 0; x < width; x += 5) {
        const idx = (y * width + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        
        // Look for lines and shapes
        if (r < 50 && g < 50 && b < 50) {
          lines++;
        }
        
        if (r > 200 && g > 200 && b > 200) {
          shapes++;
        }
      }
    }
    
    return lines > 30 || shapes > 50;
  }

  detectPhotoPattern(data, width, height) {
    // Look for natural color variations typical in photos
    let colorVariations = 0;
    
    for (let y = 0; y < height; y += 20) {
      for (let x = 0; x < width; x += 20) {
        const idx = (y * width + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        
        // Check for natural color variations
        if (Math.abs(r - g) > 20 || Math.abs(g - b) > 20 || Math.abs(r - b) > 20) {
          colorVariations++;
        }
      }
    }
    
    return colorVariations > 20;
  }

  detectTextPattern(data, width, height) {
    // Look for high contrast areas that might be text
    let highContrast = 0;
    
    for (let y = 0; y < height; y += 5) {
      for (let x = 0; x < width; x += 5) {
        const idx = (y * width + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        
        // Look for high contrast (black text on white background or vice versa)
        if (r < 50 && g < 50 && b < 50) {
          highContrast++;
        }
        if (r > 200 && g > 200 && b > 200) {
          highContrast++;
        }
      }
    }
    
    return highContrast > 100;
  }

  analyzeImageType(img) {
    // Analyze image dimensions and aspect ratio to guess type
    const width = img.naturalWidth || img.width;
    const height = img.naturalHeight || img.height;
    const aspectRatio = width / height;
    
    if (aspectRatio > 2) {
      return 'Wide chart or graph';
    } else if (aspectRatio < 0.5) {
      return 'Tall chart or diagram';
    } else if (aspectRatio > 0.8 && aspectRatio < 1.2) {
      return 'Square diagram or photo';
    } else {
      return 'Image content';
    }
  }

  async saveQuizAttempt(quizData) {
    try {
      // Get quiz ID from URL
      const url = window.location.href;
      const quizMatch = url.match(/quizzes\/(\d+)/);
      if (!quizMatch) {
        console.log('Could not extract quiz ID from URL');
        return;
      }
      
      const quizId = quizMatch[1];
      const timestamp = new Date().toISOString();
      
      // Get existing attempts
      const result = await chrome.storage.local.get(['quizAttempts']);
      const attempts = result.quizAttempts || {};
      
      // Add new attempt
      if (!attempts[quizId]) {
        attempts[quizId] = [];
      }
      
      attempts[quizId].push({
        timestamp: timestamp,
        title: quizData.title,
        score: quizData.score,
        questions: quizData.questions.map(q => ({
          number: q.number,
          text: q.text,
          pointsEarned: q.pointsEarned,
          pointsTotal: q.pointsTotal,
          wasCorrect: q.wasCorrect,
          selectedAnswer: q.answers.find(a => a.isSelected)?.text || '',
          answers: q.answers
        }))
      });
      
      // Keep only last 5 attempts per quiz
      if (attempts[quizId].length > 5) {
        attempts[quizId] = attempts[quizId].slice(-5);
      }
      
      // Save to storage
      await chrome.storage.local.set({ quizAttempts: attempts });
      console.log(`Saved quiz attempt for quiz ${quizId}`);
      
    } catch (error) {
      console.error('Error saving quiz attempt:', error);
    }
  }

  // Quizloader-style automatic answer loading
  async loadPreviousAnswers() {
    try {
      console.log('Canvas Quiz Assistant: Starting loadPreviousAnswers...');
      
      // Check if we're on a quiz take page
      if (!window.location.href.includes('/take')) {
        console.log('Not on quiz take page, skipping');
        return;
      }

      // Get quiz ID from URL
      const url = window.location.href;
      const quizMatch = url.match(/quizzes\/(\d+)/);
      if (!quizMatch) {
        console.log('Could not extract quiz ID from URL:', url);
        return;
      }
      
      const quizId = quizMatch[1];
      console.log('Quiz ID:', quizId);
      
      // Get stored attempts
      const result = await chrome.storage.local.get(['quizAttempts']);
      const attempts = result.quizAttempts || {};
      const quizAttempts = attempts[quizId] || [];
      
      console.log('Stored attempts for quiz:', quizAttempts.length);
      console.log('All stored attempts:', attempts);
      
      if (quizAttempts.length === 0) {
        console.log('No previous attempts found for this quiz');
        return;
      }

      // Analyze previous answers
      const questionAnalysis = this.analyzeStoredAttempts(quizAttempts);
      
      if (!questionAnalysis || Object.keys(questionAnalysis).length === 0) {
        console.log('No valid question analysis found');
        return;
      }

      console.log('Question analysis completed:', questionAnalysis);

      // Display answers
      await this.displayPreviousAnswers(questionAnalysis);
      
      // Show success notification
      this.showNotification('Previous answers loaded! Green = correct, Red = incorrect', 'success');
      
    } catch (error) {
      console.error('Error loading previous answers:', error);
    }
  }

  analyzeStoredAttempts(attempts) {
    if (!attempts || attempts.length === 0) {
      return null;
    }
    
    const questionAnalysis = {};
    
    attempts.forEach(attempt => {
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
            questionText: question.text,
            answers: question.answers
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

  async displayPreviousAnswers(questionAnalysis) {
    try {
      console.log('Canvas Quiz Assistant: Displaying previous answers...');
      console.log('Question analysis:', questionAnalysis);
      
      // Get current questions on the page
      const questionBlocks = document.querySelectorAll('.display_question');
      console.log('Found question blocks:', questionBlocks.length);
      
      questionBlocks.forEach((block, index) => {
        const questionNumber = (index + 1).toString();
        const analysis = questionAnalysis[questionNumber];
        
        console.log(`Question ${questionNumber}:`, analysis);
        
        if (!analysis) {
          console.log(`No analysis for question ${questionNumber}`);
          return;
        }

        // Detect question type by looking at the HTML structure
        let questionType = 'multiple_choice_question'; // default
        
        if (block.querySelector('textarea')) {
          questionType = 'essay_question';
        } else if (block.querySelector('input[type="text"]')) {
          questionType = 'short_answer_question';
        } else if (block.querySelector('input[type="checkbox"]')) {
          questionType = 'multiple_answers_question';
        } else if (block.querySelector('input[type="radio"]')) {
          questionType = 'multiple_choice_question';
        }
        
        console.log(`Question ${questionNumber} type:`, questionType);
        
        // Display based on question type
        switch (questionType) {
          case 'essay_question':
            this.displayEssayAnswer(analysis, questionNumber);
            break;
          case 'matching_question':
            this.displayMatchingAnswer(analysis, questionNumber);
            break;
          case 'multiple_dropdowns_question':
            this.displayMultipleDropdownsAnswer(analysis, questionNumber);
            break;
          case 'multiple_answers_question':
            this.displayMultipleAnswerAnswer(analysis, questionNumber);
            break;
          case 'multiple_choice_question':
          case 'true_false_question':
            this.displayMultipleChoiceAnswer(analysis, questionNumber);
            break;
          case 'short_answer_question':
          case 'calculated_question':
          case 'numerical_question':
            this.displayFillInBlankAnswer(analysis, questionNumber);
            break;
          case 'fill_in_multiple_blanks_question':
            this.displayFillInMultipleBlankAnswer(analysis, questionNumber);
            break;
        }

        // Update points display
        this.updatePointsDisplay(analysis, questionNumber);
      });
      
    } catch (error) {
      console.error('Error displaying previous answers:', error);
    }
  }

  displayMultipleChoiceAnswer(analysis, questionNumber) {
    console.log(`Canvas Quiz Assistant: Processing multiple choice question ${questionNumber}`, analysis);
    
    if (!analysis || !analysis.bestAnswer) {
      console.log(`No best answer for question ${questionNumber}`);
      return;
    }
    
    // Find the question block
    const questionBlocks = document.querySelectorAll('.display_question');
    const questionBlock = questionBlocks[parseInt(questionNumber) - 1];
    if (!questionBlock) {
      console.log(`Question block not found for question ${questionNumber}`);
      return;
    }
    
    // Find all radio buttons in this question
    const radioButtons = questionBlock.querySelectorAll('input[type="radio"]');
    console.log(`Found ${radioButtons.length} radio buttons for question ${questionNumber}`);
    
    if (radioButtons.length === 0) {
      console.log(`No radio buttons found for question ${questionNumber}`);
      return;
    }
    
    // Mark incorrect answers from previous attempts
    const wrongAnswers = new Set();
    analysis.attempts.forEach(attempt => {
      if (attempt.correct === "false" && attempt.answers) {
        attempt.answers.forEach((answer, idx) => {
          if (answer.isSelected && !answer.isCorrect) {
            wrongAnswers.add(idx);
          }
        });
      }
    });

    // Mark wrong answers in red
    wrongAnswers.forEach(answerIndex => {
      if (radioButtons[answerIndex]) {
        const label = radioButtons[answerIndex].closest('label') || radioButtons[answerIndex].nextElementSibling;
        if (label) {
          label.classList.add('incorrect-answer');
          console.log(`Marked answer ${answerIndex} as incorrect for question ${questionNumber}`);
        }
      }
    });

    // Auto-select best answer if available and not already selected
    const bestAnswer = analysis.bestAnswer;
    if (bestAnswer && bestAnswer.answers) {
      // Find the correct answer index
      const correctAnswerIndex = bestAnswer.answers.findIndex(answer => answer.isCorrect);
      console.log(`Correct answer index for question ${questionNumber}:`, correctAnswerIndex);
      
      if (correctAnswerIndex !== -1 && radioButtons[correctAnswerIndex]) {
        const answerElement = radioButtons[correctAnswerIndex];
        if (!answerElement.checked) {
          // Check if this answer was marked as incorrect
          const label = answerElement.closest('label') || answerElement.nextElementSibling;
          if (!label || !label.className.includes('incorrect-answer')) {
            answerElement.checked = true;
            answerElement.dispatchEvent(new Event('change', { bubbles: true }));
            console.log(`Auto-selected answer ${correctAnswerIndex} for question ${questionNumber}`);
          } else {
            console.log(`Answer ${correctAnswerIndex} was marked as incorrect, not selecting`);
          }
        } else {
          console.log(`Answer ${correctAnswerIndex} already selected for question ${questionNumber}`);
        }
      } else {
        console.log(`Could not find correct answer element for question ${questionNumber}`);
      }
    }
  }

  displayFillInBlankAnswer(analysis, questionNumber) {
    if (!analysis || !analysis.bestAnswer) return;
    
    const bestAnswer = analysis.bestAnswer;
    const inputElements = document.getElementsByName(`question_${questionNumber}`);
    
    for (let element of inputElements) {
      if (element.tagName === 'INPUT' && !element.value) {
        element.value = bestAnswer.text;
        element.dispatchEvent(new Event('change', { bubbles: true }));
        break;
      }
    }
  }

  displayEssayAnswer(analysis, questionNumber, maxRetries = 15, delay = 500) {
    if (!analysis || !analysis.latestAnswer) return;
    
    const latestAnswer = analysis.latestAnswer;
    
    setTimeout(() => {
      try {
        const questionElement = document.getElementById(`question_${questionNumber}_question_text`);
        if (!questionElement) return;
        
        const iframe = questionElement.nextElementSibling.querySelector('#question_input_0_ifr');
        if (!iframe) return;
        
        const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
        
        setTimeout(() => {
          const editor = iframeDoc.getElementById('tinymce');
          if (editor && editor.innerHTML === '<p><br data-mce-bogus="1"></p>') {
            editor.innerHTML = latestAnswer.text;
            editor.dispatchEvent(new Event('input', { bubbles: true }));
          }
        }, 0);
        
      } catch (error) {
        if (maxRetries > 0) {
          this.displayEssayAnswer(analysis, questionNumber, maxRetries - 1, delay);
        } else {
          // Fallback: append to question element
          const questionElement = document.getElementById(`question_${questionNumber}_question_text`);
          if (questionElement) {
            questionElement.innerHTML += `<b><div>Previous answer</div></b><p>${latestAnswer.text}</p>`;
          }
        }
      }
    }, delay);
  }

  displayMultipleAnswerAnswer(analysis, questionNumber) {
    if (!analysis || !analysis.bestAnswer) return;
    
    const bestAnswer = analysis.bestAnswer;
    const checkboxes = document.querySelectorAll(`#question_${questionNumber} input[type="checkbox"]`);
    
    // Check if any answers are already selected
    for (let checkbox of checkboxes) {
      if (checkbox.checked) return;
    }
    
    // Select best answers
    if (bestAnswer.answers) {
      bestAnswer.answers.forEach(answer => {
        if (answer.isCorrect) {
          const checkbox = document.getElementById(`question_${questionNumber}_${answer.letter.toLowerCase()}`);
          if (checkbox && !checkbox.checked) {
            checkbox.checked = true;
            checkbox.dispatchEvent(new Event('change', { bubbles: true }));
          }
        }
      });
    }
  }

  displayMatchingAnswer(analysis, questionNumber) {
    if (!analysis || !analysis.bestAnswer) return;
    
    const selects = document.querySelectorAll(`#question_${questionNumber} select`);
    
    // Check if any answers are already selected
    for (let select of selects) {
      if (select.value) return;
    }
    
    const bestAnswer = analysis.bestAnswer;
    
    // Fill in matching answers
    if (bestAnswer.answers) {
      bestAnswer.answers.forEach(answer => {
        if (answer.isCorrect) {
          const select = document.getElementById(`question_${questionNumber}_${answer.letter.toLowerCase()}`);
          if (select && !select.value) {
            select.value = answer.text;
            select.dispatchEvent(new Event('change', { bubbles: true }));
          }
        }
      });
    }
  }

  displayMultipleDropdownsAnswer(analysis, questionNumber) {
    if (!analysis || !analysis.bestAnswer) return;
    
    const selects = document.querySelectorAll(`#question_${questionNumber} select`);
    
    // Check if any answers are already selected
    for (let select of selects) {
      if (select.value) return;
    }
    
    const bestAnswer = analysis.bestAnswer;
    
    // Fill in dropdown answers
    if (bestAnswer.answers) {
      bestAnswer.answers.forEach(answer => {
        if (answer.isCorrect) {
          const select = document.getElementById(`question_${questionNumber}_${answer.letter.toLowerCase()}`);
          if (select && !select.value) {
            select.value = answer.text;
            select.dispatchEvent(new Event('change', { bubbles: true }));
          }
        }
      });
    }
  }

  displayFillInMultipleBlankAnswer(analysis, questionNumber) {
    if (!analysis || !analysis.bestAnswer) return;
    
    const bestAnswer = analysis.bestAnswer;
    const questionElement = document.getElementById(`question_${questionNumber}_question_text`);
    
    if (!questionElement) return;
    
    // Create answer display panel
    const answerPanel = document.createElement('div');
    answerPanel.className = 'fill-in-multiple-blank-extra-info';
    answerPanel.innerHTML = `
      <div class="answers-panel">
        <div class="best-answer">
          <h4>Best Answer</h4>
          <ul class="answer-list">
            ${bestAnswer.answers.map(answer => 
              `<li class="${answer.isCorrect ? 'checkmark' : 'cross'}">${answer.text}</li>`
            ).join('')}
          </ul>
        </div>
        <br>
        <div class="latest-answer">
          <h4>Latest Answer</h4>
          <ul class="answer-list">
            ${analysis.latestAnswer.answers.map(answer => 
              `<li class="${answer.isCorrect ? 'checkmark' : 'cross'}">${answer.text}</li>`
            ).join('')}
          </ul>
        </div>
      </div>
    `;
    
    questionElement.parentElement.prepend(answerPanel);
  }

  updatePointsDisplay(analysis, questionNumber) {
    if (!analysis) return;
    
    // Find the question element
    const questionBlocks = document.querySelectorAll('.display_question');
    const questionBlock = questionBlocks[parseInt(questionNumber) - 1];
    if (!questionBlock) return;
    
    // Find or create points display element
    let pointsDisplay = questionBlock.querySelector('.previous-attempt-points');
    if (!pointsDisplay) {
      pointsDisplay = document.createElement('div');
      pointsDisplay.className = 'previous-attempt-points';
      pointsDisplay.style.cssText = `
        position: absolute;
        top: 10px;
        right: 10px;
        padding: 4px 8px;
        border-radius: 4px;
        font-weight: bold;
        font-size: 12px;
        z-index: 1000;
      `;
      questionBlock.style.position = 'relative';
      questionBlock.appendChild(pointsDisplay);
    }
    
    // Determine if question was correct
    const isCorrect = analysis.isCorrect;
    
    if (isCorrect) {
      pointsDisplay.style.backgroundColor = '#28a745';
      pointsDisplay.style.color = 'white';
      pointsDisplay.textContent = '1/1';
    } else {
      pointsDisplay.style.backgroundColor = '#dc3545';
      pointsDisplay.style.color = 'white';
      pointsDisplay.textContent = '0/1';
    }
  }

  // Answer wrong questions only with AI
  async answerWrongQuestionsOnly() {
    try {
      // Get quiz ID from URL
      const url = window.location.href;
      const quizMatch = url.match(/quizzes\/(\d+)/);
      if (!quizMatch) {
        throw new Error('Could not extract quiz ID from URL');
      }
      
      const quizId = quizMatch[1];
      
      // Get stored attempts
      const result = await chrome.storage.local.get(['quizAttempts']);
      const attempts = result.quizAttempts || {};
      const quizAttempts = attempts[quizId] || [];
      
      if (quizAttempts.length === 0) {
        throw new Error('No previous attempts found for this quiz');
      }

      // Analyze previous answers
      const questionAnalysis = this.analyzeStoredAttempts(quizAttempts);
      
      if (!questionAnalysis || Object.keys(questionAnalysis).length === 0) {
        throw new Error('No valid question analysis found');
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
        throw new Error('No wrong questions found! All questions were answered correctly.');
      }

      // Get current questions from the page
      const currentQuestions = await this.getCurrentQuestions();
      
      // Get settings for AI
      const settings = await this.getSettings();
      
      if (!settings.primaryModel || !settings[settings.primaryModel + 'Key']) {
        throw new Error('Please configure API keys in Advanced Settings');
      }

      // Create prompt for wrong questions only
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
      const aiResponse = await this.callAIAPI(settings, prompt);
      
      if (!aiResponse) {
        throw new Error('No response from AI');
      }

      // Parse and apply answers
      const answerMap = this.parseAnswers(aiResponse);
      if (Object.keys(answerMap).length === 0) {
        throw new Error('AI response format is invalid');
      }

      // Apply answers to wrong questions only
      await this.applyAnswersToWrongQuestions(answerMap, wrongQuestions);
      
      console.log(`AI has provided answers for ${Object.keys(answerMap).length} wrong questions`);
      
    } catch (error) {
      console.error('Error answering wrong questions only:', error);
      throw error;
    }
  }

  async getCurrentQuestions() {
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
  }

  parseAnswers(input) {
    const answerMap = {};
    const lines = input.split('\n');
    
    lines.forEach(line => {
      const match = line.match(/^(\d+)\.\s*([A-D])/i);
      if (match) {
        const questionNumber = match[1];
        const answer = match[2].toUpperCase();
        answerMap[questionNumber] = answer;
      }
    });
    
    return answerMap;
  }

  async applyAnswersToWrongQuestions(answerMap, wrongQuestions) {
    wrongQuestions.forEach(wrongQ => {
      const answer = answerMap[wrongQ.id];
      if (answer) {
        const questionNumber = wrongQ.id;
        const answerIndex = answer.charCodeAt(0) - 65; // Convert A=0, B=1, etc.
        
        // Find and select the answer
        const answerElement = document.getElementById(`question_${questionNumber}_answer_${answerIndex}`);
        if (answerElement && !answerElement.checked) {
          answerElement.checked = true;
          answerElement.dispatchEvent(new Event('change', { bubbles: true }));
          console.log(`Applied AI answer for question ${questionNumber}: ${answer}`);
        }
      }
    });
  }

  async callAIAPI(settings, prompt) {
    const model = settings.primaryModel;
    const apiKey = settings[model + 'Key'];
    
    if (!apiKey) {
      throw new Error('No API key configured for ' + model);
    }
    
    try {
      switch (model) {
        case 'openai':
          return await this.callOpenAIAPI(apiKey, prompt);
        case 'claude':
          return await this.callClaudeAPI(apiKey, prompt);
        case 'gemini':
          return await this.callGeminiAPI(apiKey, prompt);
        case 'cohere':
          return await this.callCohereAPI(apiKey, prompt);
        default:
          throw new Error('Unsupported AI model: ' + model);
      }
    } catch (error) {
      console.error(`Error calling ${model} API:`, error);
      
      // Try fallback model if available
      if (settings.fallbackModel && settings.fallbackModel !== model) {
        const fallbackKey = settings[settings.fallbackModel + 'Key'];
        if (fallbackKey) {
          console.log(`Trying fallback model: ${settings.fallbackModel}`);
          try {
            switch (settings.fallbackModel) {
              case 'openai':
                return await this.callOpenAIAPI(fallbackKey, prompt);
              case 'claude':
                return await this.callClaudeAPI(fallbackKey, prompt);
              case 'gemini':
                return await this.callGeminiAPI(fallbackKey, prompt);
              case 'cohere':
                return await this.callCohereAPI(fallbackKey, prompt);
            }
          } catch (fallbackError) {
            console.error(`Fallback model ${settings.fallbackModel} also failed:`, fallbackError);
          }
        }
      }
      
      throw error;
    }
  }

  async callOpenAIAPI(apiKey, prompt) {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'gpt-4',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 1000,
        temperature: 0.7
      })
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error (${response.status}): ${response.statusText}`);
    }

    const data = await response.json();
    return data.choices[0].message.content.trim();
  }

  async callClaudeAPI(apiKey, prompt) {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-3-sonnet-20240229',
        max_tokens: 1000,
        messages: [{ role: 'user', content: prompt }]
      })
    });

    if (!response.ok) {
      throw new Error(`Claude API error (${response.status}): ${response.statusText}`);
    }

    const data = await response.json();
    return data.content[0].text.trim();
  }

  async callGeminiAPI(apiKey, prompt) {
    // Get the selected Gemini model from settings, with fallback to preferred models
    let selectedModel = await this.getGeminiModel();
    
    // If the selected model fails, try these fallback models
    const fallbackModels = [
      'gemini-2.0-flash-exp',
      'gemini-2.0-flash',
      'gemini-2.5-flash',
      'gemini-2.5-pro',
      'gemini-1.5-flash',
      'gemini-1.5-pro'
    ];
    
    // Start with the selected model, then try fallbacks
    const models = [selectedModel, ...fallbackModels.filter(m => m !== selectedModel)];
    
    for (const model of models) {
      try {
        console.log(`Canvas Quiz Assistant: Trying Gemini model: ${model}`);
        
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            contents: [{
              parts: [{
                text: prompt
              }]
            }],
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 1000,
              topP: 0.8,
              topK: 40
            }
          })
        });

        if (!response.ok) {
          const errorText = await response.text();
          console.log(`Canvas Quiz Assistant: Gemini model ${model} failed:`, response.status, errorText);
          continue; // Try next model
        }

        const data = await response.json();
        
        if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
          console.log(`Canvas Quiz Assistant: Invalid response format from Gemini model ${model}`);
          continue; // Try next model
        }
        
        console.log(`Canvas Quiz Assistant: Successfully used Gemini model: ${model}`);
        return data.candidates[0].content.parts[0].text.trim();
        
      } catch (error) {
        console.log(`Canvas Quiz Assistant: Error with Gemini model ${model}:`, error.message);
        continue; // Try next model
      }
    }
    
    // If all models fail, throw error
    throw new Error('All Gemini models failed. Please check your API key and ensure it has access to Gemini models.');
  }

  async callCohereAPI(apiKey, prompt) {
    const response = await fetch('https://api.cohere.ai/v1/generate', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'command',
        prompt: prompt,
        max_tokens: 1000,
        temperature: 0.7
      })
    });

    if (!response.ok) {
      throw new Error(`Cohere API error (${response.status}): ${response.statusText}`);
    }

    const data = await response.json();
    return data.generations[0].text.trim();
  }

  showAIResponse(response) {
    // Create modal
    const modal = document.createElement('div');
    modal.id = 'canvas-ai-modal';
    modal.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0,0,0,0.7);
      z-index: 10001;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    `;
    
    const modalContent = document.createElement('div');
    modalContent.style.cssText = `
      background: white;
      border-radius: 12px;
      padding: 24px;
      max-width: 600px;
      max-height: 80vh;
      overflow-y: auto;
      box-shadow: 0 20px 40px rgba(0,0,0,0.3);
      position: relative;
    `;
    
    modalContent.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
        <h3 style="margin: 0; color: #333; font-size: 18px;">🤖 AI Assistant Response</h3>
        <button id="close-ai-modal" style="background: none; border: none; font-size: 20px; cursor: pointer; color: #666;">×</button>
      </div>
      <div style="color: #333; line-height: 1.6; white-space: pre-wrap;">${response}</div>
    `;
    
    modal.appendChild(modalContent);
    document.body.appendChild(modal);
    
    // Close modal handlers
    const closeBtn = modal.querySelector('#close-ai-modal');
    closeBtn.addEventListener('click', () => {
      document.body.removeChild(modal);
    });
    
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        document.body.removeChild(modal);
      }
    });
    
    // Escape key to close
    document.addEventListener('keydown', function closeOnEscape(e) {
      if (e.key === 'Escape') {
        document.body.removeChild(modal);
        document.removeEventListener('keydown', closeOnEscape);
      }
    });
  }

  showError(message) {
    this.showNotification(message, 'error');
  }

  showNotification(message, type = 'info') {
    // Create notification
    const notification = document.createElement('div');
    
    let backgroundColor = '#3498db'; // default blue
    if (type === 'error') backgroundColor = '#e74c3c';
    if (type === 'success') backgroundColor = '#27ae60';
    if (type === 'warning') backgroundColor = '#f39c12';
    
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: ${backgroundColor};
      color: white;
      padding: 12px 16px;
      border-radius: 8px;
      font-size: 14px;
      z-index: 10002;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      max-width: 300px;
      word-wrap: break-word;
    `;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
      if (document.body.contains(notification)) {
        document.body.removeChild(notification);
      }
    }, 5000);
  }
}



// Initialize the enhancer
const quizEnhancer = new CanvasQuizEnhancer();

// Initialize Edgenuity enhancer (will be done after class definition)
let edgenuityEnhancer = null;

// Add a simple test to ensure the extension is working
console.log('Learning Assistant Pro: Extension loaded successfully!');
console.log('Learning Assistant Pro: Version 2.2 - Canvas & Edgenuity Edition');

// Test if we're on an Edgenuity page
console.log('Current URL:', window.location.href);
console.log('Hostname:', window.location.hostname);
console.log('Is Edgenuity page:', window.location.hostname.includes('edgenuity.com') || 
           window.location.hostname.includes('learn.edgenuity.com') ||
           document.querySelector('#stageFrame') !== null);

// Additional initialization for dynamic pages
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
      if (!document.getElementById('canvas-ai-assistant')) {
        console.log('Learning Assistant Pro: Initializing floating AI assistant after DOM load');
        quizEnhancer.setupFloatingAIAssistant();
      }
    }, 500);
  });
} else {
  // DOM is already loaded, check after a short delay
  setTimeout(() => {
    if (!document.getElementById('canvas-ai-assistant')) {
      console.log('Learning Assistant Pro: Initializing floating AI assistant after delay');
      quizEnhancer.setupFloatingAIAssistant();
    }
  }, 500);
}

// Edgenuity Enhancer Class
class EdgenuityEnhancer {
  constructor() {
    this.isEnabled = false;
    this.currentSpeed = 2.0; // Default to 2x speed
    this.videoElements = new Set();
    this.continuousSpeedInterval = null;
    this.speedCheckInterval = null;
    this.autoEnable = true;
    this.vscNamespace = null;
  }

  async init() {
    console.log('Edgenuity Enhancer: Initializing...');
    
    // Check if we're on an Edgenuity page
    if (this.isEdgenuityPage()) {
      console.log('Edgenuity Enhancer: Edgenuity page detected');
      await this.loadSettings();
      this.setupEdgenuityEnhancements();
    }
  }

  isEdgenuityPage() {
    return window.location.hostname.includes('edgenuity.com') || 
           window.location.hostname.includes('learn.edgenuity.com') ||
           window.location.hostname.includes('core.learn.edgenuity.com') ||
           document.querySelector('#stageFrame') !== null ||
           document.querySelector('iframe[src*="edgenuity"]') !== null;
  }

  async loadSettings() {
    try {
      const result = await chrome.storage.local.get(['autoEnableEdgenuity', 'edgenuitySpeed']);
      this.autoEnable = result.autoEnableEdgenuity !== false;
      this.currentSpeed = result.edgenuitySpeed || 2.0;
      console.log('Edgenuity Enhancer: Auto-enable setting:', this.autoEnable);
      console.log('Edgenuity Enhancer: Speed setting:', this.currentSpeed);
    } catch (error) {
      console.error('Edgenuity Enhancer: Error loading settings:', error);
    }
  }

  setupEdgenuityEnhancements() {
    // Initialize VSC namespace
    this.initializeVSCNamespace();
    
    // Find video elements in iframes
    this.findVideoElements();
    
    // Setup observers for dynamic content
    this.setupObservers();
    
    // Inject custom controls (hidden by default, only shown when toggled)
    this.injectCustomControls();
    
    // Start continuous speed application
    this.startContinuousSpeedApplication();
    
    // Setup page visibility listener to hide overlay when page is not visible
    this.setupPageVisibilityListener();
    
    console.log('Edgenuity Enhancer: Enhancements setup complete');
  }

  initializeVSCNamespace() {
    // Initialize VSC namespace with constants
    window.VSC = window.VSC || {};
    window.VSC.Constants = window.VSC.Constants || {};
    
    // Set up constants
    window.VSC.Constants.SPEED_LIMITS = {
      MIN: 0.07,
      MAX: 16
    };
    
    window.VSC.Constants.formatSpeed = (speed) => speed.toFixed(2);
    
    // Create logger
    window.VSC.logger = {
      debug: (msg) => console.log('VSC Debug:', msg),
      info: (msg) => console.log('VSC Info:', msg),
      warn: (msg) => console.warn('VSC Warn:', msg),
      error: (msg) => console.error('VSC Error:', msg)
    };
    
    this.vscNamespace = window.VSC;
  }

  findVideoElements() {
    console.log('Edgenuity Enhancer: Searching for video elements...');
    
    // Clear existing video elements
    this.videoElements.clear();
    
    // Look for videos in the main page
    const videos = document.querySelectorAll('video');
    console.log('Edgenuity Enhancer: Videos on main page:', videos.length);
    videos.forEach(video => {
      this.videoElements.add(video);
      this.setupVideoController(video);
    });
    
    // Look for videos in iframes
    const iframes = document.querySelectorAll('iframe');
    console.log('Edgenuity Enhancer: Iframes found:', iframes.length);
    
    iframes.forEach((iframe, index) => {
      console.log(`Edgenuity Enhancer: Checking iframe ${index}:`, iframe.src || iframe.id);
      
      try {
        const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
        const iframeVideos = iframeDoc.querySelectorAll('video');
        console.log(`Edgenuity Enhancer: Videos in iframe ${index}:`, iframeVideos.length);
        
        iframeVideos.forEach(video => {
          this.videoElements.add(video);
          this.setupVideoController(video);
        });
        
        // Also try to find video elements in nested iframes
        const nestedIframes = iframeDoc.querySelectorAll('iframe');
        nestedIframes.forEach((nestedIframe, nestedIndex) => {
          try {
            const nestedDoc = nestedIframe.contentDocument || nestedIframe.contentWindow.document;
            const nestedVideos = nestedDoc.querySelectorAll('video');
            nestedVideos.forEach(video => {
              this.videoElements.add(video);
              this.setupVideoController(video);
            });
          } catch (error) {
            console.log('Edgenuity Enhancer: Cannot access nested iframe', nestedIndex);
          }
        });
      } catch (error) {
        console.log('Edgenuity Enhancer: Cannot access iframe', index, 'due to cross-origin restrictions');
        
        // Try to inject script into iframe to find videos
        this.injectScriptIntoIframe(iframe);
      }
    });
    
    console.log('Edgenuity Enhancer: Total video elements found:', this.videoElements.size);
  }

  setupVideoController(video) {
    // Create a simple video controller for each video
    if (!video.vsc) {
      video.vsc = {
        div: null,
        speedIndicator: null,
        mark: null
      };
      
      // Set initial speed
      this.applySpeedToVideo(video);
      
      // Add event listeners to maintain speed
      video.addEventListener('play', () => this.applySpeedToVideo(video));
      video.addEventListener('seeked', () => this.applySpeedToVideo(video));
      video.addEventListener('loadstart', () => this.applySpeedToVideo(video));
      video.addEventListener('canplay', () => this.applySpeedToVideo(video));
      video.addEventListener('ratechange', () => this.applySpeedToVideo(video));
      
      console.log('Edgenuity Enhancer: Video controller setup for video:', video);
    }
  }

  applySpeedToVideo(video) {
    if (video && video.playbackRate !== this.currentSpeed) {
      try {
        video.playbackRate = this.currentSpeed;
        console.log(`Edgenuity Enhancer: Applied speed ${this.currentSpeed}x to video`);
      } catch (error) {
        console.log('Edgenuity Enhancer: Error applying speed to video:', error);
      }
    }
  }

  injectScriptIntoIframe(iframe) {
    try {
      const script = `
        (function() {
          // Look for video elements and report back
          const videos = document.querySelectorAll('video');
          if (videos.length > 0) {
            videos.forEach(video => {
              // Set speed on all videos
              video.playbackRate = ${this.currentSpeed};
              
              // Add event listeners to maintain speed
              video.addEventListener('play', () => {
                video.playbackRate = ${this.currentSpeed};
              });
              video.addEventListener('seeked', () => {
                video.playbackRate = ${this.currentSpeed};
              });
              video.addEventListener('loadstart', () => {
                video.playbackRate = ${this.currentSpeed};
              });
              video.addEventListener('canplay', () => {
                video.playbackRate = ${this.currentSpeed};
              });
              video.addEventListener('ratechange', () => {
                video.playbackRate = ${this.currentSpeed};
              });
            });
            
            window.parent.postMessage({
              type: 'EDGENUITY_VIDEO_FOUND',
              videoCount: videos.length,
              speed: ${this.currentSpeed}
            }, '*');
          }
        })();
      `;
      
      iframe.contentWindow.postMessage({
        type: 'EXECUTE_SCRIPT',
        script: script
      }, '*');
    } catch (error) {
      console.log('Edgenuity Enhancer: Cannot inject script into iframe');
    }
  }

  setupObservers() {
    // Watch for new iframes being added
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === Node.ELEMENT_NODE) {
            if (node.tagName === 'IFRAME') {
              setTimeout(() => this.findVideoElements(), 1000);
            }
            const iframes = node.querySelectorAll ? node.querySelectorAll('iframe') : [];
            iframes.forEach(iframe => {
              setTimeout(() => this.findVideoElements(), 1000);
            });
            
            // Check for new video elements
            const videos = node.querySelectorAll ? node.querySelectorAll('video') : [];
            videos.forEach(video => {
              this.videoElements.add(video);
              this.setupVideoController(video);
            });
          }
        });
      });
    });
    
    observer.observe(document.body, { childList: true, subtree: true });
    
    // Listen for messages from iframes
    window.addEventListener('message', (event) => {
      if (event.data && event.data.type === 'EDGENUITY_VIDEO_FOUND') {
        console.log('Edgenuity Enhancer: Video found in iframe via message');
        this.findVideoElements();
      }
      
      if (event.data && event.data.type === 'VIDEO_SPEED_SET') {
        console.log('Edgenuity Enhancer: Video speed set in iframe:', event.data);
        this.showNotification(`Video speed set to ${event.data.speed}x in ${event.data.videoCount} videos`, 'success');
      }
      
      if (event.data && event.data.type === 'EXECUTE_SCRIPT') {
        try {
          eval(event.data.script);
        } catch (error) {
          console.log('Edgenuity Enhancer: Error executing script from iframe:', error);
        }
      }
    });
  }

  setupMessageListeners() {
    // This method is no longer needed as the main content script handles all messages
    console.log('Edgenuity Enhancer: Message listeners are handled by main content script');
  }

  startContinuousSpeedApplication() {
    // Clear any existing intervals
    if (this.continuousSpeedInterval) {
      clearInterval(this.continuousSpeedInterval);
    }
    if (this.speedCheckInterval) {
      clearInterval(this.speedCheckInterval);
    }
    
    // Apply speed continuously to prevent Edgenuity from disabling it
    this.continuousSpeedInterval = setInterval(() => {
      this.videoElements.forEach(video => {
        this.applySpeedToVideo(video);
      });
    }, 100); // Check every 100ms
    
    // Also check for new videos periodically
    this.speedCheckInterval = setInterval(() => {
      this.findVideoElements();
    }, 2000); // Check for new videos every 2 seconds
    
    console.log('Edgenuity Enhancer: Started continuous speed application');
  }

  injectCustomControls() {
    // Check if overlay already exists
    const existingOverlay = document.getElementById('edgenuity-speed-overlay');
    if (existingOverlay) {
      return; // Don't create duplicate overlays
    }
    
    // Create custom speed control overlay
    const overlay = document.createElement('div');
    overlay.id = 'edgenuity-speed-overlay';
    overlay.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: rgba(0, 0, 0, 0.9);
      color: white;
      padding: 15px;
      border-radius: 10px;
      z-index: 10000;
      font-family: Arial, sans-serif;
      font-size: 14px;
      min-width: 200px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      display: none;
    `;
    overlay.innerHTML = `
      <div style="margin-bottom: 10px; font-weight: bold; text-align: center; position: relative;">
        Edgenuity Speed Controller
        <button id="close-speed-overlay" style="position: absolute; right: -5px; top: -5px; background: #dc3545; color: white; border: none; border-radius: 50%; width: 20px; height: 20px; cursor: pointer; font-size: 12px; line-height: 1;">×</button>
      </div>
      <div style="margin-bottom: 8px;">
        Current Speed: <span id="current-speed" style="font-weight: bold; color: #667eea;">${this.currentSpeed}x</span>
      </div>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 5px; margin-bottom: 10px;">
        <button id="speed-0.5" style="padding: 6px 8px; background: #333; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 12px;">0.5x</button>
        <button id="speed-1" style="padding: 6px 8px; background: #333; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 12px;">1x</button>
        <button id="speed-1.5" style="padding: 6px 8px; background: #333; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 12px;">1.5x</button>
        <button id="speed-2" style="padding: 6px 8px; background: #667eea; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 12px; font-weight: bold;">2x</button>
        <button id="speed-3" style="padding: 6px 8px; background: #333; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 12px;">3x</button>
        <button id="speed-5" style="padding: 6px 8px; background: #ffc107; color: black; border: none; border-radius: 4px; cursor: pointer; font-size: 12px;">5x</button>
      </div>
      <div style="margin-top: 8px; font-size: 12px; opacity: 0.8;">
        <button id="find-video-btn" style="padding: 6px 8px; background: #28a745; color: white; border: none; border-radius: 4px; cursor: pointer; width: 100%;">Refresh Videos</button>
      </div>
      <div style="margin-top: 5px; font-size: 10px; opacity: 0.6; text-align: center;">
        Continuous speed application active
      </div>
    `;
    
    document.body.appendChild(overlay);
    
    // Add event listeners to speed buttons
    ['0.5', '1', '1.5', '2', '3', '5'].forEach(speed => {
      const button = document.getElementById(`speed-${speed}`);
      if (button) {
        button.addEventListener('click', () => this.setVideoSpeed(parseFloat(speed)));
      }
    });
    
    // Add close button listener
    const closeBtn = document.getElementById('close-speed-overlay');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        overlay.style.display = 'none';
      });
    }
    
    // Add find video button listener
    const findVideoBtn = document.getElementById('find-video-btn');
    if (findVideoBtn) {
      findVideoBtn.addEventListener('click', () => {
        this.findVideoElements();
        this.showNotification('Refreshing video elements...', 'info');
      });
    }
    
    // Update button styles based on current speed
    this.updateButtonStyles();
  }

  updateButtonStyles() {
    ['0.5', '1', '1.5', '2', '3', '5'].forEach(speed => {
      const button = document.getElementById(`speed-${speed}`);
      if (button) {
        if (parseFloat(speed) === this.currentSpeed) {
          button.style.background = '#667eea';
          button.style.fontWeight = 'bold';
        } else {
          button.style.background = '#333';
          button.style.fontWeight = 'normal';
        }
      }
    });
    
    // Update speed display
    const speedDisplay = document.getElementById('current-speed');
    if (speedDisplay) {
      speedDisplay.textContent = `${this.currentSpeed}x`;
    }
  }

  showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: ${type === 'error' ? '#dc3545' : type === 'success' ? '#28a745' : '#17a2b8'};
      color: white;
      padding: 15px 20px;
      border-radius: 8px;
      z-index: 10001;
      font-family: Arial, sans-serif;
      font-size: 14px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
    `;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification);
      }
    }, 3000);
  }

  setVideoSpeed(speed) {
    this.currentSpeed = speed;
    
    // Apply speed to all video elements
    this.videoElements.forEach(video => {
      this.applySpeedToVideo(video);
    });
    
    // Update UI
    this.updateButtonStyles();
    
    // Save setting
    chrome.storage.local.set({ edgenuitySpeed: speed });
    
    console.log(`Edgenuity Enhancer: Set video speed to ${speed}x`);
    this.showNotification(`Video speed set to ${speed}x (continuous application active)`, 'success');
    
    // Also try to control video through iframe injection
    this.controlVideoInIframes(speed);
  }

  controlVideoInIframes(speed) {
    const iframes = document.querySelectorAll('iframe');
    console.log(`Edgenuity Enhancer: Attempting to control video in ${iframes.length} iframes`);
    
    iframes.forEach((iframe, index) => {
      try {
        // Try to inject script to control video
        const script = `
          (function() {
            const videos = document.querySelectorAll('video');
            console.log('Found', videos.length, 'videos in iframe');
            
            videos.forEach(video => {
              video.playbackRate = ${speed};
              console.log('Set video speed to', ${speed});
              
              // Add event listeners to maintain speed
              video.addEventListener('play', () => {
                video.playbackRate = ${speed};
              });
              video.addEventListener('seeked', () => {
                video.playbackRate = ${speed};
              });
              video.addEventListener('loadstart', () => {
                video.playbackRate = ${speed};
              });
              video.addEventListener('canplay', () => {
                video.playbackRate = ${speed};
              });
              video.addEventListener('ratechange', () => {
                video.playbackRate = ${speed};
              });
            });
            
            // Also try to find video elements in nested iframes
            const nestedIframes = document.querySelectorAll('iframe');
            nestedIframes.forEach(nestedIframe => {
              try {
                const nestedDoc = nestedIframe.contentDocument || nestedIframe.contentWindow.document;
                const nestedVideos = nestedDoc.querySelectorAll('video');
                nestedVideos.forEach(video => {
                  video.playbackRate = ${speed};
                  console.log('Set nested video speed to', ${speed});
                });
              } catch (e) {
                console.log('Cannot access nested iframe');
              }
            });
            
            // Report back to parent
            window.parent.postMessage({
              type: 'VIDEO_SPEED_SET',
              speed: ${speed},
              videoCount: videos.length
            }, '*');
          })();
        `;
        
        iframe.contentWindow.postMessage({
          type: 'EXECUTE_SCRIPT',
          script: script
        }, '*');
        
      } catch (error) {
        console.log(`Edgenuity Enhancer: Cannot inject script into iframe ${index}:`, error.message);
      }
    });
  }

  skipVideo(direction, seconds) {
    this.videoElements.forEach(video => {
      const currentTime = video.currentTime;
      const newTime = direction === 'forward' ? currentTime + seconds : currentTime - seconds;
      
      video.currentTime = Math.max(0, newTime);
      console.log(`Edgenuity Enhancer: Skipped ${direction} ${seconds} seconds on video`);
    });
  }

  cleanup() {
    // Clear intervals
    if (this.continuousSpeedInterval) {
      clearInterval(this.continuousSpeedInterval);
      this.continuousSpeedInterval = null;
    }
    if (this.speedCheckInterval) {
      clearInterval(this.speedCheckInterval);
      this.speedCheckInterval = null;
    }
    
    // Hide overlay (don't remove it completely)
    const overlay = document.getElementById('edgenuity-speed-overlay');
    if (overlay) {
      overlay.style.display = 'none';
    }
    
    // Clear video elements
    this.videoElements.clear();
    
    console.log('Edgenuity Enhancer: Cleanup completed');
  }
  
  hideOverlay() {
    const overlay = document.getElementById('edgenuity-speed-overlay');
    if (overlay) {
      overlay.style.display = 'none';
      console.log('Edgenuity Enhancer: Speed control overlay hidden');
    }
  }
  
  setupPageVisibilityListener() {
    // Hide overlay when page becomes hidden (user switches tabs, minimizes browser, etc.)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.hideOverlay();
      }
    });
    
    // Hide overlay when window loses focus
    window.addEventListener('blur', () => {
      this.hideOverlay();
    });
    
    // Hide overlay when user scrolls (optional - uncomment if desired)
    // window.addEventListener('scroll', () => {
    //   this.hideOverlay();
    // });
    
    console.log('Edgenuity Enhancer: Page visibility listener setup complete');
  }

  openTranscriptPanel() {
    try {
      console.log('Edgenuity Enhancer: Attempting to open transcript panel...');
      
      // Look for the plus button or tab that opens the transcript
      const plusButton = document.querySelector('[aria-label*="transcript"], [title*="transcript"], [class*="transcript"], [id*="transcript"]');
      if (plusButton) {
        console.log('Edgenuity Enhancer: Found transcript button, clicking...');
        plusButton.click();
        return;
      }
      
      // Look for any button that might open panels
      const panelButtons = document.querySelectorAll('button[aria-label], button[title], button[class*="panel"], button[class*="tab"]');
      panelButtons.forEach(button => {
        const label = (button.getAttribute('aria-label') || button.getAttribute('title') || '').toLowerCase();
        if (label.includes('transcript') || label.includes('captions') || label.includes('subtitles')) {
          console.log('Edgenuity Enhancer: Found transcript-related button, clicking...');
          button.click();
        }
      });
      
      // Look for any element that might be a transcript toggle
      const transcriptToggles = document.querySelectorAll('[role="tab"], [role="button"], .tab, .button, .toggle');
      transcriptToggles.forEach(toggle => {
        const text = toggle.textContent.toLowerCase();
        const ariaLabel = (toggle.getAttribute('aria-label') || '').toLowerCase();
        const title = (toggle.getAttribute('title') || '').toLowerCase();
        
        if (text.includes('transcript') || ariaLabel.includes('transcript') || title.includes('transcript') ||
            text.includes('caption') || ariaLabel.includes('caption') || title.includes('caption')) {
          console.log('Edgenuity Enhancer: Found transcript toggle, clicking...');
          toggle.click();
        }
      });
      
      // Also try to find and click the transcript tab if it exists
      const transcriptTab = document.querySelector('[aria-labelledby*="transcript"], [id*="transcript"], [class*="transcript"]');
      if (transcriptTab) {
        console.log('Edgenuity Enhancer: Found transcript tab, clicking...');
        transcriptTab.click();
      }
      
      // Look for any clickable element with transcript-related text
      const allElements = document.querySelectorAll('*');
      allElements.forEach(element => {
        const text = element.textContent.toLowerCase();
        if (text.includes('transcript') && (element.tagName === 'BUTTON' || element.tagName === 'A' || element.onclick)) {
          console.log('Edgenuity Enhancer: Found clickable transcript element, clicking...');
          element.click();
        }
      });
      
    } catch (error) {
      console.log('Edgenuity Enhancer: Error opening transcript panel:', error);
    }
  }

  async extractCaptions() {
    try {
      console.log('Edgenuity Enhancer: Starting transcript extraction...');
      let transcript = '';
      
      // First, try to open the transcript panel if it's hidden
      this.openTranscriptPanel();
      
      // Wait a moment for the panel to open
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Look for the transcript panel specifically
      const transcriptPanel = document.querySelector('#transcript');
      if (transcriptPanel) {
        console.log('Edgenuity Enhancer: Found transcript panel');
        
        // Extract all transcript text from the panel
        const transcriptTexts = transcriptPanel.querySelectorAll('.transcript-text');
        console.log(`Edgenuity Enhancer: Found ${transcriptTexts.length} transcript text blocks`);
        
        if (transcriptTexts.length > 0) {
          transcriptTexts.forEach((textElement, index) => {
            const text = textElement.textContent.trim();
            if (text && text.length > 0) {
              // Get the corresponding time if available
              const timeElement = textElement.previousElementSibling;
              const time = timeElement && timeElement.classList.contains('transcript-time') 
                ? timeElement.textContent.trim() 
                : `[${index + 1}]`;
              
              transcript += `${time}: ${text}\n\n`;
            }
          });
          
          if (transcript) {
            console.log('Edgenuity Enhancer: Successfully extracted transcript');
            return transcript;
          }
        }
      }
      
      // Fallback: Look for transcript content even if panel is hidden
      console.log('Edgenuity Enhancer: Trying to find transcript content directly in DOM...');
      
      // Look for transcript content that might be hidden
      const hiddenTranscripts = document.querySelectorAll('[style*="display: none"] .transcript-text, [style*="visibility: hidden"] .transcript-text, .transcript-text');
      if (hiddenTranscripts.length > 0) {
        console.log(`Edgenuity Enhancer: Found ${hiddenTranscripts.length} hidden transcript texts`);
        hiddenTranscripts.forEach((textElement, index) => {
          const text = textElement.textContent.trim();
          if (text && text.length > 0) {
            const timeElement = textElement.previousElementSibling;
            const time = timeElement && timeElement.classList.contains('transcript-time') 
              ? timeElement.textContent.trim() 
              : `[${index + 1}]`;
            
            transcript += `${time}: ${text}\n\n`;
          }
        });
        
        if (transcript) {
          console.log('Edgenuity Enhancer: Successfully extracted transcript from hidden content');
          return transcript;
        }
      }
      
      // Fallback: Look for other caption elements if transcript panel not found
      console.log('Edgenuity Enhancer: Transcript panel not found, trying fallback methods...');
      let captions = [];
      
      const captionSelectors = [
        '[class*="caption"]',
        '[class*="subtitle"]', 
        '[class*="transcript"]',
        '[class*="text"]',
        '[class*="content"]',
        '.caption',
        '.subtitle',
        '.transcript',
        '.text-content',
        '.content-text'
      ];
      
      captionSelectors.forEach(selector => {
        const elements = document.querySelectorAll(selector);
        console.log(`Edgenuity Enhancer: Found ${elements.length} elements with selector: ${selector}`);
        elements.forEach(element => {
          const text = element.textContent.trim();
          if (text && text.length > 10) { // Only add substantial text
            captions.push(`[Main Page - ${selector}]: ${text}`);
          }
        });
      });
      
      // Look in iframes
      const iframes = document.querySelectorAll('iframe');
      console.log(`Edgenuity Enhancer: Checking ${iframes.length} iframes for captions`);
      
      for (let i = 0; i < iframes.length; i++) {
        const iframe = iframes[i];
        console.log(`Edgenuity Enhancer: Checking iframe ${i}:`, iframe.src || iframe.id);
        
        try {
          const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
          
          captionSelectors.forEach(selector => {
            const iframeElements = iframeDoc.querySelectorAll(selector);
            console.log(`Edgenuity Enhancer: Found ${iframeElements.length} elements in iframe ${i} with selector: ${selector}`);
            
            iframeElements.forEach(element => {
              const text = element.textContent.trim();
              if (text && text.length > 10) {
                captions.push(`[Iframe ${i} - ${selector}]: ${text}`);
              }
            });
          });
          
          // Also look for any text content that might be captions
          const allTextElements = iframeDoc.querySelectorAll('div, span, p');
          allTextElements.forEach(element => {
            const text = element.textContent.trim();
            if (text && text.length > 20 && text.length < 500) { // Reasonable caption length
              // Check if it looks like a caption (contains common words)
              const captionWords = ['the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by'];
              const hasCaptionWords = captionWords.some(word => text.toLowerCase().includes(word));
              if (hasCaptionWords) {
                captions.push(`[Iframe ${i} - Text]: ${text}`);
              }
            }
          });
          
        } catch (error) {
          console.log(`Edgenuity Enhancer: Cannot access iframe ${i} content:`, error.message);
        }
      }
      
      // Try to extract from video metadata
      if (this.videoElement && this.videoElement.textTracks) {
        console.log('Edgenuity Enhancer: Checking video text tracks...');
        for (let track of this.videoElement.textTracks) {
          console.log('Edgenuity Enhancer: Text track:', track.label, track.language);
          if (track.cues) {
            for (let cue of track.cues) {
              captions.push(`[Video Track]: ${cue.text}`);
            }
          }
        }
      }
      
      // Remove duplicates
      captions = [...new Set(captions)];
      
      this.captions = captions;
      const fullText = captions.join('\n\n');
      
      console.log(`Edgenuity Enhancer: Extracted ${captions.length} caption segments`);
      
      return {
        success: true,
        captions: fullText,
        count: captions.length
      };
    } catch (error) {
      console.error('Edgenuity Enhancer: Error extracting captions:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  unlockVideoControls() {
    // Remove restrictions on video elements
    if (this.videoElement) {
      this.videoElement.controls = true;
      this.videoElement.removeAttribute('controlsList');
      this.videoElement.removeAttribute('disablePictureInPicture');
      this.videoElement.removeAttribute('disableRemotePlayback');
      
      // Override any speed restrictions
      Object.defineProperty(this.videoElement, 'playbackRate', {
        writable: true,
        configurable: true
      });
      
      console.log('Edgenuity Enhancer: Unlocked video controls');
    }
  }

  removeRestrictions() {
    // Remove various restrictions
    this.unlockVideoControls();
    
    // Remove any event listeners that might prevent speed changes
    const originalAddEventListener = EventTarget.prototype.addEventListener;
    EventTarget.prototype.addEventListener = function(type, listener, options) {
      if (type === 'ratechange' && listener.toString().includes('playbackRate')) {
        console.log('Edgenuity Enhancer: Blocked ratechange restriction');
        return;
      }
      return originalAddEventListener.call(this, type, listener, options);
    };
    
    console.log('Edgenuity Enhancer: Removed restrictions');
  }

  autoSkipIntro() {
    // Auto-skip intro sections (first 30 seconds)
    if (this.videoElement) {
      const checkInterval = setInterval(() => {
        if (this.videoElement.currentTime < 30) {
          this.videoElement.currentTime = 30;
          console.log('Edgenuity Enhancer: Auto-skipped intro');
        }
        clearInterval(checkInterval);
      }, 1000);
    }
  }

  async autoAnswerQuestion() {
    try {
      console.log('Edgenuity Enhancer: Starting auto-answer question process...');
      
      // Extract question information from the current page
      const questionInfo = this.extractQuestionInfo();
      if (!questionInfo) {
        throw new Error('No question found on the current page');
      }
      
      console.log('Edgenuity Enhancer: Extracted question info:', questionInfo);
      
      // Get AI settings from Canvas extension
      const settings = await this.getAISettings();
      if (!settings || !settings.apiKey) {
        throw new Error('No AI API key configured. Please set up your API key in the Canvas settings.');
      }
      
      // Create prompt for AI
      const prompt = this.createQuestionPrompt(questionInfo);
      
      // Call AI API
      console.log('Edgenuity Enhancer: Calling AI API with settings:', {
        hasApiKey: !!settings.apiKey,
        model: settings.model,
        fallbackModel: settings.fallbackModel
      });
      console.log('Edgenuity Enhancer: Prompt length:', prompt.length);
      console.log('Edgenuity Enhancer: Prompt preview:', prompt.substring(0, 200) + '...');
      
      const aiResponse = await this.callAIAPI(settings, prompt);
      console.log('Edgenuity Enhancer: AI response received, length:', aiResponse.length);
      console.log('Edgenuity Enhancer: AI response preview:', aiResponse.substring(0, 200) + '...');
      
      // Auto-select the answer on the page
      const autoSelected = this.autoSelectAnswer(questionInfo, aiResponse);
      
      return {
        success: true,
        questionInfo: questionInfo.formattedText,
        aiAnswer: aiResponse,
        autoSelected: autoSelected
      };
      
    } catch (error) {
      console.error('Edgenuity Enhancer: Error in autoAnswerQuestion:', error);
      throw error;
    }
  }

  isQuestionPage() {
    const url = window.location.href;
    const title = document.title.toLowerCase();
    
    // Check URL patterns for question pages
    const questionUrlPatterns = [
      /assessment/i,
      /quiz/i,
      /test/i,
      /question/i,
      /activity.*question/i,
      /writing/i,
      /essay/i,
      /assignment/i
    ];
    
    // Check title patterns for question pages
    const questionTitlePatterns = [
      /assessment/i,
      /quiz/i,
      /test/i,
      /question/i,
      /multiple choice/i,
      /true.*false/i,
      /writing/i,
      /essay/i,
      /assignment/i,
      /prompt/i
    ];
    
    // Check if URL contains question indicators
    const urlHasQuestion = questionUrlPatterns.some(pattern => pattern.test(url));
    const titleHasQuestion = questionTitlePatterns.some(pattern => pattern.test(title));
    
    // Check for question-related elements
    const hasQuestionElements = document.querySelectorAll('[class*="question"], [class*="assessment"], [class*="quiz"], [class*="writing"], [class*="essay"], [class*="assignment"], .question, .assessment, .quiz, [data-question], [id*="question"], textarea, [class*="prompt"], [class*="instruction"]').length > 0;
    
    // Check for writing-specific elements
    const hasWritingElements = document.querySelectorAll('textarea, [class*="editor"], [class*="writing"], [class*="essay"], [class*="prompt"], [class*="instruction"], .cke_editor').length > 0;
    
    console.log('Edgenuity Enhancer: Page type detection:', {
      url,
      title,
      urlHasQuestion,
      titleHasQuestion,
      hasQuestionElements,
      hasWritingElements
    });
    
    return urlHasQuestion || titleHasQuestion || hasQuestionElements || hasWritingElements;
  }

  getPageType() {
    const url = window.location.href;
    const title = document.title.toLowerCase();
    
    if (url.includes('TryStartActivity') || url.includes('LTILogin')) {
      return 'login/start';
    } else if (url.includes('video') || title.includes('video')) {
      return 'video';
    } else if (url.includes('assessment') || url.includes('quiz') || url.includes('test')) {
      return 'question';
    } else if (url.includes('instruction') || title.includes('instruction')) {
      return 'instruction';
    } else {
      return 'unknown';
    }
  }

  extractQuestionInfo() {
    console.log('Edgenuity Enhancer: Extracting question information...');
    console.log('Edgenuity Enhancer: Current URL:', window.location.href);
    console.log('Edgenuity Enhancer: Page title:', document.title);
    console.log('Edgenuity Enhancer: Page type:', this.getPageType());
    
    // Check if we're on a question page
    if (!this.isQuestionPage()) {
      console.log('Edgenuity Enhancer: Not on a question page. Current page type:', this.getPageType());
      return null;
    }
    
    // Look for question elements in main page and iframes
    const questionSelectors = [
      '[class*="question"]',
      '[class*="assessment"]',
      '[class*="quiz"]',
      '[class*="writing"]',
      '[class*="essay"]',
      '[class*="assignment"]',
      '[class*="prompt"]',
      '[class*="instruction"]',
      '.question',
      '.assessment',
      '.quiz',
      '.writing',
      '.essay',
      '.assignment',
      '.prompt',
      '.instruction',
      '[data-question]',
      '[id*="question"]',
      '.e2020-question',
      '.activity-question',
      '.content-area',
      '.activity-content',
      'textarea',
      '[class*="editor"]',
      '.cke_editor'
    ];
    
    let questionText = '';
    let questionType = 'unknown';
    let options = [];
    let images = [];
    
    // Search in main page
    console.log('Edgenuity Enhancer: Searching for questions in main page...');
    questionSelectors.forEach(selector => {
      const elements = document.querySelectorAll(selector);
      console.log(`Edgenuity Enhancer: Found ${elements.length} elements with selector: ${selector}`);
      elements.forEach((element, index) => {
        const text = element.textContent.trim();
        console.log(`Edgenuity Enhancer: Element ${index} text length: ${text.length}, preview: ${text.substring(0, 50)}...`);
        if (text && text.length > 10 && text.length < 2000) {
          questionText = text;
          console.log('Edgenuity Enhancer: Found question in main page:', text.substring(0, 100) + '...');
        }
      });
    });
    
    // Search in iframes
    const iframes = document.querySelectorAll('iframe');
    console.log(`Edgenuity Enhancer: Found ${iframes.length} iframes to search`);
    iframes.forEach((iframe, index) => {
      try {
        const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
        console.log(`Edgenuity Enhancer: Successfully accessed iframe ${index}`);
        questionSelectors.forEach(selector => {
          const elements = iframeDoc.querySelectorAll(selector);
          console.log(`Edgenuity Enhancer: Found ${elements.length} elements in iframe ${index} with selector: ${selector}`);
          elements.forEach((element, elemIndex) => {
            const text = element.textContent.trim();
            console.log(`Edgenuity Enhancer: Iframe ${index}, element ${elemIndex} text length: ${text.length}, preview: ${text.substring(0, 50)}...`);
            if (text && text.length > 10 && text.length < 2000) {
              questionText = text;
              console.log(`Edgenuity Enhancer: Found question in iframe ${index}:`, text.substring(0, 100) + '...');
            }
          });
        });
      } catch (error) {
        console.log(`Edgenuity Enhancer: Cannot access iframe ${index} content:`, error.message);
      }
    });
    
    // Extract options (A, B, C, D)
    const optionPatterns = [
      /[A-D]\)\s*(.+?)(?=\s*[A-D]\)|$)/gi,
      /[A-D]\.\s*(.+?)(?=\s*[A-D]\.|$)/gi,
      /Option\s*[A-D]:\s*(.+?)(?=\s*Option\s*[A-D]:|$)/gi
    ];
    
    optionPatterns.forEach(pattern => {
      const matches = questionText.match(pattern);
      if (matches) {
        options = matches.map(match => match.trim());
        questionType = 'multiple_choice';
        console.log('Edgenuity Enhancer: Found options:', options);
      }
    });
    
    // Extract images
    const imgElements = document.querySelectorAll('img');
    imgElements.forEach(img => {
      if (img.src && img.alt) {
        images.push({
          src: img.src,
          alt: img.alt
        });
      }
    });
    
    // Also check iframes for images
    iframes.forEach(iframe => {
      try {
        const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
        const iframeImgs = iframeDoc.querySelectorAll('img');
        iframeImgs.forEach(img => {
          if (img.src && img.alt) {
            images.push({
              src: img.src,
              alt: img.alt
            });
          }
        });
      } catch (error) {
        // Cross-origin restriction
      }
    });
    
    // If no question found with selectors, try to find any text that looks like a question
    if (!questionText) {
      console.log('Edgenuity Enhancer: No question found with selectors, trying fallback search...');
      
      // Look for text that contains question words
      const questionWords = ['what', 'which', 'how', 'why', 'when', 'where', 'who', 'true', 'false', 'select', 'choose', 'write', 'essay', 'prompt', 'assignment', 'describe', 'explain', 'analyze', 'discuss', 'compare', 'contrast'];
      const allTextElements = document.querySelectorAll('p, div, span, h1, h2, h3, h4, h5, h6, label');
      
      allTextElements.forEach((element, index) => {
        const text = element.textContent.trim();
        if (text && text.length > 20 && text.length < 1000) {
          const lowerText = text.toLowerCase();
          const hasQuestionWord = questionWords.some(word => lowerText.includes(word));
          const hasQuestionMark = text.includes('?');
          const looksLikeQuestion = hasQuestionWord || hasQuestionMark;
          
          if (looksLikeQuestion) {
            console.log(`Edgenuity Enhancer: Found potential question text (element ${index}):`, text.substring(0, 100) + '...');
            questionText = text;
          }
        }
      });
      
      // Also check iframes for question-like text
      if (!questionText) {
        iframes.forEach((iframe, index) => {
          try {
            const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
            const iframeTextElements = iframeDoc.querySelectorAll('p, div, span, h1, h2, h3, h4, h5, h6, label');
            
            iframeTextElements.forEach((element, elemIndex) => {
              const text = element.textContent.trim();
              if (text && text.length > 20 && text.length < 1000) {
                const lowerText = text.toLowerCase();
                const hasQuestionWord = questionWords.some(word => lowerText.includes(word));
                const hasQuestionMark = text.includes('?');
                const looksLikeQuestion = hasQuestionWord || hasQuestionMark;
                
                if (looksLikeQuestion) {
                  console.log(`Edgenuity Enhancer: Found potential question text in iframe ${index} (element ${elemIndex}):`, text.substring(0, 100) + '...');
                  questionText = text;
                }
              }
            });
          } catch (error) {
            // Cross-origin restriction
          }
        });
      }
    }
    
    if (!questionText) {
      console.log('Edgenuity Enhancer: No question text found after all search methods');
      return null;
    }
    
    return {
      text: questionText,
      type: questionType,
      options: options,
      images: images,
      formattedText: this.formatQuestionText(questionText, options, images)
    };
  }

  formatQuestionText(questionText, options, images) {
    let formatted = questionText;
    
    if (options.length > 0) {
      formatted += '\n\nOptions:\n' + options.join('\n');
    }
    
    if (images.length > 0) {
      formatted += '\n\nImages:\n' + images.map(img => `- ${img.alt || 'Image'}: ${img.src}`).join('\n');
    }
    
    return formatted;
  }

  createQuestionPrompt(questionInfo) {
    const isWritingQuestion = questionInfo.text.toLowerCase().includes('write') || 
                             questionInfo.text.toLowerCase().includes('essay') || 
                             questionInfo.text.toLowerCase().includes('prompt') || 
                             questionInfo.text.toLowerCase().includes('assignment') ||
                             questionInfo.text.toLowerCase().includes('describe') ||
                             questionInfo.text.toLowerCase().includes('explain') ||
                             questionInfo.text.toLowerCase().includes('analyze') ||
                             questionInfo.text.toLowerCase().includes('discuss');
    
    if (isWritingQuestion) {
      return `This appears to be a writing assignment. Please provide a well-structured response to the following prompt:

${questionInfo.text}

${questionInfo.images.length > 0 ? `Note: This assignment includes ${questionInfo.images.length} image(s). Please consider the image content in your response.` : ''}

Please provide a comprehensive, well-written response that addresses all aspects of the prompt. Structure your response with clear paragraphs and appropriate transitions.`;
    } else {
      return `Please answer the following question accurately and concisely. If it's a multiple choice question, provide the letter of the correct answer (A, B, C, or D) and a brief explanation.

Question: ${questionInfo.text}

${questionInfo.options.length > 0 ? `Options:\n${questionInfo.options.join('\n')}` : ''}

${questionInfo.images.length > 0 ? `Note: This question includes ${questionInfo.images.length} image(s). Please consider the image content in your answer.` : ''}

Please provide your answer in this format:
Answer: [Letter if multiple choice, or direct answer]
Explanation: [Brief explanation of why this is correct]`;
    }
  }

  async getAISettings() {
    return new Promise((resolve) => {
      chrome.storage.local.get([
        'openaiKey', 'claudeKey', 'geminiKey', 'cohereKey',
        'primaryModel', 'fallbackModel'
      ], (result) => {
        console.log('Edgenuity Enhancer: Retrieved settings from storage:', {
          hasOpenAI: !!result.openaiKey,
          hasClaude: !!result.claudeKey,
          hasGemini: !!result.geminiKey,
          hasCohere: !!result.cohereKey,
          primaryModel: result.primaryModel || 'openai',
          fallbackModel: result.fallbackModel || 'gemini'
        });
        
        const settings = {
          apiKey: result.openaiKey || result.claudeKey || result.geminiKey || result.cohereKey,
          model: result.primaryModel || 'openai',
          fallbackModel: result.fallbackModel || 'gemini'
        };
        
        console.log('Edgenuity Enhancer: Final settings:', {
          hasApiKey: !!settings.apiKey,
          model: settings.model,
          fallbackModel: settings.fallbackModel
        });
        
        resolve(settings);
      });
    });
  }

  async getGeminiModel() {
    return new Promise((resolve) => {
      chrome.storage.local.get(['geminiModel'], (result) => {
        resolve(result.geminiModel || 'gemini-2.0-flash-exp');
      });
    });
  }

  async callAIAPI(settings, prompt) {
    console.log('Edgenuity Enhancer: Calling AI API with model:', settings.model);
    console.log('Edgenuity Enhancer: Settings:', {
      hasApiKey: !!settings.apiKey,
      apiKeyPreview: settings.apiKey ? settings.apiKey.substring(0, 10) + '...' : 'None',
      model: settings.model,
      fallbackModel: settings.fallbackModel
    });
    
    try {
      let response = '';
      let primaryModelError = null;
      
              // Try primary model first
        console.log('Edgenuity Enhancer: Trying primary model:', settings.model);
        
        if (settings.model === 'openai' && settings.apiKey) {
        try {
          response = await this.callOpenAIAPI(settings.apiKey, prompt);
          console.log('Edgenuity Enhancer: OpenAI response received');
        } catch (error) {
          primaryModelError = error;
          console.error('Edgenuity Enhancer: OpenAI failed:', error.message);
        }
      } else if (settings.model === 'claude' && settings.apiKey) {
        try {
          response = await this.callClaudeAPI(settings.apiKey, prompt);
          console.log('Edgenuity Enhancer: Claude response received');
        } catch (error) {
          primaryModelError = error;
          console.error('Edgenuity Enhancer: Claude failed:', error.message);
        }
      } else if (settings.model === 'gemini' && settings.apiKey) {
        try {
          response = await this.callGeminiAPI(settings.apiKey, prompt);
          console.log('Edgenuity Enhancer: Gemini response received');
        } catch (error) {
          primaryModelError = error;
          console.error('Edgenuity Enhancer: Gemini failed:', error.message);
        }
      } else if (settings.model === 'cohere' && settings.apiKey) {
        try {
          response = await this.callCohereAPI(settings.apiKey, prompt);
          console.log('Edgenuity Enhancer: Cohere response received');
        } catch (error) {
          primaryModelError = error;
          console.error('Edgenuity Enhancer: Cohere failed:', error.message);
        }
      } else {
        console.log('Edgenuity Enhancer: No valid primary model configuration');
      }
      
      // If primary model fails, try fallback
      if (!response && settings.fallbackModel && settings.fallbackModel !== settings.model) {
        console.log('Edgenuity Enhancer: Primary model failed, trying fallback:', settings.fallbackModel);
        if (settings.fallbackModel === 'openai' && settings.apiKey) {
          try {
            response = await this.callOpenAIAPI(settings.apiKey, prompt);
            console.log('Edgenuity Enhancer: OpenAI fallback response received');
          } catch (error) {
            console.error('Edgenuity Enhancer: OpenAI fallback failed:', error.message);
          }
        } else if (settings.fallbackModel === 'gemini' && settings.apiKey) {
          try {
            response = await this.callGeminiAPI(settings.apiKey, prompt);
            console.log('Edgenuity Enhancer: Gemini fallback response received');
          } catch (error) {
            console.error('Edgenuity Enhancer: Gemini fallback failed:', error.message);
          }
        }
      }
      
      if (!response) {
        const errorMessage = primaryModelError ? 
          `Primary model (${settings.model}) failed: ${primaryModelError.message}` :
          'No AI API key configured or all APIs failed';
        throw new Error(errorMessage);
      }
      
      return response;
      
    } catch (error) {
      console.error('Edgenuity Enhancer: AI API call failed:', error);
      throw error;
    }
  }

  async callOpenAIAPI(apiKey, prompt) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout
    
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [{ role: 'user', content: prompt }],
          max_tokens: 500,
          temperature: 0.3
        }),
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`OpenAI API error (${response.status}): ${errorText}`);
      }
      
      const data = await response.json();
      return data.choices[0].message.content.trim();
    } catch (error) {
      clearTimeout(timeoutId);
      if (error.name === 'AbortError') {
        throw new Error('OpenAI API request timed out after 30 seconds');
      }
      throw error;
    }
  }

  async callClaudeAPI(apiKey, prompt) {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-3-haiku-20240307',
        max_tokens: 500,
        messages: [{ role: 'user', content: prompt }]
      })
    });
    
    if (!response.ok) {
      throw new Error(`Claude API error: ${response.status}`);
    }
    
    const data = await response.json();
    return data.content[0].text.trim();
  }

  async callGeminiAPI(apiKey, prompt) {
    // Get the selected Gemini model from settings
    const geminiModel = await this.getGeminiModel();
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout
    
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            maxOutputTokens: 500,
            temperature: 0.3
          }
        }),
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Gemini API error (${response.status}): ${errorText}`);
      }
      
      const data = await response.json();
      return data.candidates[0].content.parts[0].text.trim();
    } catch (error) {
      clearTimeout(timeoutId);
      if (error.name === 'AbortError') {
        throw new Error('Gemini API request timed out after 30 seconds');
      }
      throw error;
    }
  }

  async callCohereAPI(apiKey, prompt) {
    const response = await fetch('https://api.cohere.ai/v1/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'command',
        prompt: prompt,
        max_tokens: 500,
        temperature: 0.3
      })
    });
    
    if (!response.ok) {
      throw new Error(`Cohere API error: ${response.status}`);
    }
    
    const data = await response.json();
    return data.generations[0].text.trim();
  }

  autoSelectAnswer(questionInfo, aiResponse) {
    console.log('Edgenuity Enhancer: Attempting to auto-select answer...');
    
    try {
      const isWritingQuestion = questionInfo.text.toLowerCase().includes('write') || 
                               questionInfo.text.toLowerCase().includes('essay') || 
                               questionInfo.text.toLowerCase().includes('prompt') || 
                               questionInfo.text.toLowerCase().includes('assignment') ||
                               questionInfo.text.toLowerCase().includes('describe') ||
                               questionInfo.text.toLowerCase().includes('explain') ||
                               questionInfo.text.toLowerCase().includes('analyze') ||
                               questionInfo.text.toLowerCase().includes('discuss');
      
      if (isWritingQuestion) {
        // For writing questions, try to fill in text areas
        console.log('Edgenuity Enhancer: Detected writing question, attempting to fill text area...');
        
        const textAreas = document.querySelectorAll('textarea, [contenteditable="true"], .cke_editor textarea, #notepad-form-editor');
        if (textAreas.length > 0) {
          const textArea = textAreas[0];
          textArea.value = aiResponse;
          textArea.dispatchEvent(new Event('input', { bubbles: true }));
          textArea.dispatchEvent(new Event('change', { bubbles: true }));
          console.log('Edgenuity Enhancer: Filled text area with AI response');
          return true;
        }
        
        // Also check iframes for text areas
        const iframes = document.querySelectorAll('iframe');
        iframes.forEach((iframe, index) => {
          try {
            const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
            const iframeTextAreas = iframeDoc.querySelectorAll('textarea, [contenteditable="true"], .cke_editor textarea');
            if (iframeTextAreas.length > 0) {
              const textArea = iframeTextAreas[0];
              textArea.value = aiResponse;
              textArea.dispatchEvent(new Event('input', { bubbles: true }));
              textArea.dispatchEvent(new Event('change', { bubbles: true }));
              console.log(`Edgenuity Enhancer: Filled text area in iframe ${index} with AI response`);
              return true;
            }
          } catch (error) {
            console.log(`Edgenuity Enhancer: Cannot access iframe ${index} content:`, error.message);
          }
        });
        
        return false;
      } else {
        // For multiple choice questions, try to find and select the correct option
        const answerMatch = aiResponse.match(/Answer:\s*([A-D])/i);
        if (!answerMatch) {
          console.log('Edgenuity Enhancer: No answer letter found in AI response');
          return false;
        }
        
        const answerLetter = answerMatch[1].toUpperCase();
        console.log('Edgenuity Enhancer: Extracted answer letter:', answerLetter);
        
        // Find and click the corresponding option
        const optionSelectors = [
          `input[value="${answerLetter}"]`,
          `input[name*="answer"][value="${answerLetter}"]`,
          `input[type="radio"][value="${answerLetter}"]`,
          `input[type="checkbox"][value="${answerLetter}"]`,
          `[data-answer="${answerLetter}"]`,
          `[data-value="${answerLetter}"]`
        ];
        
        let optionFound = false;
        
        // Search in main page
        optionSelectors.forEach(selector => {
          const element = document.querySelector(selector);
          if (element) {
            element.checked = true;
            element.click();
            optionFound = true;
            console.log('Edgenuity Enhancer: Selected answer in main page:', answerLetter);
          }
        });
        
        // Search in iframes
        if (!optionFound) {
          const iframes = document.querySelectorAll('iframe');
          iframes.forEach(iframe => {
            try {
              const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
              optionSelectors.forEach(selector => {
                const element = iframeDoc.querySelector(selector);
                if (element) {
                  element.checked = true;
                  element.click();
                  optionFound = true;
                  console.log('Edgenuity Enhancer: Selected answer in iframe:', answerLetter);
                }
              });
            } catch (error) {
              // Cross-origin restriction
            }
          });
        }
        
        return optionFound;
      }
      
    } catch (error) {
      console.error('Edgenuity Enhancer: Error auto-selecting answer:', error);
      return false;
    }
  }
}


// Function to handle Answer+Highlight directly from floating button
async function handleAnswerAndHighlightDirectly() {
  console.log('Learning Assistant Pro: Executing Answer+Highlight directly');
  
  // Show visual feedback that the button was clicked
  showShortcutFeedback();
  
  try {
    // First, get AI answers (same as Ask AI button)
    console.log('Getting AI answers...');
    
    // Get quiz context - try multiple methods
    let context = null;
    
    // Method 1: Try canvasQuizEnhancer
    if (canvasQuizEnhancer && typeof canvasQuizEnhancer.getQuizContext === 'function') {
      context = canvasQuizEnhancer.getQuizContext();
    }
    
    // Method 2: If no context, try to extract questions directly
    if (!context || !context.questions || context.questions.length === 0) {
      console.log('No context from enhancer, trying direct extraction...');
      context = extractQuestionsDirectly();
    }
    
    if (!context || !context.questions || context.questions.length === 0) {
      console.error('No quiz context available');
      showErrorNotification('No quiz questions found on this page!');
      return;
    }
    
    // Get API settings
    const settings = await new Promise((resolve) => {
      chrome.storage.local.get(['selectedModel', 'openaiKey', 'geminiKey'], resolve);
    });
    
    if (!settings.selectedModel || !settings[settings.selectedModel + 'Key']) {
      console.error('API key not configured');
      showErrorNotification('Please configure your API key in the extension settings first!');
      return;
    }
    
    // Prepare questions for AI
    const questionsText = context.questions.map((q, index) => {
      const options = q.options ? q.options.map((opt, optIndex) => 
        `${String.fromCharCode(65 + optIndex)}. ${opt}`
      ).join('\n') : '';
      return `Question ${index + 1}: ${q.text}\n${options}`;
    }).join('\n\n');
    
    const prompt = `You are an expert tutor. Answer these quiz questions with the correct letter choice (A, B, C, D, etc.). Only provide the letter answers in this exact format:

1. A
2. C
3. B, D
4. A

Questions:
${questionsText}`;
    
    // Call AI API
    let aiResponse;
    if (settings.selectedModel === 'openai') {
      aiResponse = await callOpenAI(prompt, settings.openaiKey);
    } else if (settings.selectedModel === 'gemini') {
      aiResponse = await callGemini(prompt, settings.geminiKey);
    }
    
    if (!aiResponse) {
      console.error('Failed to get AI response');
      showErrorNotification('Failed to get AI response. Please check your API key and try again.');
      return;
    }
    
    console.log('AI Response:', aiResponse);
    
    // Parse AI response to get answer map
    const answerMap = parseAIResponse(aiResponse);
    console.log('Parsed Answer Map:', answerMap);
    
    if (Object.keys(answerMap).length === 0) {
      showErrorNotification('No valid answers found in AI response. Please try again.');
      return;
    }
    
    // Then highlight the answers (same as Highlight Answers button)
    console.log('Highlighting answers...');
    try {
      markAnswers(answerMap);
      console.log('Answer+Highlight completed successfully');
      showSuccessNotification('Answers highlighted successfully!');
    } catch (markError) {
      console.error('Error highlighting answers:', markError);
      showErrorNotification('Error highlighting answers: ' + markError.message);
    }
    
  } catch (error) {
    console.error('Error in handleAnswerAndHighlightDirectly:', error);
    showErrorNotification('Error processing questions: ' + error.message);
  }
}

// Helper function to show visual feedback for keyboard shortcut
function showShortcutFeedback() {
  // Create a temporary notification
  const notification = document.createElement('div');
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: #4CAF50;
    color: white;
    padding: 12px 20px;
    border-radius: 6px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.3);
    z-index: 10000;
    font-family: Arial, sans-serif;
    font-size: 14px;
    font-weight: bold;
  `;
  notification.textContent = '🎯 Answer+Highlight Activated!';
  
  document.body.appendChild(notification);
  
  // Remove after 3 seconds
  setTimeout(() => {
    if (notification.parentNode) {
      notification.parentNode.removeChild(notification);
    }
  }, 3000);
}

// Helper function to show error notification
function showErrorNotification(message) {
  const notification = document.createElement('div');
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: #f44336;
    color: white;
    padding: 12px 20px;
    border-radius: 6px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.3);
    z-index: 10000;
    font-family: Arial, sans-serif;
    font-size: 14px;
    font-weight: bold;
    max-width: 300px;
  `;
  notification.textContent = `❌ ${message}`;
  
  document.body.appendChild(notification);
  
  // Remove after 5 seconds
  setTimeout(() => {
    if (notification.parentNode) {
      notification.parentNode.removeChild(notification);
    }
  }, 5000);
}

// Helper function to show success notification
function showSuccessNotification(message) {
  const notification = document.createElement('div');
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: #4CAF50;
    color: white;
    padding: 12px 20px;
    border-radius: 6px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.3);
    z-index: 10000;
    font-family: Arial, sans-serif;
    font-size: 14px;
    font-weight: bold;
  `;
  notification.textContent = `✅ ${message}`;
  
  document.body.appendChild(notification);
  
  // Remove after 3 seconds
  setTimeout(() => {
    if (notification.parentNode) {
      notification.parentNode.removeChild(notification);
    }
  }, 3000);
}

// Helper function to call OpenAI API
async function callOpenAI(prompt, apiKey) {
  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 500,
        temperature: 0.1
      })
    });
    
    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.status}`);
    }
    
    const data = await response.json();
    return data.choices[0].message.content.trim();
  } catch (error) {
    console.error('OpenAI API call failed:', error);
    return null;
  }
}

// Helper function to call Gemini API
async function callGemini(prompt, apiKey) {
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          maxOutputTokens: 500,
          temperature: 0.1
        }
      })
    });
    
    if (!response.ok) {
      throw new Error(`Gemini API error: ${response.status}`);
    }
    
    const data = await response.json();
    return data.candidates[0].content.parts[0].text.trim();
  } catch (error) {
    console.error('Gemini API call failed:', error);
    return null;
  }
}

// Helper function to parse AI response into answer map
function parseAIResponse(response) {
  const answerMap = {};
  const lines = response.split('\n').filter(line => line.trim());
  
  for (const line of lines) {
    const match = line.match(/^(\d+)\.\s*([A-Z,\s]+)/i);
    if (match) {
      const questionNum = parseInt(match[1]);
      const answers = match[2].split(',').map(a => a.trim().toUpperCase());
      answerMap[questionNum] = answers;
    }
  }
  
  return answerMap;
}

// Helper function to mark answers (subtle highlighting)
function markAnswers(answerMap) {
  const questionBlocks = document.querySelectorAll('.question');
  
  questionBlocks.forEach((block, index) => {
    const questionNumber = index + 1;
    const correctAnswers = answerMap[questionNumber];
    
    if (correctAnswers && correctAnswers.length > 0) {
      const inputs = block.querySelectorAll('input[type="radio"], input[type="checkbox"]');
      
      inputs.forEach(input => {
        const label = input.closest('label');
        if (label) {
          const labelText = label.textContent.trim();
          const firstChar = labelText.charAt(0).toUpperCase();
          
          if (correctAnswers.includes(firstChar)) {
            // Apply subtle outline to the input circle
            input.style.outline = '1px solid rgba(76, 175, 80, 0.3)';
            input.style.outlineOffset = '1px';
          }
        }
      });
    }
  });
}

// Function to simulate clicking the Answer+Highlight button
function simulateAnswerAndHighlightClick() {
  console.log('Learning Assistant Pro: Simulating Answer+Highlight button click');
  
  // Show visual feedback that the shortcut was triggered
  showShortcutFeedback();
  
  // Send message to popup to trigger Answer+Highlight
  chrome.runtime.sendMessage({ action: 'triggerAnswerAndHighlight' }, (response) => {
    if (chrome.runtime.lastError) {
      console.log('Popup not open, but that\'s okay - the shortcut still worked');
    } else {
      console.log('Answer+Highlight triggered successfully');
    }
  });
}


// Main message listener for all extension actions
chrome.runtime.onMessage.addListener(async (request, sender, sendResponse) => {
  console.log('Learning Assistant Pro: Received message:', request);
  
  try {
    switch (request.action) {
      // Canvas Quiz Actions
      case 'getQuizContext':
        console.log('Learning Assistant Pro: Getting quiz context');
        if (canvasQuizEnhancer) {
          const context = canvasQuizEnhancer.getQuizContext();
          sendResponse({ success: true, context: context });
        } else {
          sendResponse({ success: false, error: 'Canvas Quiz Enhancer not initialized' });
        }
        break;
        
      case 'getAnswerHistory':
        console.log('Learning Assistant Pro: Getting answer history');
        if (canvasQuizEnhancer) {
          const history = canvasQuizEnhancer.getAnswerHistory();
          sendResponse({ success: true, history: history });
        } else {
          sendResponse({ success: false, error: 'Canvas Quiz Enhancer not initialized' });
        }
        break;
        
      case 'getAssignmentContext':
        console.log('Learning Assistant Pro: Getting assignment context');
        if (canvasQuizEnhancer) {
          const context = canvasQuizEnhancer.getAssignmentContext();
          sendResponse({ success: true, context: context });
        } else {
          sendResponse({ success: false, error: 'Canvas Quiz Enhancer not initialized' });
        }
        break;
        
      case 'validateAnswer':
        console.log('Learning Assistant Pro: Validating answer');
        if (canvasQuizEnhancer) {
          const result = canvasQuizEnhancer.validateAnswer(request.questionId, request.answer);
          sendResponse({ success: true, result: result });
        } else {
          sendResponse({ success: false, error: 'Canvas Quiz Enhancer not initialized' });
        }
        break;
        
      case 'extractQuizData':
        console.log('Learning Assistant Pro: Extracting quiz data');
        if (canvasQuizEnhancer) {
          try {
            const result = await canvasQuizEnhancer.extractQuizData();
            sendResponse({ success: true, data: result });
          } catch (error) {
            sendResponse({ success: false, error: error.message });
          }
        } else {
          sendResponse({ success: false, error: 'Canvas Quiz Enhancer not initialized' });
        }
        return true; // Keep message channel open for async response
        break;
        
      case 'answerWrongQuestionsOnly':
        console.log('Learning Assistant Pro: Answering wrong questions only');
        if (canvasQuizEnhancer) {
          try {
            const result = await canvasQuizEnhancer.answerWrongQuestionsOnly();
            sendResponse({ success: true, result: result });
          } catch (error) {
            sendResponse({ success: false, error: error.message });
          }
        } else {
          sendResponse({ success: false, error: 'Canvas Quiz Enhancer not initialized' });
        }
        return true; // Keep message channel open for async response
        break;
        
      case 'loadPreviousAnswers':
        console.log('Learning Assistant Pro: Loading previous answers');
        if (canvasQuizEnhancer) {
          try {
            const result = await canvasQuizEnhancer.loadPreviousAnswers();
            sendResponse({ success: true, result: result });
          } catch (error) {
            sendResponse({ success: false, error: error.message });
          }
        } else {
          sendResponse({ success: false, error: 'Canvas Quiz Enhancer not initialized' });
        }
        return true; // Keep message channel open for async response
        break;
        
      case 'updateFloatingAIState':
        console.log('Learning Assistant Pro: Updating floating AI state');
        if (canvasQuizEnhancer) {
          canvasQuizEnhancer.setupFloatingAIAssistant();
          sendResponse({ success: true });
        } else {
          sendResponse({ success: false, error: 'Canvas Quiz Enhancer not initialized' });
        }
        break;
        
      // Edgenuity Actions
      case 'setVideoSpeed':
        console.log('Learning Assistant Pro: Setting video speed to', request.speed);
        if (edgenuityEnhancer) {
          edgenuityEnhancer.setVideoSpeed(request.speed);
          sendResponse({ success: true });
        } else {
          sendResponse({ success: false, error: 'Edgenuity Enhancer not initialized' });
        }
        break;
        
      case 'toggleSpeedControl':
        console.log('Learning Assistant Pro: Toggling speed control');
        if (edgenuityEnhancer) {
          let overlay = document.getElementById('edgenuity-speed-overlay');
          
          // If overlay doesn't exist, create it
          if (!overlay) {
            edgenuityEnhancer.injectCustomControls();
            overlay = document.getElementById('edgenuity-speed-overlay');
          }
          
          if (overlay) {
            const isVisible = overlay.style.display !== 'none';
            overlay.style.display = isVisible ? 'none' : 'block';
            console.log('Learning Assistant Pro: Speed control overlay', isVisible ? 'hidden' : 'shown');
          }
          sendResponse({ success: true });
        } else {
          sendResponse({ success: false, error: 'Edgenuity Enhancer not initialized' });
        }
        break;
        
      case 'getCurrentSpeed':
        console.log('Learning Assistant Pro: Getting current speed');
        if (edgenuityEnhancer) {
          sendResponse({ success: true, speed: edgenuityEnhancer.currentSpeed });
        } else {
          sendResponse({ success: false, error: 'Edgenuity Enhancer not initialized' });
        }
        break;
        
      case 'extractCaptions':
        console.log('Learning Assistant Pro: Extracting captions...');
        console.log('Learning Assistant Pro: Edgenuity Enhancer status:', {
          exists: !!edgenuityEnhancer,
          type: typeof edgenuityEnhancer,
          hasExtractMethod: edgenuityEnhancer && typeof edgenuityEnhancer.extractCaptions === 'function'
        });
        
        try {
          if (!edgenuityEnhancer) {
            throw new Error('Edgenuity Enhancer not initialized. Please refresh the page and try again.');
          }
          
          if (typeof edgenuityEnhancer.extractCaptions !== 'function') {
            throw new Error('Extract captions method not available. Please refresh the page and try again.');
          }
          
          const result = await edgenuityEnhancer.extractCaptions();
          console.log('Learning Assistant Pro: Extract captions result:', result);
          
          // Handle both string and object responses
          if (typeof result === 'string') {
            sendResponse({ success: true, captions: result });
          } else if (result && typeof result === 'object') {
            sendResponse({ success: result.success, captions: result.captions || result });
          } else {
            sendResponse({ success: true, captions: result });
          }
        } catch (error) {
          console.error('Learning Assistant Pro: Error extracting captions:', error);
          console.error('Learning Assistant Pro: Error stack:', error.stack);
          sendResponse({ 
            success: false, 
            error: error.message,
            details: {
              url: window.location.href,
              timestamp: new Date().toISOString(),
              enhancerStatus: !!edgenuityEnhancer
            }
          });
        }
        return true; // Keep message channel open for async response
        break;
        
      case 'updateAutoEnable':
        console.log('Learning Assistant Pro: Updating auto-enable setting:', request.enabled);
        if (edgenuityEnhancer) {
          edgenuityEnhancer.autoEnable = request.enabled;
          sendResponse({ success: true });
        } else {
          sendResponse({ success: false, error: 'Edgenuity Enhancer not initialized' });
        }
        break;
        
      case 'autoAnswerEdgenuityQuestion':
        console.log('Learning Assistant Pro: Auto-answering Edgenuity question...');
        console.log('Learning Assistant Pro: Edgenuity Enhancer status:', {
          exists: !!edgenuityEnhancer,
          type: typeof edgenuityEnhancer,
          hasAutoAnswerMethod: edgenuityEnhancer && typeof edgenuityEnhancer.autoAnswerQuestion === 'function'
        });
        
        try {
          if (!edgenuityEnhancer) {
            throw new Error('Edgenuity Enhancer not initialized. Please refresh the page and try again.');
          }
          
          if (typeof edgenuityEnhancer.autoAnswerQuestion !== 'function') {
            throw new Error('Auto-answer method not available. Please refresh the page and try again.');
          }
          
          const result = await edgenuityEnhancer.autoAnswerQuestion();
          console.log('Learning Assistant Pro: Auto-answer result:', result);
          sendResponse(result);
        } catch (error) {
          console.error('Learning Assistant Pro: Error auto-answering question:', error);
          console.error('Learning Assistant Pro: Error stack:', error.stack);
          sendResponse({ 
            success: false, 
            error: error.message,
            details: {
              url: window.location.href,
              timestamp: new Date().toISOString(),
              enhancerStatus: !!edgenuityEnhancer
            }
          });
        }
        return true; // Keep message channel open for async response
        break;
        
      case 'test':
        console.log('Learning Assistant Pro: Test message received');
        sendResponse({ success: true, message: 'Test successful' });
        break;
        
      // Stealth Mode Actions
      case 'toggleStealthMode':
      case 'getStealthStatus':
      case 'activateStealthMode':
      case 'deactivateStealthMode':
        console.log('Learning Assistant Pro: Stealth mode action:', request.action);
        try {
          if (window.canvasStealth) {
            const status = window.canvasStealth.getStatus();
            sendResponse({ 
              success: true, 
              active: status.active,
              status: status
            });
          } else {
            sendResponse({ 
              success: false, 
              error: 'Stealth mode not available - make sure stealth.js is loaded' 
            });
          }
        } catch (error) {
          console.error('Learning Assistant Pro: Error handling stealth action:', error);
          sendResponse({ 
            success: false, 
            error: error.message 
          });
        }
        break;
        
      // Equation solving and fill-in
      case 'solveEquationsAndFillIn':
        console.log('Learning Assistant Pro: Solving equations and filling in answers');
        try {
          if (!canvasQuizEnhancer) {
            throw new Error('Canvas Quiz Enhancer not initialized');
          }
          canvasQuizEnhancer.solveEquationsAndFillIn().then(result => {
            sendResponse({ success: true, message: result });
          }).catch(error => {
            console.error('Learning Assistant Pro: Error solving equations:', error);
            sendResponse({ success: false, error: error.message });
          });
        } catch (error) {
          console.error('Learning Assistant Pro: Error solving equations:', error);
          sendResponse({ success: false, error: error.message });
        }
        return true; // Keep channel open for async
        break;
      
      case 'shadowAnswer':
        console.log('Canvas Quiz Assistant: Generating shadow answers (overlay only)');
        try {
          if (!canvasQuizEnhancer) {
            throw new Error('Canvas Quiz Enhancer not initialized');
          }
          canvasQuizEnhancer.shadowAnswer().then(result => {
            sendResponse({ success: true, message: result });
          }).catch(error => {
            console.error('Canvas Quiz Assistant: Error generating shadow answers:', error);
            sendResponse({ success: false, error: error.message });
          });
        } catch (error) {
          console.error('Canvas Quiz Assistant: Error generating shadow answers:', error);
          sendResponse({ success: false, error: error.message });
        }
        return true; // Keep channel open for async
        break;
      
      case 'handleShadowAndHighlight':
        console.log('Canvas Quiz Assistant: Handling shadow + highlight (combined mode)');
        try {
          if (!canvasQuizEnhancer) {
            throw new Error('Canvas Quiz Enhancer not initialized');
          }
          
          // First do shadow answer
          await canvasQuizEnhancer.shadowAnswer();
          
          // Then trigger answer & highlight for multiple choice
          chrome.runtime.sendMessage({ action: 'triggerAnswerAndHighlight' }, (response) => {
            if (chrome.runtime.lastError) {
              console.log('Note: Trigger message sent');
            }
          });
          
          sendResponse({ success: true, message: 'Shadow mode completed' });
        } catch (error) {
          console.error('Canvas Quiz Assistant: Error in shadow + highlight:', error);
          sendResponse({ success: false, error: error.message });
        }
        return true; // Keep channel open for async
        break;
      
      // Keyboard shortcut activation
      case 'activateAnswerAndHighlight':
        console.log('Learning Assistant Pro: Keyboard shortcut activated - Answer+Highlight');
        try {
          // Simulate clicking the Answer+Highlight button
          simulateAnswerAndHighlightClick();
          sendResponse({ success: true });
        } catch (error) {
          console.error('Learning Assistant Pro: Error handling keyboard shortcut:', error);
          sendResponse({
            success: false,
            error: error.message
          });
        }
        break;
        
      // Keep-alive and status checks
      case 'keepAlive':
        console.log('Learning Assistant Pro: Keep-alive received');
        sendResponse({ success: true, timestamp: Date.now() });
        break;
        
      case 'getExtensionStatus':
        console.log('Learning Assistant Pro: Status check received');
        sendResponse({ 
          success: true, 
          status: 'active',
          canvasEnhancer: !!canvasQuizEnhancer,
          edgenuityEnhancer: !!edgenuityEnhancer,
          timestamp: Date.now()
        });
        break;
        
      default:
        console.log('Learning Assistant Pro: Unknown action:', request.action);
        sendResponse({ error: 'Unknown action: ' + request.action });
    }
  } catch (error) {
    console.error('Learning Assistant Pro: Error in message listener:', error);
    sendResponse({ error: error.message });
  }
  return true;
});

// Keep-alive mechanism for persistent operation
let keepAliveInterval;

function sendKeepAlive() {
  chrome.runtime.sendMessage({ action: 'keepAlive' }, (response) => {
    if (chrome.runtime.lastError) {
      console.log('Content Script: Keep-alive failed:', chrome.runtime.lastError.message);
    } else {
      console.log('Content Script: Keep-alive sent successfully');
    }
  });
}

// Start keep-alive mechanism
keepAliveInterval = setInterval(sendKeepAlive, 30000); // Every 30 seconds

// Initialize enhancers based on current page
if (window.location.hostname.includes('instructure.com')) {
  console.log('Canvas Quiz Assistant: Initializing Canvas Quiz Enhancer...');
  try {
    canvasQuizEnhancer = new CanvasQuizEnhancer();
    canvasQuizEnhancer.init().then(() => {
      console.log('Canvas Quiz Assistant: Canvas Quiz Enhancer initialized successfully');
    }).catch(error => {
      console.error('Canvas Quiz Assistant: Error initializing Canvas Quiz Enhancer:', error);
    });
  } catch (error) {
    console.error('Canvas Quiz Assistant: Failed to create Canvas Quiz Enhancer:', error);
  }
} else if (window.location.hostname.includes('edgenuity.com') || window.location.hostname.includes('learn.edgenuity.com')) {
  console.log('Canvas Quiz Assistant: Initializing Edgenuity Enhancer...');
  try {
    edgenuityEnhancer = new EdgenuityEnhancer();
    edgenuityEnhancer.init().then(() => {
      console.log('Canvas Quiz Assistant: Edgenuity Enhancer initialized successfully');
    }).catch(error => {
      console.error('Canvas Quiz Assistant: Error initializing Edgenuity Enhancer:', error);
    });
  } catch (error) {
    console.error('Canvas Quiz Assistant: Failed to create Edgenuity Enhancer:', error);
  }
}

// Ensure content script stays active even after popup closes
console.log('Canvas Quiz Assistant: Content script loaded and running persistently');
console.log('Canvas Quiz Assistant: Extension will continue working even after popup is closed');

// Add a global function to check if the content script is loaded
window.canvasQuizAssistantLoaded = true;
window.edgenuityEnhancerAvailable = () => {
  return !!edgenuityEnhancer && typeof edgenuityEnhancer.autoAnswerQuestion === 'function';
};

console.log('Canvas Quiz Assistant: Content script fully loaded and ready');
console.log('Canvas Quiz Assistant: Edgenuity Enhancer available:', window.edgenuityEnhancerAvailable()); 