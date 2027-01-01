-- CreateTable
CREATE TABLE "UploadGrant" (
    "key" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "folder" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UploadGrant_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE INDEX "UploadGrant_userId_idx" ON "UploadGrant"("userId");
