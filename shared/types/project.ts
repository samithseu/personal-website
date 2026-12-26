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
