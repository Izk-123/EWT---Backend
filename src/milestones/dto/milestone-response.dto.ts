import { ApiProperty } from '@nestjs/swagger';
import { Milestone } from '../entities/milestone.entity';

export class MilestoneResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  index: string;

  @ApiProperty()
  tag: string;

  @ApiProperty()
  title: string;

  @ApiProperty()
  challenge: string;

  @ApiProperty()
  solution: string;

  @ApiProperty()
  impact: string;

  @ApiProperty()
  displayOrder: number;

  @ApiProperty()
  active: boolean;

  @ApiProperty({ required: false })
  imageUrl?: string;

  @ApiProperty({ required: false })
  cloudinaryPublicId?: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  static fromEntity(entity: Milestone): MilestoneResponseDto {
    const dto = new MilestoneResponseDto();
    dto.id = entity.id;
    dto.index = entity.index;
    dto.tag = entity.tag;
    dto.title = entity.title;
    dto.challenge = entity.challenge;
    dto.solution = entity.solution;
    dto.impact = entity.impact;
    dto.displayOrder = entity.displayOrder;
    dto.active = entity.active;
    dto.imageUrl = entity.imageUrl;
    dto.cloudinaryPublicId = entity.cloudinaryPublicId;
    dto.createdAt = entity.createdAt;
    dto.updatedAt = entity.updatedAt;
    return dto;
  }

  static fromEntities(entities: Milestone[]): MilestoneResponseDto[] {
    return entities.map(entity => this.fromEntity(entity));
  }
}
