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
import { InvoiceService } from './invoice.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { CreateInvoiceFromQuotationDto } from './dto/create-invoice-from-quotation.dto';
import { UpdateInvoiceDto } from './dto/update-invoice.dto';
import { UpdateInvoiceStatusDto } from './dto/update-invoice-status.dto';
import { RecordPaymentDto } from './dto/record-payment.dto';
import { InvoiceResponseDto } from './dto/invoice-response.dto';
import { InvoiceStatus } from './enums/invoice-status.enum';
import { Invoice } from './entities/invoice.entity';
import { UserRole } from '../users/user.entity';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CustomThrottlerGuard } from '../common/guards/throttler.guard';
import { PdfService } from '../common/pdf/pdf.service';

@ApiTags('invoices')
@Controller('invoices')
@UseGuards(CustomThrottlerGuard, JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class InvoiceController {
  private readonly logger = new Logger(InvoiceController.name);

  constructor(
    private readonly invoiceService: InvoiceService,
    private readonly pdfService: PdfService,
  ) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Create an invoice directly (Admin or Translator)' })
  @ApiResponse({ status: 201, type: InvoiceResponseDto })
  @ApiResponse({ status: 400, description: 'Validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  async create(@Body() dto: CreateInvoiceDto, @Request() req): Promise<Invoice> {
    this.logger.log(`Creating invoice for client: ${dto.clientName}`);
    return this.invoiceService.create(dto, req.user);
  }

  @Post('from-quotation/:quotationId')
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Generate an invoice from an ACCEPTED quotation' })
  @ApiParam({ name: 'quotationId', description: 'Quotation ID to convert' })
  @ApiResponse({ status: 201, type: InvoiceResponseDto })
  @ApiResponse({ status: 404, description: 'Quotation not found' })
  @ApiResponse({ status: 409, description: 'Quotation is not in ACCEPTED status' })
  async createFromQuotation(
    @Param('quotationId', ParseIntPipe) quotationId: number,
    @Body() dto: CreateInvoiceFromQuotationDto,
    @Request() req,
  ): Promise<Invoice> {
    this.logger.log(`Generating invoice from quotation: ${quotationId}`);
    return this.invoiceService.createFromQuotation(quotationId, dto, req.user);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR, UserRole.CUSTOMER)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'List invoices (scoped to the caller\'s role)' })
  @ApiQuery({ name: 'status', enum: InvoiceStatus, required: false })
  @ApiResponse({ status: 200, type: [InvoiceResponseDto] })
  async findAll(@Query('status') status: InvoiceStatus, @Request() req): Promise<Invoice[]> {
    return this.invoiceService.findAll(req.user, status);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR, UserRole.CUSTOMER)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get a single invoice by ID' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiResponse({ status: 200, type: InvoiceResponseDto })
  @ApiResponse({ status: 404, description: 'Invoice not found' })
  async findOne(@Param('id', ParseIntPipe) id: number, @Request() req): Promise<Invoice> {
    return this.invoiceService.findOne(id, req.user);
  }

  @Get(':id/pdf')
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR, UserRole.CUSTOMER)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Download an invoice as a PDF' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiResponse({ status: 200, description: 'PDF file', content: { 'application/pdf': {} } })
  @ApiResponse({ status: 404, description: 'Invoice not found' })
  async downloadPdf(
    @Param('id', ParseIntPipe) id: number,
    @Request() req,
    @Res() res: Response,
  ): Promise<void> {
    const invoice = await this.invoiceService.findOne(id, req.user);
    const buffer  = await this.pdfService.generateInvoicePdf(invoice);
    this.logger.log(`PDF generated for invoice ${invoice.invoiceNumber}`);
    res.set({
      'Content-Type':        'application/pdf',
      'Content-Disposition': `attachment; filename="${invoice.invoiceNumber}.pdf"`,
      'Content-Length':      buffer.length,
    });
    res.end(buffer);
  }

  @Put(':id')
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR)
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @ApiOperation({ summary: 'Update an invoice — only while status is DRAFT' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiResponse({ status: 200, type: InvoiceResponseDto })
  @ApiResponse({ status: 409, description: 'Invoice is not editable in its current status' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateInvoiceDto,
    @Request() req,
  ): Promise<Invoice> {
    this.logger.log(`Updating invoice: ${id}`);
    return this.invoiceService.update(id, dto, req.user);
  }

  @Patch(':id/status')
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Move an invoice through its lifecycle (sent / overdue / cancelled)' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiResponse({ status: 200, type: InvoiceResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid status transition' })
  async updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateInvoiceStatusDto,
    @Request() req,
  ): Promise<Invoice> {
    this.logger.log(`Updating invoice ${id} status -> ${dto.status}`);
    return this.invoiceService.updateStatus(id, dto.status, req.user);
  }

  @Post(':id/payments')
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Record a payment against an invoice (auto-updates status)' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiResponse({ status: 200, type: InvoiceResponseDto })
  @ApiResponse({ status: 400, description: 'Payment amount exceeds outstanding balance' })
  async recordPayment(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RecordPaymentDto,
    @Request() req,
  ): Promise<Invoice> {
    this.logger.log(`Recording payment of ${dto.amount} on invoice: ${id}`);
    return this.invoiceService.recordPayment(id, dto, req.user);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an invoice — only while status is DRAFT' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiResponse({ status: 204, description: 'Invoice deleted' })
  async remove(@Param('id', ParseIntPipe) id: number, @Request() req): Promise<void> {
    this.logger.log(`Deleting invoice: ${id}`);
    return this.invoiceService.remove(id, req.user);
  }
}
