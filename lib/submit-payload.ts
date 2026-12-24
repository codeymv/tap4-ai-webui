/** Maps the submit form's field names to the `/api/submit` contract (`name`, `url`). */
export default function buildSubmissionBody(values: { website: string; url: string }) {
  return {
    name: values.website.trim(),
    url: values.url.trim(),
  };
}
