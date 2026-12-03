import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { randomUUID } from 'node:crypto';
import { Model, Types } from 'mongoose';
import { Company, CompanyDocument } from '../companies/schemas/company.schema';
import { Invoice, InvoiceDocument, InvoiceStatus, InvoiceType } from '../invoicing/schemas/invoice.schema';
import { CRMOrder, CRMOrderDocument } from '../crm/schemas/crm-order.schema';
import { decryptSecret, encryptSecret, isEncryptionKeyConfigured } from './crypto';
import { OrangeMoneyCredentialsDto } from './dto/orange-money-credentials.dto';
import { Payment, PaymentDocument, PaymentStatus } from './schemas/payment.schema';

type OrangeCredentials = {
  clientId: string;
  clientSecret: string;
  merchantKey: string;
};

type PaymentableDocument = {
  _id: Types.ObjectId;
  number: string;
  total: number;
  amountDue?: number;
  amountPaid?: number;
  currency?: string;
  status?: string;
  paymentStatus?: string;
  type?: InvoiceType;
  customerId?: { name?: string } | Types.ObjectId;
  customerName?: string;
};

type OrangeStatus = {
  status?: string;
  txnid?: string;
  transaction_id?: string;
};

@Injectable()
export class PaymentsService {
  constructor(
    @InjectModel(Payment.name) private readonly paymentModel: Model<PaymentDocument>,
    @InjectModel(Company.name) private readonly companyModel: Model<CompanyDocument>,
    @InjectModel(Invoice.name) private readonly invoiceModel: Model<InvoiceDocument>,
    @InjectModel(CRMOrder.name) private readonly orderModel: Model<CRMOrderDocument>,
  ) {}

  async getConfiguration(companyId: string) {
    const company = await this.companyModel
      .findOne({ _id: new Types.ObjectId(companyId), isDeleted: false })
      .select('+orangeMoneyCredentials')
      .lean();
    if (!company) throw new NotFoundException('Company not found');
    const credentials = company.orangeMoneyCredentials;
    return {
      provider: 'orange_money',
      configured: Boolean(
        credentials?.clientId &&
        credentials?.clientSecret &&
        credentials?.merchantKey,
      ),
      encryptionReady: isEncryptionKeyConfigured(),
      apiBaseUrl: this.getApiBaseUrl(),
      publicApiReady: this.getPublicApiUrl() !== null,
      frontendUrlReady: this.getFrontendUrl() !== null,
    };
  }

  async saveCredentials(companyId: string, dto: OrangeMoneyCredentialsDto) {
    if (!isEncryptionKeyConfigured()) {
      throw new ServiceUnavailableException(
        'The server encryption key is not configured',
      );
    }

    const credentials: OrangeCredentials = {
      clientId: dto.clientId.trim(),
      clientSecret: dto.clientSecret.trim(),
      merchantKey: dto.merchantKey.trim(),
    };
    await this.getAccessToken(credentials);

    const encryptedCredentials = {
      clientId: encryptSecret(credentials.clientId),
      clientSecret: encryptSecret(credentials.clientSecret),
      merchantKey: encryptSecret(credentials.merchantKey),
    };
    const company = await this.companyModel.findOneAndUpdate(
      { _id: new Types.ObjectId(companyId), isDeleted: false },
      { $set: { orangeMoneyCredentials: encryptedCredentials } },
      { new: true },
    );
    if (!company) throw new NotFoundException('Company not found');
    return { configured: true };
  }

