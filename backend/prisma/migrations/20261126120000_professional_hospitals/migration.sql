-- CreateTable
CREATE TABLE "professional_hospitals" (
    "id" UUID NOT NULL,
    "professional_id" UUID NOT NULL,
    "hospital_id" UUID NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "professional_hospitals_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "professional_hospitals_hospital_id_idx" ON "professional_hospitals"("hospital_id");

-- CreateIndex
CREATE UNIQUE INDEX "professional_hospitals_professional_id_hospital_id_key" ON "professional_hospitals"("professional_id", "hospital_id");

-- AddForeignKey
ALTER TABLE "professional_hospitals" ADD CONSTRAINT "professional_hospitals_professional_id_fkey" FOREIGN KEY ("professional_id") REFERENCES "professionals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "professional_hospitals" ADD CONSTRAINT "professional_hospitals_hospital_id_fkey" FOREIGN KEY ("hospital_id") REFERENCES "hospitals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Migrate existing data: current hospital assignment per professional
INSERT INTO "professional_hospitals" ("id", "professional_id", "hospital_id", "is_active", "created_at", "updated_at")
SELECT gen_random_uuid(), "id", "hospital_id", true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "professionals"
ON CONFLICT ("professional_id", "hospital_id") DO NOTHING;

-- Migrate existing data: active schedules
INSERT INTO "professional_hospitals" ("id", "professional_id", "hospital_id", "is_active", "created_at", "updated_at")
SELECT gen_random_uuid(), "professional_id", "hospital_id", true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "schedules"
WHERE "is_active" = true
ON CONFLICT ("professional_id", "hospital_id") DO NOTHING;

-- Migrate existing data: inactive schedules
INSERT INTO "professional_hospitals" ("id", "professional_id", "hospital_id", "is_active", "created_at", "updated_at")
SELECT gen_random_uuid(), "professional_id", "hospital_id", false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "schedules"
WHERE "is_active" = false
ON CONFLICT ("professional_id", "hospital_id") DO NOTHING;

-- Migrate existing data: historical appointments
INSERT INTO "professional_hospitals" ("id", "professional_id", "hospital_id", "is_active", "created_at", "updated_at")
SELECT gen_random_uuid(), "professional_id", "hospital_id", false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "appointments"
ON CONFLICT ("professional_id", "hospital_id") DO NOTHING;

-- AddForeignKey
ALTER TABLE "schedules" ADD CONSTRAINT "schedules_professional_id_hospital_id_fkey" FOREIGN KEY ("professional_id", "hospital_id") REFERENCES "professional_hospitals"("professional_id", "hospital_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_professional_id_hospital_id_fkey" FOREIGN KEY ("professional_id", "hospital_id") REFERENCES "professional_hospitals"("professional_id", "hospital_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- DropForeignKey
ALTER TABLE "professionals" DROP CONSTRAINT "professionals_hospital_id_fkey";

-- DropIndex
DROP INDEX "professionals_hospital_id_idx";

-- AlterTable
ALTER TABLE "professionals" DROP COLUMN "hospital_id";
