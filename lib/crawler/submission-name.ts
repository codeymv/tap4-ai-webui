// Derive a readable, URL-safe catalog name from the submission's domain.
// Example: https://www.aigenjutsu.org/ with submission 246 -> aigenjutsu-org-246.
export default function submissionName(canonicalUrl: string, submissionId: number) {
  const hostname = new URL(canonicalUrl).hostname
    .toLowerCase()
    .replace(/\.$/, '')
    .replace(/^www\./, '');
  const slug = hostname
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${slug || 'site'}-${submissionId}`;
}
