export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validates standard email format without surrounding whitespace.
 */
export function isValidEmail(email: string | null | undefined): boolean {
  if (typeof email !== "string") return false;
  const trimmed = email.trim();
  if (!trimmed || trimmed.length > 254) return false;
  return EMAIL_PATTERN.test(trimmed);
}

/**
 * Validates human-meaningful names/titles for events and templates,
 * rejecting empty strings, pure punctuation, single characters,
 * repeated character spam, and lowercase vowel-less keyboard mash,
 * while preserving uppercase acronyms (e.g. BSIT, SPPQ) and numbers.
 */
export function validateMeaningfulTitle(
  rawValue: string | null | undefined,
  label = "Title",
  options: { minLength?: number; allowEmpty?: boolean } = {}
): string | null {
  const minLength = options.minLength ?? 2;
  const trimmed = typeof rawValue === "string" ? rawValue.trim() : "";

  if (!trimmed) {
    return options.allowEmpty ? null : `${label} is required.`;
  }

  const alphaNum = trimmed.replace(/[^a-zA-Z0-9]/g, "");
  if (alphaNum.length < minLength) {
    return `${label} must contain at least ${minLength} letters or numbers.`;
  }

  // Reject 4+ identical adjacent characters (e.g., "aaaa", "1111") or low-entropy repetition
  if (/(.)\1{3,}/i.test(alphaNum)) {
    return `${label} appears to contain repeated placeholder characters. Please enter a descriptive name.`;
  }

  const uniqueAlphaNum = new Set(alphaNum.toLowerCase()).size;
  if (alphaNum.length >= 4 && uniqueAlphaNum <= 2) {
    return `${label} appears to be meaningless or repetitive text. Please enter a clear ${label.toLowerCase()}.`;
  }

  // Reject comma/delimiter fragment spam (e.g., "xkzx,zn,xn,zn,xn,z,n")
  if (trimmed.includes(",")) {
    const fragments = trimmed
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (fragments.length >= 4) {
      const avgLen = fragments.reduce((sum, s) => sum + s.length, 0) / fragments.length;
      if (avgLen <= 3 && !/[aeiouy]/i.test(trimmed)) {
        return `${label} appears to contain fragmented characters. Please enter a real ${label.toLowerCase()}.`;
      }
    }
  }

  // Reject lowercase vowel-less keyboard smash (while permitting uppercase acronyms like BSIT, SPPQ)
  const words = trimmed.split(/[\s,.\-_/()]+/).filter(Boolean);
  const letterWords = words.filter((w) => /[a-zA-Z]/.test(w));
  if (letterWords.length > 0) {
    const hasWordWithVowel = letterWords.some((w) => /[aeiouy]/i.test(w));
    const hasLowercaseMash = letterWords.some(
      (w) => /[a-z]/.test(w) && !/[aeiouy]/i.test(w) && w.replace(/[^a-zA-Z]/g, "").length >= 4
    );
    if (!hasWordWithVowel && hasLowercaseMash) {
      return `${label} does not appear to be a valid name. Please enter a meaningful ${label.toLowerCase()}.`;
    }
  }

  return null;
}

/**
 * Validates that an event date falls within a realistic operational window (1950 to currentYear + 20).
 */
export function validateEventDateRange(
  dateInput: Date | string | null | undefined
): string | null {
  if (dateInput === null || dateInput === undefined || dateInput === "") {
    return null;
  }
  const parsed = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) {
    return "Event date is invalid.";
  }
  const year = parsed.getUTCFullYear();
  const maxYear = new Date().getUTCFullYear() + 20;
  if (year < 1950 || year > maxYear) {
    return `Event year must be between 1950 and ${maxYear}.`;
  }
  return null;
}

/**
 * Validates that a certificate validity/expiration date is today (UTC) or in the future.
 */
export function validateFutureOrTodayValidityDate(
  dateInput: Date | string | null | undefined
): string | null {
  if (dateInput === null || dateInput === undefined || dateInput === "") {
    return null;
  }
  const parsed = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) {
    return "Validity date is invalid.";
  }
  const now = new Date();
  const todayStartUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  if (parsed.getTime() < todayStartUtc) {
    return "Validity date cannot be set in the past.";
  }
  return null;
}

/**
 * Sorts events newest-first by explicit `date`, always placing undated ("TBA") events last,
 * using `createdAt` descending as a tie-breaker.
 */
export function sortEventsByDateDesc<
  T extends { date?: Date | string | null; createdAt?: Date | string | null }
>(events: T[]): T[] {
  return [...events].sort((a, b) => {
    const aHasDate = Boolean(a.date);
    const bHasDate = Boolean(b.date);
    if (aHasDate && !bHasDate) return -1;
    if (!aHasDate && bHasDate) return 1;
    if (aHasDate && bHasDate) {
      const diff = new Date(b.date!).getTime() - new Date(a.date!).getTime();
      if (diff !== 0) return diff;
    }
    const aCreated = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const bCreated = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return bCreated - aCreated;
  });
}

/**
 * Ensures a template design contains at least one meaningful visual element
 * (non-QR element on canvas, or a title/theme in classic mode) so blank
 * templates cannot be saved or used for issuance.
 */
export function validateTemplateDesignContent(designInput: unknown): string | null {
  if (!designInput) return "Template design cannot be empty.";
  let parsed: Record<string, unknown> | null = null;
  if (typeof designInput === "string") {
    try {
      parsed = JSON.parse(designInput) as Record<string, unknown>;
    } catch {
      return "Template design JSON is invalid.";
    }
  } else if (typeof designInput === "object") {
    parsed = designInput as Record<string, unknown>;
  }
  if (!parsed) return "Template design cannot be empty.";

  if (Array.isArray(parsed.canvasElements)) {
    const elements = parsed.canvasElements as Array<{
      type?: unknown;
      text?: unknown;
      content?: unknown;
    }>;
    const hasMeaningfulElement = elements.some((el) => {
      if (!el || typeof el !== "object") return false;
      if (el.type === "qrCode" || el.type === "shape") return false;
      if (el.type === "staticText" || el.type === "dynamicText" || el.type === "text") {
        const val =
          typeof el.text === "string"
            ? el.text
            : typeof el.content === "string"
              ? el.content
              : "";
        return val.trim().length > 0;
      }
      return true;
    });
    if (!hasMeaningfulElement) {
      return "Template canvas cannot be blank. Add at least one text block, title, or graphic element before saving.";
    }
    return null;
  }

  const hasTitle =
    typeof parsed.certificateTitle === "string" && parsed.certificateTitle.trim().length > 0;
  const hasTheme = typeof parsed.theme === "string" && parsed.theme.trim().length > 0;
  if (!hasTitle && !hasTheme) {
    return "Template must include a title or visual theme before saving.";
  }
  return null;
}
