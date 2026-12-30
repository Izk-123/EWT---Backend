// src/dashboard/dashboard.controller.ts
import {
  Controller,
  Get,
  Query,
  UseGuards,
  Logger,
  Request,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { DashboardService } from './dashboard.service';
import { DashboardResponseDto } from './dto/dashboard-response.dto';
import { DashboardFiltersDto } from './dto/dashboard-filters.dto';
import { Period } from './dto/period.enum';
import { UserRole } from '../users/user.entity';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CustomThrottlerGuard } from '../common/guards/throttler.guard';

@ApiTags('dashboard')
@Controller('dashboard')
@UseGuards(CustomThrottlerGuard, JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class DashboardController {
  private readonly logger = new Logger(DashboardController.name);

  constructor(private readonly dashboardService: DashboardService) {}

  @Get()
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({
    summary: 'Get dashboard statistics',
    description: 'Returns comprehensive dashboard metrics including counts of all resources with date filtering',
  })
  @ApiQuery({
    name: 'startDate',
    required: false,
    type: String,
    description: 'Start date (ISO format)',
  })
  @ApiQuery({
    name: 'endDate',
    required: false,
    type: String,
    description: 'End date (ISO format)',
  })
  @ApiQuery({
    name: 'period',
    required: false,
    enum: Period,
    description: 'Predefined period filter',
  })
  @ApiResponse({ status: 200, type: DashboardResponseDto })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  async getDashboard(
    @Query() filters: DashboardFiltersDto,
    @Request() req,
  ): Promise<DashboardResponseDto> {
    this.logger.log(
      `Fetching dashboard stats for user ${req.user.id} with filters: ${JSON.stringify(filters)}`,
    );
    return this.dashboardService.getDashboardStats(filters, req.user);
  }

  @Get('summary')
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR, UserRole.CUSTOMER)
  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @ApiOperation({
    summary: 'Get quick summary stats (lighter version for customer dashboard)',
  })
  @ApiQuery({
    name: 'startDate',
    required: false,
    type: String,
    description: 'Start date (ISO format)',
  })
  @ApiQuery({
    name: 'endDate',
    required: false,
    type: String,
    description: 'End date (ISO format)',
  })
  @ApiQuery({
    name: 'period',
    required: false,
    enum: Period,
    description: 'Predefined period filter',
  })
  @ApiResponse({ status: 200, type: DashboardResponseDto })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getSummary(
    @Query() filters: DashboardFiltersDto,
    @Request() req,
  ): Promise<DashboardResponseDto> {
    this.logger.log(`Fetching summary stats for user ${req.user.id}`);
    return this.dashboardService.getSummaryStats(filters, req.user);
  }

  @Get('revenue')
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get revenue analytics' })
  @ApiQuery({
    name: 'startDate',
    required: false,
    type: String,
    description: 'Start date (ISO format)',
  })
  @ApiQuery({
    name: 'endDate',
    required: false,
    type: String,
    description: 'End date (ISO format)',
  })
  @ApiQuery({
    name: 'period',
    required: false,
    enum: Period,
    description: 'Predefined period filter',
  })
  @ApiResponse({ status: 200 })
  async getRevenueAnalytics(
    @Query() filters: DashboardFiltersDto,
    @Request() req,
  ): Promise<any> {
    this.logger.log(`Fetching revenue analytics for user ${req.user.id}`);
    return this.dashboardService.getRevenueAnalytics(filters, req.user);
  }

  @Get('translator-performance')
  @Roles(UserRole.ADMIN)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({
    summary: 'Get translator performance metrics (Admin only)',
  })
  @ApiQuery({
    name: 'startDate',
    required: false,
    type: String,
    description: 'Start date (ISO format)',
  })
  @ApiQuery({
    name: 'endDate',
    required: false,
    type: String,
    description: 'End date (ISO format)',
  })
  @ApiQuery({
    name: 'period',
    required: false,
    enum: Period,
    description: 'Predefined period filter',
  })
  @ApiResponse({ status: 200 })
  async getTranslatorPerformance(
    @Query() filters: DashboardFiltersDto,
    @Request() req,
  ): Promise<any> {
    this.logger.log(`Fetching translator performance for admin ${req.user.id}`);
    return this.dashboardService.getTranslatorPerformance(filters, req.user);
  }

  @Get('client-analytics')
  @Roles(UserRole.ADMIN)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Get client analytics (Admin only)' })
  @ApiQuery({
    name: 'startDate',
    required: false,
    type: String,
    description: 'Start date (ISO format)',
  })
  @ApiQuery({
    name: 'endDate',
    required: false,
    type: String,
    description: 'End date (ISO format)',
  })
  @ApiQuery({
    name: 'period',
    required: false,
    enum: Period,
    description: 'Predefined period filter',
  })
  @ApiResponse({ status: 200 })
  async getClientAnalytics(
    @Query() filters: DashboardFiltersDto,
    @Request() req,
  ): Promise<any> {
    this.logger.log(`Fetching client analytics for admin ${req.user.id}`);
    return this.dashboardService.getClientAnalytics(filters, req.user);
  }

  @Get('language-pair-stats')
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Get language pair statistics' })
  @ApiQuery({
    name: 'startDate',
    required: false,
    type: String,
    description: 'Start date (ISO format)',
  })
  @ApiQuery({
    name: 'endDate',
    required: false,
    type: String,
    description: 'End date (ISO format)',
  })
  @ApiQuery({
    name: 'period',
    required: false,
    enum: Period,
    description: 'Predefined period filter',
  })
  @ApiResponse({ status: 200 })
  async getLanguagePairStats(
    @Query() filters: DashboardFiltersDto,
    @Request() req,
  ): Promise<any> {
    this.logger.log(`Fetching language pair stats for user ${req.user.id}`);
    return this.dashboardService.getLanguagePairStats(filters, req.user);
  }

  @Get('recent-activity')
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get recent activity feed' })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Number of activities to return',
    default: 20,
  })
  @ApiResponse({ status: 200 })
  async getRecentActivity(
    @Query('limit') limit: number = 20,
    @Request() req,
  ): Promise<any> {
    this.logger.log(`Fetching recent activity for user ${req.user.id}`);
    return this.dashboardService.getRecentActivity(limit, req.user);
  }
}