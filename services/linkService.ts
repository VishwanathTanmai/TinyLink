
import { LinkData, CreateLinkRequest, ApiResponse, ClickEvent } from '../types';

const STORAGE_KEY = 'tinylink_db_v1';

// Helper to simulate network delay for "Real-time" feel
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const getDb = (): LinkData[] => {
  const data = localStorage.getItem(STORAGE_KEY);
  return data ? JSON.parse(data) : [];
};

const saveDb = (data: LinkData[]) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
};

const isExpired = (link: LinkData): boolean => {
  if (!link.expires_at) return false;
  return new Date() > new Date(link.expires_at);
};

// Mock data for analytics simulation
const MOCK_COUNTRIES = ['United States', 'United Kingdom', 'Germany', 'Canada', 'France', 'Japan', 'Brazil', 'India'];
const MOCK_REFERRERS = ['Direct', 'google.com', 'twitter.com', 'linkedin.com', 'facebook.com', 'reddit.com'];
const MOCK_DEVICES = ['Desktop', 'Mobile', 'Tablet'];

const getRandomElement = (arr: string[]) => arr[Math.floor(Math.random() * arr.length)];

export const LinkService = {
  // GET /api/links
  getAll: async (): Promise<ApiResponse<LinkData[]>> => {
    await delay(400); // Simulate network latency
    let links = getDb();
    
    // Filter out expired links
    const activeLinks = links.filter(l => !isExpired(l));
    
    // If we filtered out links, update storage (lazy cleanup)
    if (activeLinks.length !== links.length) {
      saveDb(activeLinks);
    }

    const sorted = activeLinks.sort((a, b) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    return { status: 200, data: sorted };
  },

  // GET /api/links/:code
  getByCode: async (code: string): Promise<ApiResponse<LinkData>> => {
    await delay(300);
    let links = getDb();
    const linkIndex = links.findIndex((l) => l.code === code);
    
    if (linkIndex === -1) {
      return { status: 404, error: 'Link not found' };
    }

    const link = links[linkIndex];

    if (isExpired(link)) {
      // Remove expired link
      links.splice(linkIndex, 1);
      saveDb(links);
      return { status: 404, error: 'Link expired' };
    }
    
    return { status: 200, data: link };
  },

  // POST /api/links
  create: async (req: CreateLinkRequest): Promise<ApiResponse<LinkData>> => {
    await delay(600);
    const links = getDb();
    
    // Validate URL
    try {
      new URL(req.url);
    } catch (_) {
      return { status: 400, error: 'Invalid URL format' };
    }

    // Generate code if not provided
    const code = req.code || Math.random().toString(36).substring(2, 8);
    
    // Validate Code Format (Alphanumeric)
    if (!/^[a-zA-Z0-9-_]+$/.test(code)) {
        return { status: 400, error: 'Code must be alphanumeric (hyphens and underscores allowed)' };
    }

    // Check for duplicates
    if (links.some((l) => l.code === code)) {
      return { status: 409, error: 'Code already in use' };
    }

    const newLink: LinkData = {
      code,
      url: req.url,
      total_clicks: 0,
      last_clicked: null,
      created_at: new Date().toISOString(),
      clicks: [], // Initialize history
      expires_at: req.expires_at || null
    };

    saveDb([...links, newLink]);
    return { status: 200, data: newLink };
  },

  // DELETE /api/links/:code
  delete: async (code: string): Promise<ApiResponse<boolean>> => {
    await delay(400);
    const links = getDb();
    const filtered = links.filter((l) => l.code !== code);
    
    if (filtered.length === links.length) {
      return { status: 404, error: 'Link not found' };
    }

    saveDb(filtered);
    return { status: 200, data: true };
  },

  // Internal system method: Track click
  trackClick: async (code: string): Promise<string | null> => {
    let links = getDb();
    const index = links.findIndex((l) => l.code === code);
    
    if (index === -1) return null;

    const link = links[index];
    
    if (isExpired(link)) {
      // Remove expired link
      links.splice(index, 1);
      saveDb(links);
      return null;
    }

    link.total_clicks += 1;
    link.last_clicked = new Date().toISOString();
    
    // Add to history with simulated analytics data
    const clickEvent: ClickEvent = {
      timestamp: new Date().toISOString(),
      country: getRandomElement(MOCK_COUNTRIES),
      referrer: getRandomElement(MOCK_REFERRERS),
      device: getRandomElement(MOCK_DEVICES)
    };
    
    if (!link.clicks) link.clicks = [];
    link.clicks.push(clickEvent);
    
    links[index] = link;
    saveDb(links);
    
    return link.url;
  }
};
