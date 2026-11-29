import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({
    example: 'admin',
    description: 'Nombre de usuario o correo electrónico',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  identifier: string;

  @ApiProperty({ example: 'change-me', description: 'Contraseña de la cuenta' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  password: string;
}
