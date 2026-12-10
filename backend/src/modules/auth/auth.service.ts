import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Prisma } from '@prisma/client';
import * as argon2 from 'argon2';
import { PrismaService } from '../../database/prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { JwtPayload } from './types/jwt-payload.interface';

const authenticationSelect = {
  id: true,
  username: true,
  email: true,
  passwordHash: true,
  isActive: true,
  hospitalId: true,
  role: { select: { name: true } },
  hospital: { select: { id: true, name: true } },
} satisfies Prisma.UserSelect;

const profileSelect = {
  id: true,
  username: true,
  email: true,
  isActive: true,
  hospitalId: true,
  lastLoginAt: true,
  role: { select: { name: true } },
  hospital: { select: { id: true, name: true } },
} satisfies Prisma.UserSelect;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async login(dto: LoginDto) {
    const identifier = dto.identifier.trim();
    const email = identifier.toLowerCase();

    const user = await this.prisma.user.findFirst({
      where: {
        OR: [
          { username: { equals: identifier, mode: 'insensitive' } },
          { email: { equals: email, mode: 'insensitive' } },
        ],
      },
      select: authenticationSelect,
    });

    const passwordMatches = user
      ? await argon2.verify(user.passwordHash, dto.password).catch(() => false)
      : false;

    if (!user || !user.isActive || !passwordMatches) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Usuario o contraseña incorrectos',
      });
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const payload: JwtPayload = {
      sub: user.id,
      username: user.username,
      role: user.role.name,
      hospitalId: user.hospitalId,
    };

    return {
      accessToken: await this.jwt.signAsync(payload),
      tokenType: 'Bearer',
      expiresIn: this.config.get<string>('JWT_EXPIRES_IN', '1h'),
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role.name,
        hospitalId: user.hospitalId,
        hospital: user.hospital,
      },
    };
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: profileSelect,
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException({
        code: 'USER_NOT_ACTIVE',
        message: 'La cuenta no está activa',
      });
    }

    return {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role.name,
      hospitalId: user.hospitalId,
      hospital: user.hospital,
      lastLoginAt: user.lastLoginAt,
    };
  }

  logout(): null {
    return null;
  }
}
