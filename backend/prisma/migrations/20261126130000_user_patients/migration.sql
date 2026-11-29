-- CreateTable
CREATE TABLE "user_patients" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "patient_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "user_patients_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "user_patients_patient_id_idx" ON "user_patients"("patient_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_patients_user_id_patient_id_key" ON "user_patients"("user_id", "patient_id");

-- AddForeignKey
ALTER TABLE "user_patients" ADD CONSTRAINT "user_patients_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_patients" ADD CONSTRAINT "user_patients_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
