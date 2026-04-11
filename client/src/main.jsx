import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import App from './App';
import './styles/index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            background: '#1e1b4b',
            color: '#e2e8f0',
            border: '1px solid #4f46e5',
            fontFamily: 'Noto Sans JP, sans-serif',
          },
          success: {
            iconTheme: { primary: '#a855f7', secondary: '#1e1b4b' },
          },
        }}
      />
    </BrowserRouter>
  </React.StrictMode>
);
