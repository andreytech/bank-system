import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Account } from './database/entities/account.entity';
import { LedgerEntry } from './database/entities/ledger-entry.entity';

@Injectable()
export class AppService {
  constructor(
    @InjectRepository(Account)
    private accountsRepository: Repository<Account>,
    @InjectRepository(LedgerEntry)
    private ledgerRepository: Repository<LedgerEntry>,
  ) {}

  getHealth() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      service: 'Banking Platform API',
      version: '1.0.0',
    };
  }

  async reconcileBalances() {
    // Get all accounts
    const accounts = await this.accountsRepository.find({
      order: { userId: 'ASC', currency: 'ASC' },
    });

    const results = [];
    let allMatch = true;

    // Initial balances for each account when created
    const INITIAL_BALANCES = {
      USD: '1000.00',
      EUR: '500.00',
    };

    for (const account of accounts) {
      // Get all ledger entries for this account
      const ledgerEntries = await this.ledgerRepository.find({
        where: { accountId: account.id },
      });

      // Calculate balance from ledger (sum of all amounts)
      const ledgerSum = ledgerEntries.reduce((sum, entry) => {
        return sum + parseFloat(entry.amount);
      }, 0);

      // Expected balance = initial balance + ledger sum
      const initialBalance = parseFloat(INITIAL_BALANCES[account.currency]);
      const expectedBalance = initialBalance + ledgerSum;
      const actualBalance = parseFloat(account.balance);

      // Check if balances match (within 0.01 tolerance for rounding)
      const matches = Math.abs(expectedBalance - actualBalance) < 0.01;

      if (!matches) {
        allMatch = false;
      }

      results.push({
        accountId: account.id,
        userId: account.userId,
        currency: account.currency,
        actualBalance: actualBalance.toFixed(2),
        ledgerSum: ledgerSum.toFixed(2),
        initialBalance: initialBalance.toFixed(2),
        expectedBalance: expectedBalance.toFixed(2),
        matches,
        difference: (actualBalance - expectedBalance).toFixed(2),
        ledgerEntryCount: ledgerEntries.length,
      });
    }

    return {
      status: allMatch ? 'ok' : 'mismatch',
      timestamp: new Date().toISOString(),
      totalAccounts: accounts.length,
      accountsMatching: results.filter(r => r.matches).length,
      accountsMismatched: results.filter(r => !r.matches).length,
      accounts: results,
    };
  }
}
