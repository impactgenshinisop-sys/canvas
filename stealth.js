/**
 * Canvas Stealth Mode - Advanced Detection Blocking System
 * Prevents all forms of tab switching and visibility detection
 * Based on Canvas Hack implementation
 */

// Direct implementation like Canvas Hack - no class wrapper needed
console.log('[Canvas Stealth] 🥷 Initializing stealth mode system...');

// Override visibility properties immediately
const overrideVisibleProperties = () => {
    const properties = {
        visibilityState: 'visible',
        hidden: false,
        webkitVisibilityState: 'visible',
        webkitHidden: false,
        mozHidden: false,
        msHidden: false
    };
    Object.keys(properties).forEach(prop => {
        Object.defineProperty(document, prop, { value: properties[prop], writable: true });
        Object.defineProperty(window, prop, { value: properties[prop], writable: true });
    });
    console.log('[Canvas Stealth] Visibility properties overridden');
};

// Override focus state to always show the tab has focus
Document.prototype.hasFocus = () => true;
console.log('[Canvas Stealth] Document.hasFocus() overridden');

// All the events to block
const eventsToBlock = [
    'focus', 'blur', 'focusin', 'focusout',
    'visibilitychange', 'webkitvisibilitychange', 
    'mozvisibilitychange', 'msvisibilitychange',
    'pagehide', 'pageshow', 'beforeunload', 'unload',
    'resize', 'scroll', 'mousemove', 'mousedown', 'mouseup',
    'keydown', 'keyup', 'keypress', 'touchstart', 'touchend',
    'pointerdown', 'pointerup', 'pointermove', 'pointerenter', 'pointerleave',
    'mouseenter', 'mouseleave', 'mouseover', 'mouseout'
];

// Override event listeners to block the events
const overrideEventListeners = (target) => {
    const originalAddEventListener = target.prototype.addEventListener;
    target.prototype.addEventListener = function (type, listener, options) {
        if (eventsToBlock.includes(type)) {
            console.log(`[Canvas Stealth] '${type}' event listener subscription prevented.`);
        } else {
            originalAddEventListener.call(this, type, listener, options);
        }
    };

    const originalRemoveEventListener = target.prototype.removeEventListener;
    target.prototype.removeEventListener = function (type, listener, options) {
        if (eventsToBlock.includes(type)) {
            console.log(`[Canvas Stealth] '${type}' event listener removal prevented.`);
        } else {
            originalRemoveEventListener.call(this, type, listener, options);
        }
    };
};

// Overwrite the addEventListener function with one that blocks certain events
Element.prototype._addEventListener = Element.prototype.addEventListener;
Element.prototype.addEventListener = function (type, listener, options) {
    const blockedEvents = [
        "focus", "focusin", "focusout", "blur", 
        "visibilitychange", "webkitvisibilitychange", "mozvisibilitychange", "msvisibilitychange",
        "pagehide", "pageshow", "beforeunload", "unload",
        "resize", "scroll", "mousemove", "mousedown", "mouseup",
        "keydown", "keyup", "keypress", "touchstart", "touchend",
        "pointerdown", "pointerup", "pointermove", "pointerenter", "pointerleave",
        "mouseenter", "mouseleave", "mouseover", "mouseout"
    ];

    // Allow events for OCR overlay - check if this is an Element with closest method
    if (this.id === 'ocr-selection-overlay' || (this.closest && this.closest('#ocr-selection-overlay'))) {
        this._addEventListener(type, listener, options);
        return;
    }

    if (blockedEvents.includes(type)) {
        console.log("[Canvas Stealth] blocked event " + type);
    } else {
        this._addEventListener(type, listener, options);
    }
};

// Apply overrides to all major objects - but be careful with window and document
// window.addEventListener = Element.prototype.addEventListener;
// window._addEventListener = Element.prototype._addEventListener;
// document.addEventListener = Element.prototype.addEventListener;
// document._addEventListener = Element.prototype._addEventListener;

// Override Window.prototype.addEventListener directly
let realEventListener = Window.prototype.addEventListener;
Window.prototype.addEventListener = function (a, b, c) {
    const blockedEvents = [
        'focus', 'blur', 'visibilitychange', 'webkitvisibilitychange',
        'mozvisibilitychange', 'msvisibilitychange', 'pagehide', 'pageshow',
        'beforeunload', 'unload', 'resize', 'scroll', 'mousemove', 'mousedown', 'mouseup',
        'keydown', 'keyup', 'keypress', 'touchstart', 'touchend',
        'pointerdown', 'pointerup', 'pointermove', 'pointerenter', 'pointerleave',
        'mouseenter', 'mouseleave', 'mouseover', 'mouseout'
    ];
    
    // Allow events for OCR overlay
    if (document.getElementById('ocr-selection-overlay')) {
        realEventListener.call(this, a, b, c);
        return;
    }
    
    if (blockedEvents.includes(a)) {
        console.log(`[Canvas Stealth] '${a}' event listener subscription prevented.`);
    } else {
        realEventListener.call(this, a, b, c);
    }
};

