# Mini Banking Platform - Double-Entry Ledger

A production-quality banking platform demonstrating financial transaction handling, proper accounting principles, and a user-friendly interface. Built with strict data integrity requirements using double-entry bookkeeping.

## 🏗️ Technology Stack

### Backend
- **Framework**: NestJS with Node.js
- **Database**: PostgreSQL
- **Architecture**: RESTful API with Domain-Driven Design (DDD)
- **Authentication**: JWT (JSON Web Tokens)
- **Validation**: DTO validation with class-validator
- **Migrations**: Database migrations for schema management

### Frontend
- **Framework**: React 19+ with Vite
- **Styling**: Tailwind CSS
- **State Management**: Context API / Redux / Zustand
- **Routing**: React Router
- **Forms**: Client-side validation with error display

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm
- PostgreSQL 15+ (or Docker for containerized setup)
- Git

### Automated Setup

The easiest way to get started is using the initialization script:

```bash
./init.sh
```

This script will:
1. Set up PostgreSQL (using Docker if available)
2. Install backend dependencies
3. Install frontend dependencies
4. Create default `.env` files
5. Run database migrations
6. Seed test data
7. Start both backend and frontend servers

### Manual Setup

#### 1. Database Setup

**Option A: Using Docker**
```bash
docker-compose up -d postgres
```

**Option B: Local PostgreSQL**
- Ensure PostgreSQL is running
- Create database: `banking_db`
- Create user: `banking_user` with password `banking_pass`

#### 2. Backend Setup

```bash
cd backend
npm install

# Copy environment variables
cp .env.example .env

# Run migrations
npm run migration:run

# Seed test data
npm run seed

# Start development server
npm run start:dev
```

The backend will be available at `http://localhost:3000`

#### 3. Frontend Setup

```bash
cd frontend
npm install

# Copy environment variables
cp .env.example .env

# Start development server
npm run dev
```

The frontend will be available at `http://localhost:5173`

## 🔑 Environment Variables

### Backend (.env)

```env
# Database Configuration
DATABASE_URL=postgresql://banking_user:banking_pass@localhost:5432/banking_db

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRATION=24h

# Application Configuration
PORT=3000
NODE_ENV=development

# CORS Configuration
FRONTEND_URL=http://localhost:5173
```

### Frontend (.env)

```env
VITE_API_BASE_URL=http://localhost:3000
```

## 👤 Test Users

After seeding the database, you can login with these credentials:

- **Email**: `user1@example.com` | **Password**: `password123`
- **Email**: `user2@example.com` | **Password**: `password123`
- **Email**: `user3@example.com` | **Password**: `password123`

Each user starts with:
- **USD Account**: $1,000.00
- **EUR Account**: €500.00

## 🏦 Core Features

### Double-Entry Ledger System
- Every transaction creates balanced ledger entries (sum = 0.00)
- Ledger is the authoritative audit trail
- Account balances cached for performance
- Ledger and balances remain synchronized
- Concurrency-safe operations prevent double-spending

### User Management
- JWT-based authentication
- Automatic account creation (USD & EUR)
- Secure password hashing

### Transactions
- **Transfers**: Send money between users (same currency)
- **Exchanges**: Convert between USD and EUR within your accounts
- Fixed exchange rate: 1 USD = 0.92 EUR
- Insufficient funds validation
- Atomic operations with rollback on failure

### Transaction History
- View all your transactions
- Filter by type (transfer/exchange)
- Pagination support
- Last 5 transactions on dashboard

### Data Integrity
- All monetary values stored as NUMERIC(18,2) - no floats!
- Row-level locking prevents race conditions
- Database constraints enforce data integrity
- Automatic balance reconciliation

## 📊 Database Schema

### Tables

**users**
- id (uuid, primary key)
- email (unique)
- password_hash
- name
- created_at, updated_at

**accounts**
- id (uuid, primary key)
- user_id (foreign key → users.id)
- currency (USD/EUR)
- balance (numeric 18,2)
- created_at, updated_at
- Unique constraint: (user_id, currency)

**transactions**
- id (uuid, primary key)
- type (transfer/exchange)
- user_id (foreign key → users.id)
- source_account_id (foreign key → accounts.id)
- target_account_id (foreign key → accounts.id)
- source_currency, target_currency
- source_amount, target_amount (numeric 18,2)
- exchange_rate (numeric 18,6)
- metadata (jsonb)
- created_at

**ledger**
- id (uuid, primary key)
- transaction_id (foreign key → transactions.id)
- account_id (foreign key → accounts.id)
- amount (numeric 18,2)
- currency
- created_at

## 🔌 API Endpoints

### Authentication
- `POST /auth/login` - User login (returns JWT)
- `POST /auth/register` - User registration (optional)
- `GET /auth/me` - Get current user info

