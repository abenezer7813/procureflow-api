import { PickType } from '@nestjs/swagger';
import { CreateUserDto } from '../../users/dto/create-user.dto.js';

export class RegisterDto extends PickType(CreateUserDto, ['email', 'name', 'password'] as const) {}