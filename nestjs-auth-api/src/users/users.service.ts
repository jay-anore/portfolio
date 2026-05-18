import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
import { UpdateUserDto, UpdateUserRoleDto } from './dto/update-user.dto';
import { Role } from '@prisma/client';
import {
  UserResponse,
  PaginatedUsersResponse,
  UpdateRoleResponse,
  UserStatusResponse,
  DeleteUserResponse,
  RestoreUserResponse,
  UserListQuery,
} from './types';

@Injectable()
export class UsersService {
  private readonly CACHE_TTL = 3600; // 1 hour in seconds

  constructor(
    private prisma: PrismaService,
    private redisService: RedisService,
  ) {}

  async findAll(page: number = 1, limit: number = 10): Promise<PaginatedUsersResponse> {
    const skip = (page - 1) * limit;
    
    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where: { deletedAt: null },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          isEmailVerified: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
        },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.user.count({
        where: { deletedAt: null },
      }),
    ]);

    return {
      users,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string): Promise<UserResponse> {
    // Check cache first
    const cacheKey = `user:${id}`;
    const cachedUser = await this.redisService.get<UserResponse>(cacheKey);
    
    if (cachedUser) {
      return cachedUser;
    }

    // Fetch from database
    const user = await this.prisma.user.findUnique({
      where: { id, deletedAt: null },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isEmailVerified: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Cache the result
    await this.redisService.set(cacheKey, user, this.CACHE_TTL);

    return user;
  }

  async findByEmail(email: string) {
    // Check cache first
    const cacheKey = `user:email:${email}`;
    const cachedUserId = await this.redisService.get<string>(cacheKey);
    
    if (cachedUserId) {
      return this.findOne(cachedUserId);
    }

    // Fetch from database
    const user = await this.prisma.user.findUnique({
      where: { email, deletedAt: null },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isEmailVerified: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (user) {
      // Cache both by ID and email
      await this.redisService.set(`user:${user.id}`, user, this.CACHE_TTL);
      await this.redisService.set(cacheKey, user.id, this.CACHE_TTL);
    }

    return user;
  }

  private async invalidateUserCache(userId: string, email?: string): Promise<void> {
    await this.redisService.del(`user:${userId}`);
    if (email) {
      await this.redisService.del(`user:email:${email}`);
    }
  }

  async findMe(userId: string): Promise<UserResponse> {
    return this.findOne(userId);
  }

  async updateMe(userId: string, updateUserDto: UpdateUserDto): Promise<UserResponse> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId, deletedAt: null },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: updateUserDto,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isEmailVerified: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    // Invalidate cache
    await this.invalidateUserCache(userId, user.email);

    return updatedUser;
  }

  async updateRole(userId: string, updateUserRoleDto: UpdateUserRoleDto, currentUserId: string): Promise<UpdateRoleResponse> {
    // Check if user exists
    const user = await this.prisma.user.findUnique({
      where: { id: userId, deletedAt: null },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Check if trying to update own role
    if (userId === currentUserId) {
      throw new BadRequestException('Cannot update your own role');
    }

    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: { role: updateUserRoleDto.role as Role },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isEmailVerified: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    // Invalidate cache
    await this.invalidateUserCache(userId, user.email);

    return updatedUser;
  }

  async deactivateUser(userId: string, currentUserId: string): Promise<UserStatusResponse> {
    // Check if user exists
    const user = await this.prisma.user.findUnique({
      where: { id: userId, deletedAt: null },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Check if trying to deactivate own account
    if (userId === currentUserId) {
      throw new BadRequestException('Cannot deactivate your own account');
    }

    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: { isActive: false },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isEmailVerified: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    // Invalidate cache
    await this.invalidateUserCache(userId, user.email);

    return updatedUser;
  }

  async activateUser(userId: string): Promise<UserStatusResponse> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId, deletedAt: null },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: { isActive: true },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isEmailVerified: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    // Invalidate cache
    await this.invalidateUserCache(userId, user.email);

    return updatedUser;
  }

  async softDeleteUser(userId: string, currentUserId: string): Promise<DeleteUserResponse> {
    // Check if user exists
    const user = await this.prisma.user.findUnique({
      where: { id: userId, deletedAt: null },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Check if trying to delete own account
    if (userId === currentUserId) {
      throw new BadRequestException('Cannot delete your own account');
    }

    // Soft delete user
    await this.prisma.user.update({
      where: { id: userId },
      data: { 
        deletedAt: new Date(),
        isActive: false,
      },
    });

    // Invalidate cache
    await this.invalidateUserCache(userId, user.email);

    // Also invalidate all refresh tokens for this user from Redis
    // Note: We'd need to track user's refresh tokens to delete them all
    // For now, they'll expire naturally

    return { message: 'User deleted successfully' };
  }

  async restoreUser(userId: string): Promise<RestoreUserResponse> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!user.deletedAt) {
      throw new BadRequestException('User is not deleted');
    }

    const restoredUser = await this.prisma.user.update({
      where: { id: userId },
      data: { 
        deletedAt: null,
        isActive: true,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isEmailVerified: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    // Invalidate cache
    await this.invalidateUserCache(userId, user.email);

    return restoredUser;
  }
}
