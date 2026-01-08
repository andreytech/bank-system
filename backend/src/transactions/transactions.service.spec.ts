import { Test, TestingModule } from '@nestjs/testing';
import { TransactionsService } from './transactions.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Transaction, TransactionType } from '../database/entities/transaction.entity';
import { Account, Currency } from '../database/entities/account.entity';
import { LedgerEntry } from '../database/entities/ledger-entry.entity';
import { User } from '../database/entities/user.entity';
import { DataSource } from 'typeorm';
import { BadRequestException, NotFoundException } from '@nestjs/common';

describe('TransactionsService', () => {
  let service: TransactionsService;
  let mockDataSource: any;
  let mockTransactionsRepository: any;
  let mockAccountsRepository: any;
  let mockLedgerRepository: any;
  let mockUsersRepository: any;

  beforeEach(async () => {
    // Mock repositories
    mockTransactionsRepository = {
      findAndCount: jest.fn(),
      find: jest.fn(),
    };

    mockAccountsRepository = {
      findOne: jest.fn(),
    };

    mockLedgerRepository = {
      save: jest.fn(),
    };

    mockUsersRepository = {
      findOne: jest.fn(),
    };

    // Mock DataSource with transaction support
    mockDataSource = {
      transaction: jest.fn((callback) => callback({
        findOne: jest.fn(),
        createQueryBuilder: jest.fn(),
        create: jest.fn((entity, data) => data),
        save: jest.fn((entity) => Promise.resolve(entity)),
      })),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TransactionsService,
        {
          provide: getRepositoryToken(Transaction),
          useValue: mockTransactionsRepository,
        },
        {
          provide: getRepositoryToken(Account),
          useValue: mockAccountsRepository,
        },
        {
          provide: getRepositoryToken(LedgerEntry),
          useValue: mockLedgerRepository,
        },
        {
          provide: getRepositoryToken(User),
          useValue: mockUsersRepository,
        },
        {
          provide: DataSource,
          useValue: mockDataSource,
        },
      ],
    }).compile();

    service = module.get<TransactionsService>(TransactionsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('transfer', () => {
    it('should reject transfer with negative amount', async () => {
      const transferDto = {
        recipientEmail: 'user2@example.com',
        currency: Currency.USD,
        amount: -50,
      };

      await expect(
        service.transfer('user1-id', transferDto),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject transfer with zero amount', async () => {
      const transferDto = {
        recipientEmail: 'user2@example.com',
        currency: Currency.USD,
        amount: 0,
      };

      await expect(
        service.transfer('user1-id', transferDto),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('exchange', () => {
    it('should reject exchange with negative amount', async () => {
      const exchangeDto = {
        sourceCurrency: Currency.USD,
        targetCurrency: Currency.EUR,
        amount: -100,
      };

      await expect(
        service.exchange('user1-id', exchangeDto),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject exchange with same source and target currency', async () => {
      const exchangeDto = {
        sourceCurrency: Currency.USD,
        targetCurrency: Currency.USD,
        amount: 100,
      };

      await expect(
        service.exchange('user1-id', exchangeDto),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('getTransactionHistory', () => {
    it('should return paginated transaction history', async () => {
      const mockTransactions = [
        {
          id: 'tx-1',
          type: TransactionType.TRANSFER,
          userId: 'user1-id',
          sourceAmount: '50.00',
        },
      ];

      mockTransactionsRepository.findAndCount.mockResolvedValue([
        mockTransactions,
        1,
      ]);

      const result = await service.getTransactionHistory('user1-id', undefined, 1, 10);

      expect(result).toEqual({
        transactions: mockTransactions,
        total: 1,
        page: 1,
        totalPages: 1,
      });
    });

    it('should filter by transaction type', async () => {
      mockTransactionsRepository.findAndCount.mockResolvedValue([[], 0]);

      await service.getTransactionHistory(
        'user1-id',
        TransactionType.EXCHANGE,
        1,
        10,
      );

      expect(mockTransactionsRepository.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: 'user1-id', type: TransactionType.EXCHANGE },
        }),
      );
    });
  });

  describe('getLastTransactions', () => {
    it('should return last N transactions', async () => {
      const mockTransactions = [
        { id: 'tx-1' },
        { id: 'tx-2' },
        { id: 'tx-3' },
      ];

      mockTransactionsRepository.find.mockResolvedValue(mockTransactions);

      const result = await service.getLastTransactions('user1-id', 3);

      expect(result).toEqual(mockTransactions);
      expect(mockTransactionsRepository.find).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: 'user1-id' },
          take: 3,
        }),
      );
    });

    it('should default to 5 transactions if limit not specified', async () => {
      mockTransactionsRepository.find.mockResolvedValue([]);

      await service.getLastTransactions('user1-id');

      expect(mockTransactionsRepository.find).toHaveBeenCalledWith(
        expect.objectContaining({
          take: 5,
        }),
      );
    });
  });
});
