export type EvidenceField = {
  value: string | null;
  evidence: string | null;
  confidence: "high" | "medium" | "low";
};

export type DeterministicContacts = {
  email: EvidenceField;
  phone: EvidenceField;
  linkedin: EvidenceField;
  github: EvidenceField;
  portfolio: EvidenceField;
};

const EMPTY: EvidenceField = { value: null, evidence: null, confidence: "low" };

export function extractDeterministicContacts(text: string): DeterministicContacts {
  const email = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] ?? null;
  const urls = Array.from(text.matchAll(/\b(?:https?:\/\/|www\.)[^\s<>)\]]+/gi)).map((match) =>
    cleanUrl(match[0]),
  );

  const linkedin = urls.find((url) => /linkedin\.com\/(?:in|pub)\//i.test(url)) ?? null;
  const github = urls.find((url) => /github\.com\/[A-Za-z0-9-]+/i.test(url)) ?? null;
  const portfolio =
    urls.find(
      (url) =>
        !/linkedin\.com|github\.com|mailto:/i.test(url) &&
        /\.(dev|app|io|me|com|net|org|in)\b/i.test(url),
    ) ?? null;
  const phone = findPhone(text);

  return {
    email: email ? { value: email, evidence: email, confidence: "high" } : EMPTY,
    phone: phone ? { value: normalizePhone(phone), evidence: phone, confidence: "medium" } : EMPTY,
    linkedin: linkedin
      ? { value: withProtocol(linkedin), evidence: linkedin, confidence: "high" }
      : EMPTY,
    github: github ? { value: withProtocol(github), evidence: github, confidence: "high" } : EMPTY,
    portfolio: portfolio
      ? { value: withProtocol(portfolio), evidence: portfolio, confidence: "medium" }
      : EMPTY,
  };
}

function findPhone(text: string) {
  const candidates = Array.from(
    text.matchAll(/(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,5}\)?[\s.-]?){2,5}\d{2,5}/g),
  ).map((match) => match[0].trim());

  return (
    candidates.find((candidate) => {
      const digits = candidate.replace(/\D/g, "");
      if (digits.length < 10 || digits.length > 15) return false;
      if (/^(19|20)\d{2}(19|20)\d{2}$/.test(digits)) return false;
      if (/(\d)\1{7,}/.test(digits)) return false;
      return /[\s()+.-]/.test(candidate) || digits.length === 10;
    }) ?? null
  );
}

function cleanUrl(url: string) {
  return url.replace(/[),.;\]]+$/, "");
}

function withProtocol(url: string) {
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

function normalizePhone(phone: string) {
  return phone.replace(/\s+/g, " ").trim();
}
