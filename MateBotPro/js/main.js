/**
 * MoodMate - Main Initialization
 * Loads and initializes all modules
 */

(function() {
  'use strict';

  console.log('🚀 MoodMate Starting...');

  /**
   * Initialize all modules
   */
  function init() {
    try {
      console.log('🎯 Initializing MoodMate...');

      // Core systems (always load)
      Toast.init();
      
      // Initialize Gemini AI (Add your API key here)
      if (window.AI) {
        AI.init('AIzaSyBQYohMN-CucdDrF3vZ8J-ZZvWFun6AOqY'); // ← Replace with your actual Gemini API key
      }
      
      Auth.init();
      Navigation.init();
      Chat.init();

      // Initialize optional sections if they exist in HTML
      if (document.querySelector('[data-screen="planner"]')) {
        if (window.Planner) Planner.init();
      }

      if (document.querySelector('[data-screen="timer"]')) {
        if (window.Timer) Timer.init();
      }

      if (document.querySelector('[data-screen="motivation"]')) {
        if (window.Motivation) Motivation.init();
      }

      if (document.querySelector('[data-screen="tasks"]')) {
        if (window.Tasks) Tasks.init();
      }

      if (document.querySelector('[data-screen="materials"]')) {
        if (window.Materials) Materials.init();
      }

      if (document.querySelector('[data-screen="reports"]')) {
        if (window.Reports) Reports.init();
      }

      console.log('✅ MoodMate Ready!');
      Toast.show('MoodMate is ready!', 'success', 2000);

    } catch (error) {
      console.error('❌ Initialization failed:', error);
      alert('MoodMate failed to initialize. Check console for details.');
    }
  }

  // Initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Expose MoodMate API for debugging
  window.MoodMate = {
    Auth,
    Navigation,
    Chat,
    Planner: window.Planner,
    Timer: window.Timer,
    Motivation: window.Motivation,
    Tasks: window.Tasks,
    Materials: window.Materials,
    Reports: window.Reports,
    AI: window.AI,
    Toast,
    Utils,
    version: '1.0.0'
  };

  console.log('✅ MoodMate API exposed to window.MoodMate');

})();
