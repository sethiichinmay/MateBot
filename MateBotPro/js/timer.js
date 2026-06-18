/**
 * MoodMate - Focus Timer System
 * Pomodoro timer, sessions, statistics, notifications
 */

const Timer = {
  duration: 25 * 60,
  remaining: 25 * 60,
  isRunning: false,
  isPaused: false,
  interval: null,
  category: 'general',
  sessions: [],

  /**
   * Initialize timer
   */
  init() {
    console.log('⏱️ Initializing Timer...');
    this.loadSessions();
    this.bindHandlers();
    this.updateDisplay();
    this.updateStats();
    this.renderSessions();
    this.loadSettings();
    console.log('✓ Timer initialized');
  },

  /**
   * Get storage key
   */
  getSessionsKey() {
    return Auth.isAuthenticated() 
      ? `mm_timer_${Auth.getCurrentUser().email}` 
      : 'mm_timer_guest';
  },

  /**
   * Load sessions
   */
  loadSessions() {
    const stored = localStorage.getItem(this.getSessionsKey());
    if (stored) {
      try {
        this.sessions = JSON.parse(stored);
      } catch (e) {
        console.error('Failed to load sessions:', e);
        this.sessions = [];
      }
    }
  },

  /**
   * Save sessions
   */
  saveSessions() {
    localStorage.setItem(this.getSessionsKey(), JSON.stringify(this.sessions.slice(-100)));
  },

  /**
   * Bind handlers
   */
  bindHandlers() {
    // Timer controls
    const startBtn = document.getElementById('timerStartBtn');
    const pauseBtn = document.getElementById('timerPauseBtn');
    const resetBtn = document.getElementById('timerResetBtn');

    if (startBtn) startBtn.addEventListener('click', () => this.start());
    if (pauseBtn) pauseBtn.addEventListener('click', () => this.pause());
    if (resetBtn) resetBtn.addEventListener('click', () => this.reset());

    // Presets
    const presetBtns = document.querySelectorAll('.timer-preset');
    presetBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const minutes = parseInt(btn.getAttribute('data-minutes'), 10);
        this.setDuration(minutes);
        Toast.show(`Timer set to ${minutes} minutes`, 'success', 2000);
      });
    });

    // Custom timer
    const customBtn = document.getElementById('setCustomTimerBtn');
    if (customBtn) {
      customBtn.addEventListener('click', () => {
        const input = document.getElementById('customMinutes');
        const minutes = parseInt(input?.value || 25, 10);
        if (minutes > 0 && minutes <= 999) {
          this.setDuration(minutes);
          Toast.show(`Timer set to ${minutes} minutes`, 'success');
        } else {
          Toast.show('Enter valid number (1-999)', 'warning');
        }
      });
    }

    // Category buttons
    const categoryBtns = document.querySelectorAll('.session-category');
    categoryBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        this.category = btn.getAttribute('data-category') || 'general';

        categoryBtns.forEach(b => {
          b.classList.remove('bg-primary-500', 'text-white', 'shadow-md');
          b.classList.add('bg-white', 'dark:bg-gray-700', 'text-gray-700', 'dark:text-gray-300', 'border');
        });

        btn.classList.add('bg-primary-500', 'text-white', 'shadow-md');
        btn.classList.remove('bg-white', 'dark:bg-gray-700', 'text-gray-700', 'dark:text-gray-300', 'border');

        Toast.show(`Category: ${this.category}`, 'info', 1500);
      });
    });

    // Settings toggles
    const notifToggle = document.getElementById('notificationsToggle');
    const confettiToggle = document.getElementById('confettiToggle');
    const autoLogToggle = document.getElementById('autoLogToggle');
    const alarmSound = document.getElementById('alarmSound');

    if (notifToggle) notifToggle.addEventListener('change', () => this.saveSettings());
    if (confettiToggle) confettiToggle.addEventListener('change', () => this.saveSettings());
    if (autoLogToggle) autoLogToggle.addEventListener('change', () => this.saveSettings());
    if (alarmSound) alarmSound.addEventListener('change', () => this.saveSettings());

    // Listen for auth changes
    Auth.onAuthChange(() => {
      this.loadSessions();
      this.updateStats();
      this.renderSessions();
    });
  },

  /**
   * Set duration
   */
  setDuration(minutes) {
    if (this.isRunning) {
      Toast.show('Stop timer first', 'warning');
      return;
    }

    this.duration = minutes * 60;
    this.remaining = minutes * 60;
    this.updateDisplay();
  },

  /**
   * Start timer
   */
  start() {
    if (this.isRunning) {
      Toast.show('Timer already running', 'info');
      return;
    }

    this.isRunning = true;
    this.isPaused = false;

    const statusEl = document.getElementById('timerStatus');
    if (statusEl) statusEl.textContent = 'Focus time! 🎯';

    this.interval = setInterval(() => {
      this.remaining--;

      if (this.remaining <= 0) {
        this.complete();
      } else {
        this.updateDisplay();
      }
    }, 1000);

    Toast.show('Timer started! Stay focused 🎯', 'success');
  },

  /**
   * Pause timer
   */
  pause() {
    if (!this.isRunning) {
      Toast.show('Timer not running', 'info');
      return;
    }

    this.isRunning = false;
    this.isPaused = true;

    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }

    const statusEl = document.getElementById('timerStatus');
    if (statusEl) statusEl.textContent = 'Paused ⏸️';

    Toast.show('Timer paused', 'info');
  },

  /**
   * Reset timer
   */
  reset() {
    this.isRunning = false;
    this.isPaused = false;
    this.remaining = this.duration;

    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }

    const statusEl = document.getElementById('timerStatus');
    if (statusEl) statusEl.textContent = 'Ready to focus';

    this.updateDisplay();
    Toast.show('Timer reset', 'info');
  },

  /**
   * Complete timer
   */
  complete() {
    this.isRunning = false;

    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }

    const statusEl = document.getElementById('timerStatus');
    if (statusEl) statusEl.textContent = 'Great work! 🎉';

    this.logSession();
    this.playAlarm();
    this.showNotification();
    this.showConfetti();

    Toast.show('Focus session complete! 🎉', 'success', 5000);

    this.remaining = this.duration;
    this.updateDisplay();
  },

  /**
   * Log session
   */
  logSession() {
    const autoLogToggle = document.getElementById('autoLogToggle');
    if (!autoLogToggle?.checked) return;

    const session = {
      id: Date.now(),
      duration: Math.round(this.duration / 60),
      category: this.category,
      completedAt: new Date().toISOString()
    };

    this.sessions.unshift(session);
    this.sessions = this.sessions.slice(0, 100);

    this.saveSessions();
    this.updateStats();
    this.renderSessions();
  },

  /**
   * Update display
   */
  updateDisplay() {
    const display = document.getElementById('timerDisplay');
    if (!display) return;

    const minutes = Math.floor(this.remaining / 60);
    const seconds = this.remaining % 60;

    display.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  },

  /**
   * Update stats
   */
  updateStats() {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const todaySessions = this.sessions.filter(s => new Date(s.completedAt) >= todayStart);
    const todayMinutes = todaySessions.reduce((sum, s) => sum + s.duration, 0);

    const todayEl = document.getElementById('todayMinutes');
    if (todayEl) todayEl.textContent = todayMinutes;

    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - 7);

    const weekSessions = this.sessions.filter(s => new Date(s.completedAt) >= weekStart);
    const weekMinutes = weekSessions.reduce((sum, s) => sum + s.duration, 0);
    const weeklyAvg = Math.round(weekMinutes / 7);

    const weeklyEl = document.getElementById('weeklyAvg');
    if (weeklyEl) weeklyEl.textContent = weeklyAvg;

    const longestSession = this.sessions.reduce((max, s) => Math.max(max, s.duration), 0);

    const longestEl = document.getElementById('longestSession');
    if (longestEl) longestEl.textContent = longestSession;
  },

  /**
   * Render sessions
   */
  renderSessions() {
    const sessionsList = document.getElementById('sessionsList');
    if (!sessionsList) return;

    if (this.sessions.length === 0) {
      sessionsList.innerHTML = `
        <div class="text-center py-8 text-gray-500 dark:text-gray-400">
          <div class="text-6xl mb-3">⏱️</div>
          <p class="text-sm">Complete your first focus session!</p>
        </div>
      `;
      return;
    }

    sessionsList.innerHTML = '';

    const recentSessions = this.sessions.slice(0, 10);

    const categoryIcons = {
      general: '📌',
      math: '🔢',
      science: '🔬',
      coding: '💻',
      language: '🌍'
    };

    recentSessions.forEach(session => {
      const div = document.createElement('div');
      div.className = 'glass rounded-lg p-3 flex items-center justify-between hover:shadow-md transition-shadow';

      div.innerHTML = `
        <div>
          <div class="flex items-center gap-2 mb-1">
            <span class="text-lg">${categoryIcons[session.category] || '📌'}</span>
            <span class="text-sm font-medium text-gray-800 dark:text-white capitalize">${session.category}</span>
          </div>
          <p class="text-xs text-gray-600 dark:text-gray-400">
            ${Utils.formatDate(session.completedAt)} ${Utils.formatTime(session.completedAt)}
          </p>
        </div>
        <div class="text-right">
          <p class="text-lg font-bold text-primary-600 dark:text-primary-400">${session.duration}</p>
          <p class="text-xs text-gray-500 dark:text-gray-400">mins</p>
        </div>
      `;

      sessionsList.appendChild(div);
    });
  },

  /**
   * Play alarm
   */
  playAlarm() {
    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      oscillator.frequency.value = 440;
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);

      oscillator.start();
      oscillator.stop(audioContext.currentTime + 0.5);
    } catch (e) {
      console.warn('Could not play alarm:', e);
    }
  },

  /**
   * Show notification
   */
  showNotification() {
    const notifToggle = document.getElementById('notificationsToggle');
    if (!notifToggle?.checked) return;

    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('MoodMate Focus Timer', {
        body: 'Focus session complete! Great job! 🎉',
        icon: '/favicon.ico'
      });
    }
  },

  /**
   * Show confetti
   */
  showConfetti() {
    const confettiToggle = document.getElementById('confettiToggle');
    if (!confettiToggle?.checked) return;

    const colors = ['#0ea5e9', '#d946ef', '#22c55e', '#eab308', '#ef4444'];

    for (let i = 0; i < 50; i++) {
      const confetti = document.createElement('div');
      confetti.style.cssText = `
        position: fixed;
        width: 10px;
        height: 10px;
        background: ${colors[Math.floor(Math.random() * colors.length)]};
        top: -10px;
        left: ${Math.random() * 100}%;
        opacity: 1;
        z-index: 9999;
        pointer-events: none;
        border-radius: 50%;
      `;

      document.body.appendChild(confetti);

      const duration = 2000 + Math.random() * 1000;
      const distance = 300 + Math.random() * 300;

      confetti.animate([
        { transform: 'translateY(0) rotate(0deg)', opacity: 1 },
        { transform: `translateY(${distance}px) rotate(${Math.random() * 360}deg)`, opacity: 0 }
      ], {
        duration: duration,
        easing: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)'
      });

      setTimeout(() => confetti.remove(), duration);
    }
  },

  /**
   * Load settings
   */
  loadSettings() {
    const stored = localStorage.getItem('mm_timer_settings');
    if (stored) {
      try {
        const { notifications, confetti, autoLog, alarmSound } = JSON.parse(stored);

        const notifToggle = document.getElementById('notificationsToggle');
        const confettiToggle = document.getElementById('confettiToggle');
        const autoLogToggle = document.getElementById('autoLogToggle');
        const alarmSelect = document.getElementById('alarmSound');

        if (notifToggle) notifToggle.checked = notifications !== false;
        if (confettiToggle) confettiToggle.checked = confetti !== false;
        if (autoLogToggle) autoLogToggle.checked = autoLog !== false;
        if (alarmSelect && alarmSound) alarmSelect.value = alarmSound;
      } catch (e) {}
    }

    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  },

  /**
   * Save settings
   */
  saveSettings() {
    const notifToggle = document.getElementById('notificationsToggle');
    const confettiToggle = document.getElementById('confettiToggle');
    const autoLogToggle = document.getElementById('autoLogToggle');
    const alarmSelect = document.getElementById('alarmSound');

    const settings = {
      notifications: notifToggle?.checked !== false,
      confetti: confettiToggle?.checked !== false,
      autoLog: autoLogToggle?.checked !== false,
      alarmSound: alarmSelect?.value || 'alarm'
    };

    localStorage.setItem('mm_timer_settings', JSON.stringify(settings));
  }
};

window.Timer = Timer;
console.log('✅ Timer loaded');
