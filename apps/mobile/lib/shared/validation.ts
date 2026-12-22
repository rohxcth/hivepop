/** Basic shared validation — no external deps */

export function isValidUsername(username: string): boolean {
  return /^[a-z0-9_]{3,20}$/.test(username);
}

export function isAtLeast18(dateOfBirth: string): boolean {
  const dob = new Date(dateOfBirth);
  const cutoff = new Date();
  cutoff.setFullYear(cutoff.getFullYear() - 18);
  return dob <= cutoff;
}

export function isValidAustralianPhone(phone: string): boolean {
  // Accepts +61 or 04xxxxxxxx formats
  return /^(\+61|0)[0-9]{9}$/.test(phone.replace(/\s/g, ''));
}

export function normalisePhone(phone: string): string {
  const stripped = phone.replace(/\s/g, '');
  if (stripped.startsWith('0')) {
    return '+61' + stripped.slice(1);
  }
  return stripped;
}

/** Hash a phone number for contact matching (React Native compatible FNV-1a). */
export async function hashPhone(phone: string): Promise<string> {
  const normalised = normalisePhone(phone);
  const input = 'hivepop:' + normalised;
  // FNV-1a 32-bit (no native crypto needed in RN)
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = (Math.imul(hash, 16777619) >>> 0);
  }
  return hash.toString(16).padStart(8, '0');
}
