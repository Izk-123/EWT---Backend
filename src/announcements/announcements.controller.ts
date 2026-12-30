import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
  ParseUUIDPipe,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AnnouncementService } from './announcements.service';
import { CreateAnnouncementDto } from './dto/create-announcement.dto';
import { UpdateAnnouncementDto } from './dto/update-announcement.dto';
import { AnnouncementQueryDto } from './dto/announcement-query.dto';
import { AnnouncementResponseDto } from './dto/announcement-response.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { User, UserRole } from '../users/user.entity';

@Controller('announcements')
export class AnnouncementController {
  constructor(private readonly announcementService: AnnouncementService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  @UseInterceptors(FileInterceptor('image'))
  async create(
    @Body() createAnnouncementDto: CreateAnnouncementDto,
    @UploadedFile() imageFile: Express.Multer.File,
    @Req() req: any,
  ): Promise<AnnouncementResponseDto> {
    const user = req.user as User;
    const announcement = await this.announcementService.create(
      createAnnouncementDto,
      user,
      imageFile,
    );
    return AnnouncementResponseDto.fromEntity(announcement);
  }

  @Get()
  async findAll(
    @Query() queryDto: AnnouncementQueryDto,
  ): Promise<{
    items: AnnouncementResponseDto[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const result = await this.announcementService.findAll(queryDto);
    return {
      ...result,
      items: AnnouncementResponseDto.fromEntities(result.items),
    };
  }

  @Get('published')
  async getPublished(): Promise<AnnouncementResponseDto[]> {
    const announcements = await this.announcementService.findPublished();
    return AnnouncementResponseDto.fromEntities(announcements);
  }

  @Get('pinned')
  async getPinned(): Promise<AnnouncementResponseDto[]> {
    const announcements = await this.announcementService.getPinned();
    return AnnouncementResponseDto.fromEntities(announcements);
  }

  @Get(':id')
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<AnnouncementResponseDto> {
    const announcement = await this.announcementService.findOne(id);
    // Increment view count
    await this.announcementService.incrementViewCount(id);
    return AnnouncementResponseDto.fromEntity(announcement);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  @UseInterceptors(FileInterceptor('image'))
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateAnnouncementDto: UpdateAnnouncementDto,
    @UploadedFile() imageFile: Express.Multer.File,
    @Req() req: any,
  ): Promise<AnnouncementResponseDto> {
    const user = req.user as User;
    const announcement = await this.announcementService.update(
      id,
      updateAnnouncementDto,
      user,
      imageFile,
    );
    return AnnouncementResponseDto.fromEntity(announcement);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: any,
  ): Promise<{ message: string }> {
    const user = req.user as User;
    await this.announcementService.remove(id, user);
    return { message: 'Announcement deleted successfully' };
  }

  @Post(':id/view')
  async incrementView(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.announcementService.incrementViewCount(id);
  }
}