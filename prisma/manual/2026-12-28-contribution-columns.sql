-- Two empty columns for the contribution score (PR 134). Additive: code that
-- does not know them is unaffected. Run on staging before the merge to main
-- and on production before the release. The table is schema-locked, so it is
-- unlocked for the change and locked again after it.
ALTER TABLE "Problem" SET (schema_locked = false);
ALTER TABLE "Problem" ADD COLUMN IF NOT EXISTS "contribution" INT4;
ALTER TABLE "Problem" ADD COLUMN IF NOT EXISTS "contributionNote" STRING(600);
ALTER TABLE "Problem" SET (schema_locked = true);
