import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/constants/roles.constant';
import { CreateMeetingDto, UpdateMeetingDto, UpdateMeetingLinkDto } from './dto/meeting.dto';
import { MeetingsService } from './meetings.service';

const meetingManagers = [
  UserRole.SUPER_ADMIN,
  UserRole.OWNER,
  UserRole.ADMIN,
  UserRole.MANAGER,
];

@ApiTags('Meetings')
@ApiBearerAuth()
@Controller('meetings')
export class MeetingsController {
  constructor(private readonly meetings: MeetingsService) {}

  @Get()
  @ApiOperation({ summary: 'List meetings for the current company or the Kôdo platform' })
  list(@CurrentUser() user: any) {
    return this.meetings.list(user.companyId, user.role);
  }

  @Post()
  @Roles(...meetingManagers)
  @ApiOperation({ summary: 'Schedule a company or platform-to-company meeting' })
  create(@CurrentUser() user: any, @Body() dto: CreateMeetingDto) {
    return this.meetings.create(user.companyId, user.sub, user.role, dto);
  }

  @Patch(':id')
  @Roles(...meetingManagers)
  @ApiOperation({ summary: 'Update or cancel a meeting' })
  update(@CurrentUser() user: any, @Param('id') id: string, @Body() dto: UpdateMeetingDto) {
    return this.meetings.update(id, user.companyId, user.role, dto);
  }

  @Patch(':id/link')
  @ApiOperation({ summary: 'Add or replace a video-conference link for a meeting in the current company' })
  updateLink(@CurrentUser() user: any, @Param('id') id: string, @Body() dto: UpdateMeetingLinkDto) {
    return this.meetings.updateLink(id, user.companyId, user.role, dto.meetingUrl);
  }
}
