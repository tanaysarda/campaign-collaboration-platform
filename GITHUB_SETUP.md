# GitHub Setup Guide for Campaign Collaboration Platform

This guide will help you push the project to your GitHub account: **tanaysarda**

## Prerequisites

- Git installed on your machine
- GitHub account (tanaysarda)
- GitHub CLI (`gh`) installed (optional but recommended)

## Step 1: Initialize Git Repository

```bash
# Navigate to the project directory
cd campaign-collaboration-platform

# Initialize git repository
git init

# Add all files
git add .

# Create initial commit
git commit -m "feat: initial commit - Campaign Collaboration Platform

- React.js frontend with Tailwind-like CSS variables
- Node.js/Express.js backend with MongoDB
- Real-time messaging with Socket.io
- JWT authentication with role-based access
- Campaign management (create, discover, apply, match)
- User profiles (sponsor & influencer)
- Docker support for deployment"
```

## Step 2: Create GitHub Repository

### Option A: Using GitHub CLI (Recommended)

```bash
# Login to GitHub CLI
gh auth login

# Create repository
gh repo create campaign-collaboration-platform \
  --public \
  --description "Web platform for sponsor-influencer campaign collaboration" \
  --homepage "https://github.com/tanaysarda/campaign-collaboration-platform" \
  --push
```

### Option B: Using GitHub Web Interface

1. Go to https://github.com/new
2. Repository name: `campaign-collaboration-platform`
3. Description: `Web platform for sponsor-influencer campaign collaboration`
4. Set to **Public**
5. **Don't** initialize with README, .gitignore, or license (we already have them)
6. Click "Create repository"

Then push your local repository:

```bash
# Add remote origin
git remote add origin https://github.com/tanaysarda/campaign-collaboration-platform.git

# Push to GitHub
git branch -M main
git push -u origin main
```

## Step 3: Configure Git User

```bash
# Set your GitHub username and email
git config user.name "tanaysarda"
git config user.email "tanayharshitsarda@gmail.com"

# Verify configuration
git config --list
```

## Step 4: Set Up Branch Protection (Optional but Recommended)

Go to: https://github.com/tanaysarda/campaign-collaboration-platform/settings/branches

Add branch protection rule for `main`:
- Require pull request reviews before merging
- Require status checks to pass before merging
- Require branches to be up to date before merging
- Include administrators

## Step 5: Configure GitHub Actions (CI/CD)

Create `.github/workflows/ci.yml`:

```yaml
name: CI/CD Pipeline

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  backend-test:
    runs-on: ubuntu-latest
    services:
      mongodb:
        image: mongo:7
        ports: 27017:27017
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      - run: npm ci
      - run: npm test
        working-directory: ./server

  frontend-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      - run: npm ci
      - run: npm test -- --watchAll=false
        working-directory: ./client

  docker-build:
    runs-on: ubuntu-latest
    needs: [backend-test, frontend-test]
    if: github.ref == 'refs/heads/main'
    steps:
      - uses: actions/checkout@v4
      - name: Build backend
        run: docker build -t campaign-backend -f Dockerfile.backend .
      - name: Build frontend
        run: docker build -t campaign-frontend -f Dockerfile.frontend .
```

## Step 6: Set Up Environment Variables on GitHub

Go to: https://github.com/tanaysarda/campaign-collaboration-platform/settings/secrets/actions

Add the following secrets:
- `JWT_SECRET`: Your secure JWT secret (generate with `openssl rand -base64 32`)
- `MONGODB_URI`: Production MongoDB connection string
- `CLIENT_URL`: Your production frontend URL
- `DOCKER_HUB_USERNAME`: Your Docker Hub username (if using)
- `DOCKER_HUB_TOKEN`: Your Docker Hub access token

## Step 7: Deploy to Production

### Option A: Docker Compose (VPS)

```bash
# On your server
git clone https://github.com/tanaysarda/campaign-collaboration-platform.git
cd campaign-collaboration-platform

# Create production .env
cp server/.env.example server/.env
# Edit server/.env with production values

# Start with Docker Compose
docker-compose up -d
```

### Option B: Vercel (Frontend) + Railway/Render (Backend)

1. **Frontend (Vercel)**:
   - Connect GitHub repo to Vercel
   - Set root directory to `client`
   - Add environment variable: `REACT_APP_API_URL=https://your-backend-url/api`

2. **Backend (Railway/Render)**:
   - Connect GitHub repo
   - Set root directory to `server`
   - Add environment variables from `server/.env.example`

### Option C: Kubernetes

Create `k8s/` directory with deployment files (see `k8s/README.md` for details).

## Step 8: Custom Domain (Optional)

1. Add CNAME record in your DNS provider pointing to your deployment
2. Configure SSL with Let's Encrypt (Certbot) or Cloudflare
3. Update `CLIENT_URL` and CORS settings in backend

## Project Structure Summary

```
campaign-collaboration-platform/
├── client/                 # React frontend
│   ├── public/
│   ├── src/
│   │   ├── components/    # Reusable UI components
│   │   ├── context/       # React context providers
│   │   ├── hooks/         # Custom React hooks
│   │   ├── pages/         # Page components
│   │   ├── services/      # API services
│   │   ├── styles/        # Global styles
│   │   └── utils/         # Utility functions
│   └── package.json
├── server/                 # Node.js/Express backend
│   ├── config/            # Configuration files
│   ├── controllers/       # Request handlers
│   ├── middleware/        # Custom middleware
│   ├── models/            # Mongoose models
│   ├── routes/            # API routes
│   ├── sockets/           # Socket.io handlers
│   └── utils/             # Utility functions
├── docker-compose.yml
├── Dockerfile.backend
├── Dockerfile.frontend
├── nginx.conf
├── .gitignore
└── README.md
```

## Useful Commands

```bash
# Development
npm run dev                 # Start both frontend and backend
npm run server             # Start backend only
npm run client             # Start frontend only

# Database
# MongoDB runs on localhost:27017

# Testing
npm test                   # Run tests

# Building
npm run build             # Build frontend for production

# Docker
docker-compose up -d      # Start all services
docker-compose down       # Stop all services
docker-compose logs -f    # View logs

# Git
git status                # Check status
git add .                 # Stage changes
git commit -m "message"   # Commit changes
git push                  # Push to GitHub
```

## Support

For issues or questions:
- Create an issue on GitHub
- Email: tanayharshitsarda@gmail.com
- GitHub: https://github.com/tanaysarda