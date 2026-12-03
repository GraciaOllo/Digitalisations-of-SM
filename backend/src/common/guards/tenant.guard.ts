import {
  CanActivate, ExecutionContext, ForbiddenException, Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { UserRole } from '../constants/roles.constant';
import { CompaniesService } from '../../companies/companies.service';

@Injectable()
export class TenantGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly companies: CompaniesService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    if (!user?.companyId) {
      throw new ForbiddenException('Tenant context is missing');
    }
    if (user.role !== UserRole.SUPER_ADMIN) {
      const company = await this.companies.getPlatformAccessState(user.companyId);
      if (!company?.isActive) throw new ForbiddenException('Company account is suspended');
      const issuedAt = Number(user.iat) * 1000;
      if (company.accessRevokedAt && issuedAt <= company.accessRevokedAt.getTime()) {
        throw new ForbiddenException('This session has been revoked');
      }
    }
    request.companyId = user.companyId;
    return true;
  }
}
