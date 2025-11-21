import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { LinkService } from '../services/linkService';
import { Loader2, AlertTriangle } from 'lucide-react';

export const RedirectHandler: React.FC = () => {
  const { code } = useParams<{ code: string }>();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleRedirect = async () => {
      if (!code) return;

      try {
        const url = await LinkService.trackClick(code);
        
        if (url) {
          // In a real backend, this is a 302. 
          // In SPA, we use window.location.replace to simulate it.
          window.location.replace(url);
        } else {
          setError('Link not found');
        }
      } catch (err) {
        setError('Failed to redirect');
      }
    };

    handleRedirect();
  }, [code]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="bg-white p-8 rounded-2xl shadow-lg max-w-md w-full text-center">
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
                <AlertTriangle className="h-6 w-6 text-red-600" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 mb-2">404 Not Found</h1>
            <p className="text-slate-600 mb-6">The short link you are trying to access does not exist or has been deleted.</p>
            <a href="/" className="text-indigo-600 font-medium hover:text-indigo-800 hover:underline">Go to Homepage</a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50">
      <Loader2 className="h-10 w-10 text-indigo-600 animate-spin mb-4" />
      <p className="text-slate-500 font-medium">Redirecting...</p>
    </div>
  );
};
