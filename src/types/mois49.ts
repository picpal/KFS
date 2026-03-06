export interface CodeExample {
  language: string;
  code: string;
  explanation: string;
}

export interface MOIS49Category {
  code: string;
  name: string;
  description: string;
  count: number;
}

export interface MOIS49Weakness {
  id: string;
  category: { code: string; name: string };
  name: string;
  nameEn: string;
  cweIds: string[];
  severity: "상" | "중" | "하";
  description: string;
  diagnosisCriteria: string | string[];
  codeExamples: {
    vulnerable: CodeExample[];
    secure: CodeExample[];
  };
  remediation: string | string[];
  references: string[];
  securityThreat?: string;
  detailedDiagnosisMethod?: string;
  _enrichment?: {
    source: string;
    extractedAt: string;
    confidence: number;
  };
}

/** Lightweight index entry for listing (used in index.json) */
export interface MOIS49WeaknessIndex {
  id: string;
  name: string;
  nameEn: string;
  category: { code: string; name: string };
  cweIds: string[];
  severity: "상" | "중" | "하";
  descriptionSummary: string;
  languages: string[];
}
