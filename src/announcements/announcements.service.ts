import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan, MoreThan } from 'typeorm';
import { Announcement, AnnouncementStatus } from './entities/announcement.entity';
import { CreateAnnouncementDto } from './dto/create-announcement.dto';
import { UpdateAnnouncementDto } from './dto/update-announcement.dto';
import { AnnouncementQueryDto } from './dto/announcement-query.dto';
import { CloudinaryService } from '../common/cloudinary/cloudinary.service';
import { User, UserRole } from '../users/user.entity';

@Injectable()
export class AnnouncementService {
  constructor(
    @InjectRepository(Announcement)
    private announcementRepository: Repository<Announcement>,
    private cloudinaryService: CloudinaryService,
  ) {}

  async create(
    createAnnouncementDto: CreateAnnouncementDto,
    user: User,
    imageFile?: Express.Multer.File,
  ): Promise<Announcement> {
    let imageUrl: string | undefined = undefined;
    let cloudinaryPublicId: string | undefined = undefined;

    if (imageFile) {
      try {
        const result = await this.cloudinaryService.uploadImage(
          imageFile,
          'announcements',
        );
        imageUrl = result.secure_url;
        cloudinaryPublicId = result.public_id;
      } catch (error) {
        throw new BadRequestException(`Image upload failed: ${error.message}`);
      }
    }

    const announcement = this.announcementRepository.create({
      ...createAnnouncementDto,
      author: user,
      authorId: user.id,
      imageUrl: imageUrl || createAnnouncementDto.imageUrl || undefined,
      cloudinaryPublicId: cloudinaryPublicId || undefined,
      publishedAt: createAnnouncementDto.status === AnnouncementStatus.PUBLISHED 
        ? new Date() 
        : undefined,
    });

    return this.announcementRepository.save(announcement);
  }

  async findAll(queryDto: AnnouncementQueryDto): Promise<{
    items: Announcement[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const page = queryDto.page || 1;
    const limit = queryDto.limit || 10;
    const { search, status, priority, isPinned, sortBy, sortOrder } = queryDto;

    const queryBuilder = this.announcementRepository
      .createQueryBuilder('announcement')
      .leftJoinAndSelect('announcement.author', 'author');

    if (status) {
      queryBuilder.andWhere('announcement.status = :status', { status });
    }

    if (priority) {
      queryBuilder.andWhere('announcement.priority = :priority', { priority });
    }

    if (isPinned !== undefined) {
      queryBuilder.andWhere('announcement.isPinned = :isPinned', { isPinned });
    }

    if (search) {
      queryBuilder.andWhere(
        '(announcement.title ILIKE :search OR announcement.content ILIKE :search)',
        { search: `%${search}%` }
      );
    }

    queryBuilder.orderBy(
      `announcement.${sortBy || 'createdAt'}`,
      sortOrder || 'DESC'
    );

    queryBuilder.skip((page - 1) * limit).take(limit);

    const [items, total] = await queryBuilder.getManyAndCount();

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: string): Promise<Announcement> {
    const announcement = await this.announcementRepository.findOne({
      where: { id },
      relations: { author: true },
    });

    if (!announcement) {
      throw new NotFoundException(`Announcement with ID ${id} not found`);
    }

    return announcement;
  }

  async findPublished(): Promise<Announcement[]> {
    const now = new Date();
    return this.announcementRepository.find({
      where: {
        status: AnnouncementStatus.PUBLISHED,
        publishedAt: LessThan(now),
        expiresAt: MoreThan(now),
      },
      relations: { author: true },
      order: {
        isPinned: 'DESC',
        publishedAt: 'DESC',
      },
    });
  }

  async update(
    id: string,
    updateAnnouncementDto: UpdateAnnouncementDto,
    user: User,
    imageFile?: Express.Multer.File,
  ): Promise<Announcement> {
    const announcement = await this.findOne(id);

    // Check if user is admin OR the author of the announcement
    const isAdmin = user.role === UserRole.ADMIN || user.isAdmin === true;
    
    if (announcement.authorId !== user.id && !isAdmin) {
      throw new ForbiddenException('You can only edit your own announcements');
    }

    let imageUrl = announcement.imageUrl;
    let cloudinaryPublicId = announcement.cloudinaryPublicId;

    if (imageFile) {
      try {
        if (announcement.cloudinaryPublicId) {
          await this.cloudinaryService.deleteFile(announcement.cloudinaryPublicId);
        }

        const result = await this.cloudinaryService.uploadImage(
          imageFile,
          'announcements',
        );
        imageUrl = result.secure_url;
        cloudinaryPublicId = result.public_id;
      } catch (error) {
        throw new BadRequestException(`Image upload failed: ${error.message}`);
      }
    }

    if (
      updateAnnouncementDto.status === AnnouncementStatus.PUBLISHED &&
      announcement.status !== AnnouncementStatus.PUBLISHED
    ) {
      updateAnnouncementDto.publishedAt = new Date().toISOString();
    }

    const updated = await this.announcementRepository.save({
      ...announcement,
      ...updateAnnouncementDto,
      imageUrl: imageUrl || updateAnnouncementDto.imageUrl || announcement.imageUrl,
      cloudinaryPublicId: cloudinaryPublicId || announcement.cloudinaryPublicId,
    });

    return this.findOne(updated.id);
  }

  async remove(id: string, user: User): Promise<void> {
    const announcement = await this.findOne(id);

    // Check if user is admin OR the author of the announcement
    const isAdmin = user.role === UserRole.ADMIN || user.isAdmin === true;
    
    if (announcement.authorId !== user.id && !isAdmin) {
      throw new ForbiddenException('You can only delete your own announcements');
    }

    if (announcement.cloudinaryPublicId) {
      try {
        await this.cloudinaryService.deleteFile(announcement.cloudinaryPublicId);
      } catch (error) {
        console.error(`Failed to delete image: ${error.message}`);
      }
    }

    await this.announcementRepository.remove(announcement);
  }

  async incrementViewCount(id: string): Promise<void> {
    await this.announcementRepository.increment({ id }, 'viewCount', 1);
  }

  async getPinned(): Promise<Announcement[]> {
    return this.announcementRepository.find({
      where: {
        isPinned: true,
        status: AnnouncementStatus.PUBLISHED,
      },
      relations: { author: true },  
      order: {
        publishedAt: 'DESC',
      },
    });
  }
}