import { Injectable, BadRequestException, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Transaction, TransactionType } from '../database/entities/transaction.entity';
import { Account, Currency } from '../database/entities/account.entity';
import { LedgerEntry } from '../database/entities/ledger-entry.entity';
import { User } from '../database/entities/user.entity';
import { TransferDto } from './dto/transfer.dto';
import { ExchangeDto } from './dto/exchange.dto';

const EXCHANGE_RATE_USD_TO_EUR = 0.92;
const EXCHANGE_RATE_EUR_TO_USD = 1 / EXCHANGE_RATE_USD_TO_EUR;

@Injectable()
export class TransactionsService {
  private readonly logger = new Logger(TransactionsService.name);

  constructor(
    @InjectRepository(Transaction)
    private transactionsRepository: Repository<Transaction>,
    @InjectRepository(Account)
    private accountsRepository: Repository<Account>,
    @InjectRepository(LedgerEntry)
    private ledgerRepository: Repository<LedgerEntry>,
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    private dataSource: DataSource,
  ) {}

  /**
   * Transfer money between users (same currency)
   * Implements double-entry bookkeeping with row-level locking
   */
  async transfer(userId: string, transferDto: TransferDto): Promise<Transaction> {
    const { recipientEmail, currency, amount } = transferDto;

    this.logger.log(`Transfer initiated: ${amount} ${currency} to ${recipientEmail}`, { userId });

    // Input validation
    if (amount <= 0) {
      throw new BadRequestException('Amount must be positive');
    }

    return await this.dataSource.transaction(async (manager) => {
      // Find recipient by email
      const recipient = await manager.findOne(User, {
        where: { email: recipientEmail },
      });

      if (!recipient) {
        throw new NotFoundException('Recipient not found');
      }

      if (recipient.id === userId) {
        throw new BadRequestException('Cannot transfer to yourself');
      }

      // Lock source account (sender's account) with SELECT FOR UPDATE
      const sourceAccount = await manager
        .createQueryBuilder(Account, 'account')
        .where('account.user_id = :userId', { userId })
        .andWhere('account.currency = :currency', { currency })
        .setLock('pessimistic_write')
        .getOne();

      if (!sourceAccount) {
        throw new NotFoundException(`Source ${currency} account not found`);
      }

      // Lock target account (recipient's account) with SELECT FOR UPDATE
      const targetAccount = await manager
        .createQueryBuilder(Account, 'account')
        .where('account.user_id = :recipientId', { recipientId: recipient.id })
        .andWhere('account.currency = :currency', { currency })
        .setLock('pessimistic_write')
        .getOne();

      if (!targetAccount) {
        throw new NotFoundException(`Recipient ${currency} account not found`);
      }

      // Check sufficient funds
      const sourceBalance = parseFloat(sourceAccount.balance);
      if (sourceBalance < amount) {
        throw new BadRequestException(
          `Insufficient funds. Available: ${sourceBalance.toFixed(2)} ${currency}, Required: ${amount.toFixed(2)} ${currency}`,
        );
      }

      // Create transaction record
      const transaction = manager.create(Transaction, {
        type: TransactionType.TRANSFER,
        userId,
        sourceAccountId: sourceAccount.id,
        targetAccountId: targetAccount.id,
        sourceCurrency: currency,
        targetCurrency: currency,
        sourceAmount: amount.toFixed(2),
        targetAmount: amount.toFixed(2),
        exchangeRate: null,
        metadata: {
          recipientId: recipient.id,
          recipientEmail: recipient.email,
          recipientName: recipient.name,
        },
      });
      await manager.save(transaction);

      // Create ledger entries (double-entry bookkeeping)
      // Debit source account
      const debitEntry = manager.create(LedgerEntry, {
        transactionId: transaction.id,
        accountId: sourceAccount.id,
        amount: (-amount).toFixed(2), // Negative for debit
        currency,
      });
      await manager.save(debitEntry);

      // Credit target account
      const creditEntry = manager.create(LedgerEntry, {
        transactionId: transaction.id,
        accountId: targetAccount.id,
        amount: amount.toFixed(2), // Positive for credit
        currency,
      });
      await manager.save(creditEntry);

      // Update account balances (cached balances)
      sourceAccount.balance = (sourceBalance - amount).toFixed(2);
      targetAccount.balance = (parseFloat(targetAccount.balance) + amount).toFixed(2);

      await manager.save(sourceAccount);
      await manager.save(targetAccount);

      // Return transaction with relations
      const result = await manager.findOne(Transaction, {
        where: { id: transaction.id },
        relations: ['sourceAccount', 'targetAccount', 'user'],
      });

      if (!result) {
        throw new Error('Transaction not found after creation');
      }

      this.logger.log(`Transfer completed: ${amount} ${currency} from user ${userId} to ${recipientEmail}`, { transactionId: result.id });

      return result;
    });
  }

