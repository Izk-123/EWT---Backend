// src/dashboard/dashboard.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, MoreThanOrEqual, LessThanOrEqual, In } from 'typeorm';
import { DashboardFiltersDto } from './dto/dashboard-filters.dto';
import { DashboardResponseDto } from './dto/dashboard-response.dto';
import { Period } from './dto/period.enum';
import { User, UserRole } from '../users/user.entity';
import { Invoice } from '../invoices/entities/invoice.entity';
import { InvoiceStatus } from '../invoices/enums/invoice-status.enum';
import { Quotation } from '../quotations/entities/quotation.entity';
import { QuotationStatus } from '../quotations/enums/quotation-status.enum';
import { PurchaseOrder } from '../purchase-orders/entities/purchase-order.entity';
import { PurchaseOrderStatus } from '../purchase-orders/enums/purchase-order-status.enum';
import { Article } from '../articles/entities/article.entity';
import { Announcement } from '../announcements/entities/announcement.entity';

@Injectable()
export class DashboardService {
  private readonly logger = new Logger(DashboardService.name);

  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Invoice)
    private invoiceRepository: Repository<Invoice>,
    @InjectRepository(Quotation)
    private quotationRepository: Repository<Quotation>,
    @InjectRepository(PurchaseOrder)
    private purchaseOrderRepository: Repository<PurchaseOrder>,
    @InjectRepository(Article)
    private articleRepository: Repository<Article>,
    @InjectRepository(Announcement)
    private announcementRepository: Repository<Announcement>,
  ) {}

  private getDateRange(filters: DashboardFiltersDto): {
    startDate: Date | null;
    endDate: Date | null;
  } {
    let startDate: Date | null = null;
    let endDate: Date | null = null;

    if (filters.startDate) {
      startDate = new Date(filters.startDate);
      startDate.setHours(0, 0, 0, 0);
    }

    if (filters.endDate) {
      endDate = new Date(filters.endDate);
      endDate.setHours(23, 59, 59, 999);
    }

    if (filters.period) {
      const now = new Date();
      switch (filters.period) {
        case Period.TODAY:
          startDate = new Date(now);
          startDate.setHours(0, 0, 0, 0);
          endDate = new Date(now);
          endDate.setHours(23, 59, 59, 999);
          break;
        case Period.WEEK:
          startDate = new Date(now);
          startDate.setDate(now.getDate() - now.getDay());
          startDate.setHours(0, 0, 0, 0);
          endDate = new Date(startDate);
          endDate.setDate(startDate.getDate() + 6);
          endDate.setHours(23, 59, 59, 999);
          break;
        case Period.MONTH:
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          startDate.setHours(0, 0, 0, 0);
          endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
          endDate.setHours(23, 59, 59, 999);
          break;
        case Period.QUARTER:
          const quarter = Math.floor(now.getMonth() / 3);
          startDate = new Date(now.getFullYear(), quarter * 3, 1);
          startDate.setHours(0, 0, 0, 0);
          endDate = new Date(now.getFullYear(), quarter * 3 + 3, 0);
          endDate.setHours(23, 59, 59, 999);
          break;
        case Period.YEAR:
          startDate = new Date(now.getFullYear(), 0, 1);
          startDate.setHours(0, 0, 0, 0);
          endDate = new Date(now.getFullYear(), 11, 31);
          endDate.setHours(23, 59, 59, 999);
          break;
        case Period.ALL:
          startDate = null;
          endDate = null;
          break;
      }
    }

    if (startDate && !endDate) {
      endDate = new Date();
      endDate.setHours(23, 59, 59, 999);
    }

    if (!startDate && endDate) {
      startDate = new Date('1970-01-01');
    }

    return { startDate, endDate };
  }

  private getDateFilter(startDate: Date | null, endDate: Date | null): any {
    if (startDate && endDate) {
      return { createdAt: Between(startDate, endDate) };
    } else if (startDate) {
      return { createdAt: MoreThanOrEqual(startDate) };
    } else if (endDate) {
      return { createdAt: LessThanOrEqual(endDate) };
    }
    return {};
  }

  private async getCountWithFilter(
    repository: Repository<any>,
    field: string,
    filter: any,
    additionalWhere?: any,
  ): Promise<number> {
    const where = { ...filter, ...additionalWhere };
    return repository.count({ where });
  }

  private async getSumWithFilter(
    repository: Repository<any>,
    field: string,
    filter: any,
    additionalWhere?: any,
  ): Promise<number> {
    const where = { ...filter, ...additionalWhere };
    const result = await repository
      .createQueryBuilder('entity')
      .select(`SUM(entity.${field})`, 'sum')
      .where(where)
      .getRawOne();
    return parseFloat(result?.sum) || 0;
  }

  /**
   * Get revenue grouped by month using QueryBuilder
   * This is the FIXED version - no MongoDB-style operators
   */
  private async getRevenueByMonth(
    startDate: Date | null,
    endDate: Date | null,
    baseFilter: any,
  ): Promise<any[]> {
    const query = this.invoiceRepository
      .createQueryBuilder('invoice')
      .select('EXTRACT(YEAR FROM invoice.createdAt)', 'year')
      .addSelect('EXTRACT(MONTH FROM invoice.createdAt)', 'month')
      .addSelect('SUM(invoice.totalDue)', 'revenue')
      .addSelect('COUNT(invoice.id)', 'count')
      .where('invoice.status IN (:...statuses)', {
        statuses: [InvoiceStatus.PAID, InvoiceStatus.PARTIALLY_PAID],
      });

    // Apply base filters (excluding createdAt which we handle separately)
    if (baseFilter) {
      const { createdAt, ...otherFilters } = baseFilter;
      Object.entries(otherFilters).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          query.andWhere(`invoice.${key} = :${key}`, { [key]: value });
        }
      });
    }

    // Add date range using proper SQL conditions
    if (startDate) {
      query.andWhere('invoice.createdAt >= :startDate', { startDate });
    }
    if (endDate) {
      query.andWhere('invoice.createdAt <= :endDate', { endDate });
    }

    // Group and order
    query.groupBy('EXTRACT(YEAR FROM invoice.createdAt), EXTRACT(MONTH FROM invoice.createdAt)');
    query.orderBy('EXTRACT(YEAR FROM invoice.createdAt)', 'DESC');
    query.addOrderBy('EXTRACT(MONTH FROM invoice.createdAt)', 'DESC');
    query.limit(12);

    const results = await query.getRawMany();

    return results.map(row => ({
      month: new Date(parseInt(row.year), parseInt(row.month) - 1, 1),
      revenue: parseFloat(row.revenue) || 0,
      count: parseInt(row.count) || 0,
    }));
  }

  private async getLanguagePairStatsInternal(
    startDate: Date | null,
    endDate: Date | null,
  ): Promise<any[]> {
    const query = this.quotationRepository
      .createQueryBuilder('quotation')
      .select('quotation.sourceLanguage', 'sourceLanguage')
      .addSelect('quotation.targetLanguage', 'targetLanguage')
      .addSelect('COUNT(quotation.id)', 'count')
      .addSelect('SUM(quotation.totalDue)', 'revenue')
      .where('quotation.sourceLanguage IS NOT NULL')
      .andWhere('quotation.targetLanguage IS NOT NULL');

    if (startDate) {
      query.andWhere('quotation.createdAt >= :startDate', { startDate });
    }
    if (endDate) {
      query.andWhere('quotation.createdAt <= :endDate', { endDate });
    }

    query.groupBy('quotation.sourceLanguage, quotation.targetLanguage');
    query.orderBy('COUNT(quotation.id)', 'DESC');
    query.limit(10);

    const result = await query.getRawMany();
    return result.map((r) => ({
      source: r.sourceLanguage,
      target: r.targetLanguage,
      count: parseInt(r.count) || 0,
      revenue: parseFloat(r.revenue) || 0,
    }));
  }

  private async getProjectTypeStats(
    startDate: Date | null,
    endDate: Date | null,
    baseFilter: any,
  ): Promise<any[]> {
    const query = this.quotationRepository
      .createQueryBuilder('quotation')
      .select('quotation.quoteType', 'type')
      .addSelect('COUNT(quotation.id)', 'count')
      .addSelect('SUM(quotation.totalDue)', 'revenue')
      .where(baseFilter);

    if (startDate) {
      query.andWhere('quotation.createdAt >= :startDate', { startDate });
    }
    if (endDate) {
      query.andWhere('quotation.createdAt <= :endDate', { endDate });
    }

    query.groupBy('quotation.quoteType');
    query.orderBy('COUNT(quotation.id)', 'DESC');

    const result = await query.getRawMany();
    return result.map((r) => ({
      type: r.type,
      count: parseInt(r.count) || 0,
      revenue: parseFloat(r.revenue) || 0,
    }));
  }

  async getDashboardStats(filters: DashboardFiltersDto, currentUser: User): Promise<DashboardResponseDto> {
    const { startDate, endDate } = this.getDateRange(filters);
    const dateFilter = this.getDateFilter(startDate, endDate);

    const isCustomer = currentUser.role === UserRole.CUSTOMER;
    const isTranslator = currentUser.role === UserRole.TRANSLATOR;

    let userFilter = dateFilter;
    let invoiceFilter = dateFilter;
    let quotationFilter = dateFilter;
    let purchaseOrderFilter = dateFilter;
    let articleFilter = dateFilter;
    let announcementFilter = dateFilter;

    if (isCustomer) {
      userFilter = { ...dateFilter, id: currentUser.id };
      invoiceFilter = { ...dateFilter, clientUserId: currentUser.id };
      quotationFilter = { ...dateFilter, clientUserId: currentUser.id };
      articleFilter = { ...dateFilter, isPublished: true };
      announcementFilter = { ...dateFilter, status: 'published' };
    } else if (isTranslator) {
      invoiceFilter = { ...dateFilter, createdBy: currentUser.id };
      quotationFilter = { ...dateFilter, createdBy: currentUser.id };
      purchaseOrderFilter = { ...dateFilter, createdBy: currentUser.id };
    }

    const [
      totalUsers, activeUsers,
      totalInvoices, sentInvoices, paidInvoices, overdueInvoices, draftInvoices,
      totalQuotations, sentQuotations, acceptedQuotations, convertedQuotations,
      totalPurchaseOrders, sentPurchaseOrders, fulfilledPurchaseOrders,
      totalArticles, publishedArticles,
      totalAnnouncements, publishedAnnouncements,
      totalRevenue, paidRevenue, totalPurchaseOrderValue,
    ] = await Promise.all([
      this.getCountWithFilter(this.userRepository, 'createdAt', userFilter),
      this.getCountWithFilter(this.userRepository, 'createdAt', userFilter, { isActive: true }),
      this.getCountWithFilter(this.invoiceRepository, 'createdAt', invoiceFilter),
      this.getCountWithFilter(this.invoiceRepository, 'createdAt', invoiceFilter, { status: InvoiceStatus.SENT }),
      this.getCountWithFilter(this.invoiceRepository, 'createdAt', invoiceFilter, { status: InvoiceStatus.PAID }),
      this.getCountWithFilter(this.invoiceRepository, 'createdAt', invoiceFilter, { status: InvoiceStatus.OVERDUE }),
      this.getCountWithFilter(this.invoiceRepository, 'createdAt', invoiceFilter, { status: InvoiceStatus.DRAFT }),
      this.getCountWithFilter(this.quotationRepository, 'createdAt', quotationFilter),
      this.getCountWithFilter(this.quotationRepository, 'createdAt', quotationFilter, { status: QuotationStatus.SENT }),
      this.getCountWithFilter(this.quotationRepository, 'createdAt', quotationFilter, { status: QuotationStatus.ACCEPTED }),
      this.getCountWithFilter(this.quotationRepository, 'createdAt', quotationFilter, { status: QuotationStatus.CONVERTED }),
      this.getCountWithFilter(this.purchaseOrderRepository, 'createdAt', purchaseOrderFilter),
      this.getCountWithFilter(this.purchaseOrderRepository, 'createdAt', purchaseOrderFilter, { status: PurchaseOrderStatus.SENT }),
      this.getCountWithFilter(this.purchaseOrderRepository, 'createdAt', purchaseOrderFilter, { status: PurchaseOrderStatus.FULFILLED }),
      this.getCountWithFilter(this.articleRepository, 'createdAt', articleFilter),
      this.getCountWithFilter(this.articleRepository, 'createdAt', articleFilter, { isPublished: true }),
      this.getCountWithFilter(this.announcementRepository, 'createdAt', announcementFilter),
      this.getCountWithFilter(this.announcementRepository, 'createdAt', announcementFilter, { status: 'published' }),
      this.getSumWithFilter(this.invoiceRepository, 'totalDue', invoiceFilter),
      this.getSumWithFilter(this.invoiceRepository, 'totalDue', invoiceFilter, { status: InvoiceStatus.PAID }),
      this.getSumWithFilter(this.purchaseOrderRepository, 'totalDue', purchaseOrderFilter),
    ]);

    const [translators, customers, admins, partiallyPaidInvoices, draftQuotations] = await Promise.all([
      this.getCountWithFilter(this.userRepository, 'createdAt', userFilter, { role: UserRole.TRANSLATOR }),
      this.getCountWithFilter(this.userRepository, 'createdAt', userFilter, { role: UserRole.CUSTOMER }),
      this.getCountWithFilter(this.userRepository, 'createdAt', userFilter, { role: UserRole.ADMIN }),
      this.getCountWithFilter(this.invoiceRepository, 'createdAt', invoiceFilter, { status: InvoiceStatus.PARTIALLY_PAID }),
      this.getCountWithFilter(this.quotationRepository, 'createdAt', quotationFilter, { status: QuotationStatus.DRAFT }),
    ]);

    const [rejectedQuotations, expiredQuotations, draftPurchaseOrders, cancelledPurchaseOrders] = await Promise.all([
      this.getCountWithFilter(this.quotationRepository, 'createdAt', quotationFilter, { status: QuotationStatus.REJECTED }),
      this.getCountWithFilter(this.quotationRepository, 'createdAt', quotationFilter, { status: QuotationStatus.EXPIRED }),
      this.getCountWithFilter(this.purchaseOrderRepository, 'createdAt', purchaseOrderFilter, { status: PurchaseOrderStatus.DRAFT }),
      this.getCountWithFilter(this.purchaseOrderRepository, 'createdAt', purchaseOrderFilter, { status: PurchaseOrderStatus.CANCELLED }),
    ]);

    const draftArticles = await this.getCountWithFilter(
      this.articleRepository,
      'createdAt',
      articleFilter,
      { isPublished: false }
    );

    const [draftAnnouncements, archivedAnnouncements] = await Promise.all([
      this.getCountWithFilter(this.announcementRepository, 'createdAt', announcementFilter, { status: 'draft' }),
      this.getCountWithFilter(this.announcementRepository, 'createdAt', announcementFilter, { status: 'archived' }),
    ]);

    // Get revenue by month - using the FIXED method
    const revenueByMonth = await this.getRevenueByMonth(startDate, endDate, invoiceFilter);

    // Get recent items
    const [recentInvoices, recentQuotations] = await Promise.all([
      this.invoiceRepository.find({
        where: invoiceFilter,
        order: { createdAt: 'DESC' },
        take: 5,
      }),
      this.quotationRepository.find({
        where: quotationFilter,
        order: { createdAt: 'DESC' },
        take: 5,
      }),
    ]);

    // Language pair stats (for translation company)
    const languagePairStats = await this.getLanguagePairStatsInternal(startDate, endDate);

    // Project counts by type
    const projectTypeStats = await this.getProjectTypeStats(startDate, endDate, quotationFilter);

    // Calculate conversion rates
    const conversionRate = totalQuotations > 0 ? (acceptedQuotations / totalQuotations) * 100 : 0;
    const sentToPaidRate = sentInvoices > 0 ? (paidInvoices / sentInvoices) * 100 : 0;
    const averageInvoiceValue = totalInvoices > 0 ? totalRevenue / totalInvoices : 0;

    // Build response
    return {
      period: {
        startDate: startDate?.toISOString() || null,
        endDate: endDate?.toISOString() || null,
        label: filters.period || 'all',
      },
      counts: {
        users: {
          total: totalUsers,
          active: activeUsers,
          translators,
          customers,
          admins,
        },
        invoices: {
          total: totalInvoices,
          draft: draftInvoices,
          sent: sentInvoices,
          paid: paidInvoices,
          overdue: overdueInvoices,
          partiallyPaid: partiallyPaidInvoices,
        },
        quotations: {
          total: totalQuotations,
          draft: draftQuotations,
          sent: sentQuotations,
          accepted: acceptedQuotations,
          rejected: rejectedQuotations,
          expired: expiredQuotations,
          converted: convertedQuotations,
        },
        purchaseOrders: {
          total: totalPurchaseOrders,
          draft: draftPurchaseOrders,
          sent: sentPurchaseOrders,
          fulfilled: fulfilledPurchaseOrders,
          cancelled: cancelledPurchaseOrders,
        },
        articles: {
          total: totalArticles,
          published: publishedArticles,
          draft: draftArticles,
        },
        announcements: {
          total: totalAnnouncements,
          published: publishedAnnouncements,
          draft: draftAnnouncements,
          archived: archivedAnnouncements,
        },
      },
      financials: {
        totalRevenue,
        paidRevenue,
        outstandingRevenue: totalRevenue - paidRevenue,
        totalPurchaseOrderValue,
        averageInvoiceValue,
        conversionRate,
        sentToPaidRate,
      },
      languagePairs: languagePairStats,
      projectTypes: projectTypeStats,
      revenueByMonth,
      recentItems: {
        invoices: recentInvoices,
        quotations: recentQuotations,
      },
      timestamp: new Date().toISOString(),
    };
  }

  async getSummaryStats(filters: DashboardFiltersDto, currentUser: User): Promise<DashboardResponseDto> {
    const isCustomer = currentUser.role === UserRole.CUSTOMER;
    const { startDate, endDate } = this.getDateRange(filters);
    const dateFilter = this.getDateFilter(startDate, endDate);

    let invoiceFilter = dateFilter;
    let quotationFilter = dateFilter;

    if (isCustomer) {
      invoiceFilter = { ...dateFilter, clientUserId: currentUser.id };
      quotationFilter = { ...dateFilter, clientUserId: currentUser.id };
    }

    const [totalInvoices, totalQuotations, totalRevenue] = await Promise.all([
      this.getCountWithFilter(this.invoiceRepository, 'createdAt', invoiceFilter),
      this.getCountWithFilter(this.quotationRepository, 'createdAt', quotationFilter),
      this.getSumWithFilter(this.invoiceRepository, 'totalDue', invoiceFilter),
    ]);

    return {
      period: {
        startDate: startDate?.toISOString() || null,
        endDate: endDate?.toISOString() || null,
        label: filters.period || 'all',
      },
      counts: {
        users: { total: 0, active: 0, translators: 0, customers: 0, admins: 0 },
        invoices: {
          total: totalInvoices,
          draft: 0,
          sent: 0,
          paid: 0,
          overdue: 0,
          partiallyPaid: 0,
        },
        quotations: {
          total: totalQuotations,
          draft: 0,
          sent: 0,
          accepted: 0,
          rejected: 0,
          expired: 0,
          converted: 0,
        },
        purchaseOrders: {
          total: 0,
          draft: 0,
          sent: 0,
          fulfilled: 0,
          cancelled: 0,
        },
        articles: { total: 0, published: 0, draft: 0 },
        announcements: { total: 0, published: 0, draft: 0, archived: 0 },
      },
      financials: {
        totalRevenue,
        paidRevenue: 0,
        outstandingRevenue: 0,
        totalPurchaseOrderValue: 0,
        averageInvoiceValue: 0,
        conversionRate: 0,
        sentToPaidRate: 0,
      },
      languagePairs: [],
      projectTypes: [],
      revenueByMonth: [],
      recentItems: { invoices: [], quotations: [] },
      timestamp: new Date().toISOString(),
    };
  }

  async getRevenueAnalytics(filters: DashboardFiltersDto, currentUser: User): Promise<any> {
    const { startDate, endDate } = this.getDateRange(filters);
    const dateFilter = this.getDateFilter(startDate, endDate);
    const filter = { ...dateFilter };

    const [revenueByStatus, revenueByClient] = await Promise.all([
      this.invoiceRepository
        .createQueryBuilder('invoice')
        .select('invoice.status', 'status')
        .addSelect('SUM(invoice.totalDue)', 'amount')
        .addSelect('COUNT(invoice.id)', 'count')
        .where(filter)
        .groupBy('invoice.status')
        .getRawMany(),
      this.invoiceRepository
        .createQueryBuilder('invoice')
        .select('invoice.clientName', 'clientName')
        .addSelect('SUM(invoice.totalDue)', 'revenue')
        .addSelect('COUNT(invoice.id)', 'count')
        .where(filter)
        .groupBy('invoice.clientName')
        .orderBy('SUM(invoice.totalDue)', 'DESC')
        .limit(10)
        .getRawMany(),
    ]);

    return {
      byStatus: revenueByStatus.map((r) => ({
        status: r.status,
        amount: parseFloat(r.amount) || 0,
        count: parseInt(r.count) || 0,
      })),
      byClient: revenueByClient.map((r) => ({
        client: r.clientName,
        revenue: parseFloat(r.revenue) || 0,
        count: parseInt(r.count) || 0,
      })),
      period: {
        startDate: startDate?.toISOString() || null,
        endDate: endDate?.toISOString() || null,
      },
    };
  }

  async getTranslatorPerformance(filters: DashboardFiltersDto, currentUser: User): Promise<any> {
    const { startDate, endDate } = this.getDateRange(filters);
    const dateFilter = this.getDateFilter(startDate, endDate);

    const [translatorPerformance, topTranslatorsByRevenue] = await Promise.all([
      this.purchaseOrderRepository
        .createQueryBuilder('po')
        .select('po.vendorName', 'translator')
        .addSelect('SUM(po.totalDue)', 'totalValue')
        .addSelect('COUNT(po.id)', 'orderCount')
        .addSelect('AVG(po.totalDue)', 'averageValue')
        .where({ ...dateFilter })
        .groupBy('po.vendorName')
        .orderBy('SUM(po.totalDue)', 'DESC')
        .limit(20)
        .getRawMany(),
      this.invoiceRepository
        .createQueryBuilder('invoice')
        .select('invoice.clientName', 'translator')
        .addSelect('SUM(invoice.totalDue)', 'revenue')
        .addSelect('COUNT(invoice.id)', 'invoiceCount')
        .where({ ...dateFilter, createdBy: currentUser.id })
        .groupBy('invoice.clientName')
        .orderBy('SUM(invoice.totalDue)', 'DESC')
        .limit(10)
        .getRawMany(),
    ]);

    return {
      byPurchaseOrderValue: translatorPerformance.map((r) => ({
        translator: r.translator,
        totalValue: parseFloat(r.totalValue) || 0,
        orderCount: parseInt(r.orderCount) || 0,
        averageValue: parseFloat(r.averageValue) || 0,
      })),
      topEarners: topTranslatorsByRevenue.map((r) => ({
        translator: r.translator,
        revenue: parseFloat(r.revenue) || 0,
        invoiceCount: parseInt(r.invoiceCount) || 0,
      })),
    };
  }

  async getClientAnalytics(filters: DashboardFiltersDto, currentUser: User): Promise<any> {
    const { startDate, endDate } = this.getDateRange(filters);
    const dateFilter = this.getDateFilter(startDate, endDate);

    const [clientAnalytics, repeatClients] = await Promise.all([
      this.invoiceRepository
        .createQueryBuilder('invoice')
        .select('invoice.clientName', 'clientName')
        .addSelect('invoice.clientEmail', 'clientEmail')
        .addSelect('SUM(invoice.totalDue)', 'totalRevenue')
        .addSelect('SUM(invoice.amountPaid)', 'totalPaid')
        .addSelect('COUNT(invoice.id)', 'invoiceCount')
        .addSelect('AVG(invoice.totalDue)', 'averageInvoiceValue')
        .where({ ...dateFilter })
        .groupBy('invoice.clientName, invoice.clientEmail')
        .orderBy('SUM(invoice.totalDue)', 'DESC')
        .limit(20)
        .getRawMany(),
      this.invoiceRepository
        .createQueryBuilder('invoice')
        .select('invoice.clientEmail', 'clientEmail')
        .addSelect('COUNT(invoice.id)', 'invoiceCount')
        .where({ ...dateFilter })
        .groupBy('invoice.clientEmail')
        .having('COUNT(invoice.id) > 1')
        .getRawMany(),
    ]);

    return {
      topClients: clientAnalytics.map((r) => ({
        name: r.clientName,
        email: r.clientEmail,
        totalRevenue: parseFloat(r.totalRevenue) || 0,
        totalPaid: parseFloat(r.totalPaid) || 0,
        invoiceCount: parseInt(r.invoiceCount) || 0,
        averageInvoiceValue: parseFloat(r.averageInvoiceValue) || 0,
        outstandingBalance: (parseFloat(r.totalRevenue) || 0) - (parseFloat(r.totalPaid) || 0),
      })),
      repeatClients: repeatClients.length,
      totalClients: clientAnalytics.length,
    };
  }

  async getLanguagePairStats(filters: DashboardFiltersDto, currentUser: User): Promise<any> {
    const { startDate, endDate } = this.getDateRange(filters);
    return this.getLanguagePairStatsInternal(startDate, endDate);
  }

  async getRecentActivity(limit: number, currentUser: User): Promise<any[]> {
    const isCustomer = currentUser.role === UserRole.CUSTOMER;
    const isTranslator = currentUser.role === UserRole.TRANSLATOR;

    let invoiceFilter: any = {};
    let quotationFilter: any = {};

    if (isCustomer) {
      invoiceFilter = { clientUserId: currentUser.id };
      quotationFilter = { clientUserId: currentUser.id };
    } else if (isTranslator) {
      invoiceFilter = { createdBy: currentUser.id };
      quotationFilter = { createdBy: currentUser.id };
    }

    const [invoices, quotations, purchaseOrders] = await Promise.all([
      this.invoiceRepository.find({
        where: invoiceFilter,
        order: { updatedAt: 'DESC' },
        take: limit,
      }),
      this.quotationRepository.find({
        where: quotationFilter,
        order: { updatedAt: 'DESC' },
        take: limit,
      }),
      isTranslator || currentUser.role === UserRole.ADMIN
        ? this.purchaseOrderRepository.find({
            where: isTranslator ? { createdBy: currentUser.id } : {},
            order: { updatedAt: 'DESC' },
            take: limit,
          })
        : [],
    ]);

    const activities = [
      ...invoices.map((i) => ({
        type: 'invoice',
        id: i.id,
        reference: i.invoiceNumber,
        status: i.status,
        clientName: i.clientName,
        amount: i.totalDue,
        timestamp: i.updatedAt,
      })),
      ...quotations.map((q) => ({
        type: 'quotation',
        id: q.id,
        reference: q.quotationNumber,
        status: q.status,
        clientName: q.clientName,
        amount: q.totalDue,
        timestamp: q.updatedAt,
      })),
      ...purchaseOrders.map((po) => ({
        type: 'purchase_order',
        id: po.id,
        reference: po.poNumber,
        status: po.status,
        vendorName: po.vendorName,
        amount: po.totalDue,
        timestamp: po.updatedAt,
      })),
    ];

    return activities
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, limit);
  }
}