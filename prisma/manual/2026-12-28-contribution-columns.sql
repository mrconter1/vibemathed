-- Two empty columns for the contribution score (PR 134). Additive: code that
-- does not know them is unaffected. Run on staging before the merge to main
-- and on production before the release.
ALTER TABLE "Problem" ADD COLUMN IF NOT EXISTS "contribution" INT4;
ALTER TABLE "Problem" ADD COLUMN IF NOT EXISTS "contributionNote" STRING(600);
