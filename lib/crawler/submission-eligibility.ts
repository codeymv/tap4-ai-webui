// Used inside statements on crawler_candidate so manual-review decisions also
// protect work that was claimed before the decision was recorded.
const SUBMISSION_ELIGIBLE = `(source != 'submission' OR (
  source_item_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM submit s WHERE s.id = crawler_candidate.source_item_id AND s.status = 0
      AND NOT EXISTS (SELECT 1 FROM submission_review_failure f WHERE f.submission_id = s.id)
  )
))`;

export default SUBMISSION_ELIGIBLE;
