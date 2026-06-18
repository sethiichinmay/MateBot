/**
 * MoodMate - Planner/Calendar System
 * Events, calendar view, categories, import/export
 */

const Planner = {
  events: [],
  currentDate: new Date(),
  currentCategory: 'all',
  showListView: true,

  /**
   * Initialize planner
   */
  init() {
    console.log('📅 Initializing Planner...');
    this.loadEvents();
    this.bindHandlers();
    
    // Small delay for DOM readiness
    setTimeout(() => {
      this.renderCalendar();
      this.renderEventsList();
    }, 100);
    
    console.log('✓ Planner initialized');
  },

  /**
   * Get storage key
   */
  getStorageKey() {
    return Auth.isAuthenticated() 
      ? `mm_planner_${Auth.getCurrentUser().email}` 
      : 'mm_planner_guest';
  },

  /**
   * Load events from storage
   */
  loadEvents() {
    const stored = localStorage.getItem(this.getStorageKey());
    if (stored) {
      try {
        this.events = JSON.parse(stored);
      } catch (e) {
        console.error('Failed to load events:', e);
        this.events = [];
      }
    }
  },

  /**
   * Save events to storage
   */
  saveEvents() {
    localStorage.setItem(this.getStorageKey(), JSON.stringify(this.events));
  },

  /**
   * Bind all planner handlers
   */
  bindHandlers() {
    // Add event
    const addBtn = document.getElementById('addEventBtn');
    if (addBtn) addBtn.addEventListener('click', () => this.addEvent());

    // Export
    const exportBtn = document.getElementById('plannerExportBtn');
    if (exportBtn) exportBtn.addEventListener('click', () => this.exportEvents());

    // Import
    const importBtn = document.getElementById('plannerImportBtn');
    if (importBtn) importBtn.addEventListener('click', () => this.importEvents());

    // Today
    const todayBtn = document.getElementById('plannerTodayBtn');
    if (todayBtn) todayBtn.addEventListener('click', () => this.goToToday());

    // Toggle list
    const toggleBtn = document.getElementById('plannerToggleListBtn');
    if (toggleBtn) toggleBtn.addEventListener('click', () => this.toggleListView());

    // Month navigation
    const prevBtn = document.getElementById('prevMonthBtn');
    const nextBtn = document.getElementById('nextMonthBtn');
    
    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        this.currentDate.setMonth(this.currentDate.getMonth() - 1);
        this.renderCalendar();
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        this.currentDate.setMonth(this.currentDate.getMonth() + 1);
        this.renderCalendar();
      });
    }

    // Category filters
    const filterBtns = document.querySelectorAll('.category-filter');
    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const category = btn.getAttribute('data-category');
        this.currentCategory = category;

        // Update active state
        filterBtns.forEach(b => {
          b.classList.remove('bg-primary-500', 'text-white', 'shadow-md');
          b.classList.add('bg-white', 'dark:bg-gray-700', 'text-gray-700', 'dark:text-gray-300');
        });

        btn.classList.add('bg-primary-500', 'text-white', 'shadow-md');
        btn.classList.remove('bg-white', 'dark:bg-gray-700', 'text-gray-700', 'dark:text-gray-300');

        this.renderEventsList();
      });
    });

    // Auto-set current date
    const dateInput = document.getElementById('eventDate');
    if (dateInput) {
      const now = new Date();
      now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
      dateInput.value = now.toISOString().slice(0, 16);
    }

    // Listen for auth changes
    Auth.onAuthChange(() => {
      this.loadEvents();
      this.renderCalendar();
      this.renderEventsList();
    });
  },

  /**
   * Add new event
   */
  addEvent() {
    const titleInput = document.getElementById('eventTitle');
    const dateInput = document.getElementById('eventDate');
    const categorySelect = document.getElementById('eventCategory');

    const title = titleInput?.value.trim();
    const date = dateInput?.value;
    const category = categorySelect?.value || 'general';

    if (!title) {
      Toast.show('Enter event title', 'warning');
      return;
    }

    if (!date) {
      Toast.show('Select date and time', 'warning');
      return;
    }

    const event = {
      id: Date.now() + Math.random(),
      title,
      date: new Date(date).toISOString(),
      category,
      completed: false,
      createdAt: new Date().toISOString()
    };

    this.events.push(event);
    this.saveEvents();
    this.renderCalendar();
    this.renderEventsList();

    // Clear form
    titleInput.value = '';
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    dateInput.value = now.toISOString().slice(0, 16);

    Toast.show('Event added!', 'success');
  },

  /**
   * Delete event
   */
  deleteEvent(eventId) {
    if (!confirm('Delete this event?')) return;

    this.events = this.events.filter(e => e.id !== eventId);
    this.saveEvents();
    this.renderCalendar();
    this.renderEventsList();

    Toast.show('Event deleted', 'info');
  },

  /**
   * Toggle event completion
   */
  toggleEventComplete(eventId) {
    const event = this.events.find(e => e.id === eventId);
    if (event) {
      event.completed = !event.completed;
      this.saveEvents();
      this.renderCalendar();
      this.renderEventsList();
    }
  },

  /**
   * Render calendar
   */
  renderCalendar() {
    const monthDisplay = document.getElementById('currentMonth');
    const calendarDays = document.getElementById('calendarDays');

    if (!calendarDays) {
      console.warn('Calendar element not found');
      return;
    }

    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 
                        'July', 'August', 'September', 'October', 'November', 'December'];
    
    if (monthDisplay) {
      monthDisplay.textContent = `${monthNames[this.currentDate.getMonth()]} ${this.currentDate.getFullYear()}`;
    }

    calendarDays.innerHTML = '';

    const firstDay = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth(), 1);
    const lastDay = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth() + 1, 0);
    
    const firstDayOfWeek = firstDay.getDay();
    const daysInMonth = lastDay.getDate();

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Empty cells
    for (let i = 0; i < firstDayOfWeek; i++) {
      const emptyDay = document.createElement('div');
      emptyDay.className = 'aspect-square';
      calendarDays.appendChild(emptyDay);
    }

    // Days
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth(), day);
      const dateStr = date.toISOString().split('T')[0];
      
      const dayEl = document.createElement('div');
      dayEl.className = 'aspect-square p-2 rounded-lg border cursor-pointer transition-all duration-200 hover:shadow-md relative';
      
      const isToday = date.getTime() === today.getTime();
      
      if (isToday) {
        dayEl.classList.add('bg-primary-100', 'dark:bg-primary-900/30', 'border-primary-500', 'font-bold');
      } else {
        dayEl.classList.add('bg-white', 'dark:bg-gray-700/50', 'border-gray-200', 'dark:border-gray-600', 'hover:bg-gray-50');
      }

      const dayEvents = this.events.filter(e => {
        const eventDate = new Date(e.date);
        return eventDate.toISOString().split('T')[0] === dateStr;
      });

      dayEl.innerHTML = `
        <div class="text-sm ${isToday ? 'text-primary-700 dark:text-primary-300' : 'text-gray-700 dark:text-gray-300'}">${day}</div>
        ${dayEvents.length > 0 ? `
          <div class="absolute bottom-1 left-0 right-0 flex justify-center gap-1">
            ${dayEvents.slice(0, 3).map(e => `<div class="w-1.5 h-1.5 rounded-full ${this.getCategoryColor(e.category)}"></div>`).join('')}
            ${dayEvents.length > 3 ? `<div class="text-xs">+${dayEvents.length - 3}</div>` : ''}
          </div>
        ` : ''}
      `;

      dayEl.addEventListener('click', () => {
        if (dayEvents.length > 0) {
          Toast.show(`${dayEvents.length} event(s) on this day`, 'info');
        }
      });

      calendarDays.appendChild(dayEl);
    }
  },

  /**
   * Render events list
   */
  renderEventsList() {
    const eventsList = document.getElementById('eventsList');
    if (!eventsList) return;

    let filteredEvents = this.events;
    
    if (this.currentCategory !== 'all') {
      filteredEvents = this.events.filter(e => e.category === this.currentCategory);
    }

    filteredEvents.sort((a, b) => new Date(a.date) - new Date(b.date));

    if (filteredEvents.length === 0) {
      eventsList.innerHTML = `
        <div class="text-center py-8 text-gray-500 dark:text-gray-400">
          <div class="text-6xl mb-4">📅</div>
          <p class="text-sm">No events found</p>
        </div>
      `;
      return;
    }

    eventsList.innerHTML = '';

    filteredEvents.forEach(event => {
      const eventEl = this.createEventElement(event);
      eventsList.appendChild(eventEl);
    });
  },

  /**
   * Create event element
   */
  createEventElement(event) {
    const eventDate = new Date(event.date);
    const now = new Date();
    const isPast = eventDate < now;
    const isToday = eventDate.toDateString() === now.toDateString();

    const categoryColors = {
      homework: 'border-blue-500 bg-blue-50 dark:bg-blue-900/20',
      revision: 'border-green-500 bg-green-50 dark:bg-green-900/20',
      projects: 'border-purple-500 bg-purple-50 dark:bg-purple-900/20',
      exams: 'border-red-500 bg-red-50 dark:bg-red-900/20',
      general: 'border-gray-500 bg-gray-50 dark:bg-gray-900/20'
    };

    const categoryIcons = {
      homework: '📝',
      revision: '📚',
      projects: '💼',
      exams: '📊',
      general: '📌'
    };

    const div = document.createElement('div');
    div.className = `glass rounded-xl p-4 border-l-4 ${categoryColors[event.category]} ${event.completed ? 'opacity-60' : ''}`;

    div.innerHTML = `
      <div class="flex items-start gap-3">
        <input 
          type="checkbox" 
          ${event.completed ? 'checked' : ''} 
          class="w-5 h-5 rounded text-primary-600 mt-1 cursor-pointer"
        />
        <div class="flex-1">
          <div class="flex items-center gap-2 mb-1">
            <span class="text-lg">${categoryIcons[event.category]}</span>
            <h4 class="text-sm font-semibold ${event.completed ? 'line-through' : ''}">${Utils.escapeHtml(event.title)}</h4>
            ${isToday ? '<span class="px-2 py-0.5 bg-primary-500 text-white text-xs rounded-full">Today</span>' : ''}
            ${isPast && !event.completed ? '<span class="px-2 py-0.5 bg-red-500 text-white text-xs rounded-full">Overdue</span>' : ''}
          </div>
          <div class="flex gap-3 text-xs text-gray-600 dark:text-gray-400">
            <span>📅 ${Utils.formatDate(event.date)}</span>
            <span>🕐 ${Utils.formatTime(event.date)}</span>
          </div>
        </div>
        <button class="delete-event w-8 h-8 rounded-lg bg-red-100 hover:bg-red-200 text-red-600 transition-colors">🗑</button>
      </div>
    `;

    const checkbox = div.querySelector('input[type="checkbox"]');
    checkbox.addEventListener('change', () => this.toggleEventComplete(event.id));

    const deleteBtn = div.querySelector('.delete-event');
    deleteBtn.addEventListener('click', () => this.deleteEvent(event.id));

    return div;
  },

  /**
   * Get category color
   */
  getCategoryColor(category) {
    const colors = {
      homework: 'bg-blue-500',
      revision: 'bg-green-500',
      projects: 'bg-purple-500',
      exams: 'bg-red-500',
      general: 'bg-gray-500'
    };
    return colors[category] || colors.general;
  },

  /**
   * Go to today
   */
  goToToday() {
    this.currentDate = new Date();
    this.renderCalendar();
    Toast.show('Jumped to today', 'success');
  },

  /**
   * Toggle list view
   */
  toggleListView() {
    const eventsList = document.getElementById('eventsList');
    const toggleBtn = document.getElementById('plannerToggleListBtn');
    
    if (eventsList) {
      this.showListView = !this.showListView;
      eventsList.parentElement.classList.toggle('hidden');
      
      if (toggleBtn) {
        toggleBtn.textContent = this.showListView ? '📋 Hide List' : '📋 Show List';
      }
    }
  },

  /**
   * Export events
   */
  exportEvents() {
    if (this.events.length === 0) {
      Toast.show('No events to export', 'warning');
      return;
    }

    const dataStr = JSON.stringify(this.events, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `planner-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);

    Toast.show('Events exported!', 'success');
  },

  /**
   * Import events
   */
  importEvents() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const imported = JSON.parse(event.target.result);
          
          if (!Array.isArray(imported)) {
            throw new Error('Invalid format');
          }

          this.events = [...this.events, ...imported];
          this.saveEvents();
          this.renderCalendar();
          this.renderEventsList();

          Toast.show(`Imported ${imported.length} events!`, 'success');
        } catch (error) {
          Toast.show('Import failed: Invalid file', 'error');
        }
      };

      reader.readAsText(file);
    };

    input.click();
  }
};

window.Planner = Planner;
console.log('✅ Planner loaded');
