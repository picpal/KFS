export interface ISMSPCheckItem {
  code: string;
  domain: string;
  domainName: string;
  name: string;
  description: string;
  detailedChecks: string[];
  relatedMOIS: string[];
  relatedCWE: string[];
}

export interface ISMSPDomain {
  code: string;
  name: string;
  description: string;
  itemCount: number;
}
