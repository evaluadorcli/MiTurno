import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { PrismaService } from '../../database/prisma/prisma.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  const prisma = {
    user: {
      findFirst: jest.fn(),
      update: jest.fn(),
    },
  } as unknown as PrismaService;
  const jwt = { signAsync: jest.fn() } as unknown as JwtService;
  const config = { get: jest.fn().mockReturnValue('1h') } as unknown as ConfigService;

  let service: AuthService;
  let passwordHash: string;

  beforeAll(async () => {
    passwordHash = await argon2.hash('Password123!');
  });

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AuthService(prisma, jwt, config);
  });

  it('rejects credentials when the user does not exist', async () => {
    (prisma.user.findFirst as jest.Mock).mockResolvedValue(null);

    await expect(
      service.login({ identifier: 'nobody', password: 'Password123!' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects inactive users', async () => {
    (prisma.user.findFirst as jest.Mock).mockResolvedValue({
      id: 'user-1',
      username: 'admin',
      email: null,
      passwordHash,
      isActive: false,
      hospitalId: null,
      role: { name: 'SUPER_ADMIN' },
      hospital: null,
    });

    await expect(
      service.login({ identifier: 'admin', password: 'Password123!' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('returns an access token for valid credentials', async () => {
    (prisma.user.findFirst as jest.Mock).mockResolvedValue({
      id: 'user-1',
      username: 'admin',
      email: null,
      passwordHash,
      isActive: true,
      hospitalId: null,
      role: { name: 'SUPER_ADMIN' },
      hospital: null,
    });
    (prisma.user.update as jest.Mock).mockResolvedValue({});
    (jwt.signAsync as jest.Mock).mockResolvedValue('signed-token');

    const result = await service.login({ identifier: 'admin', password: 'Password123!' });

    expect(result.accessToken).toBe('signed-token');
    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'user-1' } }),
    );
  });
});
