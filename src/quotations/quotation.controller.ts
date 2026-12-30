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
import { QuotationService } from './quotation.service';
import { QuotationDocumentService } from './quotation-document.service';
import { CreateQuotationDto } from './dto/create-quotation.dto';
import { UpdateQuotationDto } from './dto/update-quotation.dto';
import { UpdateQuotationStatusDto } from './dto/update-quotation-status.dto';
import { QuotationResponseDto } from './dto/quotation-response.dto';
import { QuotationStatus } from './enums/quotation-status.enum';
import { Quotation } from './entities/quotation.entity';
import { UserRole } from '../users/user.entity';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CustomThrottlerGuard } from '../common/guards/throttler.guard';
import { PdfService } from '../common/pdf/pdf.service';

@ApiTags('quotations')
@Controller('quotations')
@UseGuards(CustomThrottlerGuard, JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class QuotationController {
  private readonly logger = new Logger(QuotationController.name);

  constructor(
    private readonly quotationService: QuotationService,
    private readonly pdfService: PdfService,
    private readonly quotationDocumentService: QuotationDocumentService,
  ) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Create a quotation (Admin or Translator)' })
  @ApiResponse({ status: 201, type: QuotationResponseDto })
  @ApiResponse({ status: 400, description: 'Validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 429, description: 'Too many requests' })
  async create(@Body() dto: CreateQuotationDto, @Request() req): Promise<Quotation> {
    this.logger.log(`Creating quotation for client: ${dto.clientName}`);
    return this.quotationService.create(dto, req.user);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR, UserRole.CUSTOMER)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'List quotations (scoped to the caller\'s role)' })
  @ApiQuery({ name: 'status', enum: QuotationStatus, required: false })
  @ApiResponse({ status: 200, type: [QuotationResponseDto] })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async findAll(
    @Query('status') status: QuotationStatus,
    @Request() req,
  ): Promise<Quotation[]> {
    return this.quotationService.findAll(req.user, status);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR, UserRole.CUSTOMER)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get a single quotation by ID' })
  @ApiParam({ name: 'id', description: 'Quotation ID' })
  @ApiResponse({ status: 200, type: QuotationResponseDto })
  @ApiResponse({ status: 404, description: 'Quotation not found' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  async findOne(@Param('id', ParseIntPipe) id: number, @Request() req): Promise<Quotation> {
    return this.quotationService.findOne(id, req.user);
  }

  @Get(':id/pdf')
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR, UserRole.CUSTOMER)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Download a quotation as a PDF' })
  @ApiParam({ name: 'id', description: 'Quotation ID' })
  @ApiResponse({ status: 200, description: 'PDF file', content: { 'application/pdf': {} } })
  @ApiResponse({ status: 404, description: 'Quotation not found' })
  async downloadPdf(
    @Param('id', ParseIntPipe) id: number,
    @Request() req,
    @Res() res: Response,
  ): Promise<void> {
    const quotation = await this.quotationService.findOne(id, req.user);
    const buffer    = await this.pdfService.generateQuotationPdf(quotation);
    this.logger.log(`PDF generated for quotation ${quotation.quotationNumber}`);
    res.set({
      'Content-Type':        'application/pdf',
      'Content-Disposition': `attachment; filename="${quotation.quotationNumber}.pdf"`,
      'Content-Length':      buffer.length,
    });
    res.end(buffer);
  }

  @Get(':id/docx')
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR, UserRole.CUSTOMER)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({
    summary: 'Download a quotation as a branded Word document (.docx)',
    description:
      'Renders the client-approved ETS Word quote template for the quotation\'s ' +
      'type (general | translation | interpretation) and streams it as a download.',
  })
  @ApiParam({ name: 'id', description: 'Quotation ID' })
  @ApiResponse({
    status: 200,
    description: 'Word document',
    content: { 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': {} },
  })
  @ApiResponse({ status: 404, description: 'Quotation not found' })
  @ApiResponse({ status: 500, description: 'Template not found for this quote type' })
  async downloadDocx(
    @Param('id', ParseIntPipe) id: number,
    @Request() req,
    @Res() res: Response,
  ): Promise<void> {
    const quotation = await this.quotationService.findOne(id, req.user);
    const buffer    = this.quotationDocumentService.generate(quotation);
    this.logger.log(`Word doc generated for quotation ${quotation.quotationNumber}`);
    res.set({
      'Content-Type':        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'Content-Disposition': `attachment; filename="${quotation.quotationNumber}.docx"`,
      'Content-Length':      buffer.length,
    });
    res.end(buffer);
  }

  @Put(':id')
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR)
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @ApiOperation({ summary: 'Update a quotation — only while status is DRAFT' })
  @ApiParam({ name: 'id', description: 'Quotation ID' })
  @ApiResponse({ status: 200, type: QuotationResponseDto })
  @ApiResponse({ status: 404, description: 'Quotation not found' })
  @ApiResponse({ status: 409, description: 'Quotation is not editable in its current status' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateQuotationDto,
    @Request() req,
  ): Promise<Quotation> {
    this.logger.log(`Updating quotation: ${id}`);
    return this.quotationService.update(id, dto, req.user);
  }

  @Patch(':id/status')
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Move a quotation through its lifecycle (sent / accepted / rejected / expired)' })
  @ApiParam({ name: 'id', description: 'Quotation ID' })
  @ApiResponse({ status: 200, type: QuotationResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid status transition' })
  async updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateQuotationStatusDto,
    @Request() req,
  ): Promise<Quotation> {
    this.logger.log(`Updating quotation ${id} status -> ${dto.status}`);
    return this.quotationService.updateStatus(id, dto.status, req.user);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a quotation — only while status is DRAFT' })
  @ApiParam({ name: 'id', description: 'Quotation ID' })
  @ApiResponse({ status: 204, description: 'Quotation deleted' })
  @ApiResponse({ status: 409, description: 'Quotation is not editable in its current status' })
  async remove(@Param('id', ParseIntPipe) id: number, @Request() req): Promise<void> {
    this.logger.log(`Deleting quotation: ${id}`);
    return this.quotationService.remove(id, req.user);
  }
}