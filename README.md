# Professional AI Chat Platform 🤖💬

A production-ready SaaS platform for AI chat with multi-LLM support, subscription management, role-based access control, and comprehensive admin tools. Built with Next.js 16, MongoDB, and enterprise-grade security.

## ✨ Key Features

### 🎯 Complete SaaS Platform
- **User Management**: Registration, email verification, JWT authentication
- **Subscription System**: 4-tier plans (Free, Starter, Pro, Enterprise)
- **Token-Based Billing**: Usage tracking, consumption management, invoicing
- **Role-Based Access Control**: 3 roles (User, Manager, Admin) with granular permissions
- **Admin Dashboard**: Full management interface for users, conversations, and analytics
- **Professional Registration**: Email verification, strong password validation, terms acceptance

### 🤖 Multi-LLM Support
- **Grok (xAI)**: Full integration with Grok-2 models
- **OpenAI**: GPT-4, GPT-3.5 support
- **Extensible Architecture**: Easy to add new LLM providers
- **Dynamic Switching**: Change providers on the fly
- **Token Tracking**: Automatic usage tracking and billing integration

### 💬 Advanced Chat Features
- Multiple conversations with persistent history
- Context-aware responses (last 10 messages)
- Token consumption tracking per message
- Usage analytics and cost breakdown
- Real-time message updates
- Conversation management (rename, delete, search)

### 👥 User Management & Authentication
- **Registration System**:
  - Email verification with secure tokens
  - Strong password requirements (uppercase, lowercase, number, 8+ chars)
  - Real-time password strength indicator
  - Common password detection
  - Terms and conditions acceptance tracking
- **Authentication**:
  - JWT-based secure authentication
  - Bcrypt password hashing
  - Session management
  - Protected routes
  - Role-based redirects
- **Email System**:
  - Verification emails (24-hour tokens)
  - Welcome emails after activation
  - Password reset infrastructure
  - Professional HTML templates
  - Production-ready for SendGrid/AWS SES

### 💳 Subscription & Billing
- **4 Subscription Tiers**:
  - **Free**: 1,000 tokens/month, basic models
  - **Starter**: 10,000 tokens/month, $9.99/mo
  - **Pro**: 100,000 tokens/month, $29.99/mo
  - **Enterprise**: 1M tokens/month, $99.99/mo
- **Token Management**:
  - Automatic consumption tracking
  - Monthly token resets
  - Token purchase packages
  - Balance monitoring
  - Cost calculation per message
- **Billing System**:
  - Transaction history
  - Invoice generation
  - Payment tracking (Stripe-ready)
  - Usage reports

### 🔐 Role-Based Access Control (RBAC)
- **3 Role Hierarchy**:
  - **User**: Own conversations, messages, and profile
  - **Manager**: Team oversight, analytics, conversation management
  - **Admin**: Full system access, user management, system settings
- **Granular Permissions**: 11 resource types with specific actions
- **Permission Resources**:
  - Users, Conversations, Messages
  - Dashboard, Settings, Billing
  - Tokens, API, Reports, Logs, System
- **Access Control**: Route-based and resource-based permissions

### 📊 Admin Dashboard
- **User Management** (`/dashboard/users`):
  - View all users with pagination and search
  - Edit user details, roles, and status
  - Grant tokens and manage subscriptions
  - View user statistics and activity
  - Suspend/activate accounts
- **Conversation Management** (`/dashboard/conversations`):
  - View all conversations across users
  - Browse conversation messages
  - Delete conversations
  - Search and filter
- **Analytics** (`/dashboard/analytics`):
  - User growth metrics
  - Engagement statistics
  - Active user rates
  - Message and conversation trends
  - Top users ranking
  - System health monitoring

### 🛡️ Enterprise-Grade Security
- **NoSQL Injection Protection**: All MongoDB IDs validated
- **XSS Protection**: Input sanitization with DOMPurify
- **Rate Limiting**: Configurable limits per endpoint
  - Authentication: 5 attempts / 15 minutes
  - Chat: 10 messages / minute
  - API: 100 requests / minute
