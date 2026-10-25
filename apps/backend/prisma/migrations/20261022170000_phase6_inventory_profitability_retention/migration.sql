-- DropForeignKey
ALTER TABLE "SalesInvoiceItem" DROP CONSTRAINT "SalesInvoiceItem_categoryId_fkey";

-- AlterTable
ALTER TABLE "AuditLog" DROP COLUMN "entityType",
DROP COLUMN "newValues",
DROP COLUMN "oldValues",
DROP COLUMN "timestamp",
ADD COLUMN     "changes" TEXT,
ADD COLUMN     "entityName" TEXT NOT NULL,
ADD COLUMN     "performedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "userAgent" TEXT;

-- AlterTable
ALTER TABLE "BillCorrectionRequest" ALTER COLUMN "requestedByName" DROP NOT NULL,
ALTER COLUMN "requestedByRole" DROP NOT NULL;

-- AlterTable
ALTER TABLE "BusinessSettings" ALTER COLUMN "shopName" SET DEFAULT 'SUVARNA Jewellery',
ALTER COLUMN "state" DROP DEFAULT,
ALTER COLUMN "stateCode" DROP DEFAULT;

-- AlterTable
ALTER TABLE "DailyMetalRate" ALTER COLUMN "gold18kRate" DROP NOT NULL,
ALTER COLUMN "gold20kRate" DROP NOT NULL,
ALTER COLUMN "gold14kRate" DROP NOT NULL;

-- AlterTable
ALTER TABLE "SalesInvoiceHistory" ALTER COLUMN "changeReason" SET NOT NULL,
ALTER COLUMN "changedByName" DROP NOT NULL,
ALTER COLUMN "changedByRole" DROP NOT NULL;

-- AlterTable
ALTER TABLE "SalesInvoiceItem" ADD COLUMN     "costOfGoodsSold" DECIMAL(12,2),
ADD COLUMN     "inventoryItemId" TEXT,
ALTER COLUMN "grossWeight" SET DEFAULT 0.000,
ALTER COLUMN "stoneWeight" DROP NOT NULL,
ALTER COLUMN "makingChargeType" DROP NOT NULL,
ALTER COLUMN "makingChargeRate" DROP NOT NULL,
ALTER COLUMN "stoneValue" DROP NOT NULL,
ALTER COLUMN "wastagePercentage" DROP NOT NULL,
ALTER COLUMN "gstRate" SET DEFAULT 3.00;