  /**
   * Exchange money between currencies for the same user
   * Implements double-entry bookkeeping with fixed exchange rate
   */
  async exchange(userId: string, exchangeDto: ExchangeDto): Promise<Transaction> {
    const { sourceCurrency, targetCurrency, amount } = exchangeDto;

    this.logger.log(`Exchange initiated: ${amount} ${sourceCurrency} to ${targetCurrency}`, { userId });

    // Validation
    if (amount <= 0) {
      throw new BadRequestException('Amount must be positive');
    }

    if (sourceCurrency === targetCurrency) {
      throw new BadRequestException('Source and target currencies must be different');
    }

    // Calculate exchange
    let exchangeRate: number;
    let targetAmount: number;

    if (sourceCurrency === Currency.USD && targetCurrency === Currency.EUR) {
      exchangeRate = EXCHANGE_RATE_USD_TO_EUR;
      targetAmount = amount * exchangeRate;
    } else if (sourceCurrency === Currency.EUR && targetCurrency === Currency.USD) {
      exchangeRate = EXCHANGE_RATE_EUR_TO_USD;
      targetAmount = amount * exchangeRate;
    } else {
      throw new BadRequestException('Unsupported currency pair');
    }

    // Round to 2 decimal places
    targetAmount = Math.round(targetAmount * 100) / 100;

    return await this.dataSource.transaction(async (manager) => {
      // Lock source account with SELECT FOR UPDATE
      const sourceAccount = await manager
        .createQueryBuilder(Account, 'account')
        .where('account.user_id = :userId', { userId })
        .andWhere('account.currency = :currency', { currency: sourceCurrency })
        .setLock('pessimistic_write')
        .getOne();

      if (!sourceAccount) {
        throw new NotFoundException(`Source ${sourceCurrency} account not found`);
      }

      // Lock target account with SELECT FOR UPDATE
      const targetAccount = await manager
        .createQueryBuilder(Account, 'account')
        .where('account.user_id = :userId', { userId })
        .andWhere('account.currency = :currency', { currency: targetCurrency })
        .setLock('pessimistic_write')
        .getOne();

      if (!targetAccount) {
        throw new NotFoundException(`Target ${targetCurrency} account not found`);
      }

      // Check sufficient funds
      const sourceBalance = parseFloat(sourceAccount.balance);
      if (sourceBalance < amount) {
        throw new BadRequestException(
          `Insufficient funds. Available: ${sourceBalance.toFixed(2)} ${sourceCurrency}, Required: ${amount.toFixed(2)} ${sourceCurrency}`,
        );
      }

      // Create transaction record
      const transaction = manager.create(Transaction, {
        type: TransactionType.EXCHANGE,
        userId,
        sourceAccountId: sourceAccount.id,
        targetAccountId: targetAccount.id,
        sourceCurrency,
        targetCurrency,
        sourceAmount: amount.toFixed(2),
        targetAmount: targetAmount.toFixed(2),
        exchangeRate: exchangeRate.toFixed(6),
        metadata: {
          rate: exchangeRate,
          sourceAmount: amount,
          targetAmount: targetAmount,
        },
      });
      await manager.save(transaction);

      // Create ledger entries (double-entry bookkeeping)
      // Debit source account
      const debitEntry = manager.create(LedgerEntry, {
        transactionId: transaction.id,
        accountId: sourceAccount.id,
        amount: (-amount).toFixed(2), // Negative for debit
        currency: sourceCurrency,
      });
      await manager.save(debitEntry);

      // Credit target account
      const creditEntry = manager.create(LedgerEntry, {
        transactionId: transaction.id,
        accountId: targetAccount.id,
        amount: targetAmount.toFixed(2), // Positive for credit
        currency: targetCurrency,
      });
      await manager.save(creditEntry);

      // Update account balances (cached balances)
      sourceAccount.balance = (sourceBalance - amount).toFixed(2);
      targetAccount.balance = (parseFloat(targetAccount.balance) + targetAmount).toFixed(2);

      await manager.save(sourceAccount);
      await manager.save(targetAccount);

      // Return transaction with relations
      const result = await manager.findOne(Transaction, {
        where: { id: transaction.id },
        relations: ['sourceAccount', 'targetAccount', 'user'],
      });

      if (!result) {
        throw new Error('Transaction not found after creation');
      }

      this.logger.log(`Exchange completed: ${amount} ${sourceCurrency} to ${targetAmount} ${targetCurrency} at rate ${exchangeRate}`, { userId, transactionId: result.id });

      return result;
    });
  }

  /**
   * Get transaction history for a user with optional filtering and pagination
   */
  async getTransactionHistory(
    userId: string,
    type?: TransactionType,
    page: number = 1,
    limit: number = 10,
  ): Promise<{ transactions: Transaction[]; total: number; page: number; totalPages: number }> {
    const whereConditions: any = { userId };
    if (type) {
      whereConditions.type = type;
    }

    const [transactions, total] = await this.transactionsRepository.findAndCount({
      where: whereConditions,
      relations: ['sourceAccount', 'targetAccount'],
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      transactions,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Get last N transactions for a user
   */
  async getLastTransactions(userId: string, limit: number = 5): Promise<Transaction[]> {
    return this.transactionsRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: limit,
      relations: ['sourceAccount', 'targetAccount'],
    });
  }
}
