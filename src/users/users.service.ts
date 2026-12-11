import { ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import * as bcrypt from 'bcrypt';
import { Role } from '../common/enums/role.enum.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { User, SafeUser } from './entities/user.entity.js';
import { ConfigService } from '@nestjs/config';


@Injectable()
export class UsersService {
   private readonly users = new Map<string, User>();
  private static readonly SALT_ROUNDS = 10;
  private readonly logger = new Logger(UsersService.name);

  constructor(private readonly config: ConfigService) {}

  async onModuleInit() {
    const email = this.config.get<string>('ADMIN_EMAIL');
    const password = this.config.get<string>('ADMIN_PASSWORD');
    if (!email || !password) return;
    if (this.findByEmail(email)) return;

    await this.create({ email, name: 'Admin', password, role: Role.ADMIN });
    this.logger.log(`Seeded admin user: ${email}`);
  }
  async create(dto: CreateUserDto): Promise<SafeUser> {
    const email = dto.email.toLowerCase();
    if (this.findByEmail(email)) {
      throw new ConflictException('Email already registered');
    }
    const user: User = {
      id: randomUUID(),
      email,
      name: dto.name,
      passwordHash: await bcrypt.hash(dto.password, UsersService.SALT_ROUNDS),
      role: dto.role ?? Role.EMPLOYEE,
      createdAt: new Date(),
    };
    this.users.set(user.id, user);
    return this.toSafe(user);
  }

  findAll(): SafeUser[] {
    return [...this.users.values()].map((u) => this.toSafe(u));
  }

  findOne(id: string): SafeUser {
    return this.toSafe(this.getOrThrow(id));
  }

  /** Internal use only (auth). Returns the hash, so never expose it from a controller. */
  findByEmail(email: string): User | undefined {
    const normalized = email.toLowerCase();
    return [...this.users.values()].find((u) => u.email === normalized);
  }

  update(id: string, dto: UpdateUserDto): SafeUser {
    const user = this.getOrThrow(id);
    if (dto.email && dto.email.toLowerCase() !== user.email) {
      if (this.findByEmail(dto.email)) throw new ConflictException('Email already registered');
    }
    Object.assign(user, { ...dto, email: dto.email?.toLowerCase() ?? user.email });
    return this.toSafe(user);
  }

  remove(id: string): void {
    this.getOrThrow(id);
    this.users.delete(id);
  }

  private getOrThrow(id: string): User {
    const user = this.users.get(id);
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  private toSafe({ passwordHash, ...safe }: User): SafeUser {
    return safe;
  }
}