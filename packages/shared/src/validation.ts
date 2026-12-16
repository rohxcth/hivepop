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

/** Compress/hash a phone number for contact matching. Pure — no crypto dep. */
export async function hashPhone(phone: string): Promise<string> {
  const normalised = normalisePhone(phone);
  const encoder = new TextEncoder();
  const data = encoder.encode('hivepop:' + normalised);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}
