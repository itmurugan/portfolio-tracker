# Portfolio Tracker - Phase 1

A comprehensive portfolio tracking application that rivals Simply Wall St. Built with React TypeScript frontend and Node.js/Express backend.

## 🚀 Features (Phase 1)

### Core Functionality
- **User Authentication**: Secure JWT-based registration and login
- **Portfolio Management**: Create, edit, and manage multiple portfolios
- **Transaction Tracking**: Manual entry of buy/sell transactions
- **Real-time Data**: Integration with Finnhub and Alpha Vantage APIs
- **Dashboard**: Comprehensive overview with P&L calculations
- **Responsive Design**: Modern UI with Tailwind CSS

### Key Components
- Multi-portfolio support with default portfolio creation
- Automatic holdings calculation from transactions
- Real-time price updates and P&L tracking
- Transaction history and recent activity
- Top/bottom performers analysis
- Secure API with rate limiting and validation

## 🛠 Technology Stack

### Backend
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript
- **Database**: PostgreSQL with Knex.js migrations
- **Authentication**: JWT with bcrypt
- **Security**: Helmet, CORS, rate limiting
- **Validation**: Express-validator

### Frontend
- **Framework**: React 18 with TypeScript
- **Routing**: React Router v6
- **Styling**: Tailwind CSS with custom components
- **HTTP Client**: Axios with interceptors
- **Icons**: Lucide React
- **Date Handling**: date-fns

### APIs
- **Finnhub**: Primary financial data provider
- **Alpha Vantage**: Fallback for market data

## 📋 Prerequisites

- Node.js 18+ 
- PostgreSQL 12+
- Git

## 🔧 Installation & Setup

### 1. Clone the Repository
```bash
git clone <repository-url>
cd portfolio-tracker
```

### 2. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your database credentials and API keys

# Set up PostgreSQL database
createdb portfolio_tracker

# Run migrations
npm run db:migrate

# Start the backend server
npm run dev
```

The backend will run on `http://localhost:5000`

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Verify REACT_APP_API_URL points to your backend

# Start the frontend development server
npm start
```

The frontend will run on `http://localhost:3000`

## 🔑 API Keys Setup

### Finnhub API (Primary - Recommended)
1. Sign up at https://finnhub.io/
2. Get your free API key
3. Add to backend `.env`: `FINNHUB_API_KEY=your_key_here`

### Alpha Vantage API (Fallback)
1. Sign up at https://www.alphavantage.co/support/#api-key
2. Get your free API key  
3. Add to backend `.env`: `ALPHA_VANTAGE_API_KEY=your_key_here`

**Note**: The app includes demo keys for testing, but you'll need real keys for production use.

## 🗄 Database Schema

### Users
- User authentication and profile information
- JWT token management

### Portfolios
- Multiple portfolios per user
- Currency support and default portfolio designation

### Transactions
- Buy/sell transaction tracking
- Support for stocks, ETFs, crypto, bonds, commodities
- Fees and notes tracking

### Holdings
- Automatically calculated from transactions
- Real-time value and P&L calculations
- Average cost basis tracking

## 📊 Key Features

### Dashboard
- Portfolio overview with total values and P&L
- Recent transactions display
- Top and bottom performers
- Multi-portfolio summary

### Portfolio Management
- Create unlimited portfolios
- Edit portfolio details
- View detailed holdings and performance
- Transaction history per portfolio

### Transaction System
- Manual transaction entry
- Support for multiple asset types
- Automatic holdings calculation
- Fee tracking and notes

### Market Data Integration
- Real-time price fetching
- Automatic P&L calculations
- Batch quote updates for efficiency
- Fallback API support for reliability

## 🔒 Security Features

- JWT authentication with secure token storage
- Password hashing with bcrypt
- Input validation and sanitization
- CORS configuration
- Rate limiting
- SQL injection prevention with parameterized queries

## 🚀 Development Commands

### Backend
```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm run db:migrate   # Run database migrations
```

### Frontend
```bash
npm start            # Start development server
npm run build        # Build for production
npm test            # Run tests
```

## 🧪 Testing

### Sample Data
1. Register a new user account
2. Create a portfolio (or use the default one)
3. Add sample transactions:
   - BUY AAPL: 10 shares at $150
   - BUY GOOGL: 5 shares at $2500
   - SELL AAPL: 2 shares at $155

## 📁 Project Structure

```
portfolio-tracker/
├── backend/
│   ├── src/
│   │   ├── controllers/     # Route handlers
│   │   ├── routes/         # API routes
│   │   ├── middleware/     # Auth, validation, error handling
│   │   ├── services/       # Business logic
│   │   ├── database/       # Migrations and DB config
│   │   └── server.ts       # App entry point
│   └── package.json
└── frontend/
    ├── src/
    │   ├── components/     # React components
    │   ├── contexts/       # React contexts (Auth)
    │   ├── services/       # API service layer
    │   ├── types/         # TypeScript interfaces
    │   └── App.tsx
    └── package.json
```

## 🎯 Next Steps (Phase 2)

- Advanced charting with D3.js/Recharts
- Portfolio performance visualizations
- Asset allocation charts
- News feed integration
- Technical indicators

## 🎯 Future Phases

- **Phase 3**: LLM integration for smart insights
- **Phase 4**: Advanced analysis and alerts

## ⚠️ Important Notes

- This is Phase 1 - additional features will be added in subsequent phases
- Demo API keys have usage limits - get your own for production
- PostgreSQL must be running for the backend to start
- The frontend requires the backend to be running

## 🐛 Troubleshooting

### Backend Issues
- **Database connection error**: Check PostgreSQL is running and credentials in `.env`
- **Migration errors**: Ensure database exists and user has proper permissions
- **API key errors**: Verify Finnhub/Alpha Vantage keys in `.env`

### Frontend Issues
- **API connection error**: Verify backend is running on port 5000
- **Build errors**: Clear node_modules and reinstall dependencies
- **Authentication issues**: Check JWT_SECRET is set in backend `.env`

## 📄 License

MIT License - See LICENSE file for details

---

🎉 **Congratulations!** You now have a fully functional Phase 1 portfolio tracker. The foundation is ready for advanced features in upcoming phases.