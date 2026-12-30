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
import { ArticleService } from './articles.service';
import { CreateArticleDto } from './dto/create-article.dto';
import { UpdateArticleDto } from './dto/update-article.dto';
import { ArticleQueryDto } from './dto/article-query.dto';
import { ArticleResponseDto } from './dto/article-response.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { User, UserRole } from '../users/user.entity';

@Controller('articles')
export class ArticleController {
  constructor(private readonly articleService: ArticleService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  @UseInterceptors(FileInterceptor('image'))
  async create(
    @Body() createArticleDto: CreateArticleDto,
    @UploadedFile() imageFile: Express.Multer.File,
    @Req() req: any,
  ): Promise<ArticleResponseDto> {
    const user = req.user as User;
    const article = await this.articleService.create(
      createArticleDto,
      user,
      imageFile,
    );
    return ArticleResponseDto.fromEntity(article);
  }

  @Get()
  async findAll(
    @Query() queryDto: ArticleQueryDto,
  ): Promise<{
    items: ArticleResponseDto[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const result = await this.articleService.findAll(queryDto);
    return {
      ...result,
      items: ArticleResponseDto.fromEntities(result.items),
    };
  }

  @Get('categories')
  async getCategories(): Promise<string[]> {
    return this.articleService.getCategories();
  }

  @Get('slug/:slug')
  async findBySlug(@Param('slug') slug: string): Promise<ArticleResponseDto> {
    const article = await this.articleService.findBySlug(slug);
    await this.articleService.incrementViewCount(article.id);
    return ArticleResponseDto.fromEntity(article);
  }

  @Get(':id')
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ArticleResponseDto> {
    const article = await this.articleService.findOne(id);
    return ArticleResponseDto.fromEntity(article);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  @UseInterceptors(FileInterceptor('image'))
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateArticleDto: UpdateArticleDto,
    @UploadedFile() imageFile: Express.Multer.File,
    @Req() req: any,
  ): Promise<ArticleResponseDto> {
    const user = req.user as User;
    const article = await this.articleService.update(
      id,
      updateArticleDto,
      user,
      imageFile,
    );
    return ArticleResponseDto.fromEntity(article);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: any,
  ): Promise<{ message: string }> {
    const user = req.user as User;
    await this.articleService.remove(id, user);
    return { message: 'Article deleted successfully' };
  }

  @Post(':id/view')
  async incrementView(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.articleService.incrementViewCount(id);
  }
  
@Post('upload-image')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.EDITOR)
@UseInterceptors(FileInterceptor('image'))
async uploadImage(
  @UploadedFile() imageFile: Express.Multer.File,
): Promise<{ url: string }> {
  return this.articleService.uploadContentImage(imageFile);
}  
}