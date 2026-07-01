const GITHUB_RAW_MEDIA_BASE_URL =
  'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main';

export function getExerciseDatasetMediaUrl(pathOrUrl: string | undefined) {
  const value = pathOrUrl?.trim();

  if (!value) {
    return '';
  }

  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  const normalizedPath = value.replace(/^\/+/, '');

  // TODO: Replace GitHub raw URLs with app-controlled CDN before production/commercial release.
  return `${GITHUB_RAW_MEDIA_BASE_URL}/${encodeURI(normalizedPath)}`;
}
