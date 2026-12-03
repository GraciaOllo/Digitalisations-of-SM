import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Permissions } from '../common/decorators/permissions.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Permission } from '../common/constants/permissions.constant';
import { UserRole } from '../common/constants/roles.constant';
import { OrangeMoneyCredentialsDto } from './dto/orange-money-credentials.dto';
import { OrangeMoneyNotificationDto } from './dto/orange-notification.dto';
import { PaymentsService } from './payments.service';

@ApiTags('Payments')
@ApiBearerAuth()
@Controller('payments')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Get('configuration')
  @Permissions(Permission.INVOICE_READ)
  @ApiOperation({ summary: 'Get current company payment setup state' })
  getConfiguration(@CurrentUser() user: { companyId: string }) {
    return this.payments.getConfiguration(user.companyId);
  }

  @Put('orange-money/configuration')
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Validate and securely save company Orange Money credentials' })
  saveCredentials(
    @CurrentUser() user: { companyId: string },
    @Body() dto: OrangeMoneyCredentialsDto,
  ) {
    return this.payments.saveCredentials(user.companyId, dto);
  }

  @Get('receivables')
  @Permissions(Permission.INVOICE_READ)
  @ApiOperation({ summary: 'List invoices, orders and recent payment attempts' })
  getReceivables(@CurrentUser() user: { companyId: string }) {
    return this.payments.listReceivables(user.companyId);
  }

  @Post('checkout/invoice/:id')
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.ACCOUNTANT, UserRole.SELLER)
  @ApiOperation({ summary: 'Create a hosted Orange Money checkout for an invoice' })
  createInvoiceCheckout(
    @CurrentUser() user: { companyId: string },
    @Param('id') id: string,
  ) {
    return this.payments.createCheckout(user.companyId, 'invoice', id);
  }

  @Post('checkout/order/:id')
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.ACCOUNTANT, UserRole.SELLER)
  @ApiOperation({ summary: 'Create a hosted Orange Money checkout for an order' })
  createOrderCheckout(
    @CurrentUser() user: { companyId: string },
    @Param('id') id: string,
  ) {
    return this.payments.createCheckout(user.companyId, 'order', id);
  }

  @Get('public/:reference')
  @Public()
  @ApiOperation({ summary: 'Check the verified payment state after hosted checkout' })
  getPublicPayment(@Param('reference') reference: string) {
    return this.payments.refreshPublicPayment(reference);
  }

  @Post('orange-money/notify')
  @Public()
  @ApiOperation({ summary: 'Verify an Orange Money notification against Orange status API' })
  handleNotification(@Body() dto: OrangeMoneyNotificationDto) {
    return this.payments.handleOrangeNotification(dto.order_id);
  }
}
