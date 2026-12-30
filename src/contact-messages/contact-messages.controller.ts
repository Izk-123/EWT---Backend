import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
  HttpCode,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { ContactMessagesService } from './contact-messages.service';
import { CreateContactMessageDto } from './dto/create-contact-message.dto';
import { UpdateContactMessageDto } from './dto/update-contact-message.dto';
import { ContactMessageResponseDto } from './dto/contact-message-response.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Public } from '../common/decorators/public.decorator';
import { UserRole } from '../users/user.entity';

@ApiTags('contact-messages')
@Controller('contact-messages')
export class ContactMessagesController {
  private readonly logger = new Logger(ContactMessagesController.name);

  constructor(private readonly contactMessagesService: ContactMessagesService) {}

  @Post()
  @Public()
  @ApiOperation({ summary: 'Send a contact message (public)' })
  @ApiResponse({ status: 201, type: ContactMessageResponseDto })
  @ApiResponse({ status: 400, description: 'Validation failed' })
  async create(@Body() dto: CreateContactMessageDto): Promise<ContactMessageResponseDto> {
    this.logger.log(`New contact message from ${dto.email}`);
    const message = await this.contactMessagesService.create(dto);
    return ContactMessageResponseDto.fromEntity(message);
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all contact messages (Admin only)' })
  @ApiResponse({ status: 200, type: [ContactMessageResponseDto] })
  async findAll(): Promise<ContactMessageResponseDto[]> {
    this.logger.log('Fetching all contact messages');
    const messages = await this.contactMessagesService.findAll();
    return ContactMessageResponseDto.fromEntities(messages);
  }

  @Get('stats')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get contact message statistics (Admin only)' })
  @ApiResponse({ status: 200 })
  async getStats(): Promise<any> {
    this.logger.log('Fetching contact message stats');
    return this.contactMessagesService.getStats();
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get a contact message by ID (Admin only)' })
  @ApiParam({ name: 'id', description: 'Message ID' })
  @ApiResponse({ status: 200, type: ContactMessageResponseDto })
  @ApiResponse({ status: 404, description: 'Message not found' })
  async findOne(@Param('id', ParseIntPipe) id: number): Promise<ContactMessageResponseDto> {
    this.logger.log(`Fetching contact message ${id}`);
    const message = await this.contactMessagesService.findOne(id);
    return ContactMessageResponseDto.fromEntity(message);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a contact message (Admin only)' })
  @ApiParam({ name: 'id', description: 'Message ID' })
  @ApiResponse({ status: 200, type: ContactMessageResponseDto })
  @ApiResponse({ status: 404, description: 'Message not found' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateContactMessageDto,
  ): Promise<ContactMessageResponseDto> {
    this.logger.log(`Updating contact message ${id}`);
    const message = await this.contactMessagesService.update(id, dto);
    return ContactMessageResponseDto.fromEntity(message);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a contact message (Admin only)' })
  @ApiParam({ name: 'id', description: 'Message ID' })
  @ApiResponse({ status: 204, description: 'Message deleted' })
  async remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    this.logger.log(`Deleting contact message ${id}`);
    await this.contactMessagesService.remove(id);
  }
}
