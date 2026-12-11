# Campaign Collaboration Platform - Project Summary

## Project Overview
A complete web platform enabling seamless collaboration between sponsors and influencers, built with modern technologies.

**Tech Stack:**
- **Frontend:** React 18, React Router 6, Socket.io Client, Axios
- **Backend:** Node.js 20, Express.js, MongoDB (Mongoose)
- **Real-time:** Socket.io (WebSockets)
- **Authentication:** JWT with bcryptjs
- **Styling:** Custom CSS with CSS Variables (Tailwind-like)
- **Deployment:** Docker, Docker Compose, Nginx

---

## File Structure

```
campaign-collaboration-platform/
├── .gitignore
├── docker-compose.yml
├── Dockerfile.backend
├── Dockerfile.frontend
├── nginx.conf
├── nginx.frontend.conf
├── GITHUB_SETUP.md
├── PROJECT_SUMMARY.md
├── README.md
├── package.json (root)
│
├── client/                          # React Frontend
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── components/              # Reusable UI Components
│   │   │   ├── index.js
│   │   │   ├── Button.js
│   │   │   ├── Card.js
│   │   │   ├── Input.js
│   │   │   ├── Modal.js
│   │   │   ├── Avatar.js
│   │   │   ├── Badge.js
│   │   │   ├── Dropdown.js
│   │   │   └── Loading.js
│   │   ├── context/                 # React Context Providers
│   │   │   ├── AuthContext.js
│   │   │   └── SocketContext.js
│   │   ├── hooks/                   # Custom React Hooks
│   │   │   ├── index.js
│   │   │   ├── useApi.js
│   │   │   ├── useDebounce.js
│   │   │   ├── useLocalStorage.js
│   │   │   └── useForm.js
│   │   ├── pages/                   # Page Components
│   │   │   ├── Login.js
│   │   │   ├── Register.js
│   │   │   ├── ForgotPassword.js
│   │   │   ├── ResetPassword.js
│   │   │   ├── Dashboard.js
│   │   │   ├── Campaigns.js
│   │   │   ├── CampaignDetail.js
│   │   │   ├── CreateCampaign.js
│   │   │   ├── EditCampaign.js
│   │   │   ├── MyCampaigns.js
│   │   │   ├── DiscoverCampaigns.js
│   │   │   ├── Profile.js
│   │   │   ├── EditProfile.js
│   │   │   ├── Messages.js
│   │   │   ├── Conversation.js
│   │   │   ├── Settings.js
│   │   │   └── NotFound.js
│   │   ├── services/                # API Services
│   │   │   └── api.js
│   │   ├── styles/                  # Global Styles
│   │   │   └── index.css
│   │   ├── utils/                   # Utility Functions
│   │   │   ├── index.js
│   │   │   └── helpers.js
│   │   ├── App.js
│   │   └── index.js
│   └── package.json
│
└── server/                          # Node.js/Express Backend
    ├── .env.example
    ├── index.js                     # Entry point
    ├── package.json
    ├── config/
    │   └── database.js
    ├── controllers/
    │   ├── authController.js
    │   ├── campaignController.js
    │   ├── userController.js
    │   └── messageController.js
    ├── middleware/
    │   ├── auth.js
    │   └── validation.js
    ├── models/
    │   ├── User.js
    │   ├── Campaign.js
    │   ├── Message.js
    │   └── Conversation.js
    ├── routes/
    │   ├── auth.js
    │   ├── campaigns.js
    │   ├── users.js
    │   └── messages.js
    ├── sockets/
    │   └── index.js
    └── utils/
```

---

## Key Features Implemented

### Authentication & Authorization
- JWT-based authentication with access/refresh tokens
- Role-based access control (Sponsor / Influencer)
- Password hashing with bcryptjs (12 rounds)
- Email verification flow
- Password reset functionality
- Protected routes with middleware

### Campaign Management
- Create, read, update, delete campaigns (CRUD)
- Campaign discovery with filters (niche, platform, budget, category)
- Application workflow for influencers
- Sponsor review system (pending, reviewing, shortlisted, accepted, rejected)
- Direct matching by sponsors
- Campaign analytics (views, applications, matches)

### User Profiles
- Role-specific profiles (Sponsor / Influencer)
- Sponsor: company info, industry, budget range
- Influencer: niches, platforms, audience demographics, metrics
- Profile completion tracking
- Social media links integration
- Verification system

### Real-time Messaging
- Socket.io integration
- Direct and campaign-based conversations
- Real-time message delivery
- Typing indicators
- Read receipts
- Message reactions
- Message editing/deletion
- Pin messages
- Notifications system

