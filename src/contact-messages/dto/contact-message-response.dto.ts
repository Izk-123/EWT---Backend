import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ContactMessage } from '../entities/contact-message.entity';
import { ContactMessageStatus } from '../enums/contact-message-status.enum';

export class ContactMessageResponseDto {
  @ApiProperty() id: number;
  @ApiProperty() firstName: string;
  @ApiProperty() lastName: string;
  @ApiProperty() fullName: string;
  @ApiProperty() email: string;
  @ApiPropertyOptional() organisation?: string;
  @ApiPropertyOptional() sourceLanguage?: string;
  @ApiPropertyOptional() targetLanguage?: string;
  @ApiProperty() message: string;
  @ApiPropertyOptional() attachments?: string;
  @ApiProperty({ enum: ContactMessageStatus }) status: ContactMessageStatus;
  @ApiPropertyOptional() adminNotes?: string;
  @ApiProperty() createdAt: Date;
  @ApiProperty() updatedAt: Date;

  static fromEntity(entity: ContactMessage): ContactMessageResponseDto {
    const dto = new ContactMessageResponseDto();
    dto.id = entity.id;
    dto.firstName = entity.firstName;
    dto.lastName = entity.lastName;
    dto.fullName = entity.fullName;
    dto.email = entity.email;
    dto.organisation = entity.organisation || undefined;
    dto.sourceLanguage = entity.sourceLanguage || undefined;
    dto.targetLanguage = entity.targetLanguage || undefined;
    dto.message = entity.message;
    dto.attachments = entity.attachments || undefined;
    dto.status = entity.status;
    dto.adminNotes = entity.adminNotes || undefined;
    dto.createdAt = entity.createdAt;
    dto.updatedAt = entity.updatedAt;
    return dto;
  }

  static fromEntities(entities: ContactMessage[]): ContactMessageResponseDto[] {
    return entities.map(entity => this.fromEntity(entity));
  }
}
