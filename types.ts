
export interface ClickEvent {
  timestamp: string;
  country: string;
  referrer: string;
  device: string;
}

export interface LinkData {
  code: string;
  url: string;
  total_clicks: number;
  last_clicked: string | null; // ISO date string
  created_at: string; // ISO date string
  clicks?: ClickEvent[]; // History tracking
  expires_at?: string | null;
}

export interface CreateLinkRequest {
  url: string;
  code?: string;
  expires_at?: string | null;
}

export interface ApiResponse<T> {
  data?: T;
  error?: string;
  status: number;
}
