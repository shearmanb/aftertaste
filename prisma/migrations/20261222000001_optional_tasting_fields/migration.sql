-- Let a rating leave these blank, so untouched sliders aren't stored as real answers.
-- Existing rows keep their values.
ALTER TABLE "TastingNote" ALTER COLUMN "fruit" DROP NOT NULL;
ALTER TABLE "TastingNote" ALTER COLUMN "strength" DROP NOT NULL;
ALTER TABLE "TastingNote" ALTER COLUMN "chocolate" DROP NOT NULL;
ALTER TABLE "TastingNote" ALTER COLUMN "sourness" DROP NOT NULL;
ALTER TABLE "TastingNote" ALTER COLUMN "wouldBrewAgain" DROP NOT NULL;
ALTER TABLE "TastingNote" ALTER COLUMN "wouldBrewAgain" DROP DEFAULT;
