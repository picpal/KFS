export interface MobileEgovVerification {
  id: string;
  category: string;
  title: string;
  description: string;
  checkPoints: string[];
  vulnerabilityType: string;
  relatedCWE: string[];
  remediation: string;
}
