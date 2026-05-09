import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import reportWebVitals from './reportWebVitals';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();

// ── Frontend Security: Block dev tools, print, and other sensitive shortcuts ──
(function applySecurityRestrictions() {
    // Block right-click context menu
    document.addEventListener('contextmenu', (e) => {
        // Allow only on non-sensitive elements; block globally on PIN/password inputs
        if (e.target.type === 'password' || e.target.dataset?.secure === 'true') {
            e.preventDefault();
        }
    });

    // Block keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        const ctrl  = e.ctrlKey || e.metaKey;
        const shift = e.shiftKey;
        const key   = e.key;

        // Block Ctrl+S (save), Ctrl+P (print), Ctrl+U (view-source)
        if (ctrl && (key === 's' || key === 'p' || key === 'u')) {
            e.preventDefault(); return false;
        }
        // Block F12 (devtools)
        if (key === 'F12') {
            e.preventDefault(); return false;
        }
        // Block Ctrl+Shift+I (devtools)
        if (ctrl && shift && key === 'I') {
            e.preventDefault(); return false;
        }
        // Block Ctrl+Shift+J (console)
        if (ctrl && shift && key === 'J') {
            e.preventDefault(); return false;
        }
        // Block Print Screen key name (best effort)
        if (key === 'PrintScreen') {
            e.preventDefault(); return false;
        }

        // On password/PIN inputs: block copy, cut
        if (e.target.type === 'password') {
            if (ctrl && (key === 'c' || key === 'x' || key === 'a')) {
                e.preventDefault(); return false;
            }
        }
    });

    // Block copy on password inputs
    document.addEventListener('copy', (e) => {
        if (document.activeElement?.type === 'password') {
            e.preventDefault();
        }
    });

    // Block paste on password inputs that are PIN fields (have maxLength <= 6)
    document.addEventListener('paste', (e) => {
        const el = document.activeElement;
        if (el?.type === 'password' && el?.maxLength <= 6) {
            e.preventDefault();
        }
    });
})();
