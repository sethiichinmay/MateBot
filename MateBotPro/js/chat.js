/**
 * MoodMate - Chat System
 * Send messages, voice input, TTS, export, clear
 */

const Chat = {
  messages: [],
  isProcessing: false,
  autoScrollEnabled: true,
  recognition: null,
  synthesis: window.speechSynthesis,
  isReading: false,

  /**
   * Initialize chat
   */
  init() {
    console.log('💬 Initializing Chat...');
    this.loadMessages();
    this.bindHandlers();
    this.renderMessages();
    this.initSpeech();
    this.loadSettings();
    console.log('✓ Chat initialized');
  },

  /**
   * Get storage key
   */
  getStorageKey() {
    return Auth.isAuthenticated() 
      ? `mm_chat_${Auth.getCurrentUser().email}` 
      : 'mm_chat_guest';
  },

  /**
   * Load messages from localStorage
   */
  loadMessages() {
    const stored = localStorage.getItem(this.getStorageKey());
    if (stored) {
      try {
        this.messages = JSON.parse(stored).slice(-20);
      } catch (e) {
        console.error('Failed to load messages:', e);
        this.messages = [];
      }
    }
  },

  /**
   * Save messages to localStorage
   */
  saveMessages() {
    localStorage.setItem(this.getStorageKey(), JSON.stringify(this.messages.slice(-20)));
  },

  /**
   * Initialize speech recognition
   */
  initSpeech() {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      this.recognition = new SpeechRecognition();
      this.recognition.continuous = false;
      this.recognition.interimResults = false;
      this.recognition.lang = 'en-US';

      this.recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        const chatInput = document.getElementById('chatInput');
        if (chatInput) {
          chatInput.value = transcript;
          chatInput.focus();
        }
        Toast.show('Voice captured!', 'success');
      };

      this.recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        Toast.show('Voice input failed', 'error');
      };

      this.recognition.onend = () => {
        const micBtn = document.getElementById('micBtn');
        if (micBtn) {
          micBtn.textContent = '🎤 Voice';
          micBtn.classList.remove('bg-red-100', 'dark:bg-red-900/30');
        }
      };
    }
  },

  /**
   * Bind all chat handlers
   */
  bindHandlers() {
    // Send button
    const sendBtn = document.getElementById('sendBtn');
    if (sendBtn) {
      sendBtn.addEventListener('click', () => this.sendMessage());
    }

    // Chat input
    const chatInput = document.getElementById('chatInput');
    if (chatInput) {
      chatInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          this.sendMessage();
        }
      });
    }

    // Auto-scroll detection
    const chatWindow = document.getElementById('chatWindow');
    if (chatWindow) {
      chatWindow.addEventListener('scroll', Utils.debounce(() => {
        const { scrollTop, scrollHeight, clientHeight } = chatWindow;
        this.autoScrollEnabled = scrollHeight - scrollTop - clientHeight < 100;
      }, 100));
    }

    // Clear button
    const clearBtn = document.getElementById('chatClearBtn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => this.clearChat());
    }

    // Export button
    const exportBtn = document.getElementById('chatExportBtn');
    if (exportBtn) {
      exportBtn.addEventListener('click', () => this.exportChat());
    }

    // Mic button
    const micBtn = document.getElementById('micBtn');
    if (micBtn) {
      micBtn.addEventListener('click', () => this.startVoice());
    }

    // Read aloud button
    const readBtn = document.getElementById('readAloudBtn');
    if (readBtn) {
      readBtn.addEventListener('click', () => this.toggleRead());
    }

    // Summarize button
    const sumBtn = document.getElementById('summarizeBtn');
    if (sumBtn) {
      sumBtn.addEventListener('click', () => {
        chatInput.value = 'Please summarize our conversation and highlight key points.';
        this.sendMessage();
      });
    }

    // Study plan button
    const studyBtn = document.getElementById('studyPlanBtn');
    if (studyBtn) {
      studyBtn.addEventListener('click', () => {
        chatInput.value = 'Create a detailed study plan based on what we discussed.';
        this.sendMessage();
      });
    }

    // Export Markdown button
    const mdBtn = document.getElementById('exportMdBtn');
    if (mdBtn) {
      mdBtn.addEventListener('click', () => this.exportMarkdown());
    }

    // Settings toggles
    const sttToggle = document.getElementById('sttToggle');
    const ttsToggle = document.getElementById('ttsToggle');
    const toneSelect = document.getElementById('toneSelector');

    if (sttToggle) sttToggle.addEventListener('change', () => this.saveSettings());
    if (ttsToggle) ttsToggle.addEventListener('change', () => this.saveSettings());
    if (toneSelect) toneSelect.addEventListener('change', () => this.saveSettings());

    // Listen for auth changes
    Auth.onAuthChange(() => {
      this.loadMessages();
      this.renderMessages();
    });
  },

  /**
   * Send message
   */
  async sendMessage() {
    if (this.isProcessing) {
      Toast.show('Please wait...', 'warning');
      return;
    }

    const input = document.getElementById('chatInput');
    const text = input?.value.trim();

    if (!text) {
      Toast.show('Enter a message', 'warning');
      return;
    }

    // Add user message
    this.addMessage('user', text);
    input.value = '';

    // Show loading
    this.isProcessing = true;
    const loadingMsg = this.addMessage('bot', '<div class="flex items-center gap-2"><div class="w-6 h-6 border-3 border-primary-500 border-t-transparent rounded-full animate-spin"></div><span>Thinking...</span></div>', { isLoading: true });

    try {
      // Get AI response
      const response = await this.getMockResponse(text);
      
      // Remove loading and add response
      this.removeMessage(loadingMsg.id);
      this.addMessage('bot', response);

      // Auto TTS
      const ttsToggle = document.getElementById('ttsToggle');
      if (ttsToggle?.checked) {
        this.speak(Utils.stripHtml(response));
      }

    } catch (error) {
      this.removeMessage(loadingMsg.id);
      this.addMessage('bot', 'Sorry, I encountered an error. Please try again.');
      Toast.show('Error: ' + error.message, 'error');
    } finally {
      this.isProcessing = false;
    }
  },

  /**
   * Get AI response (uses Gemini if available)
   */
  async getMockResponse(input) {
    // Use Gemini AI if available
    if (window.AI && window.AI.apiKey) {
      try {
        const response = await window.AI.getResponse(input);
        return response;
      } catch (error) {
        console.error('AI failed, using fallback:', error);
        Toast.show('AI unavailable, using fallback', 'warning', 2000);
        return this.getLocalFallback(input);
      }
    }
    
    // Fallback to local responses
    return this.getLocalFallback(input);
  },

  /**
   * Local fallback responses (NOT async - returns string directly)
   */
  getLocalFallback(input) {
    const lower = input.toLowerCase();
    const tone = document.getElementById('toneSelector')?.value || 'Neutral';

    let prefix = '';
    if (tone === 'Friendly') prefix = 'Hey! ';
    if (tone === 'Professional') prefix = 'Certainly. ';
    if (tone === 'Motivational') prefix = 'You\'ve got this! ';

    if (lower.includes('study plan')) {
      return prefix + `Here's a study plan:\n\n📚 Phase 1: Review (30 min)\n✍️ Phase 2: Practice (45 min)\n☕ Break (15 min)\n🔍 Phase 3: Review (30 min)\n\nKeep it up! 💪`;
    }

    if (lower.includes('summarize')) {
      return prefix + `Key takeaways:\n\n✨ Main Points:\n• Focus on understanding\n• Practice regularly\n• Use active recall\n\n🎯 Action Items:\n• Set goals\n• Test yourself\n• Track progress\n\nGreat work! 🌟`;
    }

    if (lower.includes('motivation') || lower.includes('give up')) {
      return prefix + `💪 You've got this!\n\nRemember:\n• Progress beats perfection\n• Small steps = big results\n• Consistency is key\n\nWhat specific challenge are you facing?`;
    }

    if (lower.includes('help') || lower.includes('what can you')) {
      return prefix + `I'm MoodMate, your AI study companion! I can help with:\n\n📚 Study planning\n⏱️ Time management\n✅ Task organization\n💡 Learning strategies\n🎯 Goal setting\n💪 Motivation\n\nWhat do you need help with?`;
    }

    return prefix + `I'm here to help with your studies! Ask me about study plans, learning strategies, time management, or motivation. What's on your mind? 😊`;
  },

  /**
   * Add message
   */
  addMessage(role, content, options = {}) {
    const message = {
      id: Date.now() + Math.random(),
      role: role === 'bot' ? 'assistant' : 'user',
      content,
      timestamp: new Date().toISOString(),
      ...options
    };

    this.messages.push(message);
    if (!options.isLoading) this.saveMessages();

    this.renderMessage(message);

    if (this.autoScrollEnabled) {
      this.scrollToBottom();
    }

    return message;
  },

  /**
   * Remove message
   */
  removeMessage(id) {
    this.messages = this.messages.filter(m => m.id !== id);
    const el = document.querySelector(`[data-message-id="${id}"]`);
    if (el) el.remove();
  },

  /**
   * Render all messages
   */
  renderMessages() {
    const chatWindow = document.getElementById('chatWindow');
    if (!chatWindow) return;

    const initialMsg = chatWindow.querySelector('.flex.gap-3');
    chatWindow.innerHTML = '';
    if (initialMsg) chatWindow.appendChild(initialMsg);

    this.messages.forEach(msg => this.renderMessage(msg));
    this.scrollToBottom();
  },

  /**
   * Render single message
   */
  renderMessage(message) {
    const chatWindow = document.getElementById('chatWindow');
    if (!chatWindow) return;

    const isBot = message.role === 'assistant';
    const div = document.createElement('div');
    div.className = `flex gap-3 items-start ${message.isLoading ? 'opacity-70' : ''}`;
    div.setAttribute('data-message-id', message.id);

    if (isBot) {
      div.innerHTML = `
        <div class="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-white font-bold text-sm shadow-lg flex-shrink-0">MM</div>
        <div class="bubble-ai p-4 rounded-2xl rounded-tl-sm shadow-md max-w-prose">
          <div class="text-sm leading-relaxed">${this.formatContent(message.content)}</div>
        </div>
      `;
    } else {
      div.innerHTML = `
        <div class="flex-1"></div>
        <div class="bubble-user p-4 rounded-2xl rounded-tr-sm shadow-md max-w-prose">
          <div class="text-sm leading-relaxed">${this.formatContent(message.content)}</div>
        </div>
      `;
    }

    chatWindow.appendChild(div);
  },

  /**
   * Format content
   */
  formatContent(content) {
    if (content.includes('<div') || content.includes('<span')) return content;
    return content.replace(/\n/g, '<br>');
  },

  /**
   * Scroll to bottom
   */
  scrollToBottom() {
    const chatWindow = document.getElementById('chatWindow');
    if (chatWindow) {
      setTimeout(() => chatWindow.scrollTop = chatWindow.scrollHeight, 100);
    }
  },

  /**
   * Clear chat
   */
  clearChat() {
    if (!confirm('Clear chat?')) return;
    this.messages = [];
    this.saveMessages();
    this.renderMessages();
    
    // Clear AI conversation history if available
    if (window.AI && window.AI.clearHistory) {
      window.AI.clearHistory();
    }
    
    Toast.show('Chat cleared', 'info');
  },

  /**
   * Export chat
   */
  exportChat() {
    if (this.messages.length === 0) {
      Toast.show('No messages', 'warning');
      return;
    }

    const text = this.messages
      .map(m => `[${Utils.formatTime(m.timestamp)}] ${m.role === 'assistant' ? 'Bot' : 'You'}:\n${Utils.stripHtml(m.content)}\n`)
      .join('\n---\n\n');

    this.download(text, `chat-${Date.now()}.txt`, 'text/plain');
    Toast.show('Exported!', 'success');
  },

  /**
   * Export markdown
   */
  exportMarkdown() {
    if (this.messages.length === 0) {
      Toast.show('No messages', 'warning');
      return;
    }

    let md = `# MoodMate Chat\n\n---\n\n`;
    this.messages.forEach(m => {
      const role = m.role === 'assistant' ? '🤖 **Bot**' : '👤 **You**';
      md += `### ${role}\n\n${Utils.stripHtml(m.content)}\n\n---\n\n`;
    });

    this.download(md, `chat-${Date.now()}.md`, 'text/markdown');
    Toast.show('Markdown exported!', 'success');
  },

  /**
   * Download file
   */
  download(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  },

  /**
   * Start voice
   */
  startVoice() {
    if (!this.recognition) {
      Toast.show('Voice not supported', 'error');
      return;
    }

    try {
      this.recognition.start();
      const micBtn = document.getElementById('micBtn');
      if (micBtn) {
        micBtn.textContent = '🔴 Listening...';
        micBtn.classList.add('bg-red-100', 'dark:bg-red-900/30');
      }
      Toast.show('Listening...', 'info');
    } catch (error) {
      console.error('Voice error:', error);
      Toast.show('Voice failed', 'error');
    }
  },

  /**
   * Toggle read
   */
  toggleRead() {
    if (this.isReading) {
      this.stopSpeaking();
    } else {
      const lastMsg = this.messages.filter(m => m.role === 'assistant' && !m.isLoading).pop();
      if (lastMsg) {
        this.speak(Utils.stripHtml(lastMsg.content));
      } else {
        Toast.show('No message to read', 'warning');
      }
    }
  },

  /**
   * Speak text
   */
  speak(text) {
    if (!this.synthesis) {
      Toast.show('TTS not supported', 'error');
      return;
    }

    this.stopSpeaking();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;
    
    utterance.onstart = () => {
      this.isReading = true;
      const readBtn = document.getElementById('readAloudBtn');
      if (readBtn) readBtn.textContent = '⏸️ Stop';
    };
    
    utterance.onend = () => {
      this.isReading = false;
      const readBtn = document.getElementById('readAloudBtn');
      if (readBtn) readBtn.textContent = '🔊 Read Aloud';
    };

    this.synthesis.speak(utterance);
  },

  /**
   * Stop speaking
   */
  stopSpeaking() {
    if (this.synthesis) {
      this.synthesis.cancel();
    }
    this.isReading = false;
    const readBtn = document.getElementById('readAloudBtn');
    if (readBtn) readBtn.textContent = '🔊 Read Aloud';
  },

  /**
   * Load settings
   */
  loadSettings() {
    const stored = localStorage.getItem('mm_chat_settings');
    if (stored) {
      try {
        const { stt, tts, tone } = JSON.parse(stored);
        const sttToggle = document.getElementById('sttToggle');
        const ttsToggle = document.getElementById('ttsToggle');
        const toneSelect = document.getElementById('toneSelector');

        if (sttToggle) sttToggle.checked = stt || false;
        if (ttsToggle) ttsToggle.checked = tts || false;
        if (toneSelect && tone) toneSelect.value = tone;
      } catch (e) {
        console.error('Failed to load settings:', e);
      }
    }
  },

  /**
   * Save settings
   */
  saveSettings() {
    const sttToggle = document.getElementById('sttToggle');
    const ttsToggle = document.getElementById('ttsToggle');
    const toneSelect = document.getElementById('toneSelector');

    const settings = {
      stt: sttToggle?.checked || false,
      tts: ttsToggle?.checked || false,
      tone: toneSelect?.value || 'Neutral'
    };

    localStorage.setItem('mm_chat_settings', JSON.stringify(settings));
    Toast.show('Settings saved', 'success', 1500);
  }
};

window.Chat = Chat;
console.log('✅ Chat loaded');
