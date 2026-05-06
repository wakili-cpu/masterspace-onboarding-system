import React, { useState, useEffect } from 'react';
import { Sun, Moon, Monitor } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

function ThemeToggle() {
  const { theme, setThemeMode } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Avoid hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="flex items-center gap-1 bg-gray-200 dark:bg-gray-700 rounded-lg p-1">
        <div className="w-8 h-8"></div>
        <div className="w-8 h-8"></div>
        <div className="w-8 h-8"></div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-800 rounded-lg p-1 shadow-inner">
      <button
        onClick={() => setThemeMode('light')}
        className={`p-2 rounded-lg transition-all duration-200 ${
          theme === 'light' 
            ? 'bg-white dark:bg-gray-700 text-orange-500 shadow-md' 
            : 'text-gray-500 dark:text-gray-400 hover:text-orange-500 dark:hover:text-orange-400 hover:bg-gray-200 dark:hover:bg-gray-700'
        }`}
        title="Light Mode"
        aria-label="Switch to light mode"
      >
        <Sun className="w-4 h-4" />
      </button>
      
      <button
        onClick={() => setThemeMode('default')}
        className={`p-2 rounded-lg transition-all duration-200 ${
          theme === 'default' 
            ? 'bg-white dark:bg-gray-700 text-orange-500 shadow-md' 
            : 'text-gray-500 dark:text-gray-400 hover:text-orange-500 dark:hover:text-orange-400 hover:bg-gray-200 dark:hover:bg-gray-700'
        }`}
        title="System Default"
        aria-label="Use system default theme"
      >
        <Monitor className="w-4 h-4" />
      </button>
      
      <button
        onClick={() => setThemeMode('dark')}
        className={`p-2 rounded-lg transition-all duration-200 ${
          theme === 'dark' 
            ? 'bg-white dark:bg-gray-700 text-orange-500 shadow-md' 
            : 'text-gray-500 dark:text-gray-400 hover:text-orange-500 dark:hover:text-orange-400 hover:bg-gray-200 dark:hover:bg-gray-700'
        }`}
        title="Dark Mode"
        aria-label="Switch to dark mode"
      >
        <Moon className="w-4 h-4" />
      </button>
    </div>
  );
}

export default ThemeToggle;