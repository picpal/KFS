export interface EgovframeSecurity {
  id: string;
  topic: string;
  title: string;
  description: string;
  xmlConfig?: string;
  javaConfig?: string;
  properties?: Record<string, string>;
  notes: string[];
}
