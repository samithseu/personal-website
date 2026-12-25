export type RawGitHubRepo = {
  id: number;
  name: string;
  description: string | null;
  fork: boolean;
  archived?: boolean;
  disabled?: boolean;
  private?: boolean;
  visibility?: string;
  owner?: {
    login?: string;
  } | null;
  topics?: string[];
  homepage: string | null;
  html_url?: string | null;
  updated_at: string;
  language: string | null;
};

export type ProjectItem = {
  id: number;
  title: string;
  description: string;
  tags: string[];
  liveUrl: string;
  isExternal: boolean;
  sourceUrl: string | null;
  language: string | null;
};

export type ProjectsHashPayload = {
  hash: string;
  count: number;
};
