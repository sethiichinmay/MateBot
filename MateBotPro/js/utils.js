/**
 * MoodMate - Utilities & Toast System
 * Shared functions used across all modules
 */

const Utils = {
  /**
   * Debounce function calls
   */
  debounce(func, wait = 300) {
    let timeout;
    return function(...args) {
      clearTimeout(timeout);
      timeout = setTimeout(() => func.apply(this, args), wait);
    };
  },

  /**
   * Format date to readable string
   */
  formatDate(date) {
    const d = new Date(date);
    return d.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  },

  /**
   * Format time to readable string
   */
  formatTime(date) {
    const d = new Date(date);
    return d.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  },

  /**
   * Escape HTML to prevent XSS
   */
  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  },

  /**
   * Strip HTML tags from string
   */
  stripHtml(html) {
    const temp = document.createElement('div');
    temp.innerHTML = html;
    return temp.textContent || temp.innerText || '';
  },

  /**
   * Fetch with timeout
   */
  async fetchWithTimeout(url, options = {}, timeout = 10000) {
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
};

const Toast = {
  container: null,

  /**
   * Initialize toast container
   */
  init() {
    if (this.container) return;
    
    this.container = document.createElement('div');
    this.container.id = 'mm-toast-container';
    this.container.className = 'fixed top-20 right-4 z-50 flex flex-col items-end gap-3';
    document.body.appendChild(this.container);
  },

  /**
   * Show toast notification
   */
  show(message, type = 'info', duration = 3000) {
    if (!this.container) this.init();

    const toast = document.createElement('div');
    toast.className = `glass rounded-xl shadow-lg p-4 max-w-sm animate-slide-down ${this.getClasses(type)}`;
    toast.setAttribute('role', 'alert');
    toast.setAttribute('aria-live', 'polite');
    
    const icon = this.getIcon(type);
    toast.innerHTML = `
      <div class="flex items-center gap-3">
        <span class="text-2xl" aria-hidden="true">${icon}</span>
        <p class="text-sm font-medium flex-1">${message}</p>
        <button class="toast-close w-6 h-6 rounded-full hover:bg-black/10 transition-colors text-lg" aria-label="Close notification">×</button>
      </div>
    `;

    const closeBtn = toast.querySelector('.toast-close');
    closeBtn.onclick = () => this.remove(toast);

    this.container.appendChild(toast);

    if (duration > 0) {
      setTimeout(() => this.remove(toast), duration);
    }
  },

  /**
   * Remove toast
   */
  remove(toast) {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    setTimeout(() => toast.remove(), 300);
  },

  /**
   * Get CSS classes for toast type
   */
  getClasses(type) {
    const classes = {
      success: 'border-2 border-green-200 bg-green-50 text-green-800 dark:border-green-800 dark:bg-green-900/20 dark:text-green-200',
      error: 'border-2 border-red-200 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-900/20 dark:text-red-200',
      warning: 'border-2 border-yellow-200 bg-yellow-50 text-yellow-800 dark:border-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-200',
      info: 'border-2 border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-800 dark:bg-blue-900/20 dark:text-blue-200'
    };
    return classes[type] || classes.info;
  },

  /**
   * Get icon for toast type
   */
  getIcon(type) {
    const icons = {
      success: '✓',
      error: '✕',
      warning: '⚠',
      info: 'ℹ'
    };
    return icons[type] || icons.info;
  }
};

// Export to global scope
window.Utils = Utils;
window.Toast = Toast;

console.log('✅ Utils & Toast loaded');
