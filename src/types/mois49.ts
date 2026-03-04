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
  diagnosisCriteria: string;
  codeExamples: {
    vulnerable: CodeExample[];
    secure: CodeExample[];
  };
  remediation: string;
  references: string[];
}
