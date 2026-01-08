import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
  Index,
} from 'typeorm';
import { User } from './user.entity';
import { Account } from './account.entity';
import { LedgerEntry } from './ledger-entry.entity';
import { Currency } from './account.entity';

export enum TransactionType {
  TRANSFER = 'transfer',
  EXCHANGE = 'exchange',
}

@Entity('transactions')
@Index(['userId', 'createdAt'])
@Index(['type', 'createdAt'])
export class Transaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    type: 'enum',
    enum: TransactionType,
    enumName: 'transaction_type_enum',
  })
  type: TransactionType;

  @Column({ name: 'user_id' })
  userId: string;

  @ManyToOne(() => User, (user) => user.transactions)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'source_account_id' })
  sourceAccountId: string;

  @ManyToOne(() => Account)
  @JoinColumn({ name: 'source_account_id' })
  sourceAccount: Account;

  @Column({ name: 'target_account_id' })
  targetAccountId: string;

  @ManyToOne(() => Account)
  @JoinColumn({ name: 'target_account_id' })
  targetAccount: Account;

  @Column({
    name: 'source_currency',
    type: 'enum',
    enum: Currency,
    enumName: 'currency_enum',
  })
  sourceCurrency: Currency;

  @Column({
    name: 'target_currency',
    type: 'enum',
    enum: Currency,
    enumName: 'currency_enum',
  })
  targetCurrency: Currency;

  @Column({
    name: 'source_amount',
    type: 'decimal',
    precision: 18,
    scale: 2,
  })
  sourceAmount: string;

  @Column({
    name: 'target_amount',
    type: 'decimal',
    precision: 18,
    scale: 2,
  })
  targetAmount: string;

  @Column({
    name: 'exchange_rate',
    type: 'decimal',
    precision: 18,
    scale: 6,
    nullable: true,
  })
  exchangeRate: string | null;

  @Column({
    type: 'jsonb',
    nullable: true,
  })
  metadata: Record<string, any> | null;

  @OneToMany(() => LedgerEntry, (ledgerEntry) => ledgerEntry.transaction)
  ledgerEntries: LedgerEntry[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
