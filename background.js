// Enhanced background script for persistent operation
console.log('Canvas Quiz Assistant Pro: Background script loaded - persistent operation enabled');

// Keep the service worker alive
let keepAliveInterval;

// Function to keep the service worker alive
function keepAlive() {
  chrome.storage.local.get(['keepAlive'], (result) => {
    if (result.keepAlive !== false) {
      chrome.storage.local.set({ keepAlive: true });
    }
  });
}

// Start keep-alive mechanism
keepAliveInterval = setInterval(keepAlive, 20000); // Every 20 seconds

// Handle keyboard shortcuts
chrome.commands.onCommand.addListener((command) => {
  console.log('Background: Command received:', command);
  
  if (command === 'answer-and-highlight') {
    // Get the active tab
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs && tabs[0] && tabs[0].id) {
        console.log('Background: Sending Answer+Highlight command to tab:', tabs[0].id);
        
        // Send message to content script to activate Answer+Highlight
        chrome.tabs.sendMessage(tabs[0].id, { 
          action: 'activateAnswerAndHighlight' 
        }, (response) => {
          if (chrome.runtime.lastError) {
            console.log('Background: Could not send message to content script:', chrome.runtime.lastError.message);
            
            // Try to inject the content script if it's not loaded
            chrome.scripting.executeScript({
              target: { tabId: tabs[0].id },
              files: ['content-script.js']
            }).then(() => {
              console.log('Background: Content script injected, retrying command');
              // Retry the command after injection
              setTimeout(() => {
                chrome.tabs.sendMessage(tabs[0].id, { 
                  action: 'activateAnswerAndHighlight' 
                });
              }, 1000);
            }).catch(error => {
              console.error('Background: Failed to inject content script:', error);
            });
          } else {
            console.log('Background: Answer+Highlight command sent successfully');
          }
        });
      }
    });
  }
});

// Handle tab updates to ensure content scripts are active
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    // Check if it's a Canvas or Edgenuity page
    if (tab.url.includes('instructure.com') || 
        tab.url.includes('edgenuity.com') || 
        tab.url.includes('learn.edgenuity.com')) {
      
      console.log('Background: Canvas/Edgenuity page loaded, ensuring content script is active');
      
      // Ensure content script is injected
      chrome.scripting.executeScript({
        target: { tabId: tabId },
        files: ['content-script.js']
      }).catch(error => {
        // Content script might already be injected, that's okay
        console.log('Background: Content script already injected or injection failed:', error.message);
      });
    }
  }
});

// Handle extension installation/startup
chrome.runtime.onStartup.addListener(() => {
  console.log('Background: Extension startup detected');
  keepAlive();
});

chrome.runtime.onInstalled.addListener((details) => {
  console.log('Background: Extension installed/updated:', details.reason);
  keepAlive();
});

// Handle messages from content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Background: Message received:', request);
  
  switch (request.action) {
    case 'keepAlive':
      keepAlive();
      sendResponse({ success: true });
      break;
      
    case 'getExtensionStatus':
      sendResponse({ 
        success: true, 
        status: 'active',
        timestamp: Date.now()
      });
      break;
      
    case 'fetchImageAsBase64':
      // Fetch image from URL and convert to base64
      console.log('Background: Fetching image from:', request.imageUrl);
      fetch(request.imageUrl)
        .then(response => response.blob())
        .then(blob => {
          const reader = new FileReader();
          reader.onloadend = function() {
            const base64data = reader.result;
            // Extract just the base64 part after data:image/png;base64,
            const base64 = base64data.split(',')[1];
            sendResponse({ success: true, base64: base64 });
          };
          reader.onerror = function(error) {
            console.error('Background: Error reading image blob:', error);
            sendResponse({ success: false, error: 'Failed to read image' });
          };
          reader.readAsDataURL(blob);
        })
        .catch(error => {
          console.error('Background: Error fetching image:', error);
          sendResponse({ success: false, error: 'Failed to fetch image: ' + error.message });
        });
      return true; // Keep channel open for async response
      
    default:
      sendResponse({ success: false, error: 'Unknown action' });
  }
  
  return true; // Keep message channel open for async responses
});

// Periodic health check
setInterval(() => {
  chrome.tabs.query({}, (tabs) => {
    const canvasTabs = tabs.filter(tab => 
      tab.url && (
        tab.url.includes('instructure.com') || 
        tab.url.includes('edgenuity.com') || 
        tab.url.includes('learn.edgenuity.com')
      )
    );
    
    console.log(`Background: Health check - ${canvasTabs.length} Canvas/Edgenuity tabs active`);
  });
}, 60000); // Every minute

console.log('Background: Persistent operation setup complete');
