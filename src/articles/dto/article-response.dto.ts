import { Article } from '../entities/article.entity';

export class ArticleResponseDto {
  id: string;
  title: string;
  content: string;
  excerpt: string | null;
  featuredImage: string | null;
  cloudinaryPublicId: string | null;
  isPublished: boolean;
  publishedAt: Date | null;
  tags: string[];
  category: string | null;
  viewCount: number;
  slug: string | null;
  authorId: number;
  authorName?: string;
  authorEmail?: string;
  authorFirstName?: string;
  authorLastName?: string;
  authorFullName?: string;
  authorProfilePicture?: string;
  createdAt: Date;
  updatedAt: Date;

  static fromEntity(article: Article): ArticleResponseDto {
    const dto = new ArticleResponseDto();
    dto.id = article.id;
    dto.title = article.title;
    dto.content = article.content;
    dto.excerpt = article.excerpt || null;
    dto.featuredImage = article.featuredImage || null;
    dto.cloudinaryPublicId = article.cloudinaryPublicId || null;
    dto.isPublished = article.isPublished;
    dto.publishedAt = article.publishedAt || null;
    dto.tags = article.tags || [];
    dto.category = article.category || null;
    dto.viewCount = article.viewCount;
    dto.slug = article.slug || null;
    dto.authorId = article.authorId;
    
    // Handle user data with new fields
    if (article.author) {
      dto.authorFirstName = article.author.firstName;
      dto.authorLastName = article.author.lastName;
      dto.authorFullName = article.author.fullName;
      dto.authorEmail = article.author.email;
      dto.authorProfilePicture = article.author.profilePictureUrl;
      dto.authorName = article.author.fullName || `${article.author.firstName} ${article.author.lastName}`;
    }
    
    dto.createdAt = article.createdAt;
    dto.updatedAt = article.updatedAt;
    return dto;
  }

  static fromEntities(articles: Article[]): ArticleResponseDto[] {
    return articles.map(article => this.fromEntity(article));
  }
}