  async listReceivables(companyId: string) {
    const companyObjectId = new Types.ObjectId(companyId);
    const [invoices, orders, recentPayments] = await Promise.all([
      this.invoiceModel
        .find({
          companyId: companyObjectId,
          type: InvoiceType.INVOICE,
          status: { $nin: [InvoiceStatus.PAID, InvoiceStatus.CANCELLED] },
          isDeleted: false,
        })
        .populate('customerId', 'name')
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
      this.orderModel
        .find({
          companyId: companyObjectId,
          status: { $ne: 'cancelled' },
          paymentStatus: { $ne: 'paid' },
        })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
      this.paymentModel
        .find({ companyId: companyObjectId })
        .sort({ createdAt: -1 })
        .limit(20)
        .select('targetType targetId publicReference orderId amount currency status createdAt providerTransactionId')
        .lean(),
    ]);

    return {
      invoices: invoices
        .filter((invoice) => (invoice.amountDue ?? invoice.total) > 0)
        .map((invoice) => ({
          id: invoice._id.toString(),
          type: 'invoice' as const,
          number: invoice.number,
          customerName: (invoice.customerId as { name?: string } | null)?.name || '',
          total: invoice.total,
          amountDue: invoice.amountDue ?? invoice.total,
          currency: invoice.currency || 'XAF',
          createdAt: invoice.createdAt,
        })),
      orders: orders
        .filter((order) => (order.amountDue ?? order.total - (order.amountPaid || 0)) > 0)
        .map((order) => ({
          id: order._id.toString(),
          type: 'order' as const,
          number: order.number,
          customerName: order.customerName,
          total: order.total,
          amountDue: order.amountDue ?? order.total - (order.amountPaid || 0),
          currency: 'XAF',
          createdAt: order.createdAt,
        })),
      payments: recentPayments.map((payment) => ({
        id: payment._id.toString(),
        targetType: payment.targetType,
        targetId: payment.targetId.toString(),
        reference: payment.publicReference,
        orderId: payment.orderId,
        amount: payment.amount,
        currency: payment.currency,
        status: payment.status,
        createdAt: payment.createdAt,
        transactionId: payment.providerTransactionId,
      })),
    };
  }

