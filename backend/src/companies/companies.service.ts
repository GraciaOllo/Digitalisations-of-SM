import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Company, CompanyDocument } from './schemas/company.schema';

@Injectable()
export class CompaniesService {
  constructor(
    @InjectModel(Company.name) private readonly companyModel: Model<CompanyDocument>,
  ) {}

  create(data: Partial<Company>) {
    return new this.companyModel(data).save();
  }

  async findById(companyId: string) {
    const company = await this.companyModel.findOne({
      _id: new Types.ObjectId(companyId),
      isDeleted: false,
    });
    if (!company) throw new NotFoundException('Company not found');
    return company;
  }

  listActive() {
    return this.companyModel.find({ isActive: true, isDeleted: false })
      .select('_id name')
      .sort({ name: 1 })
      .lean();
  }

  listForPlatformAdmin() {
    return this.companyModel.find({ isDeleted: false })
      .select('_id name email phone whatsappPhone address rccmNumber taxpayerId legalForm country currency isActive createdAt')
      .sort({ name: 1 })
      .lean();
  }

  async updateFromPlatform(companyId: string, data: Partial<Company>) {
    const company = await this.companyModel.findOneAndUpdate(
      { _id: new Types.ObjectId(companyId), isDeleted: false },
      { $set: data },
      { new: true, runValidators: true },
    );
    if (!company) throw new NotFoundException('Company not found');
    return company;
  }

  async setPlatformStatus(companyId: string, isActive: boolean) {
    return this.updateFromPlatform(companyId, {
      isActive,
      ...(!isActive ? { accessRevokedAt: new Date() } : {}),
    });
  }

  getPlatformAccessState(companyId: string) {
    return this.companyModel.findOne({
      _id: new Types.ObjectId(companyId),
      isDeleted: false,
    }).select('isActive accessRevokedAt').lean();
  }

  update(companyId: string, data: Partial<Company>) {
    return this.companyModel.findOneAndUpdate(
      { _id: new Types.ObjectId(companyId), isDeleted: false },
      { $set: data },
      { new: true },
    );
  }

  softDelete(companyId: string) {
    return this.companyModel.findByIdAndUpdate(
      companyId,
      { isDeleted: true, deletedAt: new Date() },
      { new: true },
    );
  }
}
