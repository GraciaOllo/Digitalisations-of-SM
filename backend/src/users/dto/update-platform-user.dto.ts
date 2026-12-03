import { IsBoolean, IsIn, IsOptional } from 'class-validator';
import { UserRole } from '../../common/constants/roles.constant';

const companyRoles = Object.values(UserRole).filter((role) => role !== UserRole.SUPER_ADMIN);

export class UpdatePlatformUserDto {
  @IsOptional() @IsBoolean() isActive?: boolean;
  @IsOptional() @IsIn(companyRoles) role?: UserRole;
}
