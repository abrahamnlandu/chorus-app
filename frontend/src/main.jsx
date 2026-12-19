import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { ActiviteProvider } from './context/ActiviteContext.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <ActiviteProvider>
          <App />
        </ActiviteProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#13223D',
              color: '#FBF5E3',
              border: '1px solid #1F3558',
              borderRadius: '14px',
              fontSize: '14px'
            },
            success: { iconTheme: { primary: '#7FC8A0', secondary: '#0A1426' } },
            error: { iconTheme: { primary: '#F5714F', secondary: '#0A1426' } }
          }}
        />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);