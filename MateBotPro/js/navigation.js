/**
 * MoodMate - Navigation System
 * Screen switching, mobile menu, dark mode
 */

const Navigation = {
  currentScreen: 'chat',

  /**
   * Initialize navigation
   */
  init() {
    console.log('🧭 Initializing Navigation...');
    this.fixNavAttributes();
    this.bindHandlers();
    this.loadFromHash();
    window.addEventListener('hashchange', () => this.loadFromHash());
    console.log('✓ Navigation initialized');
  },

  /**
   * Fix missing data-screen attributes
   */
  fixNavAttributes() {
    const screenMap = {
      'Chat': 'chat',
      'Planner': 'planner',
      'Timer': 'timer',
      'Motivation': 'motivation',
      'Tasks': 'tasks',
      'Materials': 'materials',
      'Reports': 'reports'
    };

    // Fix desktop nav buttons
    document.querySelectorAll('.nav-btn').forEach(btn => {
      if (!btn.getAttribute('data-screen')) {
        const text = btn.textContent.trim().split(' ').pop();
        const screen = screenMap[text];
        if (screen) {
          btn.setAttribute('data-screen', screen);
          console.log(`✓ Fixed nav: ${text} → ${screen}`);
        }
      }
    });

    // Fix mobile nav buttons
    document.querySelectorAll('.mobile-nav').forEach(btn => {
      if (!btn.getAttribute('data-screen')) {
        const text = btn.textContent.trim().split(' ').pop();
        const screen = screenMap[text];
        if (screen) {
          btn.setAttribute('data-screen', screen);
          console.log(`✓ Fixed mobile nav: ${text} → ${screen}`);
        }
      }
    });
  },

  /**
   * Bind all navigation handlers
   */
  bindHandlers() {
    // Desktop & mobile nav buttons
    document.querySelectorAll('.nav-btn, .mobile-nav').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const screen = btn.getAttribute('data-screen');
        if (screen) {
          this.switchScreen(screen);
          this.closeMobileMenu();
        }
      });
    });

    // Mobile menu toggle
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const mobileMenu = document.getElementById('mobileMenu');
    
    if (mobileMenuBtn && mobileMenu) {
      mobileMenuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        mobileMenu.classList.toggle('hidden');
      });

      // Close on outside click
      document.addEventListener('click', (e) => {
        if (!mobileMenu.contains(e.target) && !mobileMenuBtn.contains(e.target)) {
          mobileMenu.classList.add('hidden');
        }
      });
    }

    // Dark mode toggle
    const darkModeToggle = document.getElementById('darkModeToggle');
    if (darkModeToggle) {
      // Load saved preference
      const isDark = localStorage.getItem('mm_dark_mode') === 'true';
      if (isDark) {
        document.documentElement.classList.add('dark');
      }

      darkModeToggle.addEventListener('click', () => {
        document.documentElement.classList.toggle('dark');
        const isDarkNow = document.documentElement.classList.contains('dark');
        localStorage.setItem('mm_dark_mode', isDarkNow);
        Toast.show(isDarkNow ? 'Dark mode enabled' : 'Light mode enabled', 'info', 2000);
      });
    }

    // Escape key to close mobile menu
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.closeMobileMenu();
      }
    });
  },

  /**
   * Switch to a different screen
   */
  switchScreen(screenName) {
    console.log('→ Switching to:', screenName);

    // Hide all screens
    document.querySelectorAll('.screen').forEach(screen => {
      screen.classList.add('hidden');
    });

    // Show target screen
    const targetScreen = document.querySelector(`.screen[data-screen="${screenName}"]`);
    if (targetScreen) {
      targetScreen.classList.remove('hidden');
      this.currentScreen = screenName;

      // Update URL hash
      window.location.hash = screenName;

      // Update active states
      this.updateActiveStates(screenName);

      // Scroll to top
      window.scrollTo({ top: 0, behavior: 'smooth' });

      console.log('✓ Switched to:', screenName);
    } else {
      console.error('❌ Screen not found:', screenName);
    }
  },

  /**
   * Update active button states
   */
  updateActiveStates(screenName) {
    // Desktop nav
    document.querySelectorAll('.nav-btn').forEach(btn => {
      const btnScreen = btn.getAttribute('data-screen');
      if (btnScreen === screenName) {
        btn.classList.add('nav-active');
      } else {
        btn.classList.remove('nav-active');
      }
    });

    // Mobile nav
    document.querySelectorAll('.mobile-nav').forEach(btn => {
      const btnScreen = btn.getAttribute('data-screen');
      if (btnScreen === screenName) {
        btn.classList.add('bg-white/90', 'dark:bg-gray-800/90', 'text-primary-600', 'dark:text-primary-400', 'font-semibold');
      } else {
        btn.classList.remove('bg-white/90', 'dark:bg-gray-800/90', 'text-primary-600', 'dark:text-primary-400', 'font-semibold');
      }
    });
  },

  /**
   * Load screen from URL hash
   */
  loadFromHash() {
    const hash = window.location.hash.replace('#', '');
    if (hash && document.querySelector(`.screen[data-screen="${hash}"]`)) {
      this.switchScreen(hash);
    } else {
      this.switchScreen('chat'); // Default screen
    }
  },

  /**
   * Close mobile menu
   */
  closeMobileMenu() {
    const mobileMenu = document.getElementById('mobileMenu');
    if (mobileMenu) {
      mobileMenu.classList.add('hidden');
    }
  }
};

window.Navigation = Navigation;
console.log('✅ Navigation loaded');