  async createCheckout(
    companyId: string,
    targetType: 'invoice' | 'order',
    targetId: string,
  ) {
    if (!Types.ObjectId.isValid(targetId)) {
      throw new BadRequestException('Invalid payment target');
    }
    const [returnUrl, apiPublicUrl] = [
      this.getFrontendUrl(),
      this.getPublicApiUrl(),
    ];
    if (!returnUrl || !apiPublicUrl) {
      throw new ServiceUnavailableException(
        'Set FRONTEND_URL and API_PUBLIC_URL before creating a payment link',
      );
    }

    const companyObjectId = new Types.ObjectId(companyId);
    const target = await this.findPayable(companyObjectId, targetType, targetId);
    const amountDue = Math.round(
      target.amountDue ?? target.total - (target.amountPaid || 0),
    );
    if (!Number.isSafeInteger(amountDue) || amountDue < 1) {
      throw new BadRequestException('There is no amount due for this document');
    }
    if (target.currency && target.currency !== 'XAF') {
      throw new BadRequestException('Orange Money Cameroon checkout supports XAF only');
    }
    if (target.amountDue === undefined) {
      const filter = {
        _id: new Types.ObjectId(targetId),
        companyId: companyObjectId,
        amountDue: { $exists: false },
      };
      const defaults = {
        amountDue,
        amountPaid: target.amountPaid || 0,
        paymentIds: [],
      };
      if (targetType === 'invoice') {
        await this.invoiceModel.updateOne(filter, { $set: defaults });
      } else {
        await this.orderModel.updateOne(filter, { $set: defaults });
      }
    }

    const credentials = await this.getCompanyCredentials(companyObjectId);
    const existing = await this.paymentModel.findOne({
      companyId: companyObjectId,
      targetType,
      targetId: new Types.ObjectId(targetId),
      status: PaymentStatus.PENDING,
    });
    if (existing) {
      throw new ConflictException(
        'A payment link is already pending for this document',
      );
    }

    const publicReference = randomUUID();
    const orderId = `KODO-${randomUUID().replace(/-/g, '').slice(0, 24)}`;
    let payment: PaymentDocument;
    try {
      payment = await this.paymentModel.create({
        companyId: companyObjectId,
        targetType,
        targetId: new Types.ObjectId(targetId),
        publicReference,
        orderId,
        amount: amountDue,
        currency: 'XAF',
        status: PaymentStatus.PENDING,
      });
    } catch (cause) {
      if (
        cause &&
        typeof cause === 'object' &&
        'code' in cause &&
        cause.code === 11000
      ) {
        throw new ConflictException(
          'A payment link is already pending for this document',
        );
      }
      throw cause;
    }

    try {
      const accessToken = await this.getAccessToken(credentials);
      const base = this.getApiBaseUrl();
      const response = await fetch(`${base}/orange-money-webpay/cm/v1/webpayment`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({
          merchant_key: credentials.merchantKey,
          currency: 'XAF',
          order_id: orderId,
          amount: amountDue,
          return_url: `${returnUrl}/payments/return?reference=${encodeURIComponent(publicReference)}`,
          cancel_url: `${returnUrl}/payments/return?reference=${encodeURIComponent(publicReference)}`,
          notif_url: `${apiPublicUrl}/payments/orange-money/notify`,
          lang: 'fr',
          reference: target.number.slice(0, 100),
        }),
      });
      const result = await this.readProviderResponse<{
        payment_url?: string;
        pay_token?: string;
      }>(response);
      if (!result.payment_url || !result.pay_token) {
        await this.paymentModel.updateOne(
          { _id: payment._id },
          { $set: { status: PaymentStatus.FAILED } },
        );
        throw new BadGatewayException(
          'Orange Money did not return a valid checkout session',
        );
      }

      await this.paymentModel.updateOne(
        { _id: payment._id },
        {
          $set: {
            paymentUrl: result.payment_url,
            encryptedPayToken: encryptSecret(result.pay_token),
          },
        },
      );
      return {
        reference: publicReference,
        orderId,
        amount: amountDue,
        currency: 'XAF',
        paymentUrl: result.payment_url,
        status: PaymentStatus.PENDING,
      };
    } catch (cause) {
      if (!(cause instanceof BadGatewayException)) {
        await this.paymentModel.updateOne(
          { _id: payment._id, status: PaymentStatus.PENDING },
          { $set: { status: PaymentStatus.FAILED } },
        );
      }
      if (
        cause instanceof BadGatewayException ||
        cause instanceof ServiceUnavailableException
      ) {
        throw cause;
      }
      throw new BadGatewayException(
        'Unable to start an Orange Money checkout. Check the merchant setup and try again.',
      );
    }
  }

  async refreshPublicPayment(publicReference: string) {
    if (!/^[0-9a-f-]{36}$/i.test(publicReference)) {
      throw new NotFoundException('Payment not found');
    }
    const payment = await this.paymentModel.findOne({ publicReference });
    if (!payment) throw new NotFoundException('Payment not found');
    const updated = await this.refreshPayment(payment);
    return {
      reference: updated.publicReference,
      orderId: updated.orderId,
      amount: updated.amount,
      currency: updated.currency,
      status: updated.status,
    };
  }

  async handleOrangeNotification(orderId: string) {
    if (!/^KODO-[0-9a-f]{24}$/i.test(orderId)) return { received: true };
    const payment = await this.paymentModel.findOne({ orderId });
    if (!payment || payment.status !== PaymentStatus.PENDING) {
      return { received: true };
    }
    await this.refreshPayment(payment);
    return { received: true };
  }

  private async findPayable(
    companyId: Types.ObjectId,
    targetType: 'invoice' | 'order',
    targetId: string,
  ): Promise<PaymentableDocument> {
    if (targetType === 'invoice') {
      const invoice = await this.invoiceModel
        .findOne({
          _id: new Types.ObjectId(targetId),
          companyId,
          type: InvoiceType.INVOICE,
          isDeleted: false,
        })
        .lean();
      if (!invoice) throw new NotFoundException('Invoice not found');
      if (invoice.status === InvoiceStatus.CANCELLED) {
        throw new BadRequestException('Cancelled invoices cannot be paid');
      }
      return invoice as PaymentableDocument;
    }

    const order = await this.orderModel
      .findOne({ _id: new Types.ObjectId(targetId), companyId })
      .lean();
    if (!order) throw new NotFoundException('Order not found');
    if (order.status === 'cancelled') {
      throw new BadRequestException('Cancelled orders cannot be paid');
    }
    return order as PaymentableDocument;
  }

  private async getCompanyCredentials(companyId: Types.ObjectId) {
    const company = await this.companyModel
      .findOne({ _id: companyId, isDeleted: false })
      .select('+orangeMoneyCredentials')
      .lean();
    if (!company) throw new NotFoundException('Company not found');
    const stored = company.orangeMoneyCredentials;
    if (!stored?.clientId || !stored.clientSecret || !stored.merchantKey) {
      throw new ServiceUnavailableException(
        'Connect an Orange Money merchant account before accepting payments',
      );
    }
    return {
      clientId: decryptSecret(stored.clientId),
      clientSecret: decryptSecret(stored.clientSecret),
      merchantKey: decryptSecret(stored.merchantKey),
    };
  }

  private async getAccessToken(credentials: OrangeCredentials) {
    let response: Response;
    try {
      response = await fetch(`${this.getApiBaseUrl()}/oauth/v3/token`, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${Buffer.from(`${credentials.clientId}:${credentials.clientSecret}`).toString('base64')}`,
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json',
        },
        body: 'grant_type=client_credentials',
        signal: AbortSignal.timeout(15000),
      });
    } catch {
      throw new BadGatewayException('Orange Money authentication service is unavailable');
    }

    const result = await this.readProviderResponse<{ access_token?: string }>(
      response,
    );
    if (!result.access_token) {
      throw new BadRequestException(
        'Orange Money rejected the merchant API credentials',
      );
    }
    return result.access_token;
  }

  private async refreshPayment(payment: PaymentDocument) {
    if (payment.status === PaymentStatus.PAID && !payment.appliedToTarget) {
      await this.applyPaymentToTarget(payment);
      const appliedPayment = await this.paymentModel.findById(payment._id);
      if (!appliedPayment) throw new NotFoundException('Payment not found');
      return appliedPayment;
    }
    if (payment.status !== PaymentStatus.PENDING) return payment;
    if (!payment.encryptedPayToken) return payment;
    const credentials = await this.getCompanyCredentials(payment.companyId);
    const accessToken = await this.getAccessToken(credentials);
    const response = await fetch(
      `${this.getApiBaseUrl()}/orange-money-webpay/cm/v1/transactionstatus`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          merchant_key: credentials.merchantKey,
          order_id: payment.orderId,
          amount: payment.amount,
          pay_token: decryptSecret(payment.encryptedPayToken),
        }),
        signal: AbortSignal.timeout(15000),
      },
    );
    const result = await this.readProviderResponse<OrangeStatus>(response);
    const providerStatus = result.status?.toUpperCase();
    if (providerStatus === 'SUCCESS' || providerStatus === 'SUCCESSFUL') {
      await this.markPaymentPaid(payment, result.txnid || result.transaction_id);
    } else if (['FAILED', 'EXPIRED', 'CANCELLED', 'CANCELED'].includes(providerStatus || '')) {
      await this.paymentModel.updateOne(
        { _id: payment._id, status: PaymentStatus.PENDING },
        { $set: { status: providerStatus?.startsWith('CANCEL') ? PaymentStatus.CANCELLED : PaymentStatus.FAILED } },
      );
    }
    const refreshed = await this.paymentModel.findById(payment._id);
    if (!refreshed) throw new NotFoundException('Payment not found');
    return refreshed;
  }

  private async markPaymentPaid(payment: PaymentDocument, transactionId?: string) {
    const claimed = await this.paymentModel.findOneAndUpdate(
      { _id: payment._id, status: PaymentStatus.PENDING },
      {
        $set: {
          status: PaymentStatus.PAID,
          ...(transactionId ? { providerTransactionId: transactionId } : {}),
        },
      },
      { new: true },
    );
    if (!claimed) {
      const existing = await this.paymentModel.findById(payment._id);
      if (!existing || existing.status !== PaymentStatus.PAID) return;
    }
    await this.applyPaymentToTarget(payment);
  }

  private async applyPaymentToTarget(payment: PaymentDocument) {
    const baseFilter = {
      _id: payment.targetId,
      companyId: payment.companyId,
    };
    if (payment.targetType === 'invoice') {
      const invoice = await this.invoiceModel.findOne(baseFilter).select('_id paymentIds');
      if (!invoice) throw new NotFoundException('Invoice for payment not found');
      if (!invoice.paymentIds?.some((id) => id.equals(payment._id))) {
        const result = await this.invoiceModel.updateOne(
          { ...baseFilter, paymentIds: { $ne: payment._id } },
          {
            $inc: { amountPaid: payment.amount, amountDue: -payment.amount },
            $addToSet: { paymentIds: payment._id },
            $set: { status: InvoiceStatus.PARTIALLY_PAID },
          },
        );
        if (result.modifiedCount > 0) {
          await this.invoiceModel.updateOne(
            { _id: invoice._id, amountDue: { $lte: 0 } },
            { $set: { amountDue: 0, status: InvoiceStatus.PAID } },
          );
        }
      }
    } else {
      const order = await this.orderModel.findOne(baseFilter).select('_id paymentIds');
      if (!order) throw new NotFoundException('Order for payment not found');
      if (!order.paymentIds?.some((id) => id.equals(payment._id))) {
        const result = await this.orderModel.updateOne(
          { ...baseFilter, paymentIds: { $ne: payment._id } },
          {
            $inc: { amountPaid: payment.amount, amountDue: -payment.amount },
            $addToSet: { paymentIds: payment._id },
            $set: { paymentStatus: 'partially_paid' },
          },
        );
        if (result.modifiedCount > 0) {
          await this.orderModel.updateOne(
            { _id: order._id, amountDue: { $lte: 0 } },
            { $set: { amountDue: 0, paymentStatus: 'paid' } },
          );
        }
      }
    }

    await this.paymentModel.updateOne(
      { _id: payment._id },
      { $set: { appliedToTarget: true } },
    );
  }

  private async readProviderResponse<T>(response: Response): Promise<T> {
    let result: unknown;
    try {
      result = await response.json();
    } catch {
      throw new BadGatewayException('Orange Money returned an invalid response');
    }
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new BadRequestException(
          'Orange Money rejected the merchant API credentials or permissions',
        );
      }
      throw new BadGatewayException(
        'Orange Money could not process the request. Please try again later.',
      );
    }
    if (!result || typeof result !== 'object') {
      throw new BadGatewayException('Orange Money returned an invalid response');
    }
    return result as T;
  }

  private getApiBaseUrl() {
    const configured = process.env.ORANGE_MONEY_API_URL?.trim();
    const base = configured || 'https://api.orange.com';
    let parsed: URL;
    try {
      parsed = new URL(base);
    } catch {
      throw new ServiceUnavailableException('Orange Money API URL is invalid');
    }
    if (parsed.protocol !== 'https:') {
      throw new ServiceUnavailableException(
        'Orange Money API must use HTTPS',
      );
    }
    return base.replace(/\/+$/, '');
  }

  private getPublicApiUrl() {
    const configured = process.env.API_PUBLIC_URL?.trim();
    if (!configured) return null;
    try {
      const parsed = new URL(configured);
      if (parsed.protocol !== 'https:') {
        return null;
      }
      return configured.replace(/\/+$/, '');
    } catch {
      return null;
    }
  }

  private getFrontendUrl() {
    const configured = process.env.FRONTEND_URL?.trim();
    if (!configured) return null;
    try {
      const parsed = new URL(configured);
      if (parsed.protocol !== 'https:') {
        return null;
      }
      return configured.replace(/\/+$/, '');
    } catch {
      return null;
    }
  }
}
