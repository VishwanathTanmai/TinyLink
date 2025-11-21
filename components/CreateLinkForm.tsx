
import React, { useState, useEffect } from 'react';
import { LinkService } from '../services/linkService';
import { LinkData } from '../types';
import { Button } from './Button';
import { Link as LinkIcon, Wand2, AlertCircle, CheckCircle2, Globe, Loader2, XCircle, Image as ImageIcon, Calendar } from 'lucide-react';

interface Props {
  onSuccess: (link: LinkData) => void;
}

interface UrlPreview {
  title?: string;
  image?: string;
  description?: string;
  logo?: string;
  loading: boolean;
  error?: boolean;
}

export const CreateLinkForm: React.FC<Props> = ({ onSuccess }) => {
  const [url, setUrl] = useState('');
  const [code, setCode] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [loading, setLoading] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [preview, setPreview] = useState<UrlPreview>({ loading: false });

  // Validate Code Pattern
  useEffect(() => {
    if (!code) {
      setCodeError(null);
      return;
    }
    
    const isValid = /^[a-zA-Z0-9-_]+$/.test(code);
    if (!isValid) {
      setCodeError('Only letters, numbers, hyphens, and underscores allowed.');
    } else {
      setCodeError(null);
    }
  }, [code]);

  // Fetch URL Preview
  useEffect(() => {
    if (!url) {
      setPreview({ loading: false });
      setUrlError(null);
      return;
    }

    // Simple URL validation before fetching
    try {
      new URL(url);
      if (urlError) setUrlError(null);
    } catch {
      setPreview({ loading: false });
      return; 
    }

    const timer = setTimeout(async () => {
      setPreview(prev => ({ ...prev, loading: true, error: false }));
      try {
        // Using Microlink API for preview
        const response = await fetch(`https://api.microlink.io/?url=${encodeURIComponent(url)}&palette=true`);
        const data = await response.json();
        
        if (data.status === 'success') {
          setPreview({
            loading: false,
            title: data.data.title,
            description: data.data.description,
            image: data.data.image?.url,
            logo: data.data.logo?.url
          });
        } else {
          setPreview({ loading: false, error: true });
        }
      } catch (err) {
        setPreview({ loading: false, error: true });
      }
    }, 800); // Debounce 800ms

    return () => clearTimeout(timer);
  }, [url]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Reset
    setUrlError(null);
    setGlobalError(null);
    let hasError = false;

    // Client-side URL validation
    try {
        new URL(url);
    } catch {
        setUrlError("Please enter a valid URL (e.g., https://example.com)");
        hasError = true;
    }
    
    if (codeError) hasError = true;

    if (hasError) return;
    
    setLoading(true);
    setSuccessMsg(null);

    try {
      const res = await LinkService.create({ 
        url, 
        code: code.trim() || undefined,
        expires_at: expiresAt || null
      });

      if (res.status === 200 && res.data) {
        onSuccess(res.data);
        setSuccessMsg(`Successfully shortened to /${res.data.code}`);
        setUrl('');
        setCode('');
        setExpiresAt('');
        setPreview({ loading: false });
        
        // Clear success message after 3s
        setTimeout(() => setSuccessMsg(null), 3000);
      } else {
         if (res.status === 409) {
             setCodeError('This custom code is already in use. Please choose another.');
         } else if (res.status === 400 && res.error?.toLowerCase().includes('url')) {
             setUrlError(res.error || 'Invalid URL');
         } else {
             setGlobalError(res.error || 'Failed to create link');
         }
      }

    } catch (err: any) {
      setGlobalError(err.message || 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-8">
      <div className="flex items-center gap-2 mb-4">
        <Wand2 className="text-indigo-600 h-5 w-5" />
        <h2 className="text-lg font-semibold text-slate-900">Create New Link</h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Global Error Banner */}
        {globalError && (
          <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 p-3 rounded-lg border border-red-100">
            <XCircle className="h-4 w-4" />
            {globalError}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* URL Input */}
          <div className="md:col-span-12">
            <label htmlFor="url" className="block text-sm font-medium text-slate-700 mb-1">
              Destination URL
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <LinkIcon className="h-4 w-4 text-slate-400" />
              </div>
              <input
                type="url"
                id="url"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className={`block w-full pl-10 pr-3 py-2.5 border rounded-lg focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm transition-shadow ${urlError ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : 'border-slate-300'}`}
                placeholder="https://example.com/very-long-url"
              />
            </div>
            {urlError && (
              <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                <AlertCircle className="h-3 w-3" />
                {urlError}
              </p>
            )}
          </div>

          {/* Code Input */}
          <div className="md:col-span-6">
            <label htmlFor="code" className="block text-sm font-medium text-slate-700 mb-1">
              Custom Code (Optional)
            </label>
            <div className="relative">
               <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 text-sm">
                /
              </span>
              <input
                type="text"
                id="code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className={`block w-full pl-6 pr-3 py-2.5 border rounded-lg focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm transition-shadow ${codeError ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : 'border-slate-300'}`}
                placeholder="alias"
                maxLength={20}
              />
            </div>
            {codeError && (
              <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                 <AlertCircle className="h-3 w-3" />
                 {codeError}
              </p>
            )}
          </div>

          {/* Expiration Input */}
          <div className="md:col-span-6">
            <label htmlFor="expiresAt" className="block text-sm font-medium text-slate-700 mb-1">
              Expiration Date (Optional)
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Calendar className="h-4 w-4 text-slate-400" />
              </div>
              <input
                type="datetime-local"
                id="expiresAt"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                min={new Date().toISOString().slice(0, 16)}
                className="block w-full pl-10 pr-3 py-2.5 border border-slate-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm transition-shadow"
              />
            </div>
          </div>
        </div>

        {/* URL Preview Card */}
        {(url && (preview.loading || preview.title)) && !urlError && (
           <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden transition-all animate-in fade-in slide-in-from-top-2 duration-300 mt-2">
             {preview.loading ? (
               <div className="p-4 flex items-center gap-3 text-slate-500 text-sm bg-slate-50/50">
                 <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
                 <span className="font-medium">Fetching link preview...</span>
               </div>
             ) : (
               <div className="flex flex-col sm:flex-row">
                 {/* Image Section */}
                 <div className="shrink-0 w-full sm:w-32 h-32 sm:h-auto bg-slate-100 relative border-b sm:border-b-0 sm:border-r border-slate-200">
                    {preview.image ? (
                        <img 
                          src={preview.image} 
                          alt="Preview" 
                          className="w-full h-full object-cover" 
                        />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-300 bg-slate-50">
                            <ImageIcon className="h-8 w-8" />
                        </div>
                    )}
                 </div>
                 
                 {/* Content Section */}
                 <div className="p-4 flex-1 min-w-0 flex flex-col justify-center">
                   <div className="flex items-center gap-2 mb-1.5">
                     {preview.logo ? (
                        <img src={preview.logo} className="h-4 w-4 rounded-sm" alt="" />
                     ) : (
                        <Globe className="h-4 w-4 text-slate-400" />
                     )}
                     <h4 className="text-sm font-semibold text-slate-900 truncate pr-4">{preview.title || new URL(url).hostname}</h4>
                   </div>
                   <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                     {preview.description || 'No description available for this link.'}
                   </p>
                   <div className="mt-2 text-xs text-slate-400 font-mono truncate flex items-center gap-1">
                     <LinkIcon className="h-3 w-3" />
                     {new URL(url).hostname}
                   </div>
                 </div>
               </div>
             )}
           </div>
        )}

        {/* Success Message */}
        {successMsg && (
          <div className="flex items-center gap-2 text-green-600 text-sm bg-green-50 p-3 rounded-lg border border-green-100">
            <CheckCircle2 className="h-4 w-4" />
            {successMsg}
          </div>
        )}

        <div className="flex justify-end">
          <Button type="submit" isLoading={loading} disabled={!!codeError || !!urlError || (!url)}>
            Shorten URL
          </Button>
        </div>
      </form>
    </div>
  );
};
