import { AppDataSource } from '../data-source';
import { User } from '../entities/user.entity';
import { Account } from '../entities/account.entity';
import { Currency } from '../entities/account.entity';
import * as bcrypt from 'bcrypt';

async function seed() {
  console.log('🌱 Starting database seeding...');

  // Initialize the data source
  await AppDataSource.initialize();
  console.log('✓ Data source initialized');

  const userRepository = AppDataSource.getRepository(User);
  const accountRepository = AppDataSource.getRepository(Account);

  // Check if users already exist
  const existingUsers = await userRepository.count();
  if (existingUsers > 0) {
    console.log('⚠ Users already exist. Skipping seed.');
    await AppDataSource.destroy();
    return;
  }

  // Create test users
  const testUsers = [
    {
      email: 'user1@example.com',
      name: 'Alice Johnson',
      password: 'password123',
    },
    {
      email: 'user2@example.com',
      name: 'Bob Smith',
      password: 'password123',
    },
    {
      email: 'user3@example.com',
      name: 'Charlie Brown',
      password: 'password123',
    },
  ];

  console.log('📝 Creating test users...');

  for (const userData of testUsers) {
    // Hash the password
    const passwordHash = await bcrypt.hash(userData.password, 10);

    // Create user
    const user = userRepository.create({
      email: userData.email,
      name: userData.name,
      passwordHash: passwordHash,
    });

    const savedUser = await userRepository.save(user);
    console.log(`  ✓ Created user: ${userData.email}`);

    // Create USD account with 1000.00 initial balance
    const usdAccount = accountRepository.create({
      userId: savedUser.id,
      currency: Currency.USD,
      balance: '1000.00',
    });
    await accountRepository.save(usdAccount);
    console.log(`    ✓ Created USD account with $1000.00`);

    // Create EUR account with 500.00 initial balance
    const eurAccount = accountRepository.create({
      userId: savedUser.id,
      currency: Currency.EUR,
      balance: '500.00',
    });
    await accountRepository.save(eurAccount);
    console.log(`    ✓ Created EUR account with €500.00`);
  }

  console.log('');
  console.log('✅ Seeding complete!');
  console.log('');
  console.log('Test user credentials:');
  testUsers.forEach((user) => {
    console.log(`  • ${user.email} / ${user.password}`);
  });
  console.log('');

  await AppDataSource.destroy();
}

seed().catch((error) => {
  console.error('❌ Error during seeding:', error);
  process.exit(1);
});
