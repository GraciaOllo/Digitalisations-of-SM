import { IsDateString, IsEnum, IsMongoId, IsOptional, IsString, IsUrl, MaxLength, MinLength } from 'class-validator';
import { MeetingStatus, MeetingType } from '../schemas/meeting.schema';

export class CreateMeetingDto {
  @IsOptional() @IsEnum(MeetingType) type?: MeetingType;
  @IsOptional() @IsMongoId() companyId?: string;
  @IsString() @MinLength(2) @MaxLength(160) title!: string;
  @IsOptional() @IsString() @MaxLength(2000) description?: string;
  @IsDateString() startsAt!: string;
  @IsOptional() @IsDateString() endsAt?: string;
  @IsOptional() @IsUrl({ protocols: ['https'], require_protocol: true }) @MaxLength(500) meetingUrl?: string;
}

export class UpdateMeetingDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(160) title?: string;
  @IsOptional() @IsString() @MaxLength(2000) description?: string;
  @IsOptional() @IsDateString() startsAt?: string;
  @IsOptional() @IsDateString() endsAt?: string;
  @IsOptional() @IsUrl({ protocols: ['https'], require_protocol: true }) @MaxLength(500) meetingUrl?: string;
  @IsOptional() @IsEnum(MeetingStatus) status?: MeetingStatus;
}

export class UpdateMeetingLinkDto {
  @IsUrl({ protocols: ['https'], require_protocol: true }) @MaxLength(500) meetingUrl!: string;
}
