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
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiConsumes,
  ApiBody,
} from '@nestjs/swagger';
import { MilestonesService } from './milestones.service';
import { CreateMilestoneDto } from './dto/create-milestone.dto';
import { UpdateMilestoneDto } from './dto/update-milestone.dto';
import { MilestoneQueryDto } from './dto/milestone-query.dto';
import { MilestoneResponseDto } from './dto/milestone-response.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Public } from '../common/decorators/public.decorator';
import { UserRole } from '../users/user.entity';

@ApiTags('milestones')
@Controller('milestones')
export class MilestonesController {
  private readonly logger = new Logger(MilestonesController.name);

  constructor(private readonly milestonesService: MilestonesService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Get all milestones (public)' })
  @ApiResponse({ status: 200, type: [MilestoneResponseDto] })
  async findAll(@Query() query: MilestoneQueryDto) {
    const { data, total } = await this.milestonesService.findAll(query);
    return {
      data: MilestoneResponseDto.fromEntities(data),
      total,
      page: query.page,
      limit: query.limit,
    };
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Get a single milestone by ID (public)' })
  @ApiParam({ name: 'id', description: 'Milestone ID' })
  @ApiResponse({ status: 200, type: MilestoneResponseDto })
  @ApiResponse({ status: 404, description: 'Milestone not found' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return MilestoneResponseDto.fromEntity(await this.milestonesService.findOne(id));
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @UseInterceptors(FileInterceptor('image'))
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        index: { type: 'string' },
        tag: { type: 'string' },
        title: { type: 'string' },
        challenge: { type: 'string' },
        solution: { type: 'string' },
        impact: { type: 'string' },
        displayOrder: { type: 'number' },
        active: { type: 'boolean' },
        image: { type: 'string', format: 'binary' },
      },
    },
  })
  @ApiOperation({ summary: 'Create a new milestone (Admin only)' })
  @ApiResponse({ status: 201, type: MilestoneResponseDto })
  async create(
    @Body() createDto: CreateMilestoneDto,
    @UploadedFile() imageFile: Express.Multer.File,
    @Request() req,
  ) {
    return MilestoneResponseDto.fromEntity(
      await this.milestonesService.create(createDto, req.user, imageFile),
    );
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @UseInterceptors(FileInterceptor('image'))
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        index: { type: 'string' },
        tag: { type: 'string' },
        title: { type: 'string' },
        challenge: { type: 'string' },
        solution: { type: 'string' },
        impact: { type: 'string' },
        displayOrder: { type: 'number' },
        active: { type: 'boolean' },
        image: { type: 'string', format: 'binary' },
      },
    },
  })
  @ApiOperation({ summary: 'Update a milestone (Admin only)' })
  @ApiParam({ name: 'id', description: 'Milestone ID' })
  @ApiResponse({ status: 200, type: MilestoneResponseDto })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateDto: UpdateMilestoneDto,
    @UploadedFile() imageFile: Express.Multer.File,
    @Request() req,
  ) {
    return MilestoneResponseDto.fromEntity(
      await this.milestonesService.update(id, updateDto, req.user, imageFile),
    );
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a milestone (Admin only)' })
  @ApiParam({ name: 'id', description: 'Milestone ID' })
  async remove(@Param('id', ParseIntPipe) id: number, @Request() req) {
    await this.milestonesService.remove(id, req.user);
  }
}