// Override Document.prototype.addEventListener directly
let realDocumentEventListener = Document.prototype.addEventListener;
Document.prototype.addEventListener = function (a, b, c) {
    const blockedEvents = [
        'focus', 'blur', 'visibilitychange', 'webkitvisibilitychange',
        'mozvisibilitychange', 'msvisibilitychange', 'pagehide', 'pageshow',
        'beforeunload', 'unload', 'resize', 'scroll', 'mousemove', 'mousedown', 'mouseup',
        'keydown', 'keyup', 'keypress', 'touchstart', 'touchend',
        'pointerdown', 'pointerup', 'pointermove', 'pointerenter', 'pointerleave',
        'mouseenter', 'mouseleave', 'mouseover', 'mouseout'
    ];
    
    // Allow events for OCR overlay
    if (document.getElementById('ocr-selection-overlay')) {
        realDocumentEventListener.call(this, a, b, c);
        return;
    }
    
    if (blockedEvents.includes(a)) {
        console.log(`[Canvas Stealth] Document '${a}' event listener subscription prevented.`);
    } else {
        realDocumentEventListener.call(this, a, b, c);
    }
};

console.log("[Canvas Stealth] Event listeners overridden");

// Additional Canvas-specific overrides
function addCanvasSpecificOverrides() {
    // Override any Canvas-specific detection methods
    if (window.performance && window.performance.now) {
        const originalNow = window.performance.now;
        window.performance.now = function() {
            // Add small random delay to prevent timing-based detection
            return originalNow.call(this) + Math.random() * 0.1;
        };
    }
    
    // Override requestAnimationFrame to prevent timing detection
    if (window.requestAnimationFrame) {
        const originalRAF = window.requestAnimationFrame;
        window.requestAnimationFrame = function(callback) {
            return originalRAF.call(this, function(timestamp) {
                // Add small random delay
                callback(timestamp + Math.random() * 0.1);
            });
        };
    }
    
    // Override Date.now to prevent timing detection
    const originalDateNow = Date.now;
    Date.now = function() {
        return originalDateNow.call(this) + Math.random() * 0.1;
    };
    
    console.log('[Canvas Stealth] Canvas-specific overrides applied');
}

// Initialize immediately
overrideVisibleProperties();
overrideEventListeners(Window);
overrideEventListeners(Document);
addCanvasSpecificOverrides();

// Protect against AI Trojan Horse hack
(function () {
    function removeOrHideElements() {
        const targetElement = document.querySelector('#content-wrapper .description.user_content.enhanced[data-resource-type="assignment.body"]');
        if (targetElement) {
            const spans = targetElement.querySelectorAll('span[aria-hidden="true"]');
            spans.forEach(span => {
                try {
                    span.remove();
                } catch (e) {
                    span.style.display = 'none';
                }
            });
            console.log("[Canvas Stealth] AI Trojan Horse Hack Protected & Prevented");
        }
    }

    function initObserver() {
        const observer = new MutationObserver(removeOrHideElements);
        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    function checkMetaAndInitialize() {
        const metaElement = document.querySelector('meta[name="apple-itunes-app"][content="app-id=480883488"]');
        if (metaElement) {
            console.log("[Canvas Stealth] Meta tag found, initializing observer and removing elements");
            initObserver();
            removeOrHideElements();
        } else {
            console.log("[Canvas Stealth] Meta tag not found, initializing anyway");
            initObserver();
            removeOrHideElements();
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', checkMetaAndInitialize);
    } else {
        checkMetaAndInitialize();
    }
})();

// Global stealth state - PERMANENTLY ACTIVE
const stealthActive = true; // Always active, cannot be changed

// Simple API for external control - stealth is always on
window.canvasStealth = {
    activate: () => {
        console.log('[Canvas Stealth] 🥷 STEALTH MODE IS PERMANENTLY ACTIVE');
    },
    deactivate: () => {
        console.log('[Canvas Stealth] 🥷 STEALTH MODE CANNOT BE DEACTIVATED - PERMANENTLY ACTIVE');
    },
    toggle: () => {
        console.log('[Canvas Stealth] 🥷 STEALTH MODE CANNOT BE TOGGLED - PERMANENTLY ACTIVE');
    },
    getStatus: () => ({ active: true }) // Always returns true
};

// Listen for messages from extension - stealth is always active
if (typeof chrome !== 'undefined' && chrome.runtime) {
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        // All stealth actions return that stealth is permanently active
        if (request.action === 'toggleStealthMode' || 
            request.action === 'getStealthStatus' || 
            request.action === 'activateStealthMode' || 
            request.action === 'deactivateStealthMode') {
            
            window.canvasStealth.activate(); // Log the permanent status
            sendResponse({ 
                success: true, 
                active: true, // Always true
                status: { active: true } // Always true
            });
        }
    });
}

console.log('[Canvas Stealth] Stealth mode system loaded and ready!');
