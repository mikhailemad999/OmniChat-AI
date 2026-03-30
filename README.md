# 🤖 OmniChat AI

A production-ready full-stack AI chatbot application with RAG, plugins, streaming responses, and admin panel.

[![Node.js](https://img.shields.io/badge/Node.js-20+-green)](https://nodejs.org/)
[![NestJS](https://img.shields.io/badge/NestJS-10-red)](https://nestjs.com/)
[![Next.js](https://img.shields.io/badge/Next.js-14-black)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/License-MIT-yellow)](LICENSE)

## ✨ Features

### 💬 Chat Interface
- Real-time streaming responses (SSE)
- WebSocket support
- Markdown rendering with code highlighting
- Dark/Light mode toggle
- Multi-language support (i18n)
- Conversation history sidebar
- File upload support (PDF, TXT, CSV)

### 🧠 AI Capabilities
- OpenAI GPT-4 Turbo integration
- Ollama support (local models)
- Context-aware conversations
- Short-term & long-term memory
- RAG (Retrieval-Augmented Generation)
- Embeddings with Chroma/Pinecone
- Function/Tool calling system

### ⚙️ Admin Panel
- Dashboard with real-time statistics
- User management (CRUD)
- Conversation monitoring
- API logs viewer
- System prompt configuration
- Usage analytics
- Plugin management

### 🔒 Security
- JWT authentication
- Rate limiting
- Input validation
- CORS protection
- Secure API routes
- Password hashing (bcrypt)

## 🚀 Quick Start

### Option 1: Standalone (Quick Demo)

```bash
# Clone repository
git clone https://github.com/mikhailemad999/OmniChat-AI.git
cd OmniChat-AI/omnichat-standalone

# Install and run
npm install
npm start

# Access at http://localhost:3000
```

### Option 2: Full Stack (Docker)

```bash
# Clone repository
git clone https://github.com/mikhailemad999/OmniChat-AI.git
cd OmniChat-AI

# Setup environment
cp .env.example .env
# Edit .env with your OpenAI API key

# Run with Docker
cd docker
docker-compose up -d

# Access:
# Frontend: http://localhost:3000
# Backend: http://localhost:4000/api/v1
```

### Option 3: Development Mode

```bash
# Backend
cd backend
npm install
npm run start:dev

# Frontend (in another terminal)
cd frontend
npm install
npm run dev
```

## 📁 Project Structure

```
OmniChat-AI/
│
├── omnichat-standalone/        # Standalone version (ready to run)
│   ├── server.js               # Express server
│   ├── public/
│   │   ├── index.html          # Chat UI
│   │   └── admin.html          # Admin panel
│   └── package.json
│
├── backend/                    # NestJS backend (full version)
│   ├── src/
│   │   ├── modules/
│   │   │   ├── auth/           # JWT authentication
│   │   │   ├── users/          # User management
│   │   │   ├── chat/           # Chat & AI integration
│   │   │   ├── conversations/  # Conversation management
│   │   │   ├── messages/       # Message handling
│   │   │   ├── files/          # File upload & processing
│   │   │   ├── embeddings/     # Vector embeddings
│   │   │   ├── plugins/        # Plugin system
│   │   │   ├── admin/          # Admin panel APIs
│   │   │   └── export/         # Chat export
│   │   ├── ai/                 # AI providers
│   │   ├── database/           # TypeORM entities
│   │   └── common/             # Shared utilities
│   └── package.json
│
├── frontend/                   # Next.js frontend (full version)
│   ├── src/
│   │   ├── app/                # App Router pages
│   │   ├── components/         # UI components
│   │   ├── store/              # Zustand stores
│   │   ├── hooks/              # Custom hooks
│   │   ├── lib/                # Utilities
│   │   └── types/              # TypeScript types
│   └── package.json
│
├── docker/                     # Docker configuration
│   ├── docker-compose.yml
│   ├── nginx/
│   └── postgres/
│
└── docs/                       # Documentation
    ├── API.md
    ├── DEPLOYMENT.md
    └── PLUGINS.md
```

## 🔌 API Endpoints

### Chat
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| GET | `/api/conversations` | List conversations |
| POST | `/api/conversations` | Create conversation |
| GET | `/api/conversations/:id` | Get conversation |
| DELETE | `/api/conversations/:id` | Delete conversation |
| GET | `/api/conversations/:id/messages` | Get messages |
| POST | `/api/chat/:id` | Send message |
| POST | `/api/chat/:id/stream` | Stream response (SSE) |

### Admin
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/stats` | System statistics |
| GET | `/api/admin/users` | List users |
| GET | `/api/admin/users/:id` | Get user |
| PUT | `/api/admin/users/:id` | Update user |
| DELETE | `/api/admin/users/:id` | Delete user |
| GET | `/api/admin/conversations` | List all conversations |
| DELETE | `/api/admin/conversations/:id` | Delete conversation |
| GET | `/api/admin/logs` | API request logs |
| GET | `/api/admin/analytics` | Usage analytics |
| GET | `/api/admin/system-prompt` | Get system prompt |
| PUT | `/api/admin/system-prompt` | Update system prompt |

## 🔑 Enable Real AI (Optional)

By default, the app runs in demo mode. To enable real AI responses:

1. Get an API key from [OpenAI](https://platform.openai.com/api-keys)
2. Edit the `.env` file:

```bash
OPENAI_API_KEY=sk-your-api-key-here
OPENAI_MODEL=gpt-4-turbo-preview
```

3. Restart the server

## 🛠️ Tech Stack

### Frontend (Full Version)
- **Framework:** Next.js 14 (App Router)
- **Styling:** Tailwind CSS + shadcn/ui
- **State:** Zustand
- **UI:** Radix UI primitives
- **Language:** TypeScript

### Backend (Full Version)
- **Framework:** NestJS 10
- **Database:** PostgreSQL + TypeORM
- **Cache:** Redis
- **Vector DB:** Chroma
- **Auth:** JWT + Passport
- **Language:** TypeScript

### Standalone Version
- **Framework:** Express.js
- **Frontend:** Vanilla HTML/CSS/JS
- **State:** In-memory (Map)
- **Language:** JavaScript

## 🧪 Testing

```bash
# Health check
curl http://localhost:3000/api/health

# Create conversation
curl -X POST http://localhost:3000/api/conversations \
  -H "Content-Type: application/json" \
  -d '{"title":"Test"}'

# Send message
curl -X POST http://localhost:3000/api/chat/CONVERSATION_ID \
  -H "Content-Type: application/json" \
  -d '{"message":"Hello!"}'

# Stream response
curl -X POST http://localhost:3000/api/chat/CONVERSATION_ID/stream \
  -H "Content-Type: application/json" \
  -d '{"message":"Tell me a joke"}'
```

## 📊 Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│                 │     │                 │     │                 │
│   Frontend      │────▶│   Backend       │────▶│   Database      │
│   (Next.js)     │     │   (NestJS)      │     │   (PostgreSQL)  │
│                 │     │                 │     │                 │
└─────────────────┘     └────────┬────────┘     └─────────────────┘
                                 │
                    ┌────────────┼────────────┐
                    │            │            │
              ┌─────▼─────┐ ┌───▼───┐ ┌──────▼──────┐
              │           │ │       │ │             │
              │  Redis    │ │ Chroma│ │   OpenAI    │
              │  (Cache)  │ │(Vector)│ │   (AI)     │
              │           │ │       │ │             │
              └───────────┘ └───────┘ └─────────────┘
```

## 🔒 Security Features

- ✅ JWT authentication with refresh tokens
- ✅ Password hashing with bcrypt
- ✅ CORS protection
- ✅ Rate limiting (Redis-based)
- ✅ Input validation (class-validator)
- ✅ SQL injection prevention (TypeORM)
- ✅ XSS protection (helmet)
- ✅ API logging

## 📝 Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `3000` |
| `OPENAI_API_KEY` | OpenAI API key | - |
| `OPENAI_MODEL` | OpenAI model | `gpt-3.5-turbo` |
| `DB_HOST` | Database host | `localhost` |
| `DB_PORT` | Database port | `5432` |
| `REDIS_HOST` | Redis host | `localhost` |
| `JWT_SECRET` | JWT secret | - |

## 📜 License

MIT License - feel free to use this project for personal or commercial purposes.

## 👨‍💻 Author

**Mikhail Emad** - [GitHub](https://github.com/mikhailemad999)

## 🙏 Acknowledgments

- [NestJS](https://nestjs.com/) - Backend framework
- [Next.js](https://nextjs.org/) - Frontend framework
- [OpenAI](https://openai.com/) - AI capabilities
- [Tailwind CSS](https://tailwindcss.com/) - Styling
- [shadcn/ui](https://ui.shadcn.com/) - UI components

---

⭐ Star this repo if you found it helpful!