- **Password Security**:
  - Bcrypt hashing with salt rounds
  - Strong password requirements
  - Common password blocking
  - Sequential character detection
- **Email Verification**: 24-hour secure tokens
- **CORS**: Properly configured
- **Security Headers**: X-Frame-Options, CSP, etc.
- **Comprehensive Logging**: All security events tracked
- **Input Validation**: Strict validation on all inputs

See [SECURITY.md](./SECURITY.md) for detailed security documentation.

### 📈 Usage Tracking & Analytics
- **Per-Message Tracking**:
  - Token consumption (input + output)
  - Cost calculation based on plan
  - Model and provider information
  - Request duration
  - Success/failure status
- **User Analytics**:
  - Total tokens used
  - Total spent
  - Conversation count
  - Message count
  - Usage over time
- **Admin Analytics**:
  - Platform-wide statistics
  - User growth trends
  - Engagement metrics
  - Revenue tracking (ready)

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- MongoDB (local or MongoDB Atlas)
- LLM API keys (Grok, OpenAI, etc.)

### Installation

1. **Clone the repository**
```bash
git clone <your-repo>
cd testcrud
```

2. **Install dependencies**
```bash
npm install
```

3. **Configure environment variables**

Create `.env.local` file:

```bash
# MongoDB
MONGODB_URI="mongodb+srv://username:password@cluster.mongodb.net/"
MONGODB_DB="your-database-name"

# JWT Authentication
JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"

# Email Configuration
EMAIL_FROM="noreply@yourapp.com"
APP_NAME="Your App Name"
APP_URL="http://localhost:3000"

# Email Service (Production - optional)
# SENDGRID_API_KEY="your-sendgrid-api-key"

# LLM API Keys (optional - can configure in Settings UI)
GROK_API_KEY="xai-..."

# CORS (optional - defaults to localhost:3000)
ALLOWED_ORIGIN="http://localhost:3000"
```

**⚠️ IMPORTANT**:
- Never commit `.env.local` to Git!
- Change JWT_SECRET in production
- Use strong, random secrets

4. **Run the development server**
```bash
npm run dev
```

5. **Open the application**

