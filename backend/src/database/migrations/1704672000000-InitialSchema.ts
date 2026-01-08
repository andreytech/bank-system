import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1704672000000 implements MigrationInterface {
  name = 'InitialSchema1704672000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create enum types
    await queryRunner.query(`
      CREATE TYPE "currency_enum" AS ENUM ('USD', 'EUR')
    `);

    await queryRunner.query(`
      CREATE TYPE "transaction_type_enum" AS ENUM ('transfer', 'exchange')
    `);

    // Create users table
    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "email" character varying NOT NULL,
        "password_hash" character varying NOT NULL,
        "name" character varying NOT NULL,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_users_email" UNIQUE ("email"),
        CONSTRAINT "PK_users" PRIMARY KEY ("id")
      )
    `);

    // Create accounts table
    await queryRunner.query(`
      CREATE TABLE "accounts" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "user_id" uuid NOT NULL,
        "currency" "currency_enum" NOT NULL,
        "balance" numeric(18,2) NOT NULL DEFAULT 0,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_accounts_user_currency" UNIQUE ("user_id", "currency"),
        CONSTRAINT "PK_accounts" PRIMARY KEY ("id")
      )
    `);

    // Create transactions table
    await queryRunner.query(`
      CREATE TABLE "transactions" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "type" "transaction_type_enum" NOT NULL,
        "user_id" uuid NOT NULL,
        "source_account_id" uuid NOT NULL,
        "target_account_id" uuid NOT NULL,
        "source_currency" "currency_enum" NOT NULL,
        "target_currency" "currency_enum" NOT NULL,
        "source_amount" numeric(18,2) NOT NULL,
        "target_amount" numeric(18,2) NOT NULL,
        "exchange_rate" numeric(18,6),
        "metadata" jsonb,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_transactions" PRIMARY KEY ("id")
      )
    `);

    // Create ledger table
    await queryRunner.query(`
      CREATE TABLE "ledger" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "transaction_id" uuid NOT NULL,
        "account_id" uuid NOT NULL,
        "amount" numeric(18,2) NOT NULL,
        "currency" "currency_enum" NOT NULL,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_ledger" PRIMARY KEY ("id")
      )
    `);

    // Create indexes
    await queryRunner.query(`
      CREATE INDEX "IDX_users_email" ON "users" ("email")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_accounts_user_currency" ON "accounts" ("user_id", "currency")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_transactions_user_created" ON "transactions" ("user_id", "created_at" DESC)
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_transactions_type_created" ON "transactions" ("type", "created_at" DESC)
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_ledger_transaction" ON "ledger" ("transaction_id")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_ledger_account_created" ON "ledger" ("account_id", "created_at" DESC)
    `);

    // Add foreign keys
    await queryRunner.query(`
      ALTER TABLE "accounts"
      ADD CONSTRAINT "FK_accounts_user"
      FOREIGN KEY ("user_id")
      REFERENCES "users"("id")
      ON DELETE CASCADE
      ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "transactions"
      ADD CONSTRAINT "FK_transactions_user"
      FOREIGN KEY ("user_id")
      REFERENCES "users"("id")
      ON DELETE CASCADE
      ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "transactions"
      ADD CONSTRAINT "FK_transactions_source_account"
      FOREIGN KEY ("source_account_id")
      REFERENCES "accounts"("id")
      ON DELETE RESTRICT
      ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "transactions"
      ADD CONSTRAINT "FK_transactions_target_account"
      FOREIGN KEY ("target_account_id")
      REFERENCES "accounts"("id")
      ON DELETE RESTRICT
      ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "ledger"
      ADD CONSTRAINT "FK_ledger_transaction"
      FOREIGN KEY ("transaction_id")
      REFERENCES "transactions"("id")
      ON DELETE CASCADE
      ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "ledger"
      ADD CONSTRAINT "FK_ledger_account"
      FOREIGN KEY ("account_id")
      REFERENCES "accounts"("id")
      ON DELETE RESTRICT
      ON UPDATE NO ACTION
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign keys
    await queryRunner.query(`ALTER TABLE "ledger" DROP CONSTRAINT "FK_ledger_account"`);
    await queryRunner.query(`ALTER TABLE "ledger" DROP CONSTRAINT "FK_ledger_transaction"`);
    await queryRunner.query(`ALTER TABLE "transactions" DROP CONSTRAINT "FK_transactions_target_account"`);
    await queryRunner.query(`ALTER TABLE "transactions" DROP CONSTRAINT "FK_transactions_source_account"`);
    await queryRunner.query(`ALTER TABLE "transactions" DROP CONSTRAINT "FK_transactions_user"`);
    await queryRunner.query(`ALTER TABLE "accounts" DROP CONSTRAINT "FK_accounts_user"`);

    // Drop indexes
    await queryRunner.query(`DROP INDEX "IDX_ledger_account_created"`);
    await queryRunner.query(`DROP INDEX "IDX_ledger_transaction"`);
    await queryRunner.query(`DROP INDEX "IDX_transactions_type_created"`);
    await queryRunner.query(`DROP INDEX "IDX_transactions_user_created"`);
    await queryRunner.query(`DROP INDEX "IDX_accounts_user_currency"`);
    await queryRunner.query(`DROP INDEX "IDX_users_email"`);

    // Drop tables
    await queryRunner.query(`DROP TABLE "ledger"`);
    await queryRunner.query(`DROP TABLE "transactions"`);
    await queryRunner.query(`DROP TABLE "accounts"`);
    await queryRunner.query(`DROP TABLE "users"`);

    // Drop enum types
    await queryRunner.query(`DROP TYPE "transaction_type_enum"`);
    await queryRunner.query(`DROP TYPE "currency_enum"`);
  }
}
