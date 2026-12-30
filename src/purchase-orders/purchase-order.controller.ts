import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
  UseGuards,
  Logger,
  Request,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { PurchaseOrderService } from './purchase-order.service';
import { PurchaseOrderDocumentService } from './purchase-order-document.service';
import { CreatePurchaseOrderDto } from './dto/create-purchase-order.dto';
import { UpdatePurchaseOrderDto } from './dto/update-purchase-order.dto';
import { UpdatePurchaseOrderStatusDto } from './dto/update-purchase-order-status.dto';
import { PurchaseOrderResponseDto } from './dto/purchase-order-response.dto';
import { PurchaseOrderStatus } from './enums/purchase-order-status.enum';
import { PurchaseOrder } from './entities/purchase-order.entity';
import { UserRole } from '../users/user.entity';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CustomThrottlerGuard } from '../common/guards/throttler.guard';
import { PdfService } from '../common/pdf/pdf.service';

// Purchase orders are an internal procurement document (EWT -> vendor),
// not client-facing, so — unlike quotations/invoices — UserRole.CUSTOMER
// is never granted access here.
@ApiTags('purchase-orders')
@Controller('purchase-orders')
@UseGuards(CustomThrottlerGuard, JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class PurchaseOrderController {
  private readonly logger = new Logger(PurchaseOrderController.name);

  constructor(
    private readonly purchaseOrderService: PurchaseOrderService,
    private readonly pdfService: PdfService,
    private readonly purchaseOrderDocumentService: PurchaseOrderDocumentService,
  ) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Create a purchase order (Admin or Translator)' })
  @ApiResponse({ status: 201, type: PurchaseOrderResponseDto })
  @ApiResponse({ status: 400, description: 'Validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 429, description: 'Too many requests' })
  async create(@Body() dto: CreatePurchaseOrderDto, @Request() req): Promise<PurchaseOrder> {
    this.logger.log(`Creating purchase order for vendor: ${dto.vendorName}`);
    return this.purchaseOrderService.create(dto, req.user);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'List purchase orders (scoped to the caller\'s role)' })
  @ApiQuery({ name: 'status', enum: PurchaseOrderStatus, required: false })
  @ApiResponse({ status: 200, type: [PurchaseOrderResponseDto] })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async findAll(
    @Query('status') status: PurchaseOrderStatus,
    @Request() req,
  ): Promise<PurchaseOrder[]> {
    return this.purchaseOrderService.findAll(req.user, status);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get a single purchase order by ID' })
  @ApiParam({ name: 'id', description: 'Purchase order ID' })
  @ApiResponse({ status: 200, type: PurchaseOrderResponseDto })
  @ApiResponse({ status: 404, description: 'Purchase order not found' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  async findOne(@Param('id', ParseIntPipe) id: number, @Request() req): Promise<PurchaseOrder> {
    return this.purchaseOrderService.findOne(id, req.user);
  }

  @Get(':id/pdf')
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Download a purchase order as a PDF' })
  @ApiParam({ name: 'id', description: 'Purchase order ID' })
  @ApiResponse({ status: 200, description: 'PDF file', content: { 'application/pdf': {} } })
  @ApiResponse({ status: 404, description: 'Purchase order not found' })
  async downloadPdf(
    @Param('id', ParseIntPipe) id: number,
    @Request() req,
    @Res() res: Response,
  ): Promise<void> {
    const purchaseOrder = await this.purchaseOrderService.findOne(id, req.user);
    const buffer = await this.pdfService.generatePurchaseOrderPdf(purchaseOrder);
    this.logger.log(`PDF generated for purchase order ${purchaseOrder.poNumber}`);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${purchaseOrder.poNumber}.pdf"`,
      'Content-Length': buffer.length,
    });
    res.end(buffer);
  }

  @Get(':id/docx')
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({
    summary: 'Download a purchase order as a branded Word document (.docx)',
    description:
      'Renders the approved ETS purchase-order Word template (cloned from the ' +
      'finance-approved sample) and streams it as a download.',
  })
  @ApiParam({ name: 'id', description: 'Purchase order ID' })
  @ApiResponse({
    status: 200,
    description: 'Word document',
    content: { 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': {} },
  })
  @ApiResponse({ status: 404, description: 'Purchase order not found' })
  @ApiResponse({ status: 500, description: 'Template is missing on the server' })
  async downloadDocx(
    @Param('id', ParseIntPipe) id: number,
    @Request() req,
    @Res() res: Response,
  ): Promise<void> {
    const purchaseOrder = await this.purchaseOrderService.findOne(id, req.user);
    const buffer = this.purchaseOrderDocumentService.generate(purchaseOrder);
    this.logger.log(`Word doc generated for purchase order ${purchaseOrder.poNumber}`);
    res.set({
      'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'Content-Disposition': `attachment; filename="${purchaseOrder.poNumber}.docx"`,
      'Content-Length': buffer.length,
    });
    res.end(buffer);
  }

  @Put(':id')
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR)
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @ApiOperation({ summary: 'Update a purchase order — only while status is DRAFT' })
  @ApiParam({ name: 'id', description: 'Purchase order ID' })
  @ApiResponse({ status: 200, type: PurchaseOrderResponseDto })
  @ApiResponse({ status: 404, description: 'Purchase order not found' })
  @ApiResponse({ status: 409, description: 'Purchase order is not editable in its current status' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePurchaseOrderDto,
    @Request() req,
  ): Promise<PurchaseOrder> {
    this.logger.log(`Updating purchase order: ${id}`);
    return this.purchaseOrderService.update(id, dto, req.user);
  }

  @Patch(':id/status')
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Move a purchase order through its lifecycle (sent / fulfilled / cancelled)' })
  @ApiParam({ name: 'id', description: 'Purchase order ID' })
  @ApiResponse({ status: 200, type: PurchaseOrderResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid status transition' })
  async updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePurchaseOrderStatusDto,
    @Request() req,
  ): Promise<PurchaseOrder> {
    this.logger.log(`Updating purchase order ${id} status -> ${dto.status}`);
    return this.purchaseOrderService.updateStatus(id, dto.status, req.user);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a purchase order — only while status is DRAFT' })
  @ApiParam({ name: 'id', description: 'Purchase order ID' })
  @ApiResponse({ status: 204, description: 'Purchase order deleted' })
  @ApiResponse({ status: 409, description: 'Purchase order is not editable in its current status' })
  async remove(@Param('id', ParseIntPipe) id: number, @Request() req): Promise<void> {
    this.logger.log(`Deleting purchase order: ${id}`);
    return this.purchaseOrderService.remove(id, req.user);
  }
}
