import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import * as argon2 from 'argon2';
import { RoleName } from '../../common/enums/role.enum';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { PrismaService } from '../../database/prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UsersQueryDto } from './dto/users-query.dto';

const userSelect = {
  id: true,
  username: true,
  email: true,
  isActive: true,
  hospitalId: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
  role: { select: { id: true, name: true } },
  hospital: { select: { id: true, name: true } },
} satisfies Prisma.UserSelect;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateUserDto, actor: AuthenticatedUser) {
    this.assertCanAssignRole(actor, dto.role);

    const role = await this.prisma.role.findUnique({ where: { name: dto.role } });
    if (!role) {
      throw new BadRequestException({
        code: 'ROLE_NOT_FOUND',
        message: 'El rol indicado no existe',
      });
    }

    const hospitalId = this.resolveHospitalId(actor, dto.hospitalId);
    if (hospitalId) {
      const hospital = await this.prisma.hospital.findUnique({
        where: { id: hospitalId },
        select: { id: true, isActive: true },
      });
      if (!hospital || !hospital.isActive) {
        throw new BadRequestException({
          code: 'HOSPITAL_NOT_FOUND',
          message: 'El hospital indicado no existe o está inactivo',
        });
      }
    }

    const duplicate = await this.prisma.user.findFirst({
      where: {
        OR: [
          { username: dto.username },
          ...(dto.email ? [{ email: dto.email }] : []),
        ],
      },
      select: { id: true },
    });
    if (duplicate) {
      throw new ConflictException({
        code: 'USER_ALREADY_EXISTS',
        message: 'El nombre de usuario o correo ya está registrado',
      });
    }

    const passwordHash = await argon2.hash(dto.password);

    try {
      return await this.prisma.user.create({
        data: {
          username: dto.username,
          email: dto.email ?? null,
          passwordHash,
          roleId: role.id,
          hospitalId,
        },
        select: userSelect,
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException({
          code: 'USER_ALREADY_EXISTS',
          message: 'El nombre de usuario o correo ya está registrado',
        });
      }
      throw error;
    }
  }

  async findAll(query: UsersQueryDto, actor: AuthenticatedUser) {
    const where: Prisma.UserWhereInput = {};

    if (actor.role !== RoleName.SUPER_ADMIN) {
      if (!actor.hospitalId) {
        throw new ForbiddenException({
          code: 'HOSPITAL_SCOPE_REQUIRED',
          message: 'El usuario administrador no tiene institución asignada',
        });
      }
      where.hospitalId = actor.hospitalId;
    }

    if (query.search) {
      where.OR = [
        { username: { contains: query.search, mode: 'insensitive' } },
        { email: { contains: query.search, mode: 'insensitive' } },
      ];
    }
    if (query.role) {
      where.role = { name: query.role };
    }
    if (query.isActive !== undefined) {
      where.isActive = query.isActive === 'true';
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        select: userSelect,
        skip: query.skip,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      items,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  async findOne(id: string, actor: AuthenticatedUser) {
    const user = await this.prisma.user.findUnique({ where: { id }, select: userSelect });
    if (!user) {
      throw new NotFoundException({
        code: 'USER_NOT_FOUND',
        message: 'Usuario no encontrado',
      });
    }
    this.assertInScope(actor, user.hospitalId);
    return user;
  }

  async update(id: string, dto: UpdateUserDto, actor: AuthenticatedUser) {
    const current = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, hospitalId: true },
    });
    if (!current) {
      throw new NotFoundException({
        code: 'USER_NOT_FOUND',
        message: 'Usuario no encontrado',
      });
    }
    this.assertInScope(actor, current.hospitalId);

    const data: Prisma.UserUpdateInput = {};

    if (dto.username !== undefined) {
      data.username = dto.username;
    }
    if (dto.email !== undefined) {
      data.email = dto.email;
    }
    if (dto.isActive !== undefined) {
      data.isActive = dto.isActive;
    }
    if (dto.password) {
      data.passwordHash = await argon2.hash(dto.password);
    }
    if (dto.role) {
      this.assertCanAssignRole(actor, dto.role);
      const role = await this.prisma.role.findUnique({
        where: { name: dto.role },
        select: { id: true },
      });
      if (!role) {
        throw new BadRequestException({
          code: 'ROLE_NOT_FOUND',
          message: 'El rol indicado no existe',
        });
      }
      data.role = { connect: { id: role.id } };
    }
    if (dto.hospitalId !== undefined) {
      const hospitalId = this.resolveHospitalId(actor, dto.hospitalId);
      data.hospital = hospitalId
        ? { connect: { id: hospitalId } }
        : { disconnect: true };
    }

    try {
      return await this.prisma.user.update({ where: { id }, data, select: userSelect });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException({
          code: 'USER_ALREADY_EXISTS',
          message: 'El nombre de usuario o correo ya está registrado',
        });
      }
      throw error;
    }
  }

  private assertCanAssignRole(actor: AuthenticatedUser, role: RoleName): void {
    if (actor.role !== RoleName.SUPER_ADMIN && role === RoleName.SUPER_ADMIN) {
      throw new ForbiddenException({
        code: 'ROLE_NOT_ALLOWED',
        message: 'No puede asignar el rol SUPER_ADMIN',
      });
    }
  }

  private resolveHospitalId(
    actor: AuthenticatedUser,
    requestedHospitalId?: string,
  ): string | null {
    if (actor.role === RoleName.SUPER_ADMIN) {
      return requestedHospitalId ?? null;
    }
    if (!actor.hospitalId) {
      throw new ForbiddenException({
        code: 'HOSPITAL_SCOPE_REQUIRED',
        message: 'El usuario administrador no tiene institución asignada',
      });
    }
    if (requestedHospitalId && requestedHospitalId !== actor.hospitalId) {
      throw new ForbiddenException({
        code: 'HOSPITAL_SCOPE_FORBIDDEN',
        message: 'No puede administrar usuarios de otra institución',
      });
    }
    return actor.hospitalId;
  }

  private assertInScope(actor: AuthenticatedUser, hospitalId: string | null): void {
    if (actor.role === RoleName.SUPER_ADMIN) {
      return;
    }
    if (!actor.hospitalId || hospitalId !== actor.hospitalId) {
      throw new ForbiddenException({
        code: 'HOSPITAL_SCOPE_FORBIDDEN',
        message: 'No puede administrar usuarios de otra institución',
      });
    }
  }
}
