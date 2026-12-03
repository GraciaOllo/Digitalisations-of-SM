import { IsBoolean, IsEmail, IsOptional, IsString, MaxLength, ValidateIf } from 'class-validator';

export class UpdatePlatformCompanyDto {
  @IsOptional() @IsString() @MaxLength(160) name?: string;
  @ValidateIf((_object, value) => value !== undefined && value !== '')
  @IsEmail() @MaxLength(254) email?: string;
  @IsOptional() @IsString() @MaxLength(30) phone?: string;
  @IsOptional() @IsString() @MaxLength(30) whatsappPhone?: string;
  @IsOptional() @IsString() @MaxLength(300) address?: string;
  @IsOptional() @IsString() @MaxLength(100) rccmNumber?: string;
  @IsOptional() @IsString() @MaxLength(100) taxpayerId?: string;
  @IsOptional() @IsString() @MaxLength(100) legalForm?: string;
}

export class SetPlatformCompanyStatusDto {
  @IsBoolean()
  isActive!: boolean;
}
