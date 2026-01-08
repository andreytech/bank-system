import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Account } from '../database/entities/account.entity';

@Injectable()
export class AccountsService {
  constructor(
    @InjectRepository(Account)
    private accountsRepository: Repository<Account>,
  ) {}

  async findByUserId(userId: string): Promise<Account[]> {
    return this.accountsRepository.find({
      where: { userId },
      order: { currency: 'ASC' },
    });
  }

  async findById(id: string): Promise<Account | null> {
    return this.accountsRepository.findOne({ where: { id } });
  }

  // Additional account methods will be implemented in future sessions
}