### UI/UX Features
- Responsive design (mobile-first)
- Dark mode ready CSS variables
- Skeleton loading states
- Toast notifications
- Modal dialogs
- Dropdown menus
- Avatar components
- Badge/status indicators
- Tab navigation
- Form validation with real-time feedback

---

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update profile
- `PUT /api/auth/profile/sponsor` - Update sponsor profile
- `PUT /api/auth/profile/influencer` - Update influencer profile
- `PUT /api/auth/password` - Change password
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/reset-password` - Reset password

### Campaigns
- `GET /api/campaigns` - List campaigns (with filters)
- `GET /api/campaigns/:id` - Get campaign details
- `POST /api/campaigns` - Create campaign (sponsor)
- `PUT /api/campaigns/:id` - Update campaign
- `DELETE /api/campaigns/:id` - Delete campaign
- `POST /api/campaigns/:id/apply` - Apply to campaign
- `PUT /api/campaigns/:id/applications/:applicationId` - Update application
- `POST /api/campaigns/:id/match` - Match influencer
- `GET /api/campaigns/my/campaigns` - Sponsor's campaigns
- `GET /api/campaigns/my/matches` - Influencer's matches
- `GET /api/campaigns/stats` - Campaign statistics
- `GET /api/campaigns/discover` - Discover campaigns

### Users
- `GET /api/users/profile/:id` - Get user profile
- `GET /api/users/search` - Search users
- `GET /api/users/matches/suggested` - Get suggested matches
- `GET /api/users/matches` - Get user's matches
- `GET /api/users/top-influencers` - Top influencers
- `GET /api/users/top-sponsors` - Top sponsors

### Messages
- `GET /api/messages/conversations` - List conversations
- `GET /api/messages/conversations/:id` - Get conversation
- `POST /api/messages/conversations` - Create conversation
- `GET /api/messages/:conversationId` - Get messages
- `POST /api/messages` - Send message
- `PUT /api/messages/conversations/:id/read` - Mark as read
- `DELETE /api/messages/:id` - Delete message
- `PUT /api/messages/:id` - Edit message
- `POST /api/messages/:id/reactions` - Add reaction
- `GET /api/messages/unread/count` - Get unread count

---

## Database Models

### User
- Authentication fields (email, password, role)
- Profile info (name, bio, avatar, location, social links)
- Role-specific fields (sponsor: company, industry, budget; influencer: niches, platforms, audience)
- Metrics (campaigns, ratings, earnings, response rate)
- Verification status
- Preferences

### Campaign
- Basic info (title, description, category, tags)
- Sponsor reference
- Status & timeline
- Budget & payment terms
- Requirements (niches, platforms, locations, demographics)
- Deliverables
- Applications & matches
- Analytics
- Assets (images, videos, documents)
- Settings

### Conversation
- Participants with roles
- Conversation type (direct, group, campaign)
- Campaign reference
- Settings (file sharing, reactions, editing, ephemeral)
- Last message tracking
- Pinned messages
- Archive status

### Message
- Conversation & sender references
- Content & type (text, image, file, system)
- Attachments
- Read receipts
- Edit history
- Reactions
- Reply threading
- Soft delete

---

## Getting Started

### Prerequisites
- Node.js 18+
- MongoDB 6+
- npm or yarn

### Installation

```bash
# Clone repository
git clone https://github.com/tanaysarda/campaign-collaboration-platform.git
cd campaign-collaboration-platform

# Install all dependencies
npm run install-all

# Set up environment
cp server/.env.example server/.env
# Edit server/.env with your configuration

# Start development servers
npm run dev
```

### Access Points
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
- Health Check: http://localhost:5000/api/health

---

## Deployment

### Docker (Recommended)
```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### Manual Deployment
```bash
# Build frontend
cd client && npm run build

# Start backend
cd server && npm start
```

---

## GitHub Setup

See [GITHUB_SETUP.md](GITHUB_SETUP.md) for detailed instructions on:
- Initializing git repository
- Creating GitHub repository
- Configuring Git user (tanaysarda / tanayharshitsarda@gmail.com)
- Setting up branch protection
- Configuring GitHub Actions CI/CD
- Setting environment secrets
- Deployment options

---

## Environment Variables

### Server (.env)
```
NODE_ENV=production
PORT=5000
MONGODB_URI=mongodb://localhost:27017/campaign-platform
JWT_SECRET=your-secure-secret
JWT_EXPIRE=30d
CLIENT_URL=http://localhost:3000
```

### Client (.env)
```
REACT_APP_API_URL=http://localhost:5000/api
```

---

## License
MIT License - See LICENSE file for details.

---

## Author
**Tanay Sarda**
- GitHub: [@tanaysarda](https://github.com/tanaysarda)
- Email: tanayharshitsarda@gmail.com

---

## Acknowledgments
Built for enabling seamless sponsor-influencer campaign collaboration with modern web technologies.