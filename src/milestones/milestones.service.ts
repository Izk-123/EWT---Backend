import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike, FindOptionsWhere } from 'typeorm';
import { Milestone } from './entities/milestone.entity';
import { CreateMilestoneDto } from './dto/create-milestone.dto';
import { UpdateMilestoneDto } from './dto/update-milestone.dto';
import { MilestoneQueryDto } from './dto/milestone-query.dto';
import { User } from '../users/user.entity';
import { CloudinaryService } from '../common/cloudinary/cloudinary.service';

@Injectable()
export class MilestonesService {
  private readonly logger = new Logger(MilestonesService.name);

  constructor(
    @InjectRepository(Milestone)
    private milestoneRepository: Repository<Milestone>,
    private cloudinaryService: CloudinaryService,
  ) {}

  async create(
    createDto: CreateMilestoneDto,
    currentUser: User,
    imageFile?: Express.Multer.File,
  ): Promise<Milestone> {
    let imageUrl: string | undefined;
    let cloudinaryPublicId: string | undefined;

    if (imageFile) {
      try {
        const result = await this.cloudinaryService.uploadImage(
          imageFile,
          'milestones',
        );
        imageUrl = result.secure_url;
        cloudinaryPublicId = result.public_id;
      } catch (error) {
        throw new BadRequestException(`Image upload failed: ${error.message}`);
      }
    }

    // Handle form-data conversions
    const data: any = { ...createDto };
    
    // Convert active if present
    if (data.active !== undefined && data.active !== null) {
      data.active = data.active === 'true' || data.active === true;
    }
    
    // Convert displayOrder if present
    if (data.displayOrder !== undefined && data.displayOrder !== null) {
      data.displayOrder = typeof data.displayOrder === 'string' 
        ? parseInt(data.displayOrder, 10) 
        : data.displayOrder;
    }

    // Create a single milestone object
    const milestoneData = {
      ...data,
      createdBy: currentUser.id,
      createdByUser: currentUser,
      imageUrl,
      cloudinaryPublicId,
    };

    // Use save with a single object
    const saved = await this.milestoneRepository.save(milestoneData);
    this.logger.log(`Milestone created: ${saved.title} by user ${currentUser.id}`);
    return saved;
  }

  async findAll(query: MilestoneQueryDto): Promise<{ data: Milestone[]; total: number }> {
    const where: FindOptionsWhere<Milestone> = {};

    if (query.active !== undefined) {
      where.active = query.active;
    }

    if (query.search) {
      where.title = ILike(`%${query.search}%`);
    }

    const page = query.page || 1;
    const limit = query.limit || 10;

    const [data, total] = await this.milestoneRepository.findAndCount({
      where,
      order: { displayOrder: 'ASC', createdAt: 'ASC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { data, total };
  }

  async findOne(id: number): Promise<Milestone> {
    const milestone = await this.milestoneRepository.findOne({
      where: { id },
    });
    if (!milestone) {
      throw new NotFoundException(`Milestone with ID ${id} not found`);
    }
    return milestone;
  }

  async update(
    id: number,
    updateDto: UpdateMilestoneDto,
    currentUser: User,
    imageFile?: Express.Multer.File,
  ): Promise<Milestone> {
    const milestone = await this.findOne(id);

    let imageUrl = milestone.imageUrl;
    let cloudinaryPublicId = milestone.cloudinaryPublicId;

    if (imageFile) {
      if (milestone.cloudinaryPublicId) {
        try {
          await this.cloudinaryService.deleteFile(milestone.cloudinaryPublicId);
        } catch (error) {
          this.logger.warn(`Failed to delete old image: ${error.message}`);
        }
      }

      try {
        const result = await this.cloudinaryService.uploadImage(
          imageFile,
          'milestones',
        );
        imageUrl = result.secure_url;
        cloudinaryPublicId = result.public_id;
      } catch (error) {
        throw new BadRequestException(`Image upload failed: ${error.message}`);
      }
    }

    // Handle form-data conversions
    const data: any = { ...updateDto };
    
    // Convert active if present
    if (data.active !== undefined && data.active !== null) {
      data.active = data.active === 'true' || data.active === true;
    }
    
    // Convert displayOrder if present
    if (data.displayOrder !== undefined && data.displayOrder !== null) {
      data.displayOrder = typeof data.displayOrder === 'string' 
        ? parseInt(data.displayOrder, 10) 
        : data.displayOrder;
    }

    // Update the milestone
    const updatedData = {
      ...milestone,
      ...data,
      imageUrl,
      cloudinaryPublicId,
      updatedBy: currentUser.id,
      updatedByUser: currentUser,
    };

    const saved = await this.milestoneRepository.save(updatedData);
    this.logger.log(`Milestone updated: ${saved.title} by user ${currentUser.id}`);
    return saved;
  }

  async remove(id: number, currentUser: User): Promise<void> {
    const milestone = await this.findOne(id);

    if (milestone.cloudinaryPublicId) {
      try {
        await this.cloudinaryService.deleteFile(milestone.cloudinaryPublicId);
      } catch (error) {
        this.logger.warn(`Failed to delete image for milestone ${id}: ${error.message}`);
      }
    }

    await this.milestoneRepository.remove(milestone);
    this.logger.log(`Milestone deleted: ${id} by user ${currentUser.id}`);
  }
}
