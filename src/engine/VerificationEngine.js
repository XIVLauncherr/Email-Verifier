/**
 * Offline Email Verification Engine — ELITE MODE
 * Senior Email Deliverability Engineer Standard
 * Features: Type Detection, Lead Grading, Human Name Analysis, Domain Reputation
 */

// ─── CONSTANTS ───────────────────────────────────────────────────────────────

const ROLE_BASED_PREFIXES = [
  'info', 'admin', 'support', 'sales', 'contact', 'help', 'hr', 'hello',
  'noreply', 'no-reply', 'office', 'billing', 'jobs', 'webmaster', 'feedback',
  'service', 'team', 'accounts', 'press', 'media', 'marketing', 'dev',
  'mail', 'postmaster', 'newsletter', 'donotreply', 'bounce', 'abuse'
];

const DISPOSABLE_DOMAINS = [
  'mailinator', 'tempmail', 'yopmail', 'guerrillamail', '10minutemail',
  'trashmail', 'fakeinbox', 'getnada', 'dispostable', 'maildrop',
  'burnemail', 'temp-mail', 'throwam', 'sharklasers', 'guerrillamailblock',
  'grr.la', 'spam4.me', 'mailnull', 'spamgourmet', 'trashmail'
];

const SPAM_KEYWORDS = ['test', 'demo', 'fake', 'sample', 'dummy', 'temp', 'null', 'void', 'spam', 'junk'];
const RANDOM_STRINGS = ['asd', 'qwe', 'zxc', 'xyz', 'abc', 'qaz', 'wsx', 'edc'];

// High-reputation consumer domains (Personal)
const HIGH_REP_PERSONAL_DOMAINS = [
  'gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'live.com',
  'icloud.com', 'protonmail.com', 'me.com', 'mac.com', 'msn.com',
  'ymail.com', 'googlemail.com', 'aol.com'
];

// Valid TLDs
const VALID_TLDS = [
  'com', 'net', 'org', 'io', 'co', 'ai', 'app', 'it', 'biz', 'info',
  'me', 'us', 'uk', 'ca', 'de', 'fr', 'es', 'jp', 'so', 'agency',
  'email', 'digital', 'tech', 'global', 'company', 'solutions'
];

// Human name patterns — common first/last name patterns
const HUMAN_NAME_REGEX = /^[a-z]{2,}(\.[a-z]{2,})?(_[a-z]{2,})?([0-9]{0,2})?$/;
const SEQUENTIAL_NUMBERS = /[0-9]{5,}/; // 5+ consecutive digits

// ─── HELPERS ─────────────────────────────────────────────────────────────────

/**
 * Detect email type: business, personal, or generic
 */
function detectEmailType(localPart, domain) {
  if (ROLE_BASED_PREFIXES.includes(localPart)) return 'generic';
  if (HIGH_REP_PERSONAL_DOMAINS.includes(domain)) return 'personal';
  return 'business';
}

/**
 * Check if local part looks like a real human name
 * Valid: john, john.smith, ali.khan, john_doe, johnsmith99
 * Invalid: xqz123, user99999, abcxyz12345
 */
function isHumanlike(localPart) {
  if (!HUMAN_NAME_REGEX.test(localPart)) return false;
  if (SEQUENTIAL_NUMBERS.test(localPart)) return false;
  // Must have at least some vowels (real names have vowels)
  const vowelRatio = (localPart.replace(/[^aeiou]/g, '').length) / localPart.replace(/[^a-z]/g, '').length;
  return vowelRatio >= 0.15;
}

/**
 * Grade → colour mapping (for UI use via result property)
 */
export function gradeColor(grade) {
  if (grade === 'A+' || grade === 'A') return '#10b981'; // green
  if (grade === 'B') return '#3b82f6';                    // blue
  if (grade === 'C') return '#f59e0b';                    // yellow
  return '#ef4444';                                        // red  (D)
}

/**
 * Assign letter grade from score + metadata
 */
function computeGrade(score, type, isHuman) {
  if (score >= 90 && type === 'business' && isHuman) return 'A+';
  if (score >= 90) return 'A';
  if (score >= 75 && score < 90) return 'B';
  if (score >= 60 && score < 75) return 'C';
  return 'D';
}

// ─── ENGINE ──────────────────────────────────────────────────────────────────

