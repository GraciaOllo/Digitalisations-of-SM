import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class OrangeMoneyCredentialsDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  clientId!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  clientSecret!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  merchantKey!: string;
}
