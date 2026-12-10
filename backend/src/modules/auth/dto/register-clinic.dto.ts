import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterClinicDto {
  @ApiProperty({ example: 'Clínica San José' })
  @IsString()
  @MinLength(1)
  @MaxLength(150)
  name: string;

  @ApiPropertyOptional({
    example: 'CLINICA-SAN-JOSE',
    description: 'Si no se envía, se genera automáticamente a partir del nombre.',
  })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(30)
  @Matches(/^[a-zA-Z0-9-]+$/, {
    message: 'El código solo puede contener letras, números y guiones',
  })
  code?: string;

  @ApiProperty({ example: 'Av. Central 123, Managua' })
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  address: string;

  @ApiPropertyOptional({ example: '+505 2222-0000' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string;

  @ApiPropertyOptional({ example: 'contacto@clinica.com' })
  @IsOptional()
  @IsEmail()
  @MaxLength(150)
  email?: string;

  @ApiPropertyOptional({ example: 'admin.clinica' })
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(80)
  @Matches(/^[a-zA-Z0-9._-]+$/, {
    message: 'El usuario solo puede contener letras, números, puntos, guiones y guiones bajos',
  })
  adminUsername?: string;

  @ApiPropertyOptional({ example: 'admin@clinica.com' })
  @IsOptional()
  @IsEmail()
  @MaxLength(150)
  adminEmail?: string;

  @ApiProperty({ example: 'ChangeMe123!' })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password: string;
}
