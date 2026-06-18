/**
 * MoodMate - Authentication System
 * Login, Signup, Profile Management, Logout
 */

const Auth = {
  currentUser: null,
  authCallbacks: [],

  /**
   * Initialize authentication
   */
  init() {
    console.log('🔐 Initializing Authentication...');
    this.loadUserFromStorage();
    this.bindHandlers();
    this.updateUI();
    console.log('✓ Authentication initialized');
  },

  /**
   * Load user from localStorage
   */
  loadUserFromStorage() {
    const stored = localStorage.getItem('mm_current_user');
    if (stored) {
      try {
        this.currentUser = JSON.parse(stored);
        console.log('✓ User loaded:', this.currentUser.email);
      } catch (e) {
        console.error('Failed to parse user:', e);
        localStorage.removeItem('mm_current_user');
      }
    }
  },

  /**
   * Save user to localStorage
   */
  saveUserToStorage() {
    if (this.currentUser) {
      localStorage.setItem('mm_current_user', JSON.stringify(this.currentUser));
    } else {
      localStorage.removeItem('mm_current_user');
    }
  },

  /**
   * Bind all authentication event handlers
   */
  bindHandlers() {
    // Show auth modal
    const showAuthBtn = document.getElementById('showAuthBtn');
    if (showAuthBtn) {
      showAuthBtn.addEventListener('click', () => this.showAuthModal());
    }

    // Close modal on backdrop click
    const authModal = document.getElementById('authModal');
    if (authModal) {
      authModal.addEventListener('click', (e) => {
        if (e.target === authModal) this.closeAuthModal();
      });
    }

    // Toggle between login/signup
    const showSignupBtn = document.getElementById('showSignupBtn');
    if (showSignupBtn) {
      showSignupBtn.addEventListener('click', () => this.showSignupForm());
    }

    const showLoginBtn = document.getElementById('showLoginBtn');
    if (showLoginBtn) {
      showLoginBtn.addEventListener('click', () => this.showLoginForm());
    }

    // Form submissions
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
      loginForm.addEventListener('submit', (e) => this.handleLogin(e));
    }

    const signupForm = document.getElementById('signupForm');
    if (signupForm) {
      signupForm.addEventListener('submit', (e) => this.handleSignup(e));
    }

    // Profile toggle
    const profileToggleBtn = document.getElementById('profileToggleBtn');
    if (profileToggleBtn) {
      profileToggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleProfileDropdown();
      });
    }

    // Close profile on outside click
    document.addEventListener('click', (e) => {
      const profileDropdown = document.getElementById('userProfileDropdown');
      const profileToggleBtn = document.getElementById('profileToggleBtn');
      
      if (profileDropdown && 
          !profileDropdown.contains(e.target) && 
          !profileToggleBtn?.contains(e.target)) {
        profileDropdown.classList.add('hidden');
      }
    });

    // Logout
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => this.handleLogout());
    }

    // Escape key to close modal
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.closeAuthModal();
        this.closeProfileDropdown();
      }
    });
  },

  /**
   * Show authentication modal
   */
  showAuthModal() {
    const authModal = document.getElementById('authModal');
    if (authModal) {
      authModal.classList.remove('hidden');
      setTimeout(() => {
        const firstInput = document.getElementById('loginEmail');
        if (firstInput) firstInput.focus();
      }, 100);
    }
  },

  /**
   * Close authentication modal
   */
  closeAuthModal() {
    const authModal = document.getElementById('authModal');
    if (authModal) {
      authModal.classList.add('hidden');
    }
  },

  /**
   * Show signup form
   */
  showSignupForm() {
    const loginForm = document.getElementById('loginForm');
    const signupForm = document.getElementById('signupForm');
    const authTitle = document.getElementById('authTitle');

    if (loginForm) loginForm.classList.add('hidden');
    if (signupForm) signupForm.classList.remove('hidden');
    if (authTitle) authTitle.textContent = 'Create Account';

    setTimeout(() => {
      const firstInput = document.getElementById('signupName');
      if (firstInput) firstInput.focus();
    }, 100);
  },

  /**
   * Show login form
   */
  showLoginForm() {
    const signupForm = document.getElementById('signupForm');
    const loginForm = document.getElementById('loginForm');
    const authTitle = document.getElementById('authTitle');

    if (signupForm) signupForm.classList.add('hidden');
    if (loginForm) loginForm.classList.remove('hidden');
    if (authTitle) authTitle.textContent = 'Welcome Back';

    setTimeout(() => {
      const firstInput = document.getElementById('loginEmail');
      if (firstInput) firstInput.focus();
    }, 100);
  },

  /**
   * Handle login form submission
   */
  async handleLogin(e) {
    e.preventDefault();

    const emailInput = document.getElementById('loginEmail');
    const passwordInput = document.getElementById('loginPassword');
    const errorDiv = document.getElementById('loginError');

    const email = emailInput?.value.trim();
    const password = passwordInput?.value;

    if (!email || !password) {
      this.showError(errorDiv, 'Please enter both email and password');
      return;
    }

    if (!this.isValidEmail(email)) {
      this.showError(errorDiv, 'Please enter a valid email address');
      return;
    }

    try {
      const user = await this.loginUser(email, password);

      this.currentUser = user;
      this.saveUserToStorage();
      this.notifyAuthChange();
      this.updateUI();

      this.closeAuthModal();
      Toast.show(`Welcome back, ${user.name}!`, 'success');

      // Clear form
      emailInput.value = '';
      passwordInput.value = '';
      this.hideError(errorDiv);

    } catch (error) {
      this.showError(errorDiv, error.message);
    }
  },

  /**
   * Handle signup form submission
   */
  async handleSignup(e) {
    e.preventDefault();

    const nameInput = document.getElementById('signupName');
    const emailInput = document.getElementById('signupEmail');
    const passwordInput = document.getElementById('signupPassword');
    const errorDiv = document.getElementById('signupError');

    const name = nameInput?.value.trim();
    const email = emailInput?.value.trim();
    const password = passwordInput?.value;

    if (!name || !email || !password) {
      this.showError(errorDiv, 'Please fill in all fields');
      return;
    }

    if (name.length < 2) {
      this.showError(errorDiv, 'Name must be at least 2 characters');
      return;
    }

    if (!this.isValidEmail(email)) {
      this.showError(errorDiv, 'Please enter a valid email address');
      return;
    }

    if (password.length < 6) {
      this.showError(errorDiv, 'Password must be at least 6 characters');
      return;
    }

    try {
      const user = await this.signupUser(name, email, password);

      this.currentUser = user;
      this.saveUserToStorage();
      this.notifyAuthChange();
      this.updateUI();

      this.closeAuthModal();
      Toast.show(`Welcome, ${user.name}!`, 'success');

      // Clear form
      nameInput.value = '';
      emailInput.value = '';
      passwordInput.value = '';
      this.hideError(errorDiv);

    } catch (error) {
      this.showError(errorDiv, error.message);
    }
  },

  /**
   * Login user (client-side mock)
   */
  async loginUser(email, password) {
    await new Promise(resolve => setTimeout(resolve, 500)); // Simulate network delay

    const storedUsers = JSON.parse(localStorage.getItem('mm_registered_users') || '[]');
    const user = storedUsers.find(u => u.email === email && u.password === password);

    if (user) {
      return {
        id: user.id,
        name: user.name,
        email: user.email,
        joinDate: user.joinDate,
        avatar: user.avatar || null
      };
    } else {
      throw new Error('Invalid email or password');
    }
  },

  /**
   * Signup user (client-side mock)
   */
  async signupUser(name, email, password) {
    await new Promise(resolve => setTimeout(resolve, 500)); // Simulate network delay

    const storedUsers = JSON.parse(localStorage.getItem('mm_registered_users') || '[]');
    
    if (storedUsers.some(u => u.email === email)) {
      throw new Error('An account with this email already exists');
    }

    const newUser = {
      id: 'user_' + Date.now(),
      name,
      email,
      password, // In production, NEVER store plain passwords!
      joinDate: new Date().toISOString(),
      avatar: null
    };

    storedUsers.push(newUser);
    localStorage.setItem('mm_registered_users', JSON.stringify(storedUsers));

    return {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      joinDate: newUser.joinDate,
      avatar: newUser.avatar
    };
  },

  /**
   * Handle logout
   */
  handleLogout() {
    if (!confirm('Are you sure you want to sign out?')) return;

    const userName = this.currentUser?.name;
    
    this.currentUser = null;
    this.saveUserToStorage();
    this.notifyAuthChange();
    this.updateUI();

    this.closeProfileDropdown();
    Toast.show(`Goodbye, ${userName}!`, 'info');
  },

  /**
   * Toggle profile dropdown
   */
  toggleProfileDropdown() {
    const profileDropdown = document.getElementById('userProfileDropdown');
    if (profileDropdown) {
      profileDropdown.classList.toggle('hidden');
    }
  },

  /**
   * Close profile dropdown
   */
  closeProfileDropdown() {
    const profileDropdown = document.getElementById('userProfileDropdown');
    if (profileDropdown) {
      profileDropdown.classList.add('hidden');
    }
  },

  /**
   * Update UI based on auth state
   */
  updateUI() {
    const showAuthBtn = document.getElementById('showAuthBtn');
    const profileToggleBtn = document.getElementById('profileToggleBtn');

    if (this.currentUser) {
      // User is logged in
      if (showAuthBtn) showAuthBtn.classList.add('hidden');
      if (profileToggleBtn) profileToggleBtn.classList.remove('hidden');
      this.updateProfileDisplay();
    } else {
      // User is logged out
      if (showAuthBtn) showAuthBtn.classList.remove('hidden');
      if (profileToggleBtn) profileToggleBtn.classList.add('hidden');
    }
  },

  /**
   * Update profile display
   */
  updateProfileDisplay() {
    if (!this.currentUser) return;

    const initials = this.getInitials(this.currentUser.name);

    // Update profile button
    const profileInitial = document.getElementById('profileInitial');
    if (profileInitial) profileInitial.textContent = initials;

    // Update dropdown
    const userInitial = document.getElementById('userInitial');
    if (userInitial) userInitial.textContent = initials;

    const userName = document.getElementById('userName');
    if (userName) userName.textContent = this.currentUser.name;

    const userEmail = document.getElementById('userEmail');
    if (userEmail) userEmail.textContent = this.currentUser.email;

    const userJoinDate = document.getElementById('userJoinDate');
    if (userJoinDate) userJoinDate.textContent = Utils.formatDate(this.currentUser.joinDate);

    const userId = document.getElementById('userId');
    if (userId) userId.textContent = this.currentUser.id.substring(0, 10);
  },

  /**
   * Get user initials
   */
  getInitials(name) {
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .substring(0, 2)
      .toUpperCase();
  },

  /**
   * Validate email
   */
  isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  },

  /**
   * Show error message
   */
  showError(errorDiv, message) {
    if (errorDiv) {
      errorDiv.textContent = message;
      errorDiv.classList.remove('hidden');
    }
  },

  /**
   * Hide error message
   */
  hideError(errorDiv) {
    if (errorDiv) {
      errorDiv.classList.add('hidden');
    }
  },

  /**
   * Register callback for auth changes
   */
  onAuthChange(callback) {
    this.authCallbacks.push(callback);
  },

  /**
   * Notify all callbacks
   */
  notifyAuthChange() {
    this.authCallbacks.forEach(cb => {
      try {
        cb(this.currentUser);
      } catch (e) {
        console.error('Auth callback error:', e);
      }
    });
  },

  /**
   * Get current user
   */
  getCurrentUser() {
    return this.currentUser;
  },

  /**
   * Check if authenticated
   */
  isAuthenticated() {
    return this.currentUser !== null;
  }
};

window.Auth = Auth;
console.log('✅ Auth loaded');
