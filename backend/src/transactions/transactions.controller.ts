import { Controller, Post, Get, Body, UseGuards, Request, Query } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TransactionsService } from './transactions.service';
import { TransferDto } from './dto/transfer.dto';
import { ExchangeDto } from './dto/exchange.dto';
import { TransactionType } from '../database/entities/transaction.entity';

@ApiTags('transactions')
@Controller('transactions')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Post('transfer')
  @ApiOperation({ summary: 'Transfer money to another user (same currency)' })
  @ApiResponse({ status: 201, description: 'Transfer successful' })
  @ApiResponse({ status: 400, description: 'Bad request (validation error, insufficient funds, etc.)' })
  @ApiResponse({ status: 404, description: 'Recipient or account not found' })
  async transfer(@Request() req: any, @Body() transferDto: TransferDto) {
    const userId = req.user.id;
    return this.transactionsService.transfer(userId, transferDto);
  }

  @Post('exchange')
  @ApiOperation({ summary: 'Exchange money between currencies (same user)' })
  @ApiResponse({ status: 201, description: 'Exchange successful' })
  @ApiResponse({ status: 400, description: 'Bad request (validation error, insufficient funds, same currency, etc.)' })
  @ApiResponse({ status: 404, description: 'Account not found' })
  async exchange(@Request() req: any, @Body() exchangeDto: ExchangeDto) {
    const userId = req.user.id;
    return this.transactionsService.exchange(userId, exchangeDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get transaction history with optional filtering and pagination' })
  @ApiQuery({ name: 'type', required: false, enum: TransactionType, description: 'Filter by transaction type' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page (default: 10)' })
  @ApiResponse({ status: 200, description: 'Transaction history retrieved' })
  async getTransactions(
    @Request() req: any,
    @Query('type') type?: TransactionType,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const userId = req.user.id;
    const pageNum = page ? parseInt(page, 10) : 1;
    const limitNum = limit ? parseInt(limit, 10) : 10;
    return this.transactionsService.getTransactionHistory(userId, type, pageNum, limitNum);
  }

  @Get('recent')
  @ApiOperation({ summary: 'Get last 5 transactions for the current user' })
  @ApiResponse({ status: 200, description: 'Recent transactions retrieved' })
  async getRecentTransactions(@Request() req: any) {
    const userId = req.user.id;
    return this.transactionsService.getLastTransactions(userId, 5);
  }
}
