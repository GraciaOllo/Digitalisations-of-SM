import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateCompanyRecordsDto {
  @IsOptional() @IsString() @MaxLength(100) rccmNumber?: string;
  @IsOptional() @IsString() @MaxLength(100) taxpayerId?: string;
  @IsOptional() @IsString() @MaxLength(100) legalForm?: string;
  @IsOptional() @IsString() @MaxLength(30) whatsappPhone?: string;
}
