import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma.service';
import {
  SupplierDto,
  CreateSupplierInput,
  InventoryItemDto,
  CreateInventoryItemInput,
  StockMovementDto,
  StockAdjustmentInput,
  InventorySummaryDto,
  InventoryStockByMetalDto,
  UserDto,
} from '@jewellery-erp/shared';
import { roundCurrency, roundWeight } from '../analytics/analytics.calculator';
import { generateCsv } from '../../common/utils/csv.util';

@Injectable()
export class InventoryService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Helper: Generate sequential movement number STK-YYYY-NNNN
   */
  private async generateMovementNumber(tx: any): Promise<string> {
    const year = new Date().getFullYear();
    const count = await tx.stockMovement.count();
    const nextNum = (count + 1).toString().padStart(5, '0');
    return `STK-${year}-${nextNum}`;
  }

  /**
   * Helper: Generate unique tag number TAG-YYYY-NNNN
   */
  private async generateTagNumber(tx: any): Promise<string> {
    const year = new Date().getFullYear();
    const count = await tx.inventoryItem.count();
    const nextNum = (count + 1).toString().padStart(5, '0');
    return `TAG-${year}-${nextNum}`;
  }

  /**
   * Helper: Generate supplier code SUP-YYYY-NNNN
   */
  private async generateSupplierCode(tx: any): Promise<string> {
    const year = new Date().getFullYear();
    const count = await tx.supplier.count();
    const nextNum = (count + 1).toString().padStart(4, '0');
    return `SUP-${year}-${nextNum}`;
  }

  // ==========================================
  // Supplier Management
  // ==========================================

  async createSupplier(input: CreateSupplierInput): Promise<SupplierDto> {
    const supplierCode =
      input.supplierCode || (await this.generateSupplierCode(this.prisma));

    const existing = await this.prisma.supplier.findUnique({
      where: { supplierCode },
    });
    if (existing) {
      throw new ConflictException(`Supplier with code "${supplierCode}" already exists`);
    }

    const supplier = await this.prisma.supplier.create({
      data: {
        supplierCode,
        name: input.name,
        contactPerson: input.contactPerson || null,
        phone: input.phone || null,
        email: input.email || null,
        address: input.address || null,
        city: input.city || null,
        state: input.state || null,
        gstin: input.gstin || null,
        pan: input.pan || null,
        openingBalance: input.openingBalance || 0,
        currentBalance: input.openingBalance || 0,
      },
    });

    return {
      id: supplier.id,
      supplierCode: supplier.supplierCode,
      name: supplier.name,
      contactPerson: supplier.contactPerson,
      phone: supplier.phone,
      email: supplier.email,
      address: supplier.address,
      city: supplier.city,
      state: supplier.state,
      gstin: supplier.gstin,
      pan: supplier.pan,
      openingBalance: Number(supplier.openingBalance),
      currentBalance: Number(supplier.currentBalance),
      isActive: supplier.isActive,
      createdAt: supplier.createdAt.toISOString(),
      updatedAt: supplier.updatedAt.toISOString(),
    };
  }

  async getSuppliers(): Promise<SupplierDto[]> {
    const list = await this.prisma.supplier.findMany({
      orderBy: { name: 'asc' },
    });

    return list.map((s) => ({
      id: s.id,
      supplierCode: s.supplierCode,
      name: s.name,
      contactPerson: s.contactPerson,
      phone: s.phone,
      email: s.email,
      address: s.address,
      city: s.city,
      state: s.state,
      gstin: s.gstin,
      pan: s.pan,
      openingBalance: Number(s.openingBalance),
      currentBalance: Number(s.currentBalance),
      isActive: s.isActive,
      createdAt: s.createdAt.toISOString(),
      updatedAt: s.updatedAt.toISOString(),
    }));
  }

  // ==========================================
  // Item Inward & Inventory Management
  // ==========================================

  async inwardItem(
    input: CreateInventoryItemInput,
    currentUser: UserDto,
  ): Promise<InventoryItemDto> {
    if (input.grossWeight <= 0) {
      throw new BadRequestException('Gross weight must be greater than zero');
    }
    if (input.netWeight <= 0) {
      throw new BadRequestException('Net weight must be greater than zero');
    }
    if (input.netWeight > input.grossWeight) {
      throw new BadRequestException('Net metal weight cannot exceed gross weight');
    }

    // Specific identification costing formula:
    // Metal Cost = Net Weight * Metal Cost per Gram
    // Total Cost = Metal Cost + Making Labor Cost + Stone Cost
    const metalCost = input.netWeight * (input.metalCostPerGram || 0);
    const totalPurchaseCost = roundCurrency(
      metalCost + (input.makingChargeCost || 0) + (input.stoneCost || 0),
    );

    const result = await this.prisma.$transaction(async (tx) => {
      const itemCode =
        input.itemCode || (await this.generateTagNumber(tx));

      const existing = await tx.inventoryItem.findUnique({
        where: { itemCode },
      });
      if (existing) {
        throw new ConflictException(`Inventory item with code "${itemCode}" already exists`);
      }

      if (input.supplierId) {
        const supplier = await tx.supplier.findUnique({
          where: { id: input.supplierId },
        });
        if (!supplier) {
          throw new NotFoundException(`Supplier with ID "${input.supplierId}" not found`);
        }
      }

      const item = await tx.inventoryItem.create({
        data: {
          itemCode,
          trackingType: input.trackingType || 'TAGGED',
          categoryId: input.categoryId || null,
          categoryName: input.categoryName,
          metalType: input.metalType || 'GOLD',
          purity: input.purity,
          hsnCode: input.hsnCode || '7113',
          description: input.description,
          designStyle: input.designStyle || null,
          grossWeight: input.grossWeight,
          stoneWeight: input.stoneWeight || 0,
          stoneCarat: input.stoneCarat || 0,
          netWeight: input.netWeight,
          quantity: input.quantity || 1,
          status: 'IN_STOCK',
          metalCostPerGram: input.metalCostPerGram || 0,
          makingChargeCost: input.makingChargeCost || 0,
          stoneCost: input.stoneCost || 0,
          totalPurchaseCost,
          supplierId: input.supplierId || null,
          purchaseDate: new Date(),
        },
        include: {
          supplier: true,
        },
      });

      // Auditable Stock Movement: Inward Receipt
      const movementNumber = await this.generateMovementNumber(tx);
      await tx.stockMovement.create({
        data: {
          movementNumber,
          movementType: 'PURCHASE_INWARD',
          inventoryItemId: item.id,
          quantityChange: item.quantity,
          grossWeightChange: item.grossWeight,
          netWeightChange: item.netWeight,
          unitCost: totalPurchaseCost,
          totalCost: totalPurchaseCost,
          referenceType: 'PURCHASE_ORDER',
          referenceId: input.supplierId || null,
          performedById: currentUser.id,
          remarks: `Inward receipt of ${item.description} (${item.itemCode})`,
        },
      });

      return item;
    });

    const now = new Date();
    const daysInStock = Math.floor(
      (now.getTime() - result.purchaseDate.getTime()) / (1000 * 60 * 60 * 24),
    );

    return {
      id: result.id,
      itemCode: result.itemCode,
      trackingType: result.trackingType,
      categoryId: result.categoryId,
      categoryName: result.categoryName,
      metalType: result.metalType,
      purity: result.purity,
      hsnCode: result.hsnCode,
      description: result.description,
      designStyle: result.designStyle,
      grossWeight: Number(result.grossWeight),
      stoneWeight: Number(result.stoneWeight || 0),
      stoneCarat: Number(result.stoneCarat || 0),
      netWeight: Number(result.netWeight),
      quantity: result.quantity,
      status: result.status,
      metalCostPerGram: Number(result.metalCostPerGram),
      makingChargeCost: Number(result.makingChargeCost),
      stoneCost: Number(result.stoneCost),
      totalPurchaseCost: Number(result.totalPurchaseCost),
      supplierId: result.supplierId,
      supplierName: result.supplier?.name || null,
      purchaseDate: result.purchaseDate.toISOString(),
      soldAt: result.soldAt ? result.soldAt.toISOString() : null,
      soldInvoiceId: result.soldInvoiceId,
      daysInStock,
      createdAt: result.createdAt.toISOString(),
      updatedAt: result.updatedAt.toISOString(),
    };
  }

  async getItems(query?: {
    status?: string;
    categoryId?: string;
    metalType?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: InventoryItemDto[]; total: number }> {
    const where: any = {};

    if (query?.status) {
      where.status = query.status;
    }
    if (query?.categoryId) {
      where.categoryId = query.categoryId;
    }
    if (query?.metalType) {
      where.metalType = query.metalType;
    }
    if (query?.search) {
      where.OR = [
        { itemCode: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
        { categoryName: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const page = Math.max(1, Number(query?.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query?.limit || 20)));
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      this.prisma.inventoryItem.findMany({
        where,
        include: { supplier: true },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.inventoryItem.count({ where }),
    ]);

    const now = new Date();
    const mapped = items.map((i) => {
      const daysInStock = Math.floor(
        (now.getTime() - i.purchaseDate.getTime()) / (1000 * 60 * 60 * 24),
      );
      return {
        id: i.id,
        itemCode: i.itemCode,
        trackingType: i.trackingType,
        categoryId: i.categoryId,
        categoryName: i.categoryName,
        metalType: i.metalType,
        purity: i.purity,
        hsnCode: i.hsnCode,
        description: i.description,
        designStyle: i.designStyle,
        grossWeight: Number(i.grossWeight),
        stoneWeight: Number(i.stoneWeight || 0),
        stoneCarat: Number(i.stoneCarat || 0),
        netWeight: Number(i.netWeight),
        quantity: i.quantity,
        status: i.status,
        metalCostPerGram: Number(i.metalCostPerGram),
        makingChargeCost: Number(i.makingChargeCost),
        stoneCost: Number(i.stoneCost),
        totalPurchaseCost: Number(i.totalPurchaseCost),
        supplierId: i.supplierId,
        supplierName: i.supplier?.name || null,
        purchaseDate: i.purchaseDate.toISOString(),
        soldAt: i.soldAt ? i.soldAt.toISOString() : null,
        soldInvoiceId: i.soldInvoiceId,
        daysInStock,
        createdAt: i.createdAt.toISOString(),
        updatedAt: i.updatedAt.toISOString(),
      };
    });

    return { items: mapped, total };
  }

  async getItemByCode(itemCode: string): Promise<InventoryItemDto> {
    const item = await this.prisma.inventoryItem.findUnique({
      where: { itemCode },
      include: { supplier: true },
    });

    if (!item) {
      throw new NotFoundException(`Inventory item with tag "${itemCode}" not found`);
    }

    const now = new Date();
    const daysInStock = Math.floor(
      (now.getTime() - item.purchaseDate.getTime()) / (1000 * 60 * 60 * 24),
    );

    return {
      id: item.id,
      itemCode: item.itemCode,
      trackingType: item.trackingType,
      categoryId: item.categoryId,
      categoryName: item.categoryName,
      metalType: item.metalType,
      purity: item.purity,
      hsnCode: item.hsnCode,
      description: item.description,
      designStyle: item.designStyle,
      grossWeight: Number(item.grossWeight),
      stoneWeight: Number(item.stoneWeight || 0),
      stoneCarat: Number(item.stoneCarat || 0),
      netWeight: Number(item.netWeight),
      quantity: item.quantity,
      status: item.status,
      metalCostPerGram: Number(item.metalCostPerGram),
      makingChargeCost: Number(item.makingChargeCost),
      stoneCost: Number(item.stoneCost),
      totalPurchaseCost: Number(item.totalPurchaseCost),
      supplierId: item.supplierId,
      supplierName: item.supplier?.name || null,
      purchaseDate: item.purchaseDate.toISOString(),
      soldAt: item.soldAt ? item.soldAt.toISOString() : null,
      soldInvoiceId: item.soldInvoiceId,
      daysInStock,
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
    };
  }

  // ==========================================
  // Stock Adjustment & Audit Ledger
  // ==========================================

  async adjustStock(
    input: StockAdjustmentInput,
    currentUser: UserDto,
  ): Promise<StockMovementDto> {
    const item = await this.prisma.inventoryItem.findUnique({
      where: { id: input.inventoryItemId },
    });

    if (!item) {
      throw new NotFoundException(`Inventory item with ID "${input.inventoryItemId}" not found`);
    }

    return await this.prisma.$transaction(async (tx) => {
      let nextStatus = item.status;
      let quantityChange = 0;
      let grossChange = 0;
      let netChange = 0;

      if (input.adjustmentType === 'DAMAGED') {
        nextStatus = 'DAMAGED';
        quantityChange = -item.quantity;
        grossChange = -Number(item.grossWeight);
        netChange = -Number(item.netWeight);
      } else if (input.adjustmentType === 'SCRAP_MELT') {
        nextStatus = 'MELTED';
        quantityChange = -item.quantity;
        grossChange = -Number(item.grossWeight);
        netChange = -Number(item.netWeight);
      } else if (input.adjustmentType === 'ADJUSTMENT_REDUCE') {
        const qty = input.quantityChange || 1;
        if (item.quantity - qty < 0) {
          throw new BadRequestException('Adjustment would result in negative stock quantity');
        }
        quantityChange = -qty;
        grossChange = -(input.grossWeightChange || Number(item.grossWeight));
        netChange = -(input.netWeightChange || Number(item.netWeight));
        if (item.quantity - qty === 0) {
          nextStatus = 'SOLD';
        }
      } else if (input.adjustmentType === 'ADJUSTMENT_ADD') {
        const qty = input.quantityChange || 1;
        quantityChange = qty;
        grossChange = input.grossWeightChange || Number(item.grossWeight);
        netChange = input.netWeightChange || Number(item.netWeight);
        nextStatus = 'IN_STOCK';
      }

      await tx.inventoryItem.update({
        where: { id: item.id },
        data: {
          status: nextStatus,
          quantity: Math.max(0, item.quantity + quantityChange),
        },
      });

      const movementNumber = await this.generateMovementNumber(tx);
      const movement = await tx.stockMovement.create({
        data: {
          movementNumber,
          movementType: input.adjustmentType,
          inventoryItemId: item.id,
          quantityChange,
          grossWeightChange: grossChange,
          netWeightChange: netChange,
          unitCost: item.totalPurchaseCost,
          totalCost: item.totalPurchaseCost,
          referenceType: 'STOCK_ADJUSTMENT',
          performedById: currentUser.id,
          remarks: input.reason,
        },
      });

      return {
        id: movement.id,
        movementNumber: movement.movementNumber,
        movementDate: movement.movementDate.toISOString(),
        movementType: movement.movementType,
        inventoryItemId: movement.inventoryItemId,
        itemCode: item.itemCode,
        itemDescription: item.description,
        categoryName: item.categoryName,
        quantityChange: movement.quantityChange,
        grossWeightChange: Number(movement.grossWeightChange),
        netWeightChange: Number(movement.netWeightChange),
        unitCost: Number(movement.unitCost),
        totalCost: Number(movement.totalCost),
        referenceType: movement.referenceType,
        referenceId: movement.referenceId,
        performedByName: currentUser.name,
        remarks: movement.remarks,
        createdAt: movement.createdAt.toISOString(),
      };
    });
  }

  // ==========================================
  // Inventory Summary & Valuation Dashboard
  // ==========================================

  async getInventorySummary(agingThresholdDays = 90): Promise<InventorySummaryDto> {
    const inStockItems = await this.prisma.inventoryItem.findMany({
      where: { status: 'IN_STOCK' },
    });

    let totalInStockItems = 0;
    let totalInStockGrossWeightGrams = 0;
    let totalInStockNetWeightGrams = 0;
    let totalValuation = 0;

    const metalMap = new Map<
      string,
      {
        metalType: string;
        purity: string;
        itemsCount: number;
        totalGrossWeight: number;
        totalNetWeight: number;
        totalValuation: number;
      }
    >();

    const now = new Date();
    const thresholdDate = new Date(now.getTime() - agingThresholdDays * 24 * 60 * 60 * 1000);
    let slowMovingCount = 0;

    for (const item of inStockItems) {
      totalInStockItems += item.quantity;
      const gWt = Number(item.grossWeight);
      const nWt = Number(item.netWeight);
      const val = Number(item.totalPurchaseCost);

      totalInStockGrossWeightGrams += gWt;
      totalInStockNetWeightGrams += nWt;
      totalValuation += val;

      const key = `${item.metalType}::${item.purity}`;
      let m = metalMap.get(key);
      if (!m) {
        m = {
          metalType: item.metalType,
          purity: item.purity,
          itemsCount: 0,
          totalGrossWeight: 0,
          totalNetWeight: 0,
          totalValuation: 0,
        };
        metalMap.set(key, m);
      }
      m.itemsCount += item.quantity;
      m.totalGrossWeight += gWt;
      m.totalNetWeight += nWt;
      m.totalValuation += val;

      if (item.purchaseDate <= thresholdDate) {
        slowMovingCount += 1;
      }
    }

    const stockByMetal: InventoryStockByMetalDto[] = Array.from(metalMap.values()).map((m) => ({
      metalType: m.metalType,
      purity: m.purity,
      itemsCount: m.itemsCount,
      totalGrossWeight: roundWeight(m.totalGrossWeight),
      totalNetWeight: roundWeight(m.totalNetWeight),
      totalValuation: roundCurrency(m.totalValuation),
    }));

    return {
      totalInStockItems,
      totalInStockNetWeightGrams: roundWeight(totalInStockNetWeightGrams),
      totalInStockGrossWeightGrams: roundWeight(totalInStockGrossWeightGrams),
      totalValuation: roundCurrency(totalValuation),
      valuationMethod: 'Specific Identification (Actual Inward Acquisition Cost)',
      stockByMetal,
      slowMovingCount,
      agingThresholdDays,
    };
  }

  async getStockMovements(query?: {
    inventoryItemId?: string;
    movementType?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<StockMovementDto[]> {
    const where: any = {};
    if (query?.inventoryItemId) {
      where.inventoryItemId = query.inventoryItemId;
    }
    if (query?.movementType) {
      where.movementType = query.movementType;
    }
    if (query?.startDate || query?.endDate) {
      where.movementDate = {};
      if (query.startDate) where.movementDate.gte = new Date(query.startDate);
      if (query.endDate) where.movementDate.lte = new Date(query.endDate);
    }

    const movements = await this.prisma.stockMovement.findMany({
      where,
      include: {
        inventoryItem: true,
        performedBy: true,
      },
      orderBy: { movementDate: 'desc' },
      take: 100,
    });

    return movements.map((m) => ({
      id: m.id,
      movementNumber: m.movementNumber,
      movementDate: m.movementDate.toISOString(),
      movementType: m.movementType,
      inventoryItemId: m.inventoryItemId,
      itemCode: m.inventoryItem?.itemCode,
      itemDescription: m.inventoryItem?.description,
      categoryName: m.inventoryItem?.categoryName,
      quantityChange: m.quantityChange,
      grossWeightChange: Number(m.grossWeightChange),
      netWeightChange: Number(m.netWeightChange),
      unitCost: Number(m.unitCost),
      totalCost: Number(m.totalCost),
      referenceType: m.referenceType,
      referenceId: m.referenceId,
      performedByName: m.performedBy?.name || null,
      remarks: m.remarks,
      createdAt: m.createdAt.toISOString(),
    }));
  }

  /**
   * Export Inventory Valuation as secure CSV
   */
  async exportValuationCsv(query?: { status?: string; categoryId?: string }): Promise<string> {
    const where: any = {};
    if (query?.status) {
      where.status = query.status;
    } else {
      where.status = 'IN_STOCK';
    }
    if (query?.categoryId) {
      where.categoryId = query.categoryId;
    }

    const items = await this.prisma.inventoryItem.findMany({
      where,
      include: {
        category: true,
        supplier: true,
      },
      orderBy: { itemCode: 'asc' },
    });

    const headers = [
      'Item Code',
      'Category',
      'Description',
      'Metal Type',
      'Purity',
      'Gross Weight (g)',
      'Net Weight (g)',
      'Metal Cost/g (INR)',
      'Making Cost (INR)',
      'Stone Cost (INR)',
      'Total Cost (INR)',
      'Status',
      'Supplier',
      'Purchase Date',
    ];

    const rows = items.map((it) => [
      it.itemCode,
      it.categoryName || it.category?.name || '',
      it.description,
      it.metalType,
      it.purity,
      Number(it.grossWeight),
      Number(it.netWeight),
      Number(it.metalCostPerGram),
      Number(it.makingChargeCost),
      Number(it.stoneCost),
      Number(it.totalPurchaseCost),
      it.status,
      it.supplier?.name || '',
      it.purchaseDate instanceof Date ? it.purchaseDate.toISOString().slice(0, 10) : String(it.purchaseDate).slice(0, 10),
    ]);

    return generateCsv(headers, rows);
  }
}
