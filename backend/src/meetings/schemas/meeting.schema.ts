import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export enum MeetingType {
  COMPANY = 'company',
  PLATFORM = 'platform',
}

export enum MeetingStatus {
  SCHEDULED = 'scheduled',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

export type MeetingDocument = HydratedDocument<Meeting>;

@Schema({ timestamps: true })
export class Meeting {
  @Prop({ type: Types.ObjectId, ref: 'Company', required: true, index: true })
  companyId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  createdBy!: Types.ObjectId;

  @Prop({ required: true, enum: MeetingType, index: true })
  type!: MeetingType;

  @Prop({ required: true, trim: true, maxlength: 160 })
  title!: string;

  @Prop({ default: '', trim: true, maxlength: 2000 })
  description!: string;

  @Prop({ required: true })
  startsAt!: Date;

  @Prop()
  endsAt?: Date;

  @Prop({ trim: true, maxlength: 500 })
  meetingUrl?: string;

  @Prop({ enum: MeetingStatus, default: MeetingStatus.SCHEDULED, index: true })
  status!: MeetingStatus;
}

export const MeetingSchema = SchemaFactory.createForClass(Meeting);
MeetingSchema.index({ companyId: 1, startsAt: 1, status: 1 });