### Accounts
- `GET /accounts` - List user's accounts with balances
- `GET /accounts/:id/balance` - Get specific account balance

### Transactions
- `POST /transactions/transfer` - Transfer between users
- `POST /transactions/exchange` - Currency exchange
- `GET /transactions` - Transaction history with filters

### Health & Monitoring
- `GET /health` - Health check
- `GET /reconcile` - Balance reconciliation check (optional)
- `GET /api` - Swagger documentation (if enabled)

## 🎨 UI Layout

### Dashboard Page
- USD and EUR balance cards
- Last 5 transactions
- Transfer form
- Exchange form with real-time rate calculation

### Transaction History Page
- Full transaction list
- Filter by type (All/Transfer/Exchange)
- Pagination controls
- Empty state handling

### Navigation
- Top navigation with app name
- Current user display
- Logout functionality
- Responsive mobile design

## 🧪 Testing

### Run Backend Tests
```bash
cd backend
npm run test          # Unit tests
npm run test:e2e      # End-to-end tests
npm run test:cov      # Coverage report
```

### Run Frontend Tests
```bash
cd frontend
npm run test
```

## 📦 Production Build

### Backend
```bash
cd backend
npm run build
npm run start:prod
```

### Frontend
```bash
cd frontend
npm run build
# Serve the dist folder with your preferred static server
```

## 🐳 Docker Deployment

```bash
docker-compose up -d
```

This starts:
- PostgreSQL database
- Backend API server
- Frontend application (if configured)

## 🔒 Security Features

- Passwords hashed with bcrypt
- JWT tokens with expiration
- CORS configuration
- SQL injection prevention via parameterized queries
- Input validation on all endpoints
- No sensitive data in API responses

## 📖 Development Principles

### Double-Entry Bookkeeping
Every financial transaction creates equal and opposite ledger entries:

**Transfer Example**: $50.00 from User A to User B
- User A (USD): -$50.00
- User B (USD): +$50.00
- **Sum**: $0.00 ✓

**Exchange Example**: $100.00 to €92.00 for User A
- User A (USD): -$100.00
- User A (EUR): +€92.00
- **Sum**: $0.00 ✓ (in ledger abstraction)

### Concurrency Control
- Row-level locks (`SELECT ... FOR UPDATE`) on accounts
- Database transactions ensure atomicity
- Prevents race conditions and double-spending

### Data Precision
- All monetary values use NUMERIC type (never FLOAT)
- Exactly 2 decimal places for amounts
- 6 decimal places for exchange rates
- No rounding drift

## 🛠️ Troubleshooting

### Database Connection Issues
- Ensure PostgreSQL is running
- Check DATABASE_URL in backend/.env
- Verify database credentials

### Port Already in Use
- Backend: Change PORT in backend/.env
- Frontend: Change port in vite.config.ts

### Migration Issues
```bash
cd backend
npm run migration:revert  # Revert last migration
npm run migration:run     # Run migrations again
```

## 📋 Project Structure

```
mini-banking-platform/
├── backend/              # NestJS backend
│   ├── src/
│   │   ├── auth/        # Authentication module
│   │   ├── users/       # User management
│   │   ├── accounts/    # Account management
│   │   ├── transactions/# Transaction handling
│   │   ├── ledger/      # Ledger entries
│   │   └── database/    # Database config & migrations
│   ├── test/
│   └── package.json
├── frontend/            # React frontend
│   ├── src/
│   │   ├── components/  # Reusable components
│   │   ├── pages/       # Page components
│   │   ├── services/    # API services
│   │   ├── hooks/       # Custom hooks
│   │   └── App.tsx
│   └── package.json
├── docker-compose.yml   # Docker configuration
├── init.sh             # Setup script
├── feature_list.json   # Complete test cases
└── README.md           # This file
```

## 🎯 Success Criteria

### Must Have ✓
- Functional double-entry ledger
- Balanced ledger entries (sum = 0.00)
- Account balances synced with ledger
- Correct transfer and exchange logic
- Concurrency-safe operations
- Authentication working
- Functional UI with forms
- Clean DDD architecture

### Nice to Have
- Balance reconciliation endpoint
- Swagger/OpenAPI documentation
- Comprehensive test coverage
- Real-time balance updates
- Docker setup
- Transaction receipts/details modal

## 🤝 Contributing

This is a demonstration project for learning purposes. The codebase follows production-quality standards:
- Domain-Driven Design
- SOLID principles
- Comprehensive testing
- Clear documentation

## 📄 License

This project is for educational purposes.

## 🔗 Resources

- [NestJS Documentation](https://docs.nestjs.com/)
- [React Documentation](https://react.dev/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Double-Entry Bookkeeping](https://en.wikipedia.org/wiki/Double-entry_bookkeeping)

---

**Built with ❤️ for production-quality financial software development**
