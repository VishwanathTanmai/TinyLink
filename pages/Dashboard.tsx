
import React, { useEffect, useState, useCallback } from 'react';
import { Navbar } from '../components/Navbar';
import { CreateLinkForm } from '../components/CreateLinkForm';
import { LinkData } from '../types';
import { LinkService } from '../services/linkService';
import { Trash2, BarChart2, ExternalLink, Copy, Check, Link as LinkIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { Button } from '../components/Button';

export const Dashboard: React.FC = () => {
  const [links, setLinks] = useState<LinkData[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const fetchLinks = useCallback(async () => {
    try {
      const res = await LinkService.getAll();
      if (res.data) {
        setLinks(res.data);
      }
    } catch (error) {
      console.error("Failed to fetch links", error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial fetch + Polling for real-time updates
  useEffect(() => {
    fetchLinks();
    
    // Poll every 2 seconds to update click counts in real-time
    const interval = setInterval(() => {
      fetchLinks();
    }, 2000);

    return () => clearInterval(interval);
  }, [fetchLinks]);

  const handleDelete = async (code: string) => {
    if (!window.confirm('Are you sure you want to delete this link? This action cannot be undone.')) return;
    
    setDeleting(code);
    try {
      await LinkService.delete(code);
      setLinks(prev => prev.filter(l => l.code !== code));
    } catch (error) {
      alert('Failed to delete');
    } finally {
      setDeleting(null);
    }
  };

  const handleCopy = (code: string) => {
    const url = `${window.location.origin}/#/r/${code}`;
    navigator.clipboard.writeText(url);
    setCopied(code);
    setTimeout(() => setCopied(null), 2000);
  };

  const onLinkCreated = (newLink: LinkData) => {
    setLinks(prev => [newLink, ...prev]);
  };

  // Stats Calculation
  const totalLinks = links.length;
  const totalClicks = links.reduce((acc, curr) => acc + curr.total_clicks, 0);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-slate-500 mt-2">Manage your links and view performance analytics.</p>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex items-center gap-4">
            <div className="p-3 bg-indigo-50 text-indigo-600 rounded-lg">
              <LinkIcon className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Total Links Created</p>
              <p className="text-2xl font-bold text-slate-900">{totalLinks}</p>
            </div>
          </div>
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex items-center gap-4">
            <div className="p-3 bg-green-50 text-green-600 rounded-lg">
              <BarChart2 className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Total Clicks Tracked</p>
              <p className="text-2xl font-bold text-slate-900">{totalClicks}</p>
            </div>
          </div>
        </div>

        <CreateLinkForm onSuccess={onLinkCreated} />

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/50">
            <h3 className="font-semibold text-slate-900">Your Links ({links.length})</h3>
          </div>

          {loading ? (
             <div className="p-12 flex justify-center">
                <div className="animate-spin h-8 w-8 border-4 border-indigo-500 border-t-transparent rounded-full"></div>
             </div>
          ) : links.length === 0 ? (
             <div className="p-12 text-center">
               <div className="mx-auto h-12 w-12 text-slate-300 mb-3">
                 <ExternalLink className="h-full w-full" />
               </div>
               <p className="text-slate-500 font-medium">No links created yet</p>
               <p className="text-slate-400 text-sm mt-1">Use the form above to create your first short link.</p>
             </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Short Link</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Destination</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Clicks</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Created</th>
                    <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-200">
                  {links.map((link) => (
                    <tr key={link.code} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div className="flex flex-col">
                            <a 
                              href={`${window.location.origin}/#/r/${link.code}`}
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="flex items-center gap-1 font-medium text-indigo-600 text-sm hover:text-indigo-800 hover:underline transition-colors"
                              title="Open short link"
                            >
                              /{link.code}
                              <ExternalLink className="h-3 w-3 opacity-50" />
                            </a>
                          </div>
                          
                          <div className="flex items-center">
                            <button 
                              onClick={() => handleCopy(link.code)}
                              className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-md transition-all"
                              title="Copy to clipboard"
                            >
                              {copied === link.code ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
                            </button>
                            {copied === link.code && (
                              <span className="ml-1 text-xs font-medium text-green-600 animate-pulse">Copied!</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="max-w-xs truncate text-sm text-slate-600 group relative cursor-help">
                           <span className="border-b border-dotted border-slate-300">{link.url}</span>
                           {/* Tooltip */}
                           <div className="absolute left-0 bottom-full mb-2 hidden group-hover:block z-10">
                              <div className="bg-slate-800 text-white text-xs rounded px-2 py-1 shadow-lg max-w-md break-all">
                                {link.url}
                              </div>
                           </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-800 transition-all duration-300">
                          {link.total_clicks} clicks
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                        {formatDistanceToNow(new Date(link.created_at), { addSuffix: true })}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium flex justify-end gap-2">
                        <Link 
                          to={`/analytics/${link.code}`}
                          className="text-slate-400 hover:text-indigo-600 transition-colors p-2 rounded-full hover:bg-indigo-50"
                          title="View Analytics"
                        >
                          <BarChart2 className="h-5 w-5" />
                        </Link>
                        <button 
                          onClick={() => handleDelete(link.code)}
                          className="text-slate-400 hover:text-red-600 transition-colors p-2 rounded-full hover:bg-red-50"
                          title="Delete Link"
                          disabled={deleting === link.code}
                        >
                          {deleting === link.code ? (
                            <div className="h-5 w-5 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <Trash2 className="h-5 w-5" />
                          )}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
