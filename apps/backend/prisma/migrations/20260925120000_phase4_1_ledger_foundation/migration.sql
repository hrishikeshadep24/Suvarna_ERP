-- AlterTable SalesInvoice
ALTER TABLE "SalesInvoice" ADD COLUMN "version" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN "isCurrent" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "parentInvoiceId" TEXT;

-- AlterTable CustomerLedgerEntry
ALTER TABLE "CustomerLedgerEntry" ADD COLUMN "status" TEXT NOT NULL DEFAULT 'ACTIVE',
ADD COLUMN "referencePaymentId" TEXT,
ADD COLUMN "metadata" TEXT;

-- CreateIndex
CREATE INDEX "CustomerLedgerEntry_customerId_date_idx" ON "CustomerLedgerEntry"("customerId", "date");

-- CreateIndex
CREATE INDEX "CustomerLedgerEntry_customerId_status_idx" ON "CustomerLedgerEntry"("customerId", "status");

-- AddForeignKey
ALTER TABLE "SalesInvoice" ADD CONSTRAINT "SalesInvoice_parentInvoiceId_fkey" FOREIGN KEY ("parentInvoiceId") REFERENCES "SalesInvoice"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomerLedgerEntry" ADD CONSTRAINT "CustomerLedgerEntry_referencePaymentId_fkey" FOREIGN KEY ("referencePaymentId") REFERENCES "PaymentReceipt"("id") ON DELETE SET NULL ON UPDATE CASCADE;
