# Canvas Assignment Assistant Pro v2.1

Enhanced AI-powered assignment assistance for Canvas LMS with multi-model support, smart validation, and comprehensive assignment help.

## 🚀 New Features in v2.1

### 🤖 Multi-Model AI Support
- **OpenAI GPT-4**: High-accuracy responses with deep reasoning
- **Claude (Anthropic)**: Excellent for complex questions and explanations
- **Gemini (Google)**: Fast and reliable for straightforward questions
- **Cohere**: Specialized in text analysis and comprehension
- **Multi-Model Consensus**: Use multiple AI models and take the most common answer for higher accuracy

### 🧠 Smart Answer Validation
- **Cross-Reference Previous Attempts**: Avoid giving the same wrong answers from previous quiz attempts
- **Confidence Scoring**: Shows confidence levels for AI-generated answers
- **Historical Learning**: Learns from your quiz history to improve future suggestions

### 🖼️ Image Question Support
- **OCR Integration**: Analyzes questions with images, diagrams, and charts
- **Visual Context**: Provides image descriptions to AI models for better understanding
- **Smart Image Detection**: Automatically identifies and processes images in questions

### 💾 Smart Caching System
- **Answer Memory**: Remembers correct answers for repeated quizzes
- **Performance Tracking**: Monitors your success rates and improvement over time
- **Context Preservation**: Stores course context and question patterns

### 🎯 Context-Aware Responses
- **Course Integration**: Considers course materials and previous questions
- **Question Pattern Recognition**: Learns from question types and difficulty levels
- **Enhanced Prompts**: Builds comprehensive context for more accurate AI responses

### 📦 Chunked Processing
- **Improved Accuracy**: Processes questions in smaller chunks for better AI focus
- **Configurable Chunk Size**: Choose from 3, 5, 7, or 10 questions per chunk
- **Progress Tracking**: Real-time progress updates during processing
- **Rate Limiting**: Built-in delays to avoid API rate limits

### 📝 Assignment Assistance
- **Discussion Support**: Analyze and respond to discussion assignments
- **Essay Writing**: Generate outlines and complete written responses
- **Assignment Analysis**: Break down requirements and expectations
- **Peer Review**: Create review templates and feedback frameworks
- **Multi-Format Support**: Works with discussions, assignments, and pages
- **Floating AI Assistant**: Highlight any text on Canvas pages and get instant AI help with a floating button

## ⚙️ Setup Instructions

### 1. Install the Extension
1. Download the extension files
2. Open Chrome and go to `chrome://extensions/`
3. Enable "Developer mode"
4. Click "Load unpacked" and select the extension folder

### 2. Configure API Keys
1. Click the extension icon to open the popup
2. Click "⚙️ Open Advanced Settings"
3. Enter your API keys for the AI models you want to use:
   - **OpenAI**: Get from [OpenAI Platform](https://platform.openai.com/api-keys)
   - **Claude**: Get from [Anthropic Console](https://console.anthropic.com/)
   - **Gemini**: Get from [Google AI Studio](https://makersuite.google.com/app/apikey)
   - **Cohere**: Get from [Cohere Console](https://dashboard.cohere.ai/api-keys)

### 3. Configure Advanced Features
In the Advanced Settings page, you can enable/disable:
- ✅ Smart Answer Validation
- ✅ Image Question Support
- ✅ Smart Caching
- ✅ Context-Aware Responses
- ✅ Multi-Model Consensus
- ✅ Chunked Processing (with configurable chunk size)

## 🎮 How to Use

### Basic Usage
1. Navigate to a Canvas quiz or assignment
2. Click the extension icon
3. Toggle "Use AI Assistant" if you want AI-generated answers
4. Click "Ask AI" to get answers from your configured AI models
5. Click "Auto Select" to automatically fill in the answers

### Assignment Assistance
1. Navigate to a Canvas discussion, assignment, or page
2. Click the extension icon
3. Use the Assignment Assistance section:
   - **Analyze Assignment**: Get a breakdown of requirements and expectations
   - **Generate Outline**: Create a structured outline for your response
   - **Write Response**: Generate a complete written response
   - **Peer Review**: Create review templates for peer feedback

### Floating AI Assistant (New!)
1. Navigate to any Canvas page
2. Highlight any text (instructions, questions, your writing, etc.)
3. A floating "🤖 AI Answer" button will appear near your cursor
4. Click the button to get instant AI analysis and suggestions
5. The AI will consider the page context and provide helpful feedback

### Advanced Features
- **Highlight Answers**: Use "Highlight Answers" to mark correct answers without selecting them
- **Answer Wrong Questions**: Automatically answers questions you got wrong in previous attempts
- **Manual Entry**: Paste your own answers in the format `1. A\n2. B\n3. C`

## 🔧 Technical Features

### Enhanced AI Integration
- **Fallback Models**: Automatically switches to backup AI models if primary fails
- **Timeout Handling**: Robust error handling for API timeouts and failures
- **Rate Limiting**: Intelligent request management to avoid API limits

### Data Management
- **Export/Import**: Backup and restore your answer history and cache
- **Privacy Controls**: Option to clear all stored data
- **Secure Storage**: API keys and data stored locally in browser

### Performance Optimizations
- **Smart Caching**: Reduces API calls by remembering previous answers
- **Background Processing**: Pre-loads context while you read questions
- **Efficient Parsing**: Fast question extraction and answer processing

## 🛡️ Privacy & Security

- **Local Storage**: All data stored locally in your browser
- **No Server Logs**: No data sent to external servers except AI APIs
- **API Key Security**: Keys stored securely in browser storage
- **Optional Data Collection**: Can disable all data collection features

## 🔄 Version History

### v2.1 (Current)
- ✨ Multi-model AI support (OpenAI, Claude, Gemini, Cohere)
- ✨ Smart answer validation with historical learning
- ✨ Image question support with OCR
- ✨ Smart caching system
- ✨ Context-aware responses
- ✨ Chunked processing for improved accuracy
- ✨ Comprehensive assignment assistance (discussions, essays, peer reviews)
- ✨ Floating AI assistant for instant text analysis
- ✨ Enhanced settings page
- ✨ Improved UI/UX

### v2.0
- ✨ Basic AI integration (OpenAI & Gemini)
- ✨ Manual answer entry
- ✨ Auto-selection and highlighting
- ✨ Basic quiz automation

## 🐛 Troubleshooting

### Common Issues
1. **"No questions found"**: Make sure you're on a Canvas quiz page
2. **API errors**: Check your API keys in Advanced Settings
3. **Extension not working**: Refresh the page and try again
4. **Answers not accurate**: Try enabling Multi-Model Consensus for better accuracy

### Support
For issues or feature requests, please check the extension's GitHub repository or contact the developer.

## 📝 License

This extension is provided as-is for educational purposes. Use responsibly and in accordance with your institution's academic integrity policies.

---

**Note**: This tool is designed to assist with learning and quiz preparation. Always ensure you understand the material and use this tool ethically and in accordance with your educational institution's policies. 