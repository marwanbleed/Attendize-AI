export function sanitize(input = "") {
  const patterns = [
    /(api[_-]?key|secret|token|password)\s*=\s*.+/gi,
    /(AWS|GCP|GOOGLE|STRIPE|PAYTABS)[^'"\n]{0,80}['"][A-Za-z0-9_\-\/=+]{12,}['"]/g,
    /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/gi,
    /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g
  ];
  return patterns.reduce((txt, rx) => txt.replace(rx, "[REDACTED]"), input || "");
}
