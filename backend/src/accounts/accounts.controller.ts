import { Controller, Get, UseGuards, Request, Param, NotFoundException, ForbiddenException } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiParam } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AccountsService } from './accounts.service';

@ApiTags('accounts')
@Controller('accounts')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AccountsController {
  constructor(private readonly accountsService: AccountsService) {}

  @Get()
  @ApiOperation({ summary: 'Get all accounts for current user' })
  async getAccounts(@Request() req: any) {
    return this.accountsService.findByUserId(req.user.id);
  }

  @Get(':id/balance')
  @ApiOperation({ summary: 'Get balance for a specific account' })
  @ApiParam({ name: 'id', description: 'Account ID (UUID)' })
  async getAccountBalance(@Request() req: any, @Param('id') accountId: string) {
    const account = await this.accountsService.findById(accountId);

    if (!account) {
      throw new NotFoundException('Account not found');
    }

    // Check if the account belongs to the current user
    if (account.userId !== req.user.id) {
      throw new ForbiddenException('You do not have access to this account');
    }

    return {
      id: account.id,
      currency: account.currency,
      balance: account.balance,
    };
  }
}
