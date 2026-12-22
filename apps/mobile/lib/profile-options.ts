export const INTERESTS = [
  'Music', 'Sport', 'Travel', 'Food & Drink', 'Art', 'Gaming',
  'Film & TV', 'Fashion', 'Fitness', 'Reading', 'Photography',
  'Dancing', 'Comedy', 'Tech', 'Cooking', 'Nature', 'Nightlife', 'Festivals',
] as const;

export const MBTI_TYPES = [
  'INTJ', 'INTP', 'ENTJ', 'ENTP',
  'INFJ', 'INFP', 'ENFJ', 'ENFP',
  'ISTJ', 'ISFJ', 'ESTJ', 'ESFJ',
  'ISTP', 'ISFP', 'ESTP', 'ESFP',
] as const;

export const FUN_QUESTIONS = [
  "If you could only eat one meal forever, what is it?",
  "What's your most controversial opinion?",
  "What's the most embarrassing song on your playlist?",
  "What would your superpower be?",
  "What's a weird skill you have?",
] as const;

export const OCCUPATION_TYPES = [
  { value: 'student', label: 'Student' },
  { value: 'working', label: 'Working' },
  { value: 'other', label: 'Other' },
] as const;

export const STUDY_YEARS = [
  '1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year', 'Postgrad', 'PhD',
] as const;

export const GENDER_OPTIONS = [
  { value: 'man', label: 'Man' },
  { value: 'woman', label: 'Woman' },
  { value: 'non_binary', label: 'Non-binary' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' },
] as const;

export type Interest = typeof INTERESTS[number];
export type MbtiType = typeof MBTI_TYPES[number];
export type OccupationType = typeof OCCUPATION_TYPES[number]['value'];
export type StudyYear = typeof STUDY_YEARS[number];
