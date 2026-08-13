import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import AppErrorBoundary from './components/AppErrorBoundary.jsx';
import { SharedDataProvider } from './sharedData.jsx';
import './styles.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppErrorBoundary>
      <SharedDataProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </SharedDataProvider>
    </AppErrorBoundary>
  </React.StrictMode>
);
