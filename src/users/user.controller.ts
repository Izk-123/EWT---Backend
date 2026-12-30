import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
  UseGuards,
  Logger,
  Request,
  ForbiddenException,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBearerAuth, ApiConsumes, ApiBody, ApiQuery } from '@nestjs/swagger';
import { Throttle, SkipThrottle } from '@nestjs/throttler';
import { FileInterceptor } from '@nestjs/platform-express';
import { UserService } from './user.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserResponseDto } from './dto/user-response.dto';
import { UserRole } from './user.entity';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CustomThrottlerGuard } from '../common/guards/throttler.guard';
import { CloudinaryService } from '../common/cloudinary/cloudinary.service';

@ApiTags('users')
@Controller('users')
@UseGuards(CustomThrottlerGuard, JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class UserController {
  private readonly logger = new Logger(UserController.name);

  constructor(
    private readonly userService: UserService,
    private readonly cloudinaryService: CloudinaryService,
  ) {}

  @Get()
  @Roles(UserRole.ADMIN)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Get all users (Admin only)' })
  @ApiResponse({ status: 200, type: [UserResponseDto] })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin role required' })
  @ApiResponse({ status: 429, description: 'Too many requests' })
  async findAll(): Promise<UserResponseDto[]> {
    this.logger.log('Fetching all users');
    const users = await this.userService.findAll();
    return UserResponseDto.fromEntities(users);
  }

  @Get('search')
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Search users by email or name (Admin or Translator)' })
  @ApiQuery({ name: 'query', description: 'Search query' })
  @ApiResponse({ status: 200, type: [UserResponseDto] })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  async searchUsers(
    @Query('query') query: string,
    @Request() req,
  ): Promise<UserResponseDto[]> {
    this.logger.log(`Searching users with query: ${query}`);
    const users = await this.userService.search(query);
    return UserResponseDto.fromEntities(users);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get user by ID (Admin or Translator)' })
  @ApiParam({ name: 'id', description: 'User ID' })
  @ApiResponse({ status: 200, type: UserResponseDto })
  @ApiResponse({ status: 404, description: 'User not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  async findOne(
    @Param('id', ParseIntPipe) id: number,
    @Request() req,
  ): Promise<UserResponseDto> {
    this.logger.log(`Fetching user: ${id}`);
    
    // Allow users to view their own profile
    if (req.user.id === id) {
      const user = await this.userService.findOne(id);
      return UserResponseDto.fromEntity(user);
    }
    
    const user = await this.userService.findOne(id);
    return UserResponseDto.fromEntity(user);
  }

  @Post()
  @Roles(UserRole.ADMIN)
  @SkipThrottle()
  @ApiOperation({ summary: 'Create a new user (Public)' })
  @ApiResponse({ status: 201, type: UserResponseDto })
  @ApiResponse({ status: 409, description: 'Email already exists' })
  @ApiResponse({ status: 400, description: 'Validation failed' })
  async create(@Body() createUserDto: CreateUserDto): Promise<UserResponseDto> {
    this.logger.log(`Creating user: ${createUserDto.email}`);
    const user = await this.userService.create(createUserDto);
    return UserResponseDto.fromEntity(user);
  }

  @Put(':id')
  @Roles(UserRole.ADMIN, UserRole.TRANSLATOR)
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @ApiOperation({ summary: 'Update a user (Admin or own profile)' })
  @ApiParam({ name: 'id', description: 'User ID' })
  @ApiResponse({ status: 200, type: UserResponseDto })
  @ApiResponse({ status: 404, description: 'User not found' })
  @ApiResponse({ status: 409, description: 'Email already exists' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - You can only update your own profile' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateUserDto: UpdateUserDto,
    @Request() req,
  ): Promise<UserResponseDto> {
    this.logger.log(`Updating user: ${id}`);
    
    // ✅ Allow users to update their own profile
    if (req.user.role !== UserRole.ADMIN && req.user.id !== id) {
      throw new ForbiddenException('You can only update your own profile');
    }
    
    // ✅ Prevent non-admins from changing sensitive fields
    if (req.user.role !== UserRole.ADMIN) {
      delete updateUserDto.role;
      delete updateUserDto.isAdmin;
      delete updateUserDto.isActive;
      // isEmailVerified removed - not in DTO
      delete updateUserDto.email;  // Prevent email change without verification
      // Allow: firstName, lastName, phoneNumber, bio, profilePictureUrl
    }
    
    const user = await this.userService.update(id, updateUserDto);
    return UserResponseDto.fromEntity(user);
  }

  @Put(':id/profile-picture')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('image'))
  @ApiOperation({ summary: 'Upload profile picture' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        image: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @ApiResponse({ status: 200, type: UserResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid file' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  async uploadProfilePicture(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() imageFile: Express.Multer.File,
    @Request() req,
  ): Promise<UserResponseDto> {
    // Check if user is updating their own profile or is admin
    if (req.user.id !== id && req.user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('You can only update your own profile picture');
    }

    if (!imageFile) {
      throw new BadRequestException('No image file provided');
    }

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(imageFile.mimetype)) {
      throw new BadRequestException('Invalid file type. Only JPEG, PNG, GIF, and WebP are allowed.');
    }

    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024;
    if (imageFile.size > maxSize) {
      throw new BadRequestException('File too large. Maximum size is 5MB.');
    }

    try {
      // Upload to Cloudinary
      const result = await this.cloudinaryService.uploadImage(
        imageFile,
        'users/profiles'
      );

      // Update user with new profile picture URL
      const user = await this.userService.updateProfilePicture(id, result.secure_url);
      return UserResponseDto.fromEntity(user);
    } catch (error) {
      this.logger.error(`Failed to upload profile picture: ${error.message}`);
      throw new BadRequestException(`Failed to upload profile picture: ${error.message}`);
    }
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a user (Admin only)' })
  @ApiParam({ name: 'id', description: 'User ID' })
  @ApiResponse({ status: 204, description: 'User deleted successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin role required' })
  async remove(
    @Param('id', ParseIntPipe) id: number,
    @Request() req,
  ): Promise<void> {
    this.logger.log(`Deleting user: ${id}`);
    
    if (req.user.id === id) {
      throw new ForbiddenException('You cannot delete your own account');
    }
    
    return await this.userService.remove(id);
  }

  @Put(':id/status')
  @Roles(UserRole.ADMIN)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Activate or deactivate a user (Admin only)' })
  @ApiParam({ name: 'id', description: 'User ID' })
  @ApiResponse({ status: 200, type: UserResponseDto })
  @ApiResponse({ status: 404, description: 'User not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin role required' })
  async toggleUserStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body('isActive') isActive: boolean,
    @Request() req,
  ): Promise<UserResponseDto> {
    this.logger.log(`Toggling status for user: ${id} to ${isActive}`);
    
    if (req.user.id === id && isActive === false) {
      throw new ForbiddenException('You cannot deactivate your own account');
    }
    
    const user = await this.userService.update(id, { isActive });
    return UserResponseDto.fromEntity(user);
  }

  @Get('role/:role')
  @Roles(UserRole.ADMIN)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Get users by role (Admin only)' })
  @ApiParam({ name: 'role', enum: UserRole, description: 'User role' })
  @ApiResponse({ status: 200, type: [UserResponseDto] })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin role required' })
  async findByRole(
    @Param('role') role: UserRole,
  ): Promise<UserResponseDto[]> {
    this.logger.log(`Fetching users by role: ${role}`);
    const users = await this.userService.findByRole(role);
    return UserResponseDto.fromEntities(users);
  }
}