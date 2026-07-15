# Healthcare CRM - AI-First HCP Module

An enterprise-grade Healthcare CRM application designed for Medical Representatives to manage Healthcare Professional (HCP) interactions using both structured forms and AI-powered conversational chat.

## Features

- **Structured Form Interaction Logging** - Capture HCP interactions with comprehensive forms
- **AI Conversational Chat** - Natural language interaction logging powered by LangGraph and Groq
- **HCP Directory** - Manage healthcare professional profiles
- **Analytics Dashboard** - Sentiment analysis, interaction trends, and insights
- **Audit Trail** - Complete change tracking for compliance
- **JWT Authentication** - Secure API access
- **Dark Mode Ready** - Professional enterprise UI with Material UI

## Tech Stack

### Backend
- Python 3.12 + FastAPI
- SQLAlchemy 2.0 + Alembic
- Pydantic v2
- LangGraph + LangChain
- Groq API (gemma2-9b-it primary, llama-3.3-70b-versatile fallback)
- MySQL 8.0
- JWT Authentication

### Frontend
- React 19 + TypeScript
- Redux Toolkit
- React Router v7
- Material UI v6
- Axios
- Recharts
- Vite

## Quick Start

```bash
# Clone and setup
git clone <repo-url>
cd healthcare-crm

# Configure backend
cp backend/.env.example backend/.env
# Edit backend/.env with your settings

# Start with Docker
docker-compose up --build

# Access
# Frontend: http://localhost:3000
# Backend API: http://localhost:8000
# API Docs: http://localhost:8000/docs
# Adminer (DB): http://localhost:8080
```

## Project Structure

```
healthcare-crm/
├── frontend/          # React 19 + TypeScript + Material UI
│   └── src/
│       ├── components/    # Reusable UI components
│       ├── pages/         # Page components
│       ├── store/         # Redux store & slices
│       ├── services/      # API services
│       ├── theme/         # MUI theme configuration
│       ├── types/         # TypeScript types
│       └── utils/         # Utility functions
├── backend/           # FastAPI + Python
│   └── app/
│       ├── api/           # API routes
│       ├── core/          # Config, security, database
│       ├── models/        # SQLAlchemy models
│       ├── schemas/       # Pydantic schemas
│       └── services/      # AI services & tools
│           └── ai/        # LangGraph, Groq, prompts
│           └── tools/     # CRM tools (5 tools)
├── database/          # SQL schema & seeds
├── docker/            # Dockerfiles & nginx config
├── docs/              # Additional documentation
└── docker-compose.yml # Full stack orchestration
```

## Database Schema

| Table | Description |
|-------|-------------|
| `sales_rep` | Sales representatives (users) |
| `hcp` | Healthcare Professionals |
| `interaction` | Main interaction records |
| `interaction_products` | Products discussed in interactions |
| `interaction_entities` | AI-extracted entities |
| `audit_logs` | Change audit trail |

## LangGraph Workflow

```
START
  → Intent Detection (Groq LLM)
  → Tool Selection
  → Execute Tool (Log/Edit/Search/Recommend/Insights)
  → Validation (Pydantic)
  → LLM Response Generation
  → END
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/v1/auth/login | User login |
| POST | /api/v1/auth/register | User registration |
| GET | /api/v1/hcp | List HCPs |
| POST | /api/v1/hcp | Create HCP |
| PUT | /api/v1/hcp/{id} | Update HCP |
| DELETE | /api/v1/hcp/{id} | Delete HCP |
| GET | /api/v1/interactions | List interactions |
| POST | /api/v1/interactions | Create interaction |
| PUT | /api/v1/interactions/{id} | Update interaction |
| DELETE | /api/v1/interactions/{id} | Delete interaction |
| POST | /api/chat | AI chat endpoint |
| GET | /api/v1/analytics/dashboard | Dashboard stats |
| GET | /api/v1/analytics/interactions/trends | Trends |
| GET | /api/v1/analytics/sentiment/distribution | Sentiment |
| GET | /api/v1/analytics/hcp/top | Top HCPs |
| GET | /api/v1/analytics/products/popular | Popular products |

## Environment Variables

```env
# Backend (.env)
DATABASE_URL=mysql+pymysql://crm_user:crm_password@localhost:3306/healthcare_crm
SECRET_KEY=your-super-secret-key-change-in-production
GROQ_API_KEY=gsk_your_groq_api_key_here
PRIMARY_MODEL=gemma2-9b-it
FALLBACK_MODEL=llama-3.3-70b-versatile
ENVIRONMENT=development
CORS_ORIGINS=http://localhost:3000,http://localhost:5173

# Frontend (.env)
VITE_API_URL=http://localhost:8000/api
```

## License

MIT
# healthcare-CRM
