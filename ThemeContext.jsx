import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext();

export const useTheme = () => useContext(ThemeContext);

export const ThemeProvider = ({ children }) => {
  // Get initial theme from localStorage or system preference
  const getInitialTheme = () => {
    const savedTheme = localStorage.getItem('masterspace-theme');
    if (savedTheme && ['light', 'dark', 'default'].includes(savedTheme)) {
      return savedTheme;
    }
    return 'default';
  };

  const [theme, setTheme] = useState(getInitialTheme);

  // Apply theme to document
  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;
    
    // Remove existing theme classes
    root.classList.remove('dark-mode', 'light-mode');
    body.classList.remove('dark-mode', 'light-mode');
    
    // Apply current theme
    if (theme === 'dark') {
      root.classList.add('dark-mode');
      body.classList.add('dark-mode');
      body.style.backgroundColor = '#0f172a';
    } else if (theme === 'light') {
      root.classList.add('light-mode');
      body.classList.add('light-mode');
      body.style.backgroundColor = '#f8fafc';
    } else {
      // Default - follow system preference
      const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      if (systemPrefersDark) {
        root.classList.add('dark-mode');
        body.classList.add('dark-mode');
        body.style.backgroundColor = '#0f172a';
      } else {
        root.classList.add('light-mode');
        body.classList.add('light-mode');
        body.style.backgroundColor = '#f8fafc';
      }
    }
    
    // Save to localStorage
    localStorage.setItem('masterspace-theme', theme);
  }, [theme]);

  // Listen for system preference changes
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    
    const handleChange = () => {
      if (theme === 'default') {
        // Force re-apply default theme
        setTheme('default');
      }
    };
    
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [theme]);

  const setThemeMode = (mode) => {
    if (['light', 'dark', 'default'].includes(mode)) {
      setTheme(mode);
    }
  };

  const toggleTheme = () => {
    if (theme === 'light') {
      setThemeMode('dark');
    } else if (theme === 'dark') {
      setThemeMode('default');
    } else {
      setThemeMode('light');
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setThemeMode }}>
      {children}
    </ThemeContext.Provider>
  );
};