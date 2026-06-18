/**
 * MoodMate - Tasks System
 * Task management with priorities, filters, completion tracking
 */

const Tasks = {
  tasks: [],
  currentFilter: 'all',

  /**
   * Initialize Tasks
   */
  init() {
    console.log('✅ Initializing Tasks...');
    this.loadTasks();
    this.bindHandlers();
    this.renderTasks();
    console.log('✓ Tasks initialized');
  },

  /**
   * Get storage key
   */
  getStorageKey() {
    return Auth.isAuthenticated() 
      ? `mm_tasks_${Auth.getCurrentUser().email}` 
      : 'mm_tasks_guest';
  },

  /**
   * Load tasks from storage
   */
  loadTasks() {
    const stored = localStorage.getItem(this.getStorageKey());
    if (stored) {
      try {
        this.tasks = JSON.parse(stored);
      } catch (e) {
        console.error('Failed to load tasks:', e);
        this.tasks = [];
      }
    }
  },

  /**
   * Save tasks to storage
   */
  saveTasks() {
    localStorage.setItem(this.getStorageKey(), JSON.stringify(this.tasks));
  },

  /**
   * Bind all handlers
   */
  bindHandlers() {
    // Add task
    const addBtn = document.getElementById('addTaskBtn');
    const taskInput = document.getElementById('taskInput');

    if (addBtn) {
      addBtn.addEventListener('click', () => this.addTask());
    }

    if (taskInput) {
      taskInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          this.addTask();
        }
      });
    }

    // Clear completed
    const clearBtn = document.getElementById('clearCompletedBtn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => this.clearCompleted());
    }

    // Filter buttons
    const filterBtns = document.querySelectorAll('.task-filter');
    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const filter = btn.getAttribute('data-filter');
        this.currentFilter = filter;

        // Update active state
        filterBtns.forEach(b => {
          b.classList.remove('bg-primary-500', 'text-white', 'shadow-md');
          b.classList.add('bg-white', 'dark:bg-gray-700', 'text-gray-700', 'dark:text-gray-300');
        });

        btn.classList.add('bg-primary-500', 'text-white', 'shadow-md');
        btn.classList.remove('bg-white', 'dark:bg-gray-700', 'text-gray-700', 'dark:text-gray-300');

        this.renderTasks();
      });
    });

    // Listen for auth changes
    Auth.onAuthChange(() => {
      this.loadTasks();
      this.renderTasks();
    });
  },

  /**
   * Add new task
   */
  addTask() {
    const taskInput = document.getElementById('taskInput');
    const prioritySelect = document.getElementById('taskPriority');

    const title = taskInput?.value.trim();
    const priority = prioritySelect?.value || 'medium';

    if (!title) {
      Toast.show('Please enter a task', 'warning');
      return;
    }

    const task = {
      id: Date.now() + Math.random(),
      title,
      priority,
      completed: false,
      createdAt: new Date().toISOString()
    };

    this.tasks.unshift(task);
    this.saveTasks();
    this.renderTasks();

    // Clear input
    taskInput.value = '';
    if (prioritySelect) prioritySelect.value = 'medium';

    Toast.show('Task added!', 'success');
  },

  /**
   * Toggle task completion
   */
  toggleTask(taskId) {
    const task = this.tasks.find(t => t.id === taskId);
    if (task) {
      task.completed = !task.completed;
      task.completedAt = task.completed ? new Date().toISOString() : null;
      this.saveTasks();
      this.renderTasks();
    }
  },

  /**
   * Delete task
   */
  deleteTask(taskId) {
    if (!confirm('Delete this task?')) return;

    this.tasks = this.tasks.filter(t => t.id !== taskId);
    this.saveTasks();
    this.renderTasks();

    Toast.show('Task deleted', 'info');
  },

  /**
   * Clear completed tasks
   */
  clearCompleted() {
    const completedCount = this.tasks.filter(t => t.completed).length;

    if (completedCount === 0) {
      Toast.show('No completed tasks', 'info');
      return;
    }

    if (!confirm(`Clear ${completedCount} completed task(s)?`)) return;

    this.tasks = this.tasks.filter(t => !t.completed);
    this.saveTasks();
    this.renderTasks();

    Toast.show(`${completedCount} task(s) cleared!`, 'success');
  },

  /**
   * Render tasks list
   */
  renderTasks() {
    const tasksList = document.getElementById('tasksList');
    if (!tasksList) return;

    let filteredTasks = this.tasks;

    // Apply filters
    if (this.currentFilter === 'active') {
      filteredTasks = this.tasks.filter(t => !t.completed);
    } else if (this.currentFilter === 'completed') {
      filteredTasks = this.tasks.filter(t => t.completed);
    } else if (this.currentFilter === 'high') {
      filteredTasks = this.tasks.filter(t => t.priority === 'high' && !t.completed);
    }

    if (filteredTasks.length === 0) {
      tasksList.innerHTML = `
        <div class="text-center py-12 text-gray-500 dark:text-gray-400">
          <div class="text-6xl mb-4">✅</div>
          <p class="text-sm">No tasks found</p>
        </div>
      `;
      return;
    }

    tasksList.innerHTML = '';

    filteredTasks.forEach(task => {
      const taskEl = this.createTaskElement(task);
      tasksList.appendChild(taskEl);
    });
  },

  /**
   * Create task element
   */
  createTaskElement(task) {
    const priorityColors = {
      high: 'border-red-500 bg-red-50 dark:bg-red-900/20',
      medium: 'border-yellow-500 bg-yellow-50 dark:bg-yellow-900/20',
      low: 'border-green-500 bg-green-50 dark:bg-green-900/20'
    };

    const priorityIcons = {
      high: '🔴',
      medium: '🟡',
      low: '🟢'
    };

    const div = document.createElement('div');
    div.className = `glass rounded-xl p-4 border-l-4 ${priorityColors[task.priority]} ${task.completed ? 'opacity-60' : ''} transition-all duration-200 hover:shadow-md`;

    div.innerHTML = `
      <div class="flex items-start gap-3">
        <input 
          type="checkbox" 
          ${task.completed ? 'checked' : ''} 
          class="task-checkbox w-5 h-5 rounded text-primary-600 mt-1 cursor-pointer flex-shrink-0"
        />
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-2 mb-1 flex-wrap">
            <span class="text-lg flex-shrink-0">${priorityIcons[task.priority]}</span>
            <h4 class="text-sm font-semibold ${task.completed ? 'line-through text-gray-500 dark:text-gray-400' : 'text-gray-800 dark:text-white'} break-words flex-1">
              ${Utils.escapeHtml(task.title)}
            </h4>
            <span class="px-2 py-0.5 text-xs font-medium rounded-full capitalize flex-shrink-0 ${this.getPriorityBadge(task.priority)}">
              ${task.priority}
            </span>
          </div>
          <p class="text-xs text-gray-600 dark:text-gray-400">
            Created ${Utils.formatDate(task.createdAt)}
            ${task.completedAt ? ` • Completed ${Utils.formatTime(task.completedAt)}` : ''}
          </p>
        </div>
        <button class="delete-task w-8 h-8 rounded-lg bg-red-100 hover:bg-red-200 dark:bg-red-900/30 dark:hover:bg-red-900/50 text-red-600 transition-colors flex-shrink-0">
          🗑
        </button>
      </div>
    `;

    // Bind handlers
    const checkbox = div.querySelector('.task-checkbox');
    checkbox.addEventListener('change', () => this.toggleTask(task.id));

    const deleteBtn = div.querySelector('.delete-task');
    deleteBtn.addEventListener('click', () => this.deleteTask(task.id));

    return div;
  },

  /**
   * Get priority badge classes
   */
  getPriorityBadge(priority) {
    const badges = {
      high: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
      medium: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
      low: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
    };
    return badges[priority] || badges.medium;
  }
};

window.Tasks = Tasks;
console.log('✅ Tasks loaded');
