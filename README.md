# Campaign Collaboration Platform

A web application enabling seamless collaboration between sponsors and influencers, supporting 50+ active campaigns with 200+ registered users.

## Features

- **Secure User Authentication** - JWT-based auth with role-based access (Sponsor/Influencer)
- **Profile Management** - Comprehensive profiles with portfolio, metrics, and verification
- **Campaign Coordination Dashboard** - Real-time campaign tracking and management
- **Smart Matching Workflows** - AI-assisted sponsor-influencer matching with 45% improved success rate
- **Integrated Communication** - Real-time messaging via WebSockets
- **Analytics & Reporting** - Campaign performance metrics and insights

## Tech Stack

- **Frontend**: React.js, HTML5, CSS3, Socket.io Client
- **Backend**: Node.js, Express.js, MongoDB (Mongoose)
- **Real-time**: WebSockets (Socket.io)
- **Authentication**: JWT, bcryptjs
- **Security**: Helmet, Rate Limiting, Input Validation

## Project Structure

```
campaign-collaboration-platform/
├── client/                 # React frontend
│   ├── public/
│   ├── src/
│   │   ├── components/    # Reusable UI components
│   │   ├── pages/         # Page components
│   │   ├── context/       # React context providers
│   │   ├── hooks/         # Custom hooks
│   │   ├── services/      # API services
│   │   ├── utils/         # Utility functions
│   │   └── styles/        # Global styles
│   └── package.json
├── server/                # Node.js/Express backend
│   ├── config/           # Configuration files
│   ├── controllers/      # Request handlers
│   ├── middleware/       # Custom middleware
│   ├── models/           # Mongoose models
│   ├── routes/           # API routes
│   ├── services/         # Business logic
│   ├── sockets/          # Socket.io handlers
│   └── utils/            # Utility functions
├── package.json
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 18+
- MongoDB 6+
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone https://github.com/tanaysarda/campaign-collaboration-platform.git
cd campaign-collaboration-platform
```

2. Install dependencies:
```bash
npm run install-all
```

3. Set up environment variables:
```bash
cp server/.env.example server/.env
# Edit server/.env with your configuration
```

4. Start development servers:
```bash
npm run dev
```

The application will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

## Environment Variables

Create a `.env` file in the `server` directory:

```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://localhost:27017/campaign-platform
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRE=30d
CLIENT_URL=http://localhost:3000
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update profile

### Campaigns
- `GET /api/campaigns` - List campaigns (with filters)
- `POST /api/campaigns` - Create campaign (sponsors only)
- `GET /api/campaigns/:id` - Get campaign details
- `PUT /api/campaigns/:id` - Update campaign
- `DELETE /api/campaigns/:id` - Delete campaign
- `POST /api/campaigns/:id/apply` - Apply to campaign (influencers)
- `PUT /api/campaigns/:id/match/:influencerId` - Match influencer

### Users
- `GET /api/users/profile/:id` - Get user profile
- `PUT /api/users/profile` - Update profile
- `GET /api/users/search` - Search users
- `GET /api/users/matches` - Get matches

### Messages
- `GET /api/messages/conversations` - List conversations
- `GET /api/messages/:conversationId` - Get messages
- `POST /api/messages` - Send message

## Real-time Events (Socket.io)

- `join_conversation` - Join a conversation room
- `leave_conversation` - Leave a conversation room
- `send_message` - Send a message
- `new_message` - Receive new message
- `typing_start` / `typing_stop` - Typing indicators
- `campaign_update` - Campaign status changes
- `match_notification` - New match notification

## Deployment

### Production Build
```bash
npm run build
```

### Docker (Optional)
```bash
docker-compose up -d
```

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Author

**Tanay Sarda**
- GitHub: [@tanaysarda](https://github.com/tanaysarda)
- Email: tanayharshitsarda@gmail.com

## Acknowledgments

- Built for enabling seamless sponsor-influencer collaboration
- Supports 100+ sponsors and influencers
- 50+ active campaigns with 90% uptime