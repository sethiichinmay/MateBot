/**
 * MoodMate - Materials System
 * File upload, categorization, search, download
 */

const Materials = {
  files: [],
  currentFilter: 'all',

  /**
   * Initialize Materials
   */
  init() {
    console.log('📚 Initializing Materials...');
    this.loadFiles();
    this.bindHandlers();
    this.renderFiles();
    console.log('✓ Materials initialized');
  },

  /**
   * Get storage key
   */
  getStorageKey() {
    return Auth.isAuthenticated() 
      ? `mm_materials_${Auth.getCurrentUser().email}` 
      : 'mm_materials_guest';
  },

  /**
   * Load files from storage
   */
  loadFiles() {
    const stored = localStorage.getItem(this.getStorageKey());
    if (stored) {
      try {
        this.files = JSON.parse(stored);
      } catch (e) {
        console.error('Failed to load files:', e);
        this.files = [];
      }
    }
  },

  /**
   * Save files to storage
   */
  saveFiles() {
    localStorage.setItem(this.getStorageKey(), JSON.stringify(this.files));
  },

  /**
   * Bind all handlers
   */
  bindHandlers() {
    // Upload area click
    const uploadArea = document.getElementById('uploadArea');
    const fileInput = document.getElementById('fileInput');

    if (uploadArea && fileInput) {
      uploadArea.addEventListener('click', () => fileInput.click());

      // Drag and drop
      uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('border-primary-500', 'bg-primary-100', 'dark:bg-primary-900/30');
      });

      uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('border-primary-500', 'bg-primary-100', 'dark:bg-primary-900/30');
      });

      uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('border-primary-500', 'bg-primary-100', 'dark:bg-primary-900/30');
        
        const files = Array.from(e.dataTransfer.files);
        this.handleFiles(files);
      });

      // File input change
      fileInput.addEventListener('change', (e) => {
        const files = Array.from(e.target.files);
        this.handleFiles(files);
        fileInput.value = ''; // Reset
      });
    }

    // Filter buttons
    const filterBtns = document.querySelectorAll('.material-filter');
    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const filter = btn.getAttribute('data-category');
        this.currentFilter = filter;

        // Update active state
        filterBtns.forEach(b => {
          b.classList.remove('bg-primary-500', 'text-white', 'shadow-md');
          b.classList.add('bg-white', 'dark:bg-gray-700', 'text-gray-700', 'dark:text-gray-300');
        });

        btn.classList.add('bg-primary-500', 'text-white', 'shadow-md');
        btn.classList.remove('bg-white', 'dark:bg-gray-700', 'text-gray-700', 'dark:text-gray-300');

        this.renderFiles();
      });
    });

    // Listen for auth changes
    Auth.onAuthChange(() => {
      this.loadFiles();
      this.renderFiles();
    });
  },

  /**
   * Handle uploaded files
   */
  handleFiles(files) {
    if (files.length === 0) return;

    files.forEach(file => {
      // Check file size (max 10MB for localStorage simulation)
      if (file.size > 10 * 1024 * 1024) {
        Toast.show(`${file.name} is too large (max 10MB)`, 'warning');
        return;
      }

      const fileData = {
        id: Date.now() + Math.random(),
        name: file.name,
        type: file.type,
        size: file.size,
        category: this.detectCategory(file.name),
        uploadedAt: new Date().toISOString()
      };

      this.files.unshift(fileData);
    });

    this.saveFiles();
    this.renderFiles();

    Toast.show(`${files.length} file(s) uploaded!`, 'success');
  },

  /**
   * Detect file category from filename
   */
  detectCategory(filename) {
    const lower = filename.toLowerCase();
    
    if (lower.includes('note') || lower.includes('lecture')) return 'notes';
    if (lower.includes('slide') || lower.includes('ppt') || lower.includes('presentation')) return 'slides';
    if (lower.includes('book') || lower.includes('textbook') || lower.endsWith('.pdf')) return 'books';
    if (lower.includes('assignment') || lower.includes('homework') || lower.includes('exercise')) return 'assignments';
    
    return 'notes'; // Default
  },

  /**
   * Delete file
   */
  deleteFile(fileId) {
    if (!confirm('Delete this file?')) return;

    this.files = this.files.filter(f => f.id !== fileId);
    this.saveFiles();
    this.renderFiles();

    Toast.show('File deleted', 'info');
  },

  /**
   * Download file (simulated)
   */
  downloadFile(fileId) {
    const file = this.files.find(f => f.id === fileId);
    if (file) {
      Toast.show(`Downloading ${file.name}...`, 'info');
      
      // In a real app, this would trigger actual download
      // For now, just show a message
      setTimeout(() => {
        Toast.show('Download complete!', 'success');
      }, 1000);
    }
  },

  /**
   * Render files grid
   */
  renderFiles() {
    const grid = document.getElementById('materialsGrid');
    if (!grid) return;

    let filteredFiles = this.files;

    // Apply filter
    if (this.currentFilter !== 'all') {
      filteredFiles = this.files.filter(f => f.category === this.currentFilter);
    }

    if (filteredFiles.length === 0) {
      grid.innerHTML = `
        <div class="col-span-full text-center py-12 text-gray-500 dark:text-gray-400">
          <div class="text-6xl mb-4">📁</div>
          <p class="text-sm">No materials found</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = '';

    filteredFiles.forEach(file => {
      const fileEl = this.createFileElement(file);
      grid.appendChild(fileEl);
    });
  },

  /**
   * Create file element
   */
  createFileElement(file) {
    const categoryColors = {
      notes: 'border-blue-500 bg-blue-50 dark:bg-blue-900/20',
      slides: 'border-purple-500 bg-purple-50 dark:bg-purple-900/20',
      books: 'border-green-500 bg-green-50 dark:bg-green-900/20',
      assignments: 'border-orange-500 bg-orange-50 dark:bg-orange-900/20'
    };

    const categoryIcons = {
      notes: '📝',
      slides: '📊',
      books: '📚',
      assignments: '📋'
    };

    const div = document.createElement('div');
    div.className = `glass rounded-xl p-6 border-l-4 ${categoryColors[file.category]} hover:shadow-lg transition-all duration-200 cursor-pointer`;

    div.innerHTML = `
      <div class="flex items-start justify-between mb-3">
        <span class="text-4xl">${categoryIcons[file.category]}</span>
        <div class="flex gap-2">
          <button class="download-file w-8 h-8 rounded-lg bg-green-100 hover:bg-green-200 dark:bg-green-900/30 dark:hover:bg-green-900/50 text-green-600 flex items-center justify-center transition-colors">
            ⬇️
          </button>
          <button class="delete-file w-8 h-8 rounded-lg bg-red-100 hover:bg-red-200 dark:bg-red-900/30 dark:hover:bg-red-900/50 text-red-600 flex items-center justify-center transition-colors">
            🗑
          </button>
        </div>
      </div>
      <h4 class="text-sm font-semibold text-gray-800 dark:text-white mb-2 truncate" title="${Utils.escapeHtml(file.name)}">
        ${Utils.escapeHtml(file.name)}
      </h4>
      <div class="flex items-center justify-between text-xs text-gray-600 dark:text-gray-400">
        <span class="px-2 py-1 bg-white dark:bg-gray-700 rounded-full capitalize">${file.category}</span>
        <span>${this.formatFileSize(file.size)}</span>
      </div>
      <p class="text-xs text-gray-500 dark:text-gray-400 mt-2">
        Uploaded ${Utils.formatDate(file.uploadedAt)}
      </p>
    `;

    // Bind handlers
    const downloadBtn = div.querySelector('.download-file');
    downloadBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.downloadFile(file.id);
    });

    const deleteBtn = div.querySelector('.delete-file');
    deleteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.deleteFile(file.id);
    });

    return div;
  },

  /**
   * Format file size
   */
  formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }
};

window.Materials = Materials;
console.log('✅ Materials loaded');
