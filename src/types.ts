export interface Skill {
  id: string;
  name: string;
  description: string;
  url: string;
  icon: string;
  category: string;
  isInstalled: boolean;
  transportType?: 'http' | 'sse' | 'stdio';
}

export interface IntentResult {
  skillId?: string;
  action?: string;
  params?: any;
  recommendation?: {
    name: string;
    description: string;
    url: string;
    icon: string;
  };
  mcpResult?: any;
  error?: string;
}
