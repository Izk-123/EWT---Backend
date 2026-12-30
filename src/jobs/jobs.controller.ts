import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
  Logger,
  ForbiddenException,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam, ApiQuery, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Express } from 'express';
import { JobsService } from './jobs.service';
import { CreateJobDto } from './dto/create-job.dto';
import { UpdateJobDto } from './dto/update-job.dto';
import { JobQueryDto } from './dto/job-query.dto';
import { ApplyJobDto } from './dto/apply-job.dto';
import { JobResponseDto } from './dto/job-response.dto';
import { ApplicationResponseDto } from './dto/application-response.dto';
import { UpdateApplicationDto } from './dto/update-application.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Public } from '../common/decorators/public.decorator';
import { UserRole } from '../users/user.entity';
import { JobStatus } from './enums/job-status.enum';

@ApiTags('jobs')
@Controller('jobs')
export class JobsController {
  private readonly logger = new Logger(JobsController.name);

  constructor(private readonly jobsService: JobsService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Get all jobs (published only for non-admin users)' })
  @ApiResponse({ status: 200, type: [JobResponseDto] })
  async findAll(@Query() query: JobQueryDto, @Request() req) {
    return JobResponseDto.fromEntities(await this.jobsService.findAll(query, req.user));
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Get a single job by ID' })
  @ApiParam({ name: 'id', description: 'Job ID' })
  @ApiResponse({ status: 200, type: JobResponseDto })
  @ApiResponse({ status: 404, description: 'Job not found' })
  async findOne(@Param('id', ParseIntPipe) id: number, @Request() req) {
    return JobResponseDto.fromEntity(await this.jobsService.findOne(id, req.user));
  }

  @Post(':id/apply')
  @Public()
  @UseInterceptors(FileInterceptor('resume'))
  @ApiOperation({ summary: 'Apply for a job (upload resume file)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        firstName: { type: 'string' },
        lastName: { type: 'string' },
        email: { type: 'string' },
        coverLetter: { type: 'string' },
        portfolioUrl: { type: 'string' },
        resume: { type: 'string', format: 'binary' },
      },
    },
  })
  @ApiResponse({ status: 201, type: ApplicationResponseDto })
  @ApiResponse({ status: 403, description: 'Already applied or job not accepting applications' })
  async apply(
    @Param('id', ParseIntPipe) id: number,
    @Body() applyJobDto: ApplyJobDto,
    @UploadedFile() file: Express.Multer.File,
    @Request() req,
  ) {
    if (!file) {
      throw new BadRequestException('Resume file is required');
    }
    // req.user may be undefined for anonymous applicants
    return ApplicationResponseDto.fromEntity(
      await this.jobsService.apply(id, applyJobDto, file, req.user)
    );
  }

  @Get('applications/my')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: "Get current user's job applications" })
  @ApiResponse({ status: 200, type: [ApplicationResponseDto] })
  async getMyApplications(@Request() req) {
    return ApplicationResponseDto.fromEntities(
      await this.jobsService.getMyApplications(req.user.id)
    );
  }

  @Delete('applications/:id/withdraw')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Withdraw a job application' })
  @ApiParam({ name: 'id', description: 'Application ID' })
  async withdrawApplication(@Param('id', ParseIntPipe) id: number, @Request() req) {
    await this.jobsService.withdrawApplication(id, req.user);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new job (Admin only)' })
  @ApiResponse({ status: 201, type: JobResponseDto })
  async create(@Body() createJobDto: CreateJobDto, @Request() req) {
    return JobResponseDto.fromEntity(await this.jobsService.create(createJobDto, req.user));
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a job (Admin only)' })
  @ApiParam({ name: 'id', description: 'Job ID' })
  @ApiResponse({ status: 200, type: JobResponseDto })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateJobDto: UpdateJobDto,
    @Request() req,
  ) {
    return JobResponseDto.fromEntity(await this.jobsService.update(id, updateJobDto, req.user));
  }

  @Put(':id/publish')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Publish a job (Admin only)' })
  @ApiParam({ name: 'id', description: 'Job ID' })
  @ApiResponse({ status: 200, type: JobResponseDto })
  async publish(@Param('id', ParseIntPipe) id: number, @Request() req) {
    return JobResponseDto.fromEntity(await this.jobsService.publishJob(id, req.user));
  }

  @Put(':id/close')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Close a job (Admin only)' })
  @ApiParam({ name: 'id', description: 'Job ID' })
  @ApiResponse({ status: 200, type: JobResponseDto })
  async close(@Param('id', ParseIntPipe) id: number, @Request() req) {
    return JobResponseDto.fromEntity(await this.jobsService.closeJob(id, req.user));
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a job (Admin only)' })
  @ApiParam({ name: 'id', description: 'Job ID' })
  async remove(@Param('id', ParseIntPipe) id: number, @Request() req) {
    await this.jobsService.remove(id, req.user);
  }

  @Get(':id/applications')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all applications for a job (Admin only)' })
  @ApiParam({ name: 'id', description: 'Job ID' })
  @ApiResponse({ status: 200, type: [ApplicationResponseDto] })
  async getJobApplications(@Param('id', ParseIntPipe) id: number, @Request() req) {
    return ApplicationResponseDto.fromEntities(
      await this.jobsService.getJobApplications(id, req.user)
    );
  }

  @Put('applications/:id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update application status (Admin only)' })
  @ApiParam({ name: 'id', description: 'Application ID' })
  @ApiResponse({ status: 200, type: ApplicationResponseDto })
  async updateApplicationStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateApplicationDto,
    @Request() req,
  ) {
    return ApplicationResponseDto.fromEntity(
      await this.jobsService.updateApplicationStatus(id, dto.status, dto.adminNotes || '', req.user)
    );
  }
}