export class VerificationEngine {
  /**
   * Elite verification of a single email address.
   * @param {string} email
   * @returns {Object} Enriched result: status, score, grade, type, reasons
   */
  static verify(email) {
    if (!email || typeof email !== 'string') {
      return { status: 'invalid', score: 0, grade: 'D', type: 'generic', reasons: 'Empty input' };
    }

    const cleanEmail = email.trim().toLowerCase();
    let score = 0;
    const reasons = [];
    let overrideStatus = null;

    // ── LEVEL 0: Basic Structure ─────────────────────────────────────────────
    const parts = cleanEmail.split('@');
    if (parts.length !== 2) {
      return { status: 'invalid', email: cleanEmail, score: 0, grade: 'D', type: 'generic', reasons: 'Missing @ separator', timestamp: Date.now() };
    }
    const [localPart, domain] = parts;

    // ── LEVEL 1: Strict Syntax Validation (+20) ──────────────────────────────
    const syntaxRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    const hasDoubleDots = cleanEmail.includes('..');
    const startsWithDot = localPart.startsWith('.') || domain.startsWith('.');
    const endsWithDot   = localPart.endsWith('.')   || domain.endsWith('.');
    const invalidChars  = /[^a-zA-Z0-9@._%+\-]/.test(cleanEmail);

    if (syntaxRegex.test(cleanEmail) && !hasDoubleDots && !startsWithDot && !endsWithDot && !invalidChars) {
      score += 20;
    } else {
      const reason = hasDoubleDots ? 'Consecutive dots' : (startsWithDot || endsWithDot) ? 'Dot at boundary' : 'Invalid syntax';
      return { status: 'invalid', email: cleanEmail, score: 0, grade: 'D', type: 'generic', reasons: reason, timestamp: Date.now() };
    }

    // ── LEVEL 6: Length Check (local part 3–30) ──────────────────────────────
    if (localPart.length < 3 || localPart.length > 30) {
      reasons.push('Local part length invalid (3–30 chars)');
      overrideStatus = 'invalid';
    }

    // ── Detect Type & Reputation ─────────────────────────────────────────────
    const domainParts = domain.split('.');
    const tld         = domainParts.pop();
    const domainName  = domainParts.join('.');
    const emailType   = detectEmailType(localPart, domain);
    const humanLike   = isHumanlike(localPart);

    // ── LEVEL 2: Local Part Quality (+15) ───────────────────────────────────
    const localSpamStrings  = RANDOM_STRINGS.some(s => localPart.includes(s));
    const localTooManyDigits = (localPart.replace(/[^0-9]/g, '').length) > 4;
    const localRepeatedChars = /(.)\1{3,}/.test(localPart);
    const localHasKeywords   = SPAM_KEYWORDS.some(k => localPart.includes(k));

    if (!localSpamStrings && !localTooManyDigits && !localRepeatedChars && !localHasKeywords) {
      score += 15;
    } else {
      reasons.push('Spam/junk local part pattern');
      overrideStatus = 'invalid';
    }

    // ── LEVEL 3: Human-like Name Detection (+15) ─────────────────────────────
    if (humanLike) {
      score += 15;
    } else {
      reasons.push('Non-human local part pattern');
    }

    // ── LEVEL 4: Domain Quality (+20) ────────────────────────────────────────
    const hasValidTld           = VALID_TLDS.includes(tld);
    const hasEnoughDomainChars  = domainName.length >= 2;
    const domainRandomStrings   = RANDOM_STRINGS.some(s => domainName.includes(s));
    const domainNumericHeavy    = domainName.length > 0 && (domainName.replace(/[^0-9]/g, '').length / domainName.length) > 0.4;
    const domainRepeatedChars   = /(.)\1{4,}/.test(domainName);

    if (hasValidTld && hasEnoughDomainChars && !domainRandomStrings && !domainNumericHeavy && !domainRepeatedChars) {
      score += 20;
    } else {
      reasons.push('Low-quality or suspicious domain');
    }

    // ── LEVEL 4b: Domain Reputation (+10) ────────────────────────────────────
    if (HIGH_REP_PERSONAL_DOMAINS.includes(domain)) {
      score += 10; // known high-rep provider
    } else if (hasValidTld && !domainRandomStrings && domainName.length >= 4) {
      score += 6;  // legitimate-looking business domain
    } else {
      reasons.push('Unknown or low-reputation domain');
    }

    // ── LEVEL 5: Role-Based Detection (+10) ──────────────────────────────────
    const isRoleBased = ROLE_BASED_PREFIXES.includes(localPart);
    if (!isRoleBased) {
      score += 10;
    } else {
      reasons.push('Role-based generic address');
      // Role email: cap as risky, never valid
      if (!overrideStatus) overrideStatus = 'risky';
    }

    // ── LEVEL 5b: Disposable Provider (+10) ──────────────────────────────────
    const isDisposable = DISPOSABLE_DOMAINS.some(d => domain.includes(d));
    if (!isDisposable) {
      score += 10;
    } else {
      reasons.push('Disposable email provider');
      overrideStatus = 'invalid'; // always invalid
    }

    // ── FINAL CLASSIFICATION ─────────────────────────────────────────────────
    // Score thresholds: 90–100 Valid | 75–89 Risky | <75 Invalid
    let status = 'invalid';
    if (score >= 90) status = 'valid';
    else if (score >= 75) status = 'risky';

    // Apply overrides (strict rules take precedence over raw score)
    if (overrideStatus === 'invalid') {
      status = 'invalid';
      score  = Math.min(score, 74); // cap UI meter
    } else if (overrideStatus === 'risky' && status !== 'invalid') {
      status = 'risky';
      score  = Math.min(score, 89); // cap UI meter
    }

    // Business email boost — business domains get slight uplift for valid range
    if (status === 'valid' && emailType === 'business' && humanLike) {
      score = Math.min(score + 3, 100);
    }

    const grade = computeGrade(score, emailType, humanLike);

    return {
      email:   cleanEmail,
      status,
      score,
      grade,
      type:    emailType,
      reasons: reasons.length ? reasons.join(' | ') : 'High Confidence — Elite Pass',
      timestamp: Date.now()
    };
  }

  /**
   * Bulk verify an array of emails.
   */
  static verifyBulk(emails) {
    return emails.map(email => this.verify(email));
  }
}
