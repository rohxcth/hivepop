/**
 * Age assurance interface.
 * Swap the provider by changing PROVIDER below and implementing the adapter.
 * The app only stores: passed (bool), method (string), date (timestamptz).
 * No ID images are ever stored.
 */

export type AgeAssuranceResult =
  | { passed: true; method: string }
  | { passed: false; reason: string };

export type AgeAssuranceProvider = 'stub' | 'yoti' | 'verify_my_age';

const PROVIDER: AgeAssuranceProvider = 'stub';

export async function runAgeAssurance(dateOfBirth: string): Promise<AgeAssuranceResult> {
  switch (PROVIDER) {
    case 'stub':
      return stubProvider(dateOfBirth);
    case 'yoti':
      throw new Error('Yoti provider not yet configured. Set up API key in .env and implement yotiProvider().');
    case 'verify_my_age':
      throw new Error('VerifyMyAge provider not yet configured.');
    default:
      throw new Error(`Unknown age assurance provider: ${PROVIDER}`);
  }
}

/** Stub: passes if DOB makes the user 18+. Replace with real provider before launch. */
function stubProvider(dateOfBirth: string): AgeAssuranceResult {
  const dob = new Date(dateOfBirth);
  const cutoff = new Date();
  cutoff.setFullYear(cutoff.getFullYear() - 18);
  if (dob <= cutoff) {
    return { passed: true, method: 'stub' };
  }
  return { passed: false, reason: 'You must be 18 or older to use Hivepop.' };
}
