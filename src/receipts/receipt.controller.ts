import {
  Controller, Get, Post, Put, Delete, Body, Param,
  ParseIntPipe, HttpCode, HttpStatus, UseGuards,
  Logger, Request, Res, Query,
} from '@nestjs/common';
import type { Response } from 'express';
import {
  ApiTags, ApiOperation, ApiResponse, ApiParam,
  ApiBearerAuth, ApiQuery,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ReceiptService } from './receipt.service';
import { ReceiptDocumentService } from './receipt-document.service';
import { CreateReceiptDto } from './dto/create-receipt.dto';
import { UpdateReceiptDto } from './dto/update-receipt.dto';
import { ReceiptResponseDto } from './dto/receipt-response.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CustomThrottlerGuard } from '../common/guards/throttler.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../users/user.entity';
import { PdfService } from '../common/pdf/pdf.service';

@ApiTags('receipts')
@Controller('receipts')
@UseGuards(CustomThrottlerGuard, JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class ReceiptController {
  private readonly logger = new Logger(ReceiptController.name);

  constructor(
    private readonly receiptService:         ReceiptService,
    private readonly receiptDocumentService: ReceiptDocumentService,
    private readonly pdfService:             PdfService,
  ) {}

  // ── CREATE ─────────────────────────────────────────────────────────────────

  @Post()
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Create a receipt from scratch' })
  @ApiResponse({ status: 201, type: ReceiptResponseDto })
  async create(@Body() dto: CreateReceiptDto, @Request() req) {
    this.logger.log(`Creating receipt for: ${dto.billedTo}`);
    return this.receiptService.create(dto, req.user);
  }

  // ── LIST ───────────────────────────────────────────────────────────────────

  @Get()
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'List all receipts (scoped to caller role)' })
  @ApiResponse({ status: 200, type: [ReceiptResponseDto] })
  async findAll(@Request() req) {
    return this.receiptService.findAll(req.user);
  }

  // ── GET ONE ────────────────────────────────────────────────────────────────

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR, UserRole.CUSTOMER)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get a single receipt' })
  @ApiParam({ name: 'id', description: 'Receipt ID' })
  @ApiResponse({ status: 200, type: ReceiptResponseDto })
  async findOne(@Param('id', ParseIntPipe) id: number, @Request() req) {
    return this.receiptService.findOne(id, req.user);
  }

  // ── GET BY INVOICE ─────────────────────────────────────────────────────────

  @Get('by-invoice/:invoiceId')
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get all receipts for a given invoice' })
  @ApiParam({ name: 'invoiceId', description: 'Invoice ID' })
  @ApiResponse({ status: 200, type: [ReceiptResponseDto] })
  async findByInvoice(@Param('invoiceId', ParseIntPipe) invoiceId: number) {
    return this.receiptService.findByInvoice(invoiceId);
  }

  // ── UPDATE ─────────────────────────────────────────────────────────────────

  @Put(':id')
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR)
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @ApiOperation({ summary: 'Update a receipt' })
  @ApiParam({ name: 'id', description: 'Receipt ID' })
  @ApiResponse({ status: 200, type: ReceiptResponseDto })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateReceiptDto,
    @Request() req,
  ) {
    return this.receiptService.update(id, dto, req.user);
  }

  // ── DELETE ─────────────────────────────────────────────────────────────────

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a receipt (Admin only)' })
  @ApiParam({ name: 'id', description: 'Receipt ID' })
  async remove(@Param('id', ParseIntPipe) id: number, @Request() req) {
    return this.receiptService.remove(id, req.user);
  }

  // ── DOWNLOAD: WORD ────────────────────────────────────────────────────────

  @Get(':id/docx')
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR, UserRole.CUSTOMER)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({
    summary: 'Download receipt as a branded Word document (.docx)',
    description: 'Renders the ETS Payment Receipt Word template and streams it as a download.',
  })
  @ApiParam({ name: 'id', description: 'Receipt ID' })
  @ApiResponse({ status: 200, description: 'Word document (.docx)' })
  async downloadDocx(
    @Param('id', ParseIntPipe) id: number,
    @Request() req,
    @Res() res: Response,
  ): Promise<void> {
    const receipt = await this.receiptService.findOne(id, req.user);
    const buffer  = this.receiptDocumentService.generate(receipt);
    this.logger.log(`Word receipt generated: ${receipt.receiptNumber}`);
    res.set({
      'Content-Type':        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'Content-Disposition': `attachment; filename="${receipt.receiptNumber}.docx"`,
      'Content-Length':      buffer.length,
    });
    res.end(buffer);
  }

  // ── DOWNLOAD: PDF ─────────────────────────────────────────────────────────

  @Get(':id/pdf')
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR, UserRole.CUSTOMER)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Download receipt as a PDF' })
  @ApiParam({ name: 'id', description: 'Receipt ID' })
  @ApiResponse({ status: 200, description: 'PDF file' })
  async downloadPdf(
    @Param('id', ParseIntPipe) id: number,
    @Request() req,
    @Res() res: Response,
  ): Promise<void> {
    const receipt = await this.receiptService.findOne(id, req.user);
    const buffer  = await this.pdfService.generateReceiptPdf(receipt);
    this.logger.log(`PDF receipt generated: ${receipt.receiptNumber}`);
    res.set({
      'Content-Type':        'application/pdf',
      'Content-Disposition': `attachment; filename="${receipt.receiptNumber}.pdf"`,
      'Content-Length':      buffer.length,
    });
    res.end(buffer);
  }
}
