
import React, { useEffect, useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { LinkService } from '../services/linkService';
import { LinkData } from '../types';
import { Navbar } from '../components/Navbar';
import { ArrowLeft, Calendar, Clock, MousePointer2, Globe, ExternalLink, Copy, Check, MapPin, Monitor, BarChart2, Smartphone, Loader2, Image as ImageIcon } from 'lucide-react';
import { format, subDays, isSameDay, parseISO } from 'date-fns';
import { XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, AreaChart, Area } from 'recharts';

interface UrlPreview {
  title?: string;
  image?: string;
  description?: string;
  logo?: string;
  loading: boolean;
  error?: boolean;
}

export const Stats: React.FC = () => {
  const { code } = useParams<{ code: string }>();
  const [link, setLink] = useState<LinkData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [preview, setPreview] = useState<UrlPreview>({ loading: true });

  // Fetch Link Data
  useEffect(() => {
    let isMounted = true;

    const fetchLink = async (isInitial = false) => {
      if (!code) return;
      try {
        const res = await LinkService.getByCode(code);
        if (!isMounted) return;

        if (res.status === 200 && res.data) {
          setLink(res.data);
        } else if (isInitial) {
          setError('Link not found');
        }
      } catch (err) {
        if (isMounted && isInitial) {
          setError('An error occurred while fetching stats');
        }
      } finally {
        if (isMounted && isInitial) {
          setLoading(false);
        }
      }
    };

    // Initial fetch
    fetchLink(true);

    // Poll every 3 seconds for real-time updates
    const interval = setInterval(() => fetchLink(false), 3000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [code]);

  // Fetch URL Preview (Link Content)
  useEffect(() => {
    if (!link?.url) return;

    const fetchPreview = async () => {
      setPreview(p => ({ ...p, loading: true }));
      try {
        const response = await fetch(`https://api.microlink.io/?url=${encodeURIComponent(link.url)}&palette=true`);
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
    };

    fetchPreview();
  }, [link?.url]);

  const handleCopy = () => {
    if (link) {
      const url = `${window.location.origin}/#/r/${link.code}`;
      navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Prepare chart data for the last 7 days
  const chartData = useMemo(() => {
    if (!link) return [];
    
    const days = [];
    const clicks = link.clicks || [];

    for (let i = 6; i >= 0; i--) {
      const date = subDays(new Date(), i);
      const dayClicks = clicks.filter(c => isSameDay(parseISO(c.timestamp), date));
      days.push({
        name: format(date, 'MMM d'),
        clicks: dayClicks.length
      });
    }
    return days;
  }, [link]);

  // Analytics aggregates
  const topCountries = useMemo(() => {
     if (!link?.clicks) return [];
     const counts: Record<string, number> = {};
     link.clicks.forEach(c => counts[c.country] = (counts[c.country] || 0) + 1);
     return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [link]);

  const topReferrers = useMemo(() => {
     if (!link?.clicks) return [];
     const counts: Record<string, number> = {};
     link.clicks.forEach(c => counts[c.referrer] = (counts[c.referrer] || 0) + 1);
     return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [link]);

  const topDevices = useMemo(() => {
     if (!link?.clicks) return [];
     const counts: Record<string, number> = {};
     link.clicks.forEach(c => {
       const dev = c.device || 'Desktop'; // Fallback for old data
       counts[dev] = (counts[dev] || 0) + 1;
     });
     return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [link]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-4 border-indigo-500 border-t-transparent rounded-full"></div>
      </div>
    );
  }

  if (error || !link) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <div className="max-w-7xl mx-auto px-4 py-20 text-center">
          <h2 className="text-2xl font-bold text-slate-900 mb-4">{error || "Link not found"}</h2>
          <Link to="/" className="text-indigo-600 font-medium hover:underline">Return to Dashboard</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="mb-6">
          <Link to="/" className="inline-flex items-center text-sm font-medium text-slate-500 hover:text-indigo-600 transition-colors">
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back to Dashboard
          </Link>
        </div>

        {/* Analytics Header Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden mb-8">
            <div className="bg-gradient-to-r from-indigo-600 to-indigo-700 px-8 py-8 text-white">
                <div className="flex flex-col md:flex-row gap-8">
                    
                    {/* Left: Link Info */}
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 text-indigo-200 text-sm font-medium mb-2">
                            <span className="uppercase tracking-wider">Analytics Report</span>
                            <span>•</span>
                            <span>Created {format(new Date(link.created_at), 'MMM d, yyyy')}</span>
                        </div>
                        
                        <div className="flex items-baseline gap-1 mb-4">
                          <span className="text-3xl md:text-4xl font-bold tracking-tight">/{link.code}</span>
                        </div>

                        <div className="flex flex-wrap gap-3">
                             <a 
                                href={`${window.location.origin}/#/r/${link.code}`} 
                                target="_blank" 
                                rel="noreferrer"
                                className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors font-medium text-sm backdrop-blur-sm"
                            >
                                <ExternalLink className="h-4 w-4" />
                                Visit Short Link
                            </a>
                            <button 
                                onClick={handleCopy}
                                className="flex items-center gap-2 px-4 py-2 bg-white text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors font-medium text-sm shadow-lg"
                            >
                                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                                {copied ? 'Copied!' : 'Copy Link'}
                            </button>
                        </div>
                    </div>

                    {/* Right: URL Content Preview */}
                    <div className="md:w-1/3 w-full">
                        <div className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20 overflow-hidden">
                            {preview.loading ? (
                                <div className="h-32 flex items-center justify-center text-indigo-100 gap-2">
                                    <Loader2 className="h-5 w-5 animate-spin" />
                                    <span className="text-sm">Loading preview...</span>
                                </div>
                            ) : preview.error ? (
                                <div className="h-32 flex flex-col items-center justify-center text-indigo-100 p-4 text-center">
                                    <Globe className="h-8 w-8 mb-2 opacity-50" />
                                    <p className="text-sm truncate w-full">{link.url}</p>
                                </div>
                            ) : (
                                <div className="flex flex-col">
                                    {preview.image && (
                                        <div className="h-32 w-full bg-slate-900/20 relative overflow-hidden">
                                            <img src={preview.image} alt="" className="w-full h-full object-cover opacity-90" />
                                        </div>
                                    )}
                                    <div className="p-4 bg-white/95 backdrop-blur-sm">
                                        <h4 className="text-sm font-bold text-slate-900 truncate mb-1">
                                            {preview.title || new URL(link.url).hostname}
                                        </h4>
                                        <p className="text-xs text-slate-500 line-clamp-2 mb-2">
                                            {preview.description || link.url}
                                        </p>
                                        <div className="flex items-center gap-2 text-xs text-slate-400">
                                            {preview.logo ? <img src={preview.logo} className="w-3 h-3 rounded-sm" alt="" /> : <Globe className="w-3 h-3" />}
                                            <span className="truncate">{new URL(link.url).hostname}</span>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Key Metrics Bar */}
            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-100 bg-white">
                <div className="p-6 flex items-center gap-4">
                    <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl ring-1 ring-indigo-100">
                        <MousePointer2 className="h-6 w-6" />
                    </div>
                    <div>
                        <p className="text-sm font-medium text-slate-500 uppercase tracking-wider text-xs">Total Clicks</p>
                        <p className="text-3xl font-bold text-slate-900">{link.total_clicks}</p>
                    </div>
                </div>
                <div className="p-6 flex items-center gap-4">
                    <div className="p-3 bg-purple-50 text-purple-600 rounded-xl ring-1 ring-purple-100">
                        <Clock className="h-6 w-6" />
                    </div>
                    <div>
                        <p className="text-sm font-medium text-slate-500 uppercase tracking-wider text-xs">Last Activity</p>
                        <p className="text-xl font-bold text-slate-900">
                            {link.last_clicked ? format(new Date(link.last_clicked), 'HH:mm, MMM d') : '-'}
                        </p>
                    </div>
                </div>
                 <div className="p-6 flex items-center gap-4">
                    <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl ring-1 ring-emerald-100">
                        <BarChart2 className="h-6 w-6" />
                    </div>
                    <div>
                        <p className="text-sm font-medium text-slate-500 uppercase tracking-wider text-xs">Conversion Rate</p>
                        <p className="text-xl font-bold text-slate-900">
                            100% <span className="text-xs text-slate-400 font-normal">(Redirects)</span>
                        </p>
                    </div>
                </div>
            </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Chart */}
            <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <div className="flex items-center justify-between mb-6">
                     <h3 className="text-lg font-bold text-slate-900">Engagement Over Time</h3>
                     <div className="flex items-center gap-2 text-sm text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
                        <Calendar className="h-3.5 w-3.5" />
                        Last 7 Days
                     </div>
                </div>
                
                <div className="h-80 w-full">
                    {link.total_clicks > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={chartData}>
                            <defs>
                                <linearGradient id="colorClicks" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.2}/>
                                <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                            <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} tickMargin={10} />
                            <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                            <Tooltip 
                                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                                cursor={{ stroke: '#4f46e5', strokeWidth: 1 }}
                            />
                            <Area type="monotone" dataKey="clicks" stroke="#4f46e5" fillOpacity={1} fill="url(#colorClicks)" strokeWidth={3} activeDot={{ r: 6, strokeWidth: 0 }} />
                        </AreaChart>
                    </ResponsiveContainer>
                    ) : (
                         <div className="h-full flex flex-col items-center justify-center text-slate-400 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                             <BarChart2 className="h-10 w-10 mb-2 opacity-20" />
                             <p className="text-sm">No click data available yet.</p>
                         </div>
                    )}
                </div>
            </div>

            {/* Sidebar Stats */}
            <div className="space-y-6">
                {/* Top Locations */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                    <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2 uppercase tracking-wider">
                        <MapPin className="h-4 w-4 text-indigo-500" /> Top Locations
                    </h3>
                    <div className="space-y-4">
                        {topCountries.length > 0 ? topCountries.map(([country, count]) => (
                            <div key={country} className="group">
                                <div className="flex items-center justify-between text-sm mb-1">
                                    <span className="text-slate-700 font-medium">{country}</span>
                                    <span className="text-slate-500">{count}</span>
                                </div>
                                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                                    <div className="h-full bg-indigo-500 rounded-full transition-all duration-500" style={{ width: `${(count / link.total_clicks) * 100}%` }}></div>
                                </div>
                            </div>
                        )) : (
                            <p className="text-sm text-slate-400 italic text-center py-4">No location data collected.</p>
                        )}
                    </div>
                </div>

                {/* Top Devices */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                    <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2 uppercase tracking-wider">
                        <Smartphone className="h-4 w-4 text-orange-500" /> Devices
                    </h3>
                    <div className="space-y-3">
                        {topDevices.length > 0 ? topDevices.map(([device, count]) => (
                            <div key={device} className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 transition-colors">
                                <div className="flex items-center gap-2">
                                    <div className={`w-2 h-2 rounded-full ${device === 'Desktop' ? 'bg-blue-400' : device === 'Mobile' ? 'bg-orange-400' : 'bg-purple-400'}`}></div>
                                    <span className="text-sm text-slate-600">{device}</span>
                                </div>
                                <span className="text-sm font-semibold text-slate-900">{Math.round((count / link.total_clicks) * 100)}%</span>
                            </div>
                        )) : (
                            <p className="text-sm text-slate-400 italic text-center py-4">No device data collected.</p>
                        )}
                    </div>
                </div>

                {/* Top Referrers */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                     <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2 uppercase tracking-wider">
                        <Monitor className="h-4 w-4 text-emerald-500" /> Sources
                    </h3>
                     <div className="space-y-3">
                        {topReferrers.length > 0 ? topReferrers.map(([referrer, count]) => (
                            <div key={referrer} className="flex items-center justify-between border-b border-slate-50 pb-2 last:border-0 last:pb-0">
                                <span className="text-sm text-slate-600 truncate max-w-[140px]" title={referrer}>{referrer}</span>
                                <span className="text-xs font-medium px-2 py-1 bg-slate-100 text-slate-600 rounded-full">{count}</span>
                            </div>
                        )) : (
                            <p className="text-sm text-slate-400 italic text-center py-4">No referrer data collected.</p>
                        )}
                    </div>
                </div>
            </div>
        </div>

        {/* Recent Activity Table */}
        <div className="mt-8 bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
                <h3 className="font-bold text-slate-900">Recent Traffic Log</h3>
                <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800">Live</span>
            </div>
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200">
                    <thead className="bg-slate-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Time</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Location</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Device</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Referrer</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-slate-200">
                        {link.clicks && link.clicks.length > 0 ? (
                            // Show last 10 clicks reversed
                            [...link.clicks].reverse().slice(0, 15).map((click, i) => (
                                <tr key={i} className="hover:bg-slate-50 transition-colors">
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">
                                        {format(parseISO(click.timestamp), 'MMM d, yyyy HH:mm:ss')}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm text-slate-900 font-medium">{click.country}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${click.device === 'Mobile' ? 'bg-orange-100 text-orange-800' : 'bg-blue-100 text-blue-800'}`}>
                                            {click.device || 'Desktop'}
                                        </span>
                                    </td>
                                     <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                                        {click.referrer}
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan={4} className="px-6 py-12 text-center text-slate-400 text-sm">
                                    <div className="flex flex-col items-center justify-center gap-2">
                                        <MousePointer2 className="h-8 w-8 opacity-20" />
                                        <p>No clicks recorded yet.</p>
                                        <p className="text-xs opacity-70">Share your link to start tracking.</p>
                                    </div>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
      </main>
    </div>
  );
};
