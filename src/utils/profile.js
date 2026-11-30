export const DEFAULT_PROFILE = {
  name: '',
  school: '',
  major: '',
  grade: '',
  studentId: '',
  interests: [],
  experiences: [],
};

export function mergeProfile(saved) {
  const base = saved && typeof saved === 'object' ? saved : {};
  const merged = { ...DEFAULT_PROFILE, ...base };
  return {
    ...merged,
    interests: Array.isArray(merged.interests) ? merged.interests : [],
    experiences: Array.isArray(merged.experiences) ? merged.experiences : [],
  };
}