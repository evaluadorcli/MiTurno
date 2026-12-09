import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma/prisma.service';
import { SpecialtiesQueryDto } from './dto/specialties-query.dto';

const specialtySelect = {
  id: true,
  name: true,
  description: true,
  isActive: true,
  createdAt: true,
  _count: { select: { professionals: true } },
} satisfies Prisma.SpecialtySelect;

@Injectable()
export class SpecialtiesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: SpecialtiesQueryDto) {
    const where: Prisma.SpecialtyWhereInput = {};

    if (query.isActive !== undefined) {
      where.isActive = query.isActive === 'true';
    }

    const items = await this.prisma.specialty.findMany({
      where,
      select: specialtySelect,
      orderBy: { name: 'asc' },
    });

    return items.map(({ _count, ...specialty }) => ({
      ...specialty,
      professionalCount: _count.professionals,
    }));
  }
}
