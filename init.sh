#!/bin/bash

# Mini Banking Platform - Initialization Script
# This script sets up the complete development environment

set -e  # Exit on error

echo "🏦 Mini Banking Platform - Environment Setup"
echo "=============================================="
echo ""

# Color codes for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_step() {
    echo -e "${BLUE}▶ $1${NC}"
}

print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠ $1${NC}"
}

# Check if Docker is available
if command -v docker &> /dev/null && command -v docker-compose &> /dev/null; then
    USE_DOCKER=true
    print_success "Docker detected - will use containerized PostgreSQL"
else
    USE_DOCKER=false
    print_warning "Docker not found - assuming PostgreSQL is available locally"
fi

# Setup PostgreSQL
print_step "Setting up PostgreSQL database..."
if [ "$USE_DOCKER" = true ]; then
    # Start PostgreSQL in Docker
    if [ ! -f "docker-compose.yml" ]; then
        echo "Creating docker-compose.yml for PostgreSQL..."
        cat > docker-compose.yml << 'EOF'
version: '3.8'

services:
  postgres:
    image: postgres:15-alpine
    container_name: banking_postgres
    environment:
      POSTGRES_USER: banking_user
      POSTGRES_PASSWORD: banking_pass
      POSTGRES_DB: banking_db
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U banking_user -d banking_db"]
      interval: 10s
      timeout: 5s
      retries: 5

volumes:
  postgres_data:
EOF
    fi

    docker-compose up -d postgres
    print_success "PostgreSQL container started"

    # Wait for PostgreSQL to be ready
    echo "Waiting for PostgreSQL to be ready..."
    sleep 5
else
    print_warning "Please ensure PostgreSQL is running locally"
fi

# Setup Backend
print_step "Setting up NestJS backend..."

if [ ! -d "backend" ]; then
    print_step "Creating backend directory structure..."
    mkdir -p backend
    cd backend

    # Initialize NestJS project
    if ! command -v nest &> /dev/null; then
        print_warning "NestJS CLI not found. Installing..."
        npm install -g @nestjs/cli
    fi

    print_step "Initializing NestJS application..."
    # Note: This will be done in next session when actual implementation begins
    cd ..
else
    print_success "Backend directory exists"
fi

# Install backend dependencies if package.json exists
if [ -f "backend/package.json" ]; then
    print_step "Installing backend dependencies..."
    cd backend
    npm install
    print_success "Backend dependencies installed"
    cd ..
fi

# Setup backend .env if it doesn't exist
if [ ! -f "backend/.env" ] && [ -f "backend/.env.example" ]; then
    print_step "Creating backend .env from .env.example..."
    cp backend/.env.example backend/.env
    print_success "Backend .env created"
elif [ ! -f "backend/.env" ]; then
    print_step "Creating default backend .env..."
    cat > backend/.env << 'EOF'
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
EOF
    print_success "Default backend .env created"
fi

# Run database migrations if available
if [ -f "backend/package.json" ]; then
    cd backend
    if grep -q "migration:run" package.json; then
        print_step "Running database migrations..."
        npm run migration:run || print_warning "Migrations not yet implemented"
    fi

    # Run database seeding if available
    if grep -q "seed" package.json; then
        print_step "Seeding database..."
        npm run seed || print_warning "Seeding not yet implemented"
    fi
    cd ..
fi

# Setup Frontend
print_step "Setting up React frontend..."

if [ ! -d "frontend" ]; then
    print_step "Creating frontend directory structure..."
    mkdir -p frontend
else
    print_success "Frontend directory exists"
fi

# Install frontend dependencies if package.json exists
if [ -f "frontend/package.json" ]; then
    print_step "Installing frontend dependencies..."
    cd frontend
    npm install
    print_success "Frontend dependencies installed"
    cd ..
fi

# Setup frontend .env if it doesn't exist
if [ ! -f "frontend/.env" ] && [ -f "frontend/.env.example" ]; then
    print_step "Creating frontend .env from .env.example..."
    cp frontend/.env.example frontend/.env
    print_success "Frontend .env created"
elif [ ! -f "frontend/.env" ]; then
    print_step "Creating default frontend .env..."
    cat > frontend/.env << 'EOF'
VITE_API_BASE_URL=http://localhost:3000
EOF
    print_success "Default frontend .env created"
fi

echo ""
echo "=============================================="
print_success "Setup Complete!"
echo "=============================================="
echo ""

# Print access information
echo "📋 Next Steps:"
echo ""
echo "1. Start the backend server:"
echo "   cd backend && npm run start:dev"
echo ""
echo "2. Start the frontend server (in a new terminal):"
echo "   cd frontend && npm run dev"
echo ""
echo "🌐 Access Points:"
echo "   • Frontend:  http://localhost:5173"
echo "   • Backend:   http://localhost:3000"
echo "   • API Docs:  http://localhost:3000/api (if Swagger enabled)"
if [ "$USE_DOCKER" = true ]; then
    echo "   • PostgreSQL: localhost:5432"
    echo "     - User: banking_user"
    echo "     - Password: banking_pass"
    echo "     - Database: banking_db"
fi
echo ""

# Print test user credentials if seeding was done
echo "👤 Test Users (after seeding):"
echo "   • user1@example.com / password123"
echo "   • user2@example.com / password123"
echo "   • user3@example.com / password123"
echo ""

echo "📖 For more information, see README.md"
echo ""

# Offer to start services
read -p "Would you like to start the backend and frontend now? (y/n) " -n 1 -r
echo ""
if [[ $REPLY =~ ^[Yy]$ ]]; then
    if [ -f "backend/package.json" ] && [ -f "frontend/package.json" ]; then
        print_step "Starting services..."

        # Start backend in background
        cd backend
        npm run start:dev &
        BACKEND_PID=$!
        cd ..

        print_success "Backend started (PID: $BACKEND_PID)"

        # Wait a bit for backend to start
        sleep 3

        # Start frontend in background
        cd frontend
        npm run dev &
        FRONTEND_PID=$!
        cd ..

        print_success "Frontend started (PID: $FRONTEND_PID)"

        echo ""
        print_success "Both services are running!"
        echo "Press Ctrl+C to stop both services"
        echo ""

        # Wait for user interrupt
        trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit" INT
        wait
    else
        print_warning "Services not yet fully set up. Please run setup manually."
    fi
else
    echo "You can start the services manually using the commands above."
fi
