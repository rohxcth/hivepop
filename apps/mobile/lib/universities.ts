export const UNIVERSITY_DOMAINS: Record<string, string> = {
  // Macquarie University
  'students.mq.edu.au': 'Macquarie University',
  'mq.edu.au': 'Macquarie University',
  // UNSW Sydney
  'student.unsw.edu.au': 'UNSW Sydney',
  'unsw.edu.au': 'UNSW Sydney',
  // UTS
  'student.uts.edu.au': 'UTS',
  'uts.edu.au': 'UTS',
  // University of Sydney
  'uni.sydney.edu.au': 'University of Sydney',
  'sydney.edu.au': 'University of Sydney',
  // Western Sydney University
  'student.westernsydney.edu.au': 'Western Sydney University',
  'westernsydney.edu.au': 'Western Sydney University',
  // University of Wollongong
  'uowmail.edu.au': 'University of Wollongong',
  'uow.edu.au': 'University of Wollongong',
  // University of Newcastle
  'uon.edu.au': 'University of Newcastle',
  'newcastle.edu.au': 'University of Newcastle',
  // Australian Catholic University (Sydney campus)
  'acu.edu.au': 'Australian Catholic University',
  // University of Notre Dame (Sydney)
  'nd.edu.au': 'University of Notre Dame Australia',
};

export function getUniversityFromEmail(email: string): string | null {
  const domain = email.split('@')[1]?.toLowerCase();
  if (!domain) return null;
  return UNIVERSITY_DOMAINS[domain] ?? null;
}

export function isUniversityEmail(email: string): boolean {
  return getUniversityFromEmail(email) !== null;
}
