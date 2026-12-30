import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like, FindOptionsWhere } from 'typeorm';
import { Article } from './entities/article.entity';
import { CreateArticleDto } from './dto/create-article.dto';
import { UpdateArticleDto } from './dto/update-article.dto';
import { ArticleQueryDto } from './dto/article-query.dto';
import { CloudinaryService } from '../common/cloudinary/cloudinary.service';
import { User, UserRole } from '../users/user.entity';

@Injectable()
export class ArticleService {
  constructor(
    @InjectRepository(Article)
    private articleRepository: Repository<Article>,
    private cloudinaryService: CloudinaryService,
  ) {}

  async create(
    createArticleDto: CreateArticleDto,
    user: User,
    imageFile?: Express.Multer.File,
  ): Promise<Article> {
    let featuredImage: string | undefined = undefined;
    let cloudinaryPublicId: string | undefined = undefined;

    if (imageFile) {
      try {
        const result = await this.cloudinaryService.uploadImage(
          imageFile,
          'articles',
        );
        featuredImage = result.secure_url;
        cloudinaryPublicId = result.public_id;
      } catch (error) {
        throw new BadRequestException(`Image upload failed: ${error.message}`);
      }
    }

    let slug = createArticleDto.slug;
    if (!slug) {
      slug = this.generateSlug(createArticleDto.title);
    } else {
      const existing = await this.articleRepository.findOne({
        where: { slug },
      });
      if (existing) {
        throw new BadRequestException(`Slug "${slug}" already exists`);
      }
    }

    const articleData = {
      title: createArticleDto.title,
      content: createArticleDto.content,
      excerpt: createArticleDto.excerpt,
      category: createArticleDto.category,
      tags: createArticleDto.tags,
      isPublished: createArticleDto.isPublished || false,
      slug,
      author: user,
      authorId: user.id,
      featuredImage: featuredImage || createArticleDto.featuredImage || undefined,
      cloudinaryPublicId: cloudinaryPublicId || createArticleDto.cloudinaryPublicId || undefined,
      publishedAt: createArticleDto.isPublished ? new Date() : undefined,
    };

    const article = this.articleRepository.create(articleData);
    return await this.articleRepository.save(article);
  }

  async findAll(queryDto: ArticleQueryDto): Promise<{
    items: Article[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const page = queryDto.page || 1;
    const limit = queryDto.limit || 10;
    const { search, category, tag, published, sortBy, sortOrder } = queryDto;

    const where: FindOptionsWhere<Article> = {};

    if (search) {
      const queryBuilder = this.articleRepository
        .createQueryBuilder('article')
        .leftJoinAndSelect('article.author', 'author')
        .where('article.title ILIKE :search', { search: `%${search}%` })
        .orWhere('article.content ILIKE :search', { search: `%${search}%` })
        .orWhere('author.firstName ILIKE :search', { search: `%${search}%` })
        .orWhere('author.lastName ILIKE :search', { search: `%${search}%` })
        .orWhere('author.email ILIKE :search', { search: `%${search}%` });

      if (category) {
        queryBuilder.andWhere('article.category = :category', { category });
      }

      if (published !== undefined) {
        queryBuilder.andWhere('article.isPublished = :published', { published });
      }

      const [items, total] = await queryBuilder
        .orderBy(`article.${sortBy || 'createdAt'}`, sortOrder || 'DESC')
        .skip((page - 1) * limit)
        .take(limit)
        .getManyAndCount();

      return {
        items,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    }

    if (category) {
      where.category = category;
    }

    if (published !== undefined) {
      where.isPublished = published;
    }

    const [items, total] = await this.articleRepository.findAndCount({
      where,
      relations: { author: true },
      order: {
        [sortBy || 'createdAt']: sortOrder || 'DESC',
      },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: string): Promise<Article> {
    const article = await this.articleRepository.findOne({
      where: { id },
      relations: { author: true },
    });

    if (!article) {
      throw new NotFoundException(`Article with ID ${id} not found`);
    }

    return article;
  }

  async findBySlug(slug: string): Promise<Article> {
    const article = await this.articleRepository.findOne({
      where: { slug },
      relations: { author: true },
    });

    if (!article) {
      throw new NotFoundException(`Article with slug ${slug} not found`);
    }

    return article;
  }

  async update(
    id: string,
    updateArticleDto: UpdateArticleDto,
    user: User,
    imageFile?: Express.Multer.File,
  ): Promise<Article> {
    const article = await this.findOne(id);

    // Check if user is admin OR the author of the article
    const isAdmin = user.role === UserRole.ADMIN || user.isAdmin === true;
    
    if (article.authorId !== user.id && !isAdmin) {
      throw new ForbiddenException('You can only edit your own articles');
    }

    let featuredImage = article.featuredImage;
    let cloudinaryPublicId = article.cloudinaryPublicId;

    if (imageFile) {
      try {
        if (article.cloudinaryPublicId) {
          await this.cloudinaryService.deleteFile(article.cloudinaryPublicId);
        }

        const result = await this.cloudinaryService.uploadImage(
          imageFile,
          'articles',
        );
        featuredImage = result.secure_url;
        cloudinaryPublicId = result.public_id;
      } catch (error) {
        throw new BadRequestException(`Image upload failed: ${error.message}`);
      }
    }

    let slug = updateArticleDto.slug;
    if (slug && slug !== article.slug) {
      const existing = await this.articleRepository.findOne({
        where: { slug },
      });
      if (existing && existing.id !== id) {
        throw new BadRequestException(`Slug "${slug}" already exists`);
      }
    }

    const updated = await this.articleRepository.save({
      ...article,
      ...updateArticleDto,
      slug: slug || article.slug,
      featuredImage: featuredImage || updateArticleDto.featuredImage || article.featuredImage,
      cloudinaryPublicId:
        cloudinaryPublicId || updateArticleDto.cloudinaryPublicId || article.cloudinaryPublicId,
      publishedAt:
        updateArticleDto.isPublished && !article.isPublished
          ? new Date()
          : article.publishedAt,
    });

    return this.findOne(updated.id);
  }

  async remove(id: string, user: User): Promise<void> {
    const article = await this.findOne(id);

    // Check if user is admin OR the author of the article
    const isAdmin = user.role === UserRole.ADMIN || user.isAdmin === true;
    
    if (article.authorId !== user.id && !isAdmin) {
      throw new ForbiddenException('You can only delete your own articles');
    }

    if (article.cloudinaryPublicId) {
      try {
        await this.cloudinaryService.deleteFile(article.cloudinaryPublicId);
      } catch (error) {
        console.error(`Failed to delete image: ${error.message}`);
      }
    }

    await this.articleRepository.remove(article);
  }

  async incrementViewCount(id: string): Promise<void> {
    await this.articleRepository.increment({ id }, 'viewCount', 1);
  }

  async getCategories(): Promise<string[]> {
    const result = await this.articleRepository
      .createQueryBuilder('article')
      .select('DISTINCT article.category')
      .where('article.category IS NOT NULL')
      .getRawMany();

    return result.map((r) => r.article_category).filter(Boolean);
  }

  private generateSlug(title: string): string {
    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return slug || 'untitled-article';
  }
  
async uploadContentImage(file: Express.Multer.File): Promise<{ url: string }> {
  if (!file) throw new BadRequestException('No image file provided');
  try {
    const result = await this.cloudinaryService.uploadImage(file, 'articles/content');
    return { url: result.secure_url };
  } catch (error) {
    throw new BadRequestException(`Image upload failed: ${error.message}`);
  }
}
}