import { Announcement } from '../entities/announcement.entity';
import { AnnouncementPriority, AnnouncementStatus } from '../entities/announcement.entity';

export class AnnouncementResponseDto {
  id: string;
  title: string;
  content: string;
  excerpt: string | null;
  priority: AnnouncementPriority;
  status: AnnouncementStatus;
  publishedAt: Date | null;
  expiresAt: Date | null;
  isPinned: boolean;
  tags: string[];
  imageUrl: string | null;
  viewCount: number;
  authorId: number;
  authorName?: string;
  authorEmail?: string;
  authorFirstName?: string;
  authorLastName?: string;
  authorProfilePicture?: string;
  createdAt: Date;
  updatedAt: Date;

  static fromEntity(announcement: Announcement): AnnouncementResponseDto {
    const dto = new AnnouncementResponseDto();
    dto.id = announcement.id;
    dto.title = announcement.title;
    dto.content = announcement.content;
    dto.excerpt = announcement.excerpt || null;
    dto.priority = announcement.priority;
    dto.status = announcement.status;
    dto.publishedAt = announcement.publishedAt || null;
    dto.expiresAt = announcement.expiresAt || null;
    dto.isPinned = announcement.isPinned;
    dto.tags = announcement.tags || [];
    dto.imageUrl = announcement.imageUrl || null;
    dto.viewCount = announcement.viewCount;
    dto.authorId = announcement.authorId;

    if (announcement.author) {
      dto.authorFirstName = announcement.author.firstName;
      dto.authorLastName = announcement.author.lastName;
      dto.authorName = announcement.author.fullName || `${announcement.author.firstName} ${announcement.author.lastName}`;
      dto.authorEmail = announcement.author.email;
      dto.authorProfilePicture = announcement.author.profilePictureUrl;
    }

    dto.createdAt = announcement.createdAt;
    dto.updatedAt = announcement.updatedAt;
    return dto;
  }

  static fromEntities(announcements: Announcement[]): AnnouncementResponseDto[] {
    return announcements.map(announcement => this.fromEntity(announcement));
  }
}