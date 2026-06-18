/**
 * MoodMate - Reports & Analytics System
 * Track progress, generate statistics, visualize data
 */

const Reports = {
  /**
   * Initialize Reports
   */
  init() {
    console.log('📊 Initializing Reports...');
    this.bindHandlers();
    this.updateStats();
    this.renderActivity();
    console.log('✓ Reports initialized');
  },

  /**
   * Bind handlers
   */
  bindHandlers() {
    // Export report button
    const exportBtn = document.getElementById('exportReportBtn');
    if (exportBtn) {
      exportBtn.addEventListener('click', () => this.exportReport());
    }

    // Listen for auth changes
    Auth.onAuthChange(() => {
      this.updateStats();
      this.renderActivity();
    });
  },

  /**
   * Update all statistics
   */
  updateStats() {
    this.updateStudyTime();
    this.updateTasksCompleted();
    this.updateStreak();
  },

  /**
   * Update study time stats
   */
  updateStudyTime() {
    const timer = window.Timer;
    if (!timer) return;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Today's minutes
    const todaySessions = timer.sessions.filter(s => {
      const sessionDate = new Date(s.completedAt);
      sessionDate.setHours(0, 0, 0, 0);
      return sessionDate.getTime() === today.getTime();
    });
    const todayMinutes = todaySessions.reduce((sum, s) => sum + s.duration, 0);

    // Week's minutes
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const weekSessions = timer.sessions.filter(s => new Date(s.completedAt) >= weekAgo);
    const weekMinutes = weekSessions.reduce((sum, s) => sum + s.duration, 0);

    // Update UI
    const todayEl = document.getElementById('reportTodayMinutes');
    const weekEl = document.getElementById('reportWeekMinutes');

    if (todayEl) todayEl.textContent = todayMinutes;
    if (weekEl) weekEl.textContent = weekMinutes;
  },

  /**
   * Update tasks completed
   */
  updateTasksCompleted() {
    const tasks = window.Tasks;
    if (!tasks) return;

    const completed = tasks.tasks.filter(t => t.completed).length;

    const tasksEl = document.getElementById('reportTasksCompleted');
    if (tasksEl) tasksEl.textContent = completed;
  },

  /**
   * Update study streak
   */
  updateStreak() {
    const timer = window.Timer;
    if (!timer || timer.sessions.length === 0) {
      const streakEl = document.getElementById('reportStreak');
      if (streakEl) streakEl.textContent = '0';
      return;
    }

    // Calculate streak
    let streak = 0;
    let currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);

    // Sort sessions by date
    const sortedSessions = [...timer.sessions].sort((a, b) => 
      new Date(b.completedAt) - new Date(a.completedAt)
    );

    // Check each day backwards
    for (let i = 0; i < 365; i++) {
      const dateStr = currentDate.toISOString().split('T')[0];
      
      const hasSession = sortedSessions.some(s => {
        const sessionDate = new Date(s.completedAt);
        sessionDate.setHours(0, 0, 0, 0);
        return sessionDate.toISOString().split('T')[0] === dateStr;
      });

      if (hasSession) {
        streak++;
        currentDate.setDate(currentDate.getDate() - 1);
      } else {
        // Only break if it's not today
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (currentDate.getTime() < today.getTime()) {
          break;
        }
        currentDate.setDate(currentDate.getDate() - 1);
      }
    }

    const streakEl = document.getElementById('reportStreak');
    if (streakEl) streakEl.textContent = streak;
  },

  /**
   * Render recent activity
   */
  renderActivity() {
    const activityDiv = document.getElementById('recentActivity');
    if (!activityDiv) return;

    const activities = this.collectActivities();

    if (activities.length === 0) {
      activityDiv.innerHTML = `
        <div class="text-center py-8 text-gray-500 dark:text-gray-400">
          <p class="text-sm">No activity yet. Start studying to see your progress!</p>
        </div>
      `;
      return;
    }

    activityDiv.innerHTML = '';

    activities.slice(0, 20).forEach(activity => {
      const div = document.createElement('div');
      div.className = `flex items-start gap-3 p-4 rounded-xl bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 hover:shadow-md transition-all duration-200`;

      div.innerHTML = `
        <span class="text-2xl flex-shrink-0">${activity.icon}</span>
        <div class="flex-1 min-w-0">
          <p class="text-sm font-medium text-gray-800 dark:text-white">${activity.title}</p>
          <p class="text-xs text-gray-600 dark:text-gray-400 mt-1">${activity.description}</p>
          <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">${Utils.formatDate(activity.timestamp)} at ${Utils.formatTime(activity.timestamp)}</p>
        </div>
      `;

      activityDiv.appendChild(div);
    });
  },

  /**
   * Collect all activities from different modules
   */
  collectActivities() {
    const activities = [];

    // Timer sessions
    if (window.Timer) {
      window.Timer.sessions.forEach(session => {
        activities.push({
          icon: '⏱️',
          title: `Completed ${session.duration}min focus session`,
          description: `Category: ${session.category}`,
          timestamp: session.completedAt,
          type: 'timer'
        });
      });
    }

    // Tasks completed
    if (window.Tasks) {
      window.Tasks.tasks.filter(t => t.completed && t.completedAt).forEach(task => {
        activities.push({
          icon: '✅',
          title: 'Completed task',
          description: task.title,
          timestamp: task.completedAt,
          type: 'task'
        });
      });
    }

    // Planner events
    if (window.Planner) {
      window.Planner.events.filter(e => e.completed).forEach(event => {
        activities.push({
          icon: '📅',
          title: 'Completed event',
          description: event.title,
          timestamp: event.completedAt || event.date,
          type: 'event'
        });
      });
    }

    // Mood logs
    if (window.Motivation) {
      window.Motivation.moodHistory.forEach(mood => {
        const moodIcons = {
          'very-bad': '😢',
          'bad': '😟',
          'okay': '😐',
          'good': '😊',
          'excellent': '😄'
        };
        activities.push({
          icon: moodIcons[mood.mood] || '😐',
          title: `Logged mood: ${mood.mood.replace('-', ' ')}`,
          description: mood.note || 'No note',
          timestamp: mood.timestamp,
          type: 'mood'
        });
      });
    }

    // Materials uploaded
    if (window.Materials) {
      window.Materials.files.forEach(file => {
        activities.push({
          icon: '📚',
          title: 'Uploaded material',
          description: file.name,
          timestamp: file.uploadedAt,
          type: 'material'
        });
      });
    }

    // Sort by timestamp (most recent first)
    return activities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  },

  /**
   * Export report
   */
  exportReport() {
    const activities = this.collectActivities();

    if (activities.length === 0) {
      Toast.show('No data to export', 'warning');
      return;
    }

    // Get stats
    const todayMinutes = document.getElementById('reportTodayMinutes')?.textContent || '0';
    const weekMinutes = document.getElementById('reportWeekMinutes')?.textContent || '0';
    const tasksCompleted = document.getElementById('reportTasksCompleted')?.textContent || '0';
    const streak = document.getElementById('reportStreak')?.textContent || '0';

    // Generate report
    let report = `# MoodMate Progress Report\n\n`;
    report += `Generated: ${new Date().toLocaleString()}\n\n`;
    report += `---\n\n`;
    report += `## Summary Statistics\n\n`;
    report += `- **Today's Study Time:** ${todayMinutes} minutes\n`;
    report += `- **This Week's Study Time:** ${weekMinutes} minutes\n`;
    report += `- **Tasks Completed:** ${tasksCompleted}\n`;
    report += `- **Study Streak:** ${streak} days\n\n`;
    report += `---\n\n`;
    report += `## Recent Activity (Last 20)\n\n`;

    activities.slice(0, 20).forEach((activity, index) => {
      report += `${index + 1}. **${activity.title}**\n`;
      report += `   - ${activity.description}\n`;
      report += `   - ${Utils.formatDate(activity.timestamp)} at ${Utils.formatTime(activity.timestamp)}\n\n`;
    });

    report += `---\n\n`;
    report += `*Generated by MoodMate - Your AI Study Companion*\n`;

    // Download as markdown
    const blob = new Blob([report], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `moodmate-report-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);

    Toast.show('Report exported!', 'success');
  }
};

window.Reports = Reports;
console.log('✅ Reports loaded');
