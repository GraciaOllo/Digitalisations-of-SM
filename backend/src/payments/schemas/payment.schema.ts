import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type PaymentDocument = HydratedDocument<Payment>;

export enum PaymentStatus {
  PENDING = 'pending',
  PAID = 'paid',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

@Schema({ timestamps: true })
export class Payment {
  createdAt?: Date;
  updatedAt?: Date;

  @Prop({ type: Types.ObjectId, ref: 'Company', required: true, index: true })
  companyId!: Types.ObjectId;

  @Prop({ enum: ['invoice', 'order'], required: true })
  targetType!: 'invoice' | 'order';

  @Prop({ type: Types.ObjectId, required: true })
  targetId!: Types.ObjectId;

  @Prop({ required: true, unique: true, index: true })
  publicReference!: string;

  @Prop({ required: true, unique: true, index: true })
  orderId!: string;

  @Prop({ required: true, min: 1 })
  amount!: number;

  @Prop({ required: true, default: 'XAF' })
  currency!: string;

  @Prop({ enum: PaymentStatus, default: PaymentStatus.PENDING, index: true })
  status!: PaymentStatus;

  @Prop()
  paymentUrl?: string;

  @Prop()
  encryptedPayToken?: string;

  @Prop()
  providerTransactionId?: string;

  @Prop({ default: false })
  appliedToTarget!: boolean;
}

export const PaymentSchema = SchemaFactory.createForClass(Payment);
PaymentSchema.index({ companyId: 1, createdAt: -1 });
PaymentSchema.index(
  { companyId: 1, targetType: 1, targetId: 1 },
  { unique: true, partialFilterExpression: { status: PaymentStatus.PENDING } },
);
