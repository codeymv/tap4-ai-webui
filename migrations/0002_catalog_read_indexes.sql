-- Indexes for catalog list ordering and tag lookups so hot page queries avoid full table scans.
CREATE INDEX IF NOT EXISTS web_navigation_collection_time_idx
  ON web_navigation (collection_time DESC, id DESC);

CREATE INDEX IF NOT EXISTS web_navigation_rating_idx
  ON web_navigation (COALESCE(star_rating, 0) DESC, collection_time DESC, id DESC);

CREATE INDEX IF NOT EXISTS web_navigation_category_rating_idx
  ON web_navigation (category_name, COALESCE(star_rating, 0) DESC, collection_time DESC, id DESC);

CREATE INDEX IF NOT EXISTS web_navigation_category_tag_idx
  ON web_navigation (category_name, tag_name);
