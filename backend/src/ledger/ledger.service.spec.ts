import { Test, TestingModule } from '@nestjs/testing';
import { LedgerService } from './ledger.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { LedgerEntry } from '../database/entities/ledger-entry.entity';

describe('LedgerService', () => {
  let service: LedgerService;
  let mockLedgerRepository: any;

  beforeEach(async () => {
    mockLedgerRepository = {
      find: jest.fn(),
      findOne: jest.fn(),
      save: jest.fn(),
      create: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LedgerService,
        {
          provide: getRepositoryToken(LedgerEntry),
          useValue: mockLedgerRepository,
        },
      ],
    }).compile();

    service = module.get<LedgerService>(LedgerService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should have access to ledger repository', () => {
    expect(mockLedgerRepository).toBeDefined();
  });

  describe('ledger repository', () => {
    it('should be injected correctly', () => {
      expect(service).toHaveProperty('ledgerRepository');
    });
  });
});
