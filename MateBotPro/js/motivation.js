/**
 * MoodMate - Motivation System
 * Daily quotes, mood tracker, breathing exercises, mood history
 */

const Motivation = {
  quotes: [
    { text: "The secret of getting ahead is getting started.", author: "Mark Twain" },
    { text: "Success is not final, failure is not fatal: it is the courage to continue that counts.", author: "Winston Churchill" },
    { text: "Believe you can and you're halfway there.", author: "Theodore Roosevelt" },
    { text: "Small steps every day lead to big results.", author: "MoodMate" },
    { text: "The only way to do great work is to love what you do.", author: "Steve Jobs" },
    { text: "Don't watch the clock; do what it does. Keep going.", author: "Sam Levenson" },
    { text: "The future belongs to those who believe in the beauty of their dreams.", author: "Eleanor Roosevelt" },
    { text: "It does not matter how slowly you go as long as you do not stop.", author: "Confucius" },
    { text: "Everything you've ever wanted is on the other side of fear.", author: "George Addair" },
    { text: "Success is not how high you have climbed, but how you make a positive difference to the world.", author: "Roy T. Bennett" },
    { text: "Hardships often prepare ordinary people for an extraordinary destiny.", author: "C.S. Lewis" },
    { text: "Your limitation—it's only your imagination.", author: "Unknown" },
    { text: "Push yourself, because no one else is going to do it for you.", author: "Unknown" },
    { text: "Great things never come from comfort zones.", author: "Unknown" },
    { text: "Dream it. Wish it. Do it.", author: "Unknown" },
    { text: "Success doesn't just find you. You have to go out and get it.", author: "Unknown" },
    { text: "The harder you work for something, the greater you'll feel when you achieve it.", author: "Unknown" },
    { text: "Dream bigger. Do bigger.", author: "Unknown" },
    { text: "Don't stop when you're tired. Stop when you're done.", author: "Unknown" },
    { text: "Wake up with determination. Go to bed with satisfaction.", author: "Unknown" }
  ],

  currentMood: null,
  moodHistory: [],
  breathingActive: false,
  breathingInterval: null,
  savedQuotes: [],

  /**
   * Initialize Motivation
   */
  init() {
    console.log('✨ Initializing Motivation...');
    this.loadMoodHistory();
    this.loadSavedQuotes();
    this.bindHandlers();
    this.renderMoodHistory();
    this.showRandomQuote();
    console.log('✓ Motivation initialized');
  },

  /**
   * Get storage keys
   */
  getMoodKey() {
    return Auth.isAuthenticated() 
      ? `mm_mood_${Auth.getCurrentUser().email}` 
      : 'mm_mood_guest';
  },

  getSavedQuotesKey() {
    return Auth.isAuthenticated() 
      ? `mm_saved_quotes_${Auth.getCurrentUser().email}` 
      : 'mm_saved_quotes_guest';
  },

  /**
   * Load mood history
   */
  loadMoodHistory() {
    const stored = localStorage.getItem(this.getMoodKey());
    if (stored) {
      try {
        this.moodHistory = JSON.parse(stored);
      } catch (e) {
        console.error('Failed to load mood history:', e);
        this.moodHistory = [];
      }
    }
  },

  /**
   * Save mood history
   */
  saveMoodHistory() {
    localStorage.setItem(this.getMoodKey(), JSON.stringify(this.moodHistory.slice(-50)));
  },

  /**
   * Load saved quotes
   */
  loadSavedQuotes() {
    const stored = localStorage.getItem(this.getSavedQuotesKey());
    if (stored) {
      try {
        this.savedQuotes = JSON.parse(stored);
      } catch (e) {
        this.savedQuotes = [];
      }
    }
  },

  /**
   * Save quote to collection
   */
  saveSavedQuotes() {
    localStorage.setItem(this.getSavedQuotesKey(), JSON.stringify(this.savedQuotes.slice(-20)));
  },

  /**
   * Bind all handlers
   */
  bindHandlers() {
    // New quote button
    const newQuoteBtn = document.getElementById('newQuoteBtn');
    if (newQuoteBtn) {
      newQuoteBtn.addEventListener('click', () => this.showRandomQuote());
    }

    // Save quote button
    const saveQuoteBtn = document.getElementById('saveQuoteBtn');
    if (saveQuoteBtn) {
      saveQuoteBtn.addEventListener('click', () => this.saveCurrentQuote());
    }

    // Share quote button
    const shareQuoteBtn = document.getElementById('shareQuoteBtn');
    if (shareQuoteBtn) {
      shareQuoteBtn.addEventListener('click', () => this.shareQuote());
    }

    // Mood buttons
    const moodBtns = document.querySelectorAll('.mood-btn');
    moodBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const mood = btn.getAttribute('data-mood');
        this.selectMood(mood, btn);
      });
    });

    // Log mood button
    const logMoodBtn = document.getElementById('logMoodBtn');
    if (logMoodBtn) {
      logMoodBtn.addEventListener('click', () => this.logMood());
    }

    // Breathing exercise
    const startBreathingBtn = document.getElementById('startBreathingBtn');
    const stopBreathingBtn = document.getElementById('stopBreathingBtn');

    if (startBreathingBtn) {
      startBreathingBtn.addEventListener('click', () => this.startBreathing());
    }

    if (stopBreathingBtn) {
      stopBreathingBtn.addEventListener('click', () => this.stopBreathing());
    }

    // Listen for auth changes
    Auth.onAuthChange(() => {
      this.loadMoodHistory();
      this.loadSavedQuotes();
      this.renderMoodHistory();
    });
  },

  /**
   * Show random quote
   */
  showRandomQuote() {
    const randomIndex = Math.floor(Math.random() * this.quotes.length);
    const quote = this.quotes[randomIndex];

    const quoteEl = document.getElementById('motivationQuote');
    const authorEl = document.getElementById('quoteAuthor');

    if (quoteEl) {
      quoteEl.style.opacity = '0';
      setTimeout(() => {
        quoteEl.textContent = `"${quote.text}"`;
        quoteEl.style.opacity = '1';
      }, 200);
    }

    if (authorEl) {
      authorEl.style.opacity = '0';
      setTimeout(() => {
        authorEl.textContent = `— ${quote.author}`;
        authorEl.style.opacity = '1';
      }, 300);
    }

    this.currentQuote = quote;
  },

  /**
   * Save current quote
   */
  saveCurrentQuote() {
    if (!this.currentQuote) {
      Toast.show('No quote to save', 'warning');
      return;
    }

    // Check if already saved
    const alreadySaved = this.savedQuotes.some(
      q => q.text === this.currentQuote.text
    );

    if (alreadySaved) {
      Toast.show('Quote already saved', 'info');
      return;
    }

    this.savedQuotes.push({
      ...this.currentQuote,
      savedAt: new Date().toISOString()
    });

    this.saveSavedQuotes();
    Toast.show('Quote saved!', 'success');
  },

  /**
   * Share quote
   */
  shareQuote() {
    if (!this.currentQuote) {
      Toast.show('No quote to share', 'warning');
      return;
    }

    const text = `"${this.currentQuote.text}" — ${this.currentQuote.author}`;

    if (navigator.share) {
      navigator.share({
        title: 'Motivational Quote',
        text: text
      }).catch(() => {
        this.copyToClipboard(text);
      });
    } else {
      this.copyToClipboard(text);
    }
  },

  /**
   * Copy text to clipboard
   */
  copyToClipboard(text) {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => {
        Toast.show('Quote copied to clipboard!', 'success');
      }).catch(() => {
        Toast.show('Failed to copy', 'error');
      });
    } else {
      // Fallback
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      Toast.show('Quote copied!', 'success');
    }
  },

  /**
   * Select mood
   */
  selectMood(mood, btnElement) {
    this.currentMood = mood;

    // Update button styles
    const allBtns = document.querySelectorAll('.mood-btn');
    allBtns.forEach(btn => {
      btn.classList.remove('border-primary-500', 'bg-primary-50', 'dark:bg-primary-900/30', 'scale-105');
      btn.classList.add('border-gray-200', 'dark:border-gray-600');
    });

    btnElement.classList.add('border-primary-500', 'bg-primary-50', 'dark:bg-primary-900/30', 'scale-105');
    btnElement.classList.remove('border-gray-200', 'dark:border-gray-600');
  },

  /**
   * Log mood
   */
  logMood() {
    if (!this.currentMood) {
      Toast.show('Please select your mood first', 'warning');
      return;
    }

    const noteInput = document.getElementById('moodNote');
    const note = noteInput?.value.trim() || '';

    const moodEntry = {
      id: Date.now(),
      mood: this.currentMood,
      note,
      timestamp: new Date().toISOString()
    };

    this.moodHistory.unshift(moodEntry);
    this.saveMoodHistory();
    this.renderMoodHistory();

    // Reset
    this.currentMood = null;
    if (noteInput) noteInput.value = '';

    const allBtns = document.querySelectorAll('.mood-btn');
    allBtns.forEach(btn => {
      btn.classList.remove('border-primary-500', 'bg-primary-50', 'dark:bg-primary-900/30', 'scale-105');
      btn.classList.add('border-gray-200', 'dark:border-gray-600');
    });

    Toast.show('Mood logged! Keep tracking your progress', 'success');
  },

  /**
   * Render mood history
   */
  renderMoodHistory() {
    const historyDiv = document.getElementById('moodHistory');
    if (!historyDiv) return;

    if (this.moodHistory.length === 0) {
      historyDiv.innerHTML = `
        <div class="text-center py-8 text-gray-500 dark:text-gray-400">
          <div class="text-6xl mb-3">📊</div>
          <p class="text-sm">No mood logs yet. Track your first mood above!</p>
        </div>
      `;
      return;
    }

    historyDiv.innerHTML = '';

    const moodIcons = {
      'very-bad': '😢',
      'bad': '😟',
      'okay': '😐',
      'good': '😊',
      'excellent': '😄'
    };

    const moodColors = {
      'very-bad': 'border-red-500 bg-red-50 dark:bg-red-900/20',
      'bad': 'border-orange-500 bg-orange-50 dark:bg-orange-900/20',
      'okay': 'border-yellow-500 bg-yellow-50 dark:bg-yellow-900/20',
      'good': 'border-green-500 bg-green-50 dark:bg-green-900/20',
      'excellent': 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
    };

    this.moodHistory.slice(0, 20).forEach(entry => {
      const div = document.createElement('div');
      div.className = `glass rounded-xl p-4 border-l-4 ${moodColors[entry.mood]}`;

      div.innerHTML = `
        <div class="flex items-start justify-between">
          <div class="flex items-center gap-3 flex-1">
            <span class="text-3xl">${moodIcons[entry.mood]}</span>
            <div class="flex-1">
              <div class="font-semibold text-gray-800 dark:text-white capitalize">${entry.mood.replace('-', ' ')}</div>
              ${entry.note ? `<p class="text-sm text-gray-600 dark:text-gray-400 mt-1">${Utils.escapeHtml(entry.note)}</p>` : ''}
              <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">
                ${Utils.formatDate(entry.timestamp)} at ${Utils.formatTime(entry.timestamp)}
              </p>
            </div>
          </div>
        </div>
      `;

      historyDiv.appendChild(div);
    });
  },

  /**
   * Start breathing exercise
   */
  startBreathing() {
    if (this.breathingActive) return;

    this.breathingActive = true;
    let phase = 0; // 0 = inhale, 1 = hold, 2 = exhale, 3 = hold

    const circle = document.getElementById('breathingCircle');
    const instruction = document.getElementById('breathingInstruction');
    const startBtn = document.getElementById('startBreathingBtn');
    const stopBtn = document.getElementById('stopBreathingBtn');

    if (startBtn) startBtn.disabled = true;
    if (stopBtn) stopBtn.disabled = false;

    const phases = [
      { text: 'Breathe in...', duration: 4000, scale: 'scale-150' },
      { text: 'Hold...', duration: 4000, scale: 'scale-150' },
      { text: 'Breathe out...', duration: 4000, scale: 'scale-100' },
      { text: 'Hold...', duration: 4000, scale: 'scale-100' }
    ];

    const runPhase = () => {
      if (!this.breathingActive) return;

      const currentPhase = phases[phase];

      if (instruction) instruction.textContent = currentPhase.text;

      if (circle) {
        circle.className = `w-32 h-32 rounded-full bg-gradient-to-br from-primary-400 to-accent-400 shadow-soft-lg transition-all duration-[${currentPhase.duration}ms] ease-in-out ${currentPhase.scale}`;
      }

      phase = (phase + 1) % 4;

      this.breathingInterval = setTimeout(runPhase, currentPhase.duration);
    };

    runPhase();
    Toast.show('Breathing exercise started', 'info');
  },

  /**
   * Stop breathing exercise
   */
  stopBreathing() {
    this.breathingActive = false;

    if (this.breathingInterval) {
      clearTimeout(this.breathingInterval);
      this.breathingInterval = null;
    }

    const circle = document.getElementById('breathingCircle');
    const instruction = document.getElementById('breathingInstruction');
    const startBtn = document.getElementById('startBreathingBtn');
    const stopBtn = document.getElementById('stopBreathingBtn');

    if (circle) {
      circle.className = 'w-32 h-32 rounded-full bg-gradient-to-br from-primary-400 to-accent-400 shadow-soft-lg transition-all duration-1000';
    }

    if (instruction) instruction.textContent = 'Ready to begin';

    if (startBtn) startBtn.disabled = false;
    if (stopBtn) stopBtn.disabled = true;

    Toast.show('Breathing exercise stopped', 'info');
  }
};

window.Motivation = Motivation;
console.log('✅ Motivation loaded');
