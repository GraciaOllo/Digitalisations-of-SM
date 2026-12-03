import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class OrangeMoneyNotificationDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  order_id!: string;
}