-- CreateTable
CREATE TABLE "Supplier" (
    "id" TEXT NOT NULL,
    "supplierCode" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "contactPerson" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "address" TEXT,
    "city" TEXT,
    "state" TEXT,
    "gstin" TEXT,
    "pan" TEXT,
    "openingBalance" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "currentBalance" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Supplier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InventoryItem" (
    "id" TEXT NOT NULL,
    "itemCode" TEXT NOT NULL,
    "trackingType" TEXT NOT NULL DEFAULT 'TAGGED',
    "categoryId" TEXT,
    "categoryName" TEXT NOT NULL DEFAULT '',
    "metalType" TEXT NOT NULL DEFAULT 'GOLD',
    "purity" TEXT NOT NULL,
    "hsnCode" TEXT NOT NULL DEFAULT '7113',
    "description" TEXT NOT NULL,
    "designStyle" TEXT,
    "grossWeight" DECIMAL(12,3) NOT NULL DEFAULT 0.000,
    "stoneWeight" DECIMAL(12,3) DEFAULT 0.000,
    "stoneCarat" DECIMAL(8,2) DEFAULT 0.00,
    "netWeight" DECIMAL(12,3) NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "status" TEXT NOT NULL DEFAULT 'IN_STOCK',
    "metalCostPerGram" DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    "makingChargeCost" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "stoneCost" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "totalPurchaseCost" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "supplierId" TEXT,
    "purchaseDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "soldAt" TIMESTAMP(3),
    "soldInvoiceId" TEXT,
    "soldInvoiceItemId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InventoryItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StockMovement" (
    "id" TEXT NOT NULL,
    "movementNumber" TEXT NOT NULL,
    "movementDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "movementType" TEXT NOT NULL,
    "inventoryItemId" TEXT NOT NULL,
    "quantityChange" INTEGER NOT NULL,
    "grossWeightChange" DECIMAL(12,3) NOT NULL,
    "netWeightChange" DECIMAL(12,3) NOT NULL,
    "unitCost" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "totalCost" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "referenceType" TEXT,
    "referenceId" TEXT,
    "performedById" TEXT,
    "remarks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StockMovement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Expense" (
    "id" TEXT NOT NULL,
    "expenseNumber" TEXT NOT NULL,
    "expenseDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "category" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "paymentMode" TEXT NOT NULL DEFAULT 'CASH',
    "referenceNumber" TEXT,
    "payeeName" TEXT,
    "description" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Expense_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CustomerFollowUp" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "contactDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "channel" TEXT NOT NULL DEFAULT 'PHONE_CALL',
    "followUpType" TEXT NOT NULL DEFAULT 'LAPSED_REACTIVATION',
    "status" TEXT NOT NULL DEFAULT 'CONTACTED',
    "remarks" TEXT,
    "recordedById" TEXT NOT NULL,
    "resultingInvoiceId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CustomerFollowUp_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Supplier_supplierCode_key" ON "Supplier"("supplierCode");

-- CreateIndex
CREATE INDEX "Supplier_name_idx" ON "Supplier"("name");

-- CreateIndex
CREATE UNIQUE INDEX "InventoryItem_itemCode_key" ON "InventoryItem"("itemCode");

-- CreateIndex
CREATE INDEX "InventoryItem_itemCode_idx" ON "InventoryItem"("itemCode");

-- CreateIndex
CREATE INDEX "InventoryItem_status_idx" ON "InventoryItem"("status");

-- CreateIndex
CREATE INDEX "InventoryItem_metalType_purity_idx" ON "InventoryItem"("metalType", "purity");

-- CreateIndex
CREATE INDEX "InventoryItem_categoryId_idx" ON "InventoryItem"("categoryId");

-- CreateIndex
CREATE UNIQUE INDEX "StockMovement_movementNumber_key" ON "StockMovement"("movementNumber");

-- CreateIndex
CREATE INDEX "StockMovement_inventoryItemId_movementDate_idx" ON "StockMovement"("inventoryItemId", "movementDate");

-- CreateIndex
CREATE INDEX "StockMovement_movementType_idx" ON "StockMovement"("movementType");

-- CreateIndex
CREATE INDEX "StockMovement_referenceId_idx" ON "StockMovement"("referenceId");

-- CreateIndex
CREATE UNIQUE INDEX "Expense_expenseNumber_key" ON "Expense"("expenseNumber");

-- CreateIndex
CREATE INDEX "Expense_expenseDate_idx" ON "Expense"("expenseDate");

-- CreateIndex
CREATE INDEX "Expense_category_idx" ON "Expense"("category");

-- CreateIndex
CREATE INDEX "CustomerFollowUp_customerId_contactDate_idx" ON "CustomerFollowUp"("customerId", "contactDate");

-- CreateIndex
CREATE INDEX "CustomerFollowUp_status_idx" ON "CustomerFollowUp"("status");

-- AddForeignKey
ALTER TABLE "SalesInvoiceItem" ADD CONSTRAINT "SalesInvoiceItem_inventoryItemId_fkey" FOREIGN KEY ("inventoryItemId") REFERENCES "InventoryItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesInvoiceItem" ADD CONSTRAINT "SalesInvoiceItem_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventoryItem" ADD CONSTRAINT "InventoryItem_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventoryItem" ADD CONSTRAINT "InventoryItem_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_inventoryItemId_fkey" FOREIGN KEY ("inventoryItemId") REFERENCES "InventoryItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_performedById_fkey" FOREIGN KEY ("performedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomerFollowUp" ADD CONSTRAINT "CustomerFollowUp_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomerFollowUp" ADD CONSTRAINT "CustomerFollowUp_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomerFollowUp" ADD CONSTRAINT "CustomerFollowUp_resultingInvoiceId_fkey" FOREIGN KEY ("resultingInvoiceId") REFERENCES "SalesInvoice"("id") ON DELETE SET NULL ON UPDATE CASCADE;