Navigate to [http://localhost:3000](http://localhost:3000)

## 📖 Usage Guide

### Getting Started

#### 1. Register an Account

1. Visit the landing page at `/`
2. Click "Sign Up" button
3. Fill in the registration form:
   - Full name
   - Email address
   - Password (must meet requirements)
   - Confirm password
   - Accept terms and conditions
4. See real-time password strength feedback
5. Submit form
6. Check your email for verification link

#### 2. Verify Your Email

1. Open the verification email (check console in dev mode)
2. Click the verification link
3. You'll be redirected to verification success page
4. Account is now activated
5. Click "Go to Login"

#### 3. Login

1. Visit `/login`
2. Enter email and password
3. Click "Sign In"
4. You'll be redirected based on your role:
   - **Admin/Manager**: Dashboard (`/dashboard`)
   - **User**: Chat interface (`/chat`)

#### 4. Start Chatting

1. **Configure LLM Provider** (if not already configured):
   - Click "⚙️ Settings"
   - Choose a provider (Grok, OpenAI)
   - Enter API key and configure options
   - Click "Save Configuration"

2. **Create Conversation**:
   - Click "+ New" in sidebar
   - Start sending messages
   - Watch your token balance

3. **Monitor Usage**:
   - View remaining tokens after each message
   - Check usage in user profile
   - Upgrade plan if needed

### Admin Features

#### User Management (`/dashboard/users`)

- **View Users**: Paginated list with search
- **Edit User**: Click edit icon to modify:
  - Name, email, role, status
  - Grant tokens
  - Change subscription plan
- **Quick Stats**: Active users, new users, role distribution

#### Conversation Management (`/dashboard/conversations`)

- **View All Conversations**: Across all users
- **View Messages**: Click view icon to see full conversation
- **Delete Conversations**: Remove any conversation
- **Search**: Filter by user or content

#### Analytics (`/dashboard/analytics`)

- **Growth Metrics**:
  - User growth this month
  - Conversation growth
  - Message growth
  - Active user rate
- **Engagement Metrics**:
  - Average messages per user
  - Average conversations per user
  - User vs assistant message ratio
- **Top Users**: Leaderboard of most active users

### Manager Features

Managers have access to:
- Dashboard with team statistics
- View all conversations in their team
- Analytics (excluding financial data)
- Team member management (users only)
- Reports and audit logs

### User Features

Regular users can:
- Create and manage their own conversations
- Send messages within token limits
- View their usage statistics
- Manage profile and preferences
- Purchase additional tokens (when implemented)
- Upgrade subscription plan (when implemented)

## 🏗️ Architecture

### Application Structure

```
Frontend (Next.js App Router)
├── Landing Page (/)
├── Auth Pages
│   ├── Login (/login)
│   ├── Register (/register)
│   ├── Email Verification (/verify-email)
│   └── Resend Verification (/resend-verification)
├── Chat Interface (/chat)
├── Settings (/settings)
└── Admin Dashboard (/dashboard)
    ├── Overview (/dashboard)
    ├── Users (/dashboard/users)
    ├── Conversations (/dashboard/conversations)
    └── Analytics (/dashboard/analytics)

Backend API (Next.js API Routes)
├── Authentication
│   ├── POST /api/auth/register - Create account
│   ├── POST /api/auth/login - Sign in
│   ├── GET /api/auth/verify-email - Verify email
│   └── POST /api/auth/resend-verification - Resend email
├── Chat
│   ├── POST /api/chat - Send message (with token tracking)
│   └── GET /api/messages - Get conversation history
├── Conversations
│   ├── GET /api/conversations - List conversations
│   ├── POST /api/conversations - Create conversation
│   ├── GET /api/conversations/[id] - Get single conversation
│   ├── PUT /api/conversations/[id] - Update conversation
│   └── DELETE /api/conversations/[id] - Delete conversation
├── Admin
│   ├── GET /api/admin/users - List users (paginated)
│   ├── PUT /api/admin/users/[id] - Update user
│   ├── GET /api/admin/conversations - List all conversations
│   ├── GET /api/admin/conversations/[id] - Get conversation
│   ├── DELETE /api/admin/conversations/[id] - Delete conversation
│   └── GET /api/admin/stats - Platform statistics
└── Settings
    ├── GET /api/settings - Get settings
    ├── POST /api/settings - Create setting
    ├── PUT /api/settings/[id] - Update setting
    └── DELETE /api/settings/[id] - Delete setting

Security & Auth Layer
├── JWT Authentication (lib/auth/)
│   ├── session.js - Token creation/verification
│   ├── password.js - Bcrypt hashing
│   ├── middleware.js - Auth middleware
│   └── roles.js - RBAC system
├── Security (lib/security/)
│   ├── validation.js - Input validation
│   ├── sanitize.js - XSS protection
│   ├── rate-limit.js - Rate limiting
│   └── logger.js - Security logging
└── Email (lib/email/)
    └── sender.js - Email templates & sending

Business Logic
├── Subscriptions (lib/subscription/)
│   └── plans.js - Plan definitions & pricing
└── Usage Tracking (lib/usage/)
    └── tracker.js - Token consumption tracking

LLM Providers (lib/llm-providers/)
├── base.js - Base provider interface
├── grok.js - Grok/xAI provider
├── openai.js - OpenAI provider
└── index.js - Provider registry

Database Models (MongoDB/Mongoose)
├── User.js - User accounts & subscriptions
├── Conversation.js - Conversations with embedded messages
├── Usage.js - Usage tracking records
├── Transaction.js - Billing & invoices
└── Settings.js - System settings & LLM configs
```

### Database Schema

#### User Model
```javascript
{
  // Basic Info
  email: String (unique, lowercase, indexed),
  password: String (bcrypt hashed),
  name: String,
  role: "user" | "manager" | "admin",
  status: "active" | "suspended" | "deleted" | "pending_verification",

  // Email Verification
  emailVerified: Boolean,
  emailVerificationToken: String (indexed),
  emailVerificationExpires: Date,

  // Password Reset
  passwordResetToken: String (indexed),
  passwordResetExpires: Date,

  // Subscription & Billing
  subscription: {
    plan: "free" | "starter" | "pro" | "enterprise",
    status: "active" | "cancelled" | "expired" | "past_due",
    startDate: Date,
    endDate: Date,
    stripeCustomerId: String,
    stripeSubscriptionId: String,
    cancelAtPeriodEnd: Boolean
  },

  // Token System
  tokens: {
    balance: Number (default: 1000),
    used: Number,
    limit: Number,
    resetDate: Date
  },

  // Usage Tracking
  totalConversations: Number,
  totalMessages: Number,
  totalTokensUsed: Number,
  totalSpent: Number,

  // Billing Info
  billing: {
    company: String,
    address: Object,
    taxId: String
  },

  // Preferences
  preferences: {
    defaultLLMProvider: String,
    theme: "light" | "dark",
    emailNotifications: Boolean,
    usageAlerts: Boolean
  },

  // Terms
  termsAcceptedAt: Date,
  termsAcceptedVersion: String,

  // Timestamps
  lastLoginAt: Date,
  createdAt: Date,
  updatedAt: Date
}
```

#### Conversation Model
```javascript
{
  userId: ObjectId (ref: User, indexed),
  name: String,
  messages: [
    {
      _id: ObjectId,
      role: "user" | "assistant" | "system",
      content: String,
      timestamp: Date
    }
  ],
  messageCount: Number,
  lastMessageAt: Date,
  createdAt: Date,
  updatedAt: Date
}
```

#### Usage Model
```javascript
{
  userId: ObjectId (ref: User, indexed),
  conversationId: ObjectId (ref: Conversation, indexed),
  type: "message" | "conversation" | "api_call" | "token_purchase",
  tokensUsed: Number,
  tokensInput: Number,
  tokensOutput: Number,
  cost: Number,
  currency: String,
  model: String,
  provider: String,
  requestDuration: Number,
  success: Boolean,
  error: String,
  metadata: Object,
  createdAt: Date
}
```

#### Transaction Model
```javascript
{
  userId: ObjectId (ref: User, indexed),
  type: "subscription" | "token_purchase" | "refund" | "credit" | "adjustment",
  status: "pending" | "completed" | "failed" | "refunded" | "cancelled",
  amount: Number,
  currency: String,
  tokens: Number,
  paymentProvider: "stripe" | "paypal" | "manual" | "credit",
  stripePaymentIntentId: String,
  stripeInvoiceId: String,
  invoiceNumber: String (auto-generated),
  description: String,
  subtotal: Number,
  tax: Number,
  total: Number,
  metadata: Object,
  createdAt: Date,
  updatedAt: Date
}
```

## 🔐 Security Implementation

### Authentication Flow

1. **Registration**:
   - User submits form with validated inputs
   - Password hashed with bcrypt (10 salt rounds)
   - Verification token generated (32-byte hex)
   - User created with `pending_verification` status
   - Verification email sent (24-hour expiration)

2. **Email Verification**:
   - User clicks link with token
   - Token validated and checked for expiration
   - User status changed to `active`
   - Welcome email sent
   - Token deleted from database

3. **Login**:
   - Credentials validated
   - Password verified with bcrypt
   - JWT token created (7-day expiration)
   - User redirected based on role
   - Last login time updated

4. **Authentication Middleware**:
   - JWT token extracted from Authorization header
   - Token verified and decoded
   - User loaded from database
   - User attached to request object
   - Role and permissions checked

### Permission System

```javascript
// Example permissions
PERMISSIONS = {
  users: {
    view_own: ["user", "manager", "admin"],
    view_all: ["manager", "admin"],
    create: ["admin"],
    edit_any: ["manager", "admin"],
    delete: ["admin"],
    change_role: ["admin"]
  },
  conversations: {
    view_own: ["user", "manager", "admin"],
    view_all: ["manager", "admin"],
    create: ["user", "manager", "admin"],
    delete_any: ["manager", "admin"]
  },
  // ... more resources
}

// Usage
if (hasPermission(user.role, 'users', 'edit_any')) {
  // Allow user editing
}
```

### Rate Limiting

```javascript
// Rate limits by endpoint
Auth Endpoints: 5 requests / 15 minutes
Chat Endpoint: 10 requests / minute
API Endpoints: 100 requests / minute
```

### Security Best Practices

- ✅ All passwords hashed with bcrypt
- ✅ JWT tokens with expiration
- ✅ HTTPS required in production
- ✅ CORS properly configured
- ✅ Input validation on all endpoints
- ✅ XSS protection with DOMPurify
- ✅ NoSQL injection prevention
- ✅ Rate limiting on sensitive endpoints
- ✅ Security event logging
- ✅ Email verification required
- ✅ Strong password requirements
- ✅ Secure token generation

## 🛠️ Development

### Adding a New LLM Provider

See existing providers in `lib/llm-providers/` for examples.

1. Create provider class extending `LLMProvider`
2. Implement `chat()` method
3. Implement `validate()` method
4. Implement `getMetadata()` method
5. Register in `lib/llm-providers/index.js`

### Adding New Permissions

1. Add resource and actions to `PERMISSIONS` in `lib/auth/roles.js`
2. Use `hasPermission()` or `requirePermission()` in middleware
3. Update documentation

### Environment Variables Reference

| Variable | Required | Description | Default |
|----------|----------|-------------|---------|
| `MONGODB_URI` | Yes | MongoDB connection string | - |
| `MONGODB_DB` | Yes | Database name | - |
| `JWT_SECRET` | Yes | Secret for JWT signing | - |
| `EMAIL_FROM` | No | From email address | noreply@yourapp.com |
| `APP_NAME` | No | Application name | Your App |
| `APP_URL` | No | Application URL | http://localhost:3000 |
| `GROK_API_KEY` | No | Grok API key | - |
| `ALLOWED_ORIGIN` | No | CORS origin | http://localhost:3000 |
| `SENDGRID_API_KEY` | No | SendGrid key (production) | - |

## 📦 Deployment

### Vercel (Recommended)

1. **Push to GitHub**
```bash
git add .
git commit -m "Deploy application"
git push origin main
```

2. **Deploy to Vercel**
```bash
npm install -g vercel
vercel
```

3. **Configure Environment Variables** in Vercel Dashboard
   - Add all required environment variables
   - Ensure JWT_SECRET is strong and random
   - Update APP_URL to production domain
   - Add email service credentials

4. **Configure MongoDB**
   - Use MongoDB Atlas for production
   - Whitelist Vercel IP addresses
   - Enable connection pooling

### Docker

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

Build and run:
```bash
docker build -t ai-chat-platform .
docker run -p 3000:3000 --env-file .env.local ai-chat-platform
```

### Production Checklist

- [ ] Change JWT_SECRET to strong random value
- [ ] Configure production MongoDB with Atlas
- [ ] Set up email service (SendGrid, AWS SES)
- [ ] Configure CORS for production domain
- [ ] Enable HTTPS/SSL
- [ ] Set up monitoring (Sentry, LogRocket)
- [ ] Configure backup strategy for MongoDB
- [ ] Set up payment processor (Stripe)
- [ ] Review and adjust rate limits
- [ ] Enable security headers
- [ ] Test email delivery
- [ ] Test subscription flows
- [ ] Perform security audit

## 📚 Documentation

### Additional Documentation Files

- **[SECURITY.md](./SECURITY.md)** - Complete security documentation
- **[PRO_FEATURES.md](./PRO_FEATURES.md)** - Subscription, billing, and token system
- **[REGISTRATION_FEATURES.md](./REGISTRATION_FEATURES.md)** - Registration and email verification

### API Documentation

Full API documentation with examples is available in the code comments of each API route.

## 🧪 Testing

### Manual Testing Checklist

#### Authentication
- [ ] Register new account
- [ ] Receive verification email
- [ ] Verify email address
- [ ] Login with verified account
- [ ] Login with unverified account (should show warning)
- [ ] Resend verification email
- [ ] Test password requirements

#### Chat
- [ ] Create conversation
- [ ] Send message
- [ ] View token consumption
- [ ] Rename conversation
- [ ] Delete conversation
- [ ] Switch between conversations

#### Admin Dashboard
- [ ] View all users
- [ ] Edit user details
- [ ] Change user role
- [ ] Grant tokens
- [ ] View all conversations
- [ ] Delete conversations
- [ ] View analytics

#### Security
- [ ] Test rate limiting (send many requests)
- [ ] Test XSS prevention (send `<script>alert(1)</script>`)
- [ ] Test authentication (access protected routes without login)
- [ ] Test RBAC (access admin routes as user)

## 🎯 Roadmap

### Implemented ✅
- [x] User authentication (JWT)
- [x] Email verification
- [x] Role-based access control
- [x] Subscription management
- [x] Token-based billing
- [x] Usage tracking
- [x] Admin dashboard
- [x] User management
- [x] Analytics dashboard

### In Progress 🚧
- [ ] Stripe payment integration
- [ ] Invoice PDF generation
- [ ] Email notification system
- [ ] Usage alerts

### Planned 📋
- [ ] Two-factor authentication (2FA)
- [ ] Password reset flow
- [ ] Social authentication (Google, GitHub)
- [ ] Conversation sharing
- [ ] Export conversations (JSON, Markdown, PDF)
- [ ] Streaming responses
- [ ] Voice input
- [ ] Image attachments
- [ ] Conversation search
- [ ] More LLM providers (Claude, Gemini, Llama)
- [ ] Team/organization support
- [ ] API access for developers
- [ ] Webhooks
- [ ] Advanced analytics
- [ ] Custom branding
- [ ] White-label options

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

### Contribution Guidelines

- Write clear, descriptive commit messages
- Add tests for new features
- Update documentation
- Follow existing code style
- Ensure all tests pass

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

- **Documentation**: See additional .md files in repository
- **Security Issues**: See [SECURITY.md](./SECURITY.md)
- **Bug Reports**: Open an issue on GitHub
- **Feature Requests**: Open an issue with the `enhancement` label
- **Questions**: Open a discussion on GitHub

## 🙏 Acknowledgments

- Next.js team for the amazing framework
- MongoDB for the robust database
- xAI for Grok API access
- OpenAI for GPT models
- Vercel for hosting platform
- All contributors and users

## 📚 Learn More

### Framework & Database
- [Next.js Documentation](https://nextjs.org/docs)
- [Next.js App Router](https://nextjs.org/docs/app)
- [MongoDB Documentation](https://docs.mongodb.com/)
- [Mongoose ODM](https://mongoosejs.com/)

### Security & Authentication
- [JWT.io](https://jwt.io/)
- [bcrypt](https://github.com/kelektiv/node.bcrypt.js)
- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Security Best Practices](./SECURITY.md)

### LLM Providers
- [xAI Grok API](https://docs.x.ai/)
- [OpenAI API](https://platform.openai.com/docs)

### Deployment
- [Vercel Documentation](https://vercel.com/docs)
- [Docker Documentation](https://docs.docker.com/)
- [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)

---

**Built with ❤️ using Next.js, MongoDB, and AI**

**Version**: 1.0.0
**Last Updated**: 2025-11-18
