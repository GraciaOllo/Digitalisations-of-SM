import { Body, Controller, Get, NotFoundException, Param, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/constants/roles.constant';
import { CompaniesService } from './companies.service';
import { UpdateCompanyRecordsDto } from './dto/update-company-records.dto';
import { UpdatePlatformCompanyDto, SetPlatformCompanyStatusDto } from './dto/update-platform-company.dto';
import { UsersService } from '../users/users.service';
import { UpdatePlatformUserDto } from '../users/dto/update-platform-user.dto';

@ApiTags('Companies')
@ApiBearerAuth()
@Controller('companies')
export class CompaniesController {
  constructor(
    private readonly companies: CompaniesService,
    private readonly users: UsersService,
  ) {}

  @Get('current/whatsapp/setup')
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  getWhatsAppSetup() {
    const requiredSettings = [
      'META_WHATSAPP_APP_ID',
      'META_WHATSAPP_CONFIG_ID',
      'META_WHATSAPP_APP_SECRET',
      'META_WHATSAPP_TOKEN_ENCRYPTION_KEY',
    ];
    const missingSettings = requiredSettings.filter((key) => !process.env[key]?.trim());
    const encryptionKey = process.env.META_WHATSAPP_TOKEN_ENCRYPTION_KEY?.trim() || '';
    const decodedKey = Buffer.from(encryptionKey, 'base64');
    const hasValidEncryptionKey =
      decodedKey.length === 32 &&
      decodedKey.toString('base64').replace(/=+$/, '') === encryptionKey.replace(/=+$/, '');
    const invalidSettings = encryptionKey && !hasValidEncryptionKey
      ? ['META_WHATSAPP_TOKEN_ENCRYPTION_KEY']
      : [];
    const metaAppSettings = [
      'META_WHATSAPP_APP_ID',
      'META_WHATSAPP_CONFIG_ID',
      'META_WHATSAPP_APP_SECRET',
    ];
    const metaAppConfigured = metaAppSettings.every((key) => !missingSettings.includes(key));
    const encryptionKeyConfigured =
      !missingSettings.includes('META_WHATSAPP_TOKEN_ENCRYPTION_KEY') &&
      !invalidSettings.includes('META_WHATSAPP_TOKEN_ENCRYPTION_KEY');
    const platformConfigured = missingSettings.length === 0 && invalidSettings.length === 0;

    return {
      status: platformConfigured ? 'connection_flow_pending' : 'awaiting_platform_setup',
      platformConfigured,
      metaAppConfigured,
      encryptionKeyConfigured,
      connected: false,
      canConnect: false,
      missingSettings,
      invalidSettings,
    };
  }

  @Get('directory')
  @Roles(UserRole.SUPER_ADMIN)
  async listDirectory() {
    const companies = await this.companies.listActive();
    return companies.map((company) => ({
      id: company._id.toString(),
      name: company.name,
    }));
  }

  @Get('admin/directory')
  @Roles(UserRole.SUPER_ADMIN)
  async listPlatformAdminDirectory() {
    const companies = await this.companies.listForPlatformAdmin();
    return companies.map((company) => ({
      id: company._id.toString(),
      name: company.name,
      email: company.email || '',
      phone: company.phone || '',
      whatsappPhone: company.whatsappPhone || '',
      address: company.address || '',
      rccmNumber: company.rccmNumber || '',
      taxpayerId: company.taxpayerId || '',
      legalForm: company.legalForm || '',
      country: company.country || '',
      currency: company.currency || '',
      isActive: company.isActive !== false,
      createdAt: company.createdAt,
    }));
  }

  @Patch('admin/:companyId')
  @Roles(UserRole.SUPER_ADMIN)
  async updatePlatformCompany(
    @Param('companyId') companyId: string,
    @Body() dto: UpdatePlatformCompanyDto,
  ) {
    return this.companies.updateFromPlatform(companyId, {
      ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
      ...(dto.email !== undefined ? { email: dto.email.trim().toLowerCase() } : {}),
      ...(dto.phone !== undefined ? { phone: dto.phone.trim() } : {}),
      ...(dto.whatsappPhone !== undefined ? { whatsappPhone: dto.whatsappPhone.trim() } : {}),
      ...(dto.address !== undefined ? { address: dto.address.trim() } : {}),
      ...(dto.rccmNumber !== undefined ? { rccmNumber: dto.rccmNumber.trim() } : {}),
      ...(dto.taxpayerId !== undefined ? { taxpayerId: dto.taxpayerId.trim() } : {}),
      ...(dto.legalForm !== undefined ? { legalForm: dto.legalForm.trim() } : {}),
    });
  }

  @Patch('admin/:companyId/status')
  @Roles(UserRole.SUPER_ADMIN)
  async setPlatformCompanyStatus(
    @Param('companyId') companyId: string,
    @Body() dto: SetPlatformCompanyStatusDto,
  ) {
    const company = await this.companies.setPlatformStatus(companyId, dto.isActive);
    if (!dto.isActive) await this.users.revokeCompanyRefreshTokens(companyId);
    return company;
  }

  @Get('admin/:companyId/users')
  @Roles(UserRole.SUPER_ADMIN)
  listPlatformCompanyUsers(@Param('companyId') companyId: string) {
    return this.users.listPlatformCompanyUsers(companyId);
  }

  @Patch('admin/:companyId/users/:userId')
  @Roles(UserRole.SUPER_ADMIN)
  updatePlatformCompanyUser(
    @Param('companyId') companyId: string,
    @Param('userId') userId: string,
    @Body() dto: UpdatePlatformUserDto,
  ) {
    return this.users.updatePlatformCompanyUser(companyId, userId, dto);
  }

  @Get('current')
  async getCurrent(@CurrentUser() user: { companyId: string }) {
    const company = await this.companies.findById(user.companyId);
    return {
      id: company._id.toString(),
      name: company.name,
      currency: company.currency,
      country: company.country,
      rccmNumber: company.rccmNumber || '',
      taxpayerId: company.taxpayerId || '',
      legalForm: company.legalForm || '',
      whatsappPhone: company.whatsappPhone || '',
    };
  }

  @Patch('current/records')
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  async updateCurrentRecords(
    @CurrentUser() user: { companyId: string },
    @Body() dto: UpdateCompanyRecordsDto,
  ) {
    const company = await this.companies.update(user.companyId, {
      rccmNumber: dto.rccmNumber?.trim(),
      taxpayerId: dto.taxpayerId?.trim(),
      legalForm: dto.legalForm?.trim(),
      whatsappPhone: dto.whatsappPhone?.trim(),
    });
    if (!company) throw new NotFoundException('Company not found');
    return {
      rccmNumber: company.rccmNumber || '',
      taxpayerId: company.taxpayerId || '',
      legalForm: company.legalForm || '',
      whatsappPhone: company.whatsappPhone || '',
    };
  }
}