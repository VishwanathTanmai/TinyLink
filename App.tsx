import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Dashboard } from './pages/Dashboard';
import { Stats } from './pages/Stats';
import { RedirectHandler } from './pages/RedirectHandler';

// Note: We use HashRouter because the environment might not support 
// history API rewriting (e.g., static file serving or simple buckets).
// In a full production environment with Nginx/Vercel, BrowserRouter is preferred.

const App: React.FC = () => {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        {/* Legacy Stats Route */}
        <Route path="/code/:code" element={<Navigate to="/analytics/:code" replace />} />
        {/* New Analytics Route */}
        <Route path="/analytics/:code" element={<Stats />} />
        {/* 
          Route for the actual short link redirection. 
          Usage: http://domain/#/r/my-code
        */}
        <Route path="/r/:code" element={<RedirectHandler />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
};

export default App;