import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { UserRole } from '../common/constants/roles.constant';
import { CompaniesService } from '../companies/companies.service';
import { CreateMeetingDto, UpdateMeetingDto } from './dto/meeting.dto';
import { Meeting, MeetingDocument, MeetingType } from './schemas/meeting.schema';

@Injectable()
export class MeetingsService {
  constructor(
    @InjectModel(Meeting.name) private readonly meetingModel: Model<MeetingDocument>,
    private readonly companies: CompaniesService,
  ) {}

  list(companyId: string, role: UserRole) {
    const filter = role === UserRole.SUPER_ADMIN
      ? {}
      : { companyId: new Types.ObjectId(companyId) };
    return this.meetingModel.find(filter)
      .populate('companyId', 'name')
      .sort({ startsAt: 1, createdAt: -1 })
      .lean();
  }

  async create(companyId: string, userId: string, role: UserRole, data: CreateMeetingDto) {
    const type = data.type || MeetingType.COMPANY;
    let targetCompanyId = companyId;

    if (type === MeetingType.PLATFORM) {
      if (role !== UserRole.SUPER_ADMIN) {
        throw new ForbiddenException('Only the Kôdo platform team can schedule meetings with companies');
      }
      if (!data.companyId) throw new BadRequestException('Select a company for this meeting');
      targetCompanyId = data.companyId;
      await this.companies.findById(targetCompanyId);
    } else if (data.companyId && data.companyId !== companyId) {
      throw new ForbiddenException('Meetings can only be created for your own company');
    }

    const startsAt = new Date(data.startsAt);
    const endsAt = data.endsAt ? new Date(data.endsAt) : undefined;
    this.validateMeetingTime(startsAt, endsAt);

    return new this.meetingModel({
      companyId: new Types.ObjectId(targetCompanyId),
      createdBy: new Types.ObjectId(userId),
      type,
      title: data.title.trim(),
      description: data.description?.trim() || '',
      startsAt,
      ...(endsAt ? { endsAt } : {}),
      ...(data.meetingUrl ? { meetingUrl: data.meetingUrl } : {}),
    }).save();
  }

  async update(meetingId: string, companyId: string, role: UserRole, data: UpdateMeetingDto) {
    const filter = role === UserRole.SUPER_ADMIN
      ? { _id: meetingId }
      : { _id: meetingId, companyId: new Types.ObjectId(companyId) };
    const update: Record<string, unknown> = { ...data };
    if (data.startsAt) update.startsAt = new Date(data.startsAt);
    if (data.endsAt) update.endsAt = new Date(data.endsAt);
    if (data.title) update.title = data.title.trim();
    if (data.description !== undefined) update.description = data.description.trim();

    const existing = await this.meetingModel.findOne(filter);
    if (!existing) throw new NotFoundException('Meeting not found');
    const startsAt = data.startsAt ? new Date(data.startsAt) : existing.startsAt;
    const endsAt = data.endsAt ? new Date(data.endsAt) : existing.endsAt;
    this.validateMeetingTime(startsAt, endsAt);

    const meeting = await this.meetingModel.findOneAndUpdate(
      filter,
      { $set: update },
      { new: true, runValidators: true },
    ).populate('companyId', 'name');
    if (!meeting) throw new NotFoundException('Meeting not found');
    return meeting;
  }

  async updateLink(meetingId: string, companyId: string, role: UserRole, meetingUrl: string) {
    const filter = role === UserRole.SUPER_ADMIN
      ? { _id: meetingId }
      : { _id: meetingId, companyId: new Types.ObjectId(companyId) };
    const meeting = await this.meetingModel.findOneAndUpdate(
      filter,
      { $set: { meetingUrl: meetingUrl.trim() } },
      { new: true, runValidators: true },
    ).populate('companyId', 'name');
    if (!meeting) throw new NotFoundException('Meeting not found');
    return meeting;
  }

  private validateMeetingTime(startsAt: Date, endsAt?: Date) {
    if (Number.isNaN(startsAt.getTime())) throw new BadRequestException('Invalid meeting start time');
    if (endsAt && (Number.isNaN(endsAt.getTime()) || endsAt <= startsAt)) {
      throw new BadRequestException('Meeting end time must be after its start time');
    }
  }
}
