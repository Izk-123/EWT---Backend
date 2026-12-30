import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
  Logger,
  ForbiddenException,
  Query,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  Res,
  NotFoundException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam, ApiQuery, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Express } from 'express';
import type { Response } from 'express';
import { TranslatorService } from './translator.service';
import { CreateTranslatorDto } from './dto/create-translator.dto';
import { UpdateTranslatorDto } from './dto/update-translator.dto';
import { TranslatorResponseDto } from './dto/translator-response.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../users/user.entity';

@ApiTags('translators')
@Controller('translators')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class TranslatorController {
  private readonly logger = new Logger(TranslatorController.name);

  // Small extension -> mimetype map so downloads report the real file type
  // instead of always claiming application/pdf.
  private static readonly CONTENT_TYPES: Record<string, string> = {
    pdf: 'application/pdf',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
  };

  constructor(private readonly translatorService: TranslatorService) {}

  private getExtension(url: string): string {
    const clean = url.split('?')[0];
    const ext = clean.split('.').pop()?.toLowerCase();
    return ext && TranslatorController.CONTENT_TYPES[ext] ? ext : 'pdf';
  }

  private getContentType(url: string): string {
    return TranslatorController.CONTENT_TYPES[this.getExtension(url)] || 'application/octet-stream';
  }

  @Post()
  @Roles(UserRole.TRANSLATOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Create translator profile' })
  @ApiResponse({ status: 201, type: TranslatorResponseDto })
  @ApiResponse({ status: 409, description: 'Translator profile already exists' })
  async create(
    @Body() createTranslatorDto: CreateTranslatorDto,
    @Request() req,
  ): Promise<TranslatorResponseDto> {
    this.logger.log(`Creating translator profile for user: ${req.user.id}`);

    if (req.user.role !== UserRole.ADMIN && req.user.id !== createTranslatorDto.userId) {
      throw new ForbiddenException('You can only create your own translator profile');
    }

    const translator = await this.translatorService.create(createTranslatorDto);
    return TranslatorResponseDto.fromEntity(translator);
  }

  // ===== FILE UPLOAD ENDPOINTS =====

  @Post('upload/cv')
  @Roles(UserRole.TRANSLATOR, UserRole.ADMIN)
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Upload CV (PDF, DOC, DOCX up to 5MB)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @ApiResponse({ status: 200, type: TranslatorResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid file type or size' })
  async uploadCV(
    @Request() req,
    @UploadedFile() file: Express.Multer.File,
  ): Promise<TranslatorResponseDto> {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];
    if (!allowedTypes.includes(file.mimetype)) {
      throw new BadRequestException('Only PDF, DOC, and DOCX files are allowed');
    }

    if (file.size > 5 * 1024 * 1024) {
      throw new BadRequestException('File too large. Maximum size is 5MB.');
    }

    const translator = await this.translatorService.uploadCV(req.user.id, file);
    return TranslatorResponseDto.fromEntity(translator);
  }

  @Post('upload/idproof')
  @Roles(UserRole.TRANSLATOR, UserRole.ADMIN)
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Upload ID Proof (JPEG, PNG, PDF up to 5MB)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @ApiResponse({ status: 200, type: TranslatorResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid file type or size' })
  async uploadIDProof(
    @Request() req,
    @UploadedFile() file: Express.Multer.File,
  ): Promise<TranslatorResponseDto> {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'application/pdf'];
    if (!allowedTypes.includes(file.mimetype)) {
      throw new BadRequestException('Only JPEG, PNG, and PDF files are allowed');
    }

    if (file.size > 5 * 1024 * 1024) {
      throw new BadRequestException('File too large. Maximum size is 5MB.');
    }

    const translator = await this.translatorService.uploadIDProof(req.user.id, file);
    return TranslatorResponseDto.fromEntity(translator);
  }

  // ===== FILE DOWNLOAD ENDPOINTS =====

  @Get('download/cv/:userId')
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR)
  @ApiOperation({ summary: 'Download CV' })
  @ApiParam({ name: 'userId', description: 'User ID' })
  @ApiResponse({ status: 200, description: 'File downloaded successfully' })
  @ApiResponse({ status: 404, description: 'File not found' })
  async downloadCV(
    @Param('userId', ParseIntPipe) userId: number,
    @Request() req,
    @Res() res: Response,
  ) {
    // Check permissions
    if (req.user.role !== UserRole.ADMIN && req.user.id !== userId) {
      throw new ForbiddenException('You can only download your own files');
    }

    const translator = await this.translatorService.findByUserId(userId);
    
    if (!translator.cvResumeUrl) {
      throw new NotFoundException('CV not found');
    }

    // Fetch file from Cloudinary and stream it
    const response = await fetch(translator.cvResumeUrl);
    const buffer = await response.arrayBuffer();

    // FIX: previously hardcoded application/pdf regardless of the actual
    // uploaded type (CV allows PDF/DOC/DOCX). Derive it from the stored URL.
    const ext = this.getExtension(translator.cvResumeUrl);
    res.set({
      'Content-Type': this.getContentType(translator.cvResumeUrl),
      'Content-Disposition': `attachment; filename="cv-${userId}.${ext}"`,
      'Content-Length': buffer.byteLength,
    });
    
    res.send(Buffer.from(buffer));
  }

  @Get('download/idproof/:userId')
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR)
  @ApiOperation({ summary: 'Download ID Proof' })
  @ApiParam({ name: 'userId', description: 'User ID' })
  @ApiResponse({ status: 200, description: 'File downloaded successfully' })
  @ApiResponse({ status: 404, description: 'File not found' })
  async downloadIDProof(
    @Param('userId', ParseIntPipe) userId: number,
    @Request() req,
    @Res() res: Response,
  ) {
    // Check permissions
    if (req.user.role !== UserRole.ADMIN && req.user.id !== userId) {
      throw new ForbiddenException('You can only download your own files');
    }

    const translator = await this.translatorService.findByUserId(userId);
    
    if (!translator.idProofUrl) {
      throw new NotFoundException('ID Proof not found');
    }

    // Fetch file from Cloudinary and stream it
    const response = await fetch(translator.idProofUrl);
    const buffer = await response.arrayBuffer();

    // FIX: previously hardcoded application/pdf even though ID proof allows
    // JPEG/PNG/PDF. Derive it from the stored URL.
    const ext = this.getExtension(translator.idProofUrl);
    res.set({
      'Content-Type': this.getContentType(translator.idProofUrl),
      'Content-Disposition': `attachment; filename="idproof-${userId}.${ext}"`,
      'Content-Length': buffer.byteLength,
    });
    
    res.send(Buffer.from(buffer));
  }

  // ===== EXISTING ENDPOINTS =====

  @Get()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get all translator profiles (Admin only)' })
  @ApiResponse({ status: 200, type: [TranslatorResponseDto] })
  async findAll(): Promise<TranslatorResponseDto[]> {
    this.logger.log('Fetching all translators');
    const translators = await this.translatorService.findAll();
    return TranslatorResponseDto.fromEntities(translators);
  }

  @Get('pending')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get pending translators (Admin only)' })
  @ApiResponse({ status: 200, type: [TranslatorResponseDto] })
  async getPending(): Promise<TranslatorResponseDto[]> {
    this.logger.log('Fetching pending translators');
    const translators = await this.translatorService.findPending();
    return TranslatorResponseDto.fromEntities(translators);
  }

  @Get('me')
  @Roles(UserRole.TRANSLATOR, UserRole.ADMIN)
  @ApiOperation({ summary: "Get current user's translator profile" })
  @ApiResponse({ status: 200, type: TranslatorResponseDto })
  @ApiResponse({ status: 404, description: 'Translator profile not found' })
  async getMyProfile(@Request() req): Promise<TranslatorResponseDto> {
    this.logger.log(`Fetching translator profile for user: ${req.user.id}`);
    const translator = await this.translatorService.findByUserId(req.user.id);
    return TranslatorResponseDto.fromEntity(translator);
  }

  @Get('completion/:userId')
  @Roles(UserRole.TRANSLATOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Get profile completion status' })
  @ApiResponse({ status: 200 })
  async getProfileCompletion(
    @Param('userId', ParseIntPipe) userId: number,
    @Request() req,
  ) {
    if (req.user.role !== UserRole.ADMIN && req.user.id !== userId) {
      throw new ForbiddenException('You can only view your own profile status');
    }
    return await this.translatorService.getProfileCompletionStatus(userId);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR)
  @ApiOperation({ summary: 'Get translator by ID' })
  @ApiParam({ name: 'id', description: 'Translator ID' })
  @ApiResponse({ status: 200, type: TranslatorResponseDto })
  @ApiResponse({ status: 404, description: 'Translator not found' })
  async findOne(
    @Param('id', ParseIntPipe) id: number,
    @Request() req,
  ): Promise<TranslatorResponseDto> {
    this.logger.log(`Fetching translator: ${id}`);
    const translator = await this.translatorService.findOne(id);

    if (req.user.role !== UserRole.ADMIN && req.user.id !== translator.userId) {
      throw new ForbiddenException('You can only view your own translator profile');
    }

    return TranslatorResponseDto.fromEntity(translator);
  }

  @Get('user/:userId')
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR)
  @ApiOperation({ summary: 'Get translator by user ID' })
  @ApiParam({ name: 'userId', description: 'User ID' })
  @ApiResponse({ status: 200, type: TranslatorResponseDto })
  @ApiResponse({ status: 404, description: 'Translator not found' })
  async findByUserId(
    @Param('userId', ParseIntPipe) userId: number,
    @Request() req,
  ): Promise<TranslatorResponseDto> {
    this.logger.log(`Fetching translator for user: ${userId}`);

    if (req.user.role !== UserRole.ADMIN && req.user.id !== userId) {
      throw new ForbiddenException('You can only view your own translator profile');
    }

    const translator = await this.translatorService.findByUserId(userId);
    return TranslatorResponseDto.fromEntity(translator);
  }

  @Get('search/language')
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR)
  @ApiOperation({ summary: 'Search translators by language pair' })
  @ApiQuery({ name: 'pair', description: 'Language pair to search for' })
  @ApiResponse({ status: 200, type: [TranslatorResponseDto] })
  async searchByLanguage(@Query('pair') pair: string): Promise<TranslatorResponseDto[]> {
    this.logger.log(`Searching translators by language: ${pair}`);
    const translators = await this.translatorService.findByLanguagePair(pair);
    return TranslatorResponseDto.fromEntities(translators);
  }

  @Put(':id')
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR)
  @ApiOperation({ summary: 'Update translator profile' })
  @ApiParam({ name: 'id', description: 'Translator ID' })
  @ApiResponse({ status: 200, type: TranslatorResponseDto })
  @ApiResponse({ status: 404, description: 'Translator not found' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateTranslatorDto: UpdateTranslatorDto,
    @Request() req,
  ): Promise<TranslatorResponseDto> {
    this.logger.log(`Updating translator: ${id}`);

    const translator = await this.translatorService.findOne(id);
    if (req.user.role !== UserRole.ADMIN && req.user.id !== translator.userId) {
      throw new ForbiddenException('You can only update your own translator profile');
    }

    const updated = await this.translatorService.update(id, updateTranslatorDto);

    return TranslatorResponseDto.fromEntity(updated);
  }

  @Put(':id/approve')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Approve a translator (Admin only)' })
  @ApiParam({ name: 'id', description: 'Translator ID' })
  @ApiResponse({ status: 200, type: TranslatorResponseDto })
  async approveTranslator(
    @Param('id', ParseIntPipe) id: number,
    @Request() req,
  ): Promise<TranslatorResponseDto> {
    this.logger.log(`Approving translator: ${id}`);
    const translator = await this.translatorService.approveTranslator(id, req.user.id);
    return TranslatorResponseDto.fromEntity(translator);
  }

  @Put(':id/reject')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Reject a translator (Admin only)' })
  @ApiParam({ name: 'id', description: 'Translator ID' })
  @ApiResponse({ status: 200, type: TranslatorResponseDto })
  async rejectTranslator(
    @Param('id', ParseIntPipe) id: number,
    @Body('rejectionReason') rejectionReason: string,
  ): Promise<TranslatorResponseDto> {
    this.logger.log(`Rejecting translator: ${id}`);
    const translator = await this.translatorService.rejectTranslator(id, rejectionReason);
    return TranslatorResponseDto.fromEntity(translator);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete translator profile (Admin only)' })
  @ApiParam({ name: 'id', description: 'Translator ID' })
  @ApiResponse({ status: 204, description: 'Translator deleted successfully' })
  async remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    this.logger.log(`Deleting translator: ${id}`);
    await this.translatorService.remove(id);
  }

  @Put('me/submit')
  @Roles(UserRole.TRANSLATOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Submit own translator profile for admin review' })
  @ApiResponse({ status: 200, type: TranslatorResponseDto })
  @ApiResponse({ status: 400, description: 'Profile incomplete' })
  async submitForReview(@Request() req): Promise<TranslatorResponseDto> {
    this.logger.log(`Submitting profile for review: user ${req.user.id}`);
    const translator = await this.translatorService.submitForReview(req.user.id);
    return TranslatorResponseDto.fromEntity(translator);
  }
}