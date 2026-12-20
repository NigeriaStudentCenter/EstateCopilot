-- CreateTable
CREATE TABLE "Farmer" (
    "id" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "lga" TEXT NOT NULL,
    "language" TEXT NOT NULL DEFAULT 'en',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastActiveAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Farmer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Flock" (
    "id" TEXT NOT NULL,
    "farmerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "birds" INTEGER NOT NULL,
    "hatchedOn" TIMESTAMP(3),
    "house" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "archivedAt" TIMESTAMP(3),

    CONSTRAINT "Flock_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FarmCheck" (
    "id" TEXT NOT NULL,
    "farmerId" TEXT NOT NULL,
    "flockId" TEXT,
    "note" TEXT,
    "signs" TEXT[],
    "sick" INTEGER,
    "dead24h" INTEGER,
    "photoKeys" TEXT[],
    "outcome" TEXT NOT NULL,
    "confidence" TEXT NOT NULL,
    "level" TEXT NOT NULL,
    "result" JSONB NOT NULL,
    "model" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FarmCheck_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Vet" (
    "id" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "clinic" TEXT,
    "licenceNo" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "lga" TEXT NOT NULL,
    "town" TEXT,
    "address" TEXT,
    "whatsapp" TEXT,
    "services" TEXT[],
    "emergency" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "staffNote" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Vet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VetContact" (
    "id" TEXT NOT NULL,
    "vetId" TEXT NOT NULL,
    "farmerId" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VetContact_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StateVetOffice" (
    "id" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "email" TEXT,
    "address" TEXT,
    "source" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StateVetOffice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FarmSupplyRequest" (
    "id" TEXT NOT NULL,
    "farmerId" TEXT NOT NULL,
    "supplyRequestId" TEXT,
    "items" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FarmSupplyRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Farmer_phone_key" ON "Farmer"("phone");
CREATE INDEX "Flock_farmerId_archivedAt_idx" ON "Flock"("farmerId", "archivedAt");
CREATE INDEX "FarmCheck_farmerId_createdAt_idx" ON "FarmCheck"("farmerId", "createdAt");
CREATE UNIQUE INDEX "Vet_phone_key" ON "Vet"("phone");
CREATE INDEX "Vet_state_status_idx" ON "Vet"("state", "status");
CREATE INDEX "FarmSupplyRequest_farmerId_createdAt_idx" ON "FarmSupplyRequest"("farmerId", "createdAt");
CREATE INDEX "VetContact_vetId_createdAt_idx" ON "VetContact"("vetId", "createdAt");
CREATE UNIQUE INDEX "StateVetOffice_state_name_key" ON "StateVetOffice"("state", "name");

-- AddForeignKey
ALTER TABLE "Flock" ADD CONSTRAINT "Flock_farmerId_fkey" FOREIGN KEY ("farmerId") REFERENCES "Farmer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "FarmCheck" ADD CONSTRAINT "FarmCheck_farmerId_fkey" FOREIGN KEY ("farmerId") REFERENCES "Farmer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "FarmCheck" ADD CONSTRAINT "FarmCheck_flockId_fkey" FOREIGN KEY ("flockId") REFERENCES "Flock"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "VetContact" ADD CONSTRAINT "VetContact_vetId_fkey" FOREIGN KEY ("vetId") REFERENCES "Vet"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "VetContact" ADD CONSTRAINT "VetContact_farmerId_fkey" FOREIGN KEY ("farmerId") REFERENCES "Farmer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "FarmSupplyRequest" ADD CONSTRAINT "FarmSupplyRequest_farmerId_fkey" FOREIGN KEY ("farmerId") REFERENCES "Farmer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
