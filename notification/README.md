# Campus Notification Microservice

Production-ready microservice for managing student notifications. Built with Node.js, Express, PostgreSQL, Redis, and BullMQ.

## 📋 Features

### STAGE 1: REST API
- GET `/notifications` - Fetch notifications with filtering and pagination
- POST `/notifications` - Send single or bulk notifications
- PATCH `/notifications/:id/read` - Mark notification as read
- GET `/notifications/unread-count` - Get unread count (optimized)
- DELETE `/notifications/:id` - Delete notification

### STAGE 2: Database Design
- PostgreSQL with optimized schema
- Single `notifications` table with JSONB metadata support
- Enum types for notification categories

### STAGE 3: Query Optimization
- 5 strategic indexes for fast lookups
- Composite indexes for common query patterns
- Partial indexes for filtering
- JSONB GIN index for metadata searches

### STAGE 4: Performance & Caching
- Redis caching layer with TTL-based expiration
- Cache invalidation on data mutations
- Automatic fallback on cache miss
- Unread count optimization (5-minute cache)

### STAGE 5: Bulk Notification System
- BullMQ async queue for background processing
- Automatic retry with exponential backoff (3 attempts)
- Mock email service integration
- Non-blocking API responses

### STAGE 6: Priority Inbox
- Intelligent priority scoring algorithm
- Weight-based notification types (Placement=3, Result=2, Event=1)
- Recency boost using exponential decay
- Top-N notifications endpoint

## 🚀 Quick Start

### Prerequisites
- Node.js 16+
- PostgreSQL 12+
- Redis 5+

### Installation

1. **Clone and install dependencies:**
```bash
npm install
```

2. **Create `.env` file (copy from `.env.example`):**
```bash
cp .env.example .env
# Edit .env with your database and Redis credentials
```

3. **Run database migration:**
```bash
npm run migrate
```

4. **Seed sample data (optional):**
```bash
npm run seed
```

5. **Start the API server:**
```bash
npm start
```

6. **Start the notification worker (in another terminal):**
```bash
npm run worker
```

## 📚 API Documentation

### Base URL
```
http://localhost:3000/api/v1
```

### Authentication
Include authorization header for protected endpoints:
```
Authorization: Bearer <token>
X-Admin-Token: <admin-token> (for admin operations)
```

---

### 1. Get Notifications

**Endpoint:** `GET /notifications`

**Query Parameters:**
- `limit`: Number of records (default: 20, max: 100)
- `offset`: Pagination offset (default: 0)
- `type`: Filter by type ('Placement', 'Event', 'Result')
- `isRead`: Filter by read status ('true' or 'false')

**Example:**
```bash
curl "http://localhost:3000/api/v1/notifications?limit=10&offset=0&type=Placement&isRead=false"
```

**Response:**
```json
{
  "success": true,
  "data": {
    "notifications": [
      {
        "id": "550e8400-e29b-41d4-a716-446655440000",
        "student_id": 1,
        "type": "Placement",
        "title": "Amazon Placement Drive",
        "message": "Amazon is recruiting for software engineer positions...",
        "is_read": false,
        "created_at": "2024-01-15T10:30:00Z",
        "metadata": { "sender": "admin", "priority": "high" }
      }
    ],
    "pagination": {
      "limit": 10,
      "offset": 0,
      "totalUnread": 5
    }
  },
  "timestamp": "2024-01-15T11:00:00Z"
}
```

---

### 2. Get Unread Count

**Endpoint:** `GET /notifications/unread-count`

**Optimization:** This endpoint is heavily optimized:
- Uses Redis cache (5-minute TTL)
- Falls back to partial index query on cache miss
- Super-fast response time

**Example:**
```bash
curl "http://localhost:3000/api/v1/notifications/unread-count"
```

**Response:**
```json
{
  "success": true,
  "data": {
    "studentId": 1,
    "unreadCount": 12
  },
  "timestamp": "2024-01-15T11:00:00Z"
}
```

---

### 3. Get Priority Inbox (STAGE 6)

**Endpoint:** `GET /notifications/priority`

**Query Parameters:**
- `topN`: Number of top notifications to return (default: 10, max: 50)

**Algorithm:**
- Priority Score = Type Weight × (1 + Recency Boost)
- Type Weights: Placement=3, Result=2, Event=1
- Recency: Exponential decay over 24 hours

**Example:**
```bash
curl "http://localhost:3000/api/v1/notifications/priority?topN=10"
```

**Response:**
```json
{
  "success": true,
  "data": {
    "studentId": 1,
    "topN": 10,
    "notifications": [
      {
        "id": "550e8400-e29b-41d4-a716-446655440000",
        "student_id": 1,
        "type": "Placement",
        "title": "Amazon Placement Drive",
        "message": "...",
        "is_read": false,
        "created_at": "2024-01-15T10:30:00Z",
        "priorityScore": 3.95
      }
    ],
    "message": "Notifications sorted by priority and recency"
  },
  "timestamp": "2024-01-15T11:00:00Z"
}
```

---

### 4. Mark as Read

**Endpoint:** `PATCH /notifications/:id/read`

**Body:**
```json
{
  "studentId": 1
}
```

**Example:**
```bash
curl -X PATCH "http://localhost:3000/api/v1/notifications/550e8400-e29b-41d4-a716-446655440000/read" \
  -H "Content-Type: application/json" \
  -d '{"studentId": 1}'
```

**Response:**
```json
{
  "success": true,
  "data": {
    "notification": {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "is_read": true
    },
    "message": "Notification marked as read"
  },
  "timestamp": "2024-01-15T11:00:00Z"
}
```

---

### 5. Send Notification (STAGE 5)

**Endpoint:** `POST /notifications`

**For Single Notification:**
```json
{
  "studentId": 1,
  "type": "Placement",
  "title": "New Placement Opportunity",
  "message": "Microsoft is recruiting for internship positions.",
  "metadata": {
    "priority": "high",
    "source": "admin"
  }
}
```

**For Bulk Notifications:**
```json
{
  "studentIds": [1, 2, 3, 4, 5],
  "type": "Event",
  "title": "Coding Workshop",
  "message": "Join our workshop on DSA this weekend.",
  "metadata": {
    "eventId": "workshop-001"
  }
}
```

**Example:**
```bash
# Single notification
curl -X POST "http://localhost:3000/api/v1/notifications" \
  -H "Content-Type: application/json" \
  -H "X-Admin-Token: your-admin-token" \
  -d '{
    "studentId": 1,
    "type": "Placement",
    "title": "New Opportunity",
    "message": "Microsoft is recruiting...",
    "metadata": {"priority": "high"}
  }'

# Bulk notifications
curl -X POST "http://localhost:3000/api/v1/notifications" \
  -H "Content-Type: application/json" \
  -H "X-Admin-Token: your-admin-token" \
  -d '{
    "studentIds": [1, 2, 3, 4, 5],
    "type": "Event",
    "title": "Coding Workshop",
    "message": "Join our workshop...",
    "metadata": {"eventId": "workshop-001"}
  }'
```

**Response (with BullMQ queue):**
```json
{
  "success": true,
  "data": {
    "success": true,
    "jobId": 42,
    "message": "Notification queued for processing"
  },
  "timestamp": "2024-01-15T11:00:00Z"
}
```

---

### 6. Delete Notification

**Endpoint:** `DELETE /notifications/:id`

**Body:**
```json
{
  "studentId": 1
}
```

**Example:**
```bash
curl -X DELETE "http://localhost:3000/api/v1/notifications/550e8400-e29b-41d4-a716-446655440000" \
  -H "Content-Type: application/json" \
  -d '{"studentId": 1}'
```

---

### 7. Health Check

**Endpoint:** `GET /health`

**Example:**
```bash
curl "http://localhost:3000/health"
```

**Response:**
```json
{
  "success": true,
  "message": "Notification service is running",
  "environment": "production",
  "timestamp": "2024-01-15T11:00:00Z"
}
```

---

## 🔧 Configuration

### Environment Variables

Create `.env` file with these variables:

```env
# Server
NODE_ENV=development
PORT=3000
CORS_ORIGIN=*

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=notifications_db
DB_USER=postgres
DB_PASSWORD=password
DB_POOL_MIN=5
DB_POOL_MAX=20

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
ENABLE_CACHING=true
CACHE_TTL_NOTIFICATIONS=600
CACHE_TTL_UNREAD_COUNT=300
CACHE_TTL_USER_PREFERENCES=3600

# BullMQ Queue
REDIS_QUEUE_HOST=localhost
REDIS_QUEUE_PORT=6379
ENABLE_QUEUE=true
QUEUE_CONCURRENCY=5
QUEUE_ATTEMPTS=3
QUEUE_BACKOFF_DELAY=5000

# Email (Mock)
ENABLE_EMAIL=false
EMAIL_FROM=noreply@campus.edu

# Authentication
ADMIN_TOKEN=your-secret-admin-token

# Logging
LOG_LEVEL=info
ENABLE_RATE_LIMITING=true

# Pagination
DEFAULT_LIMIT=20
MAX_LIMIT=100
```

---

## 📊 Database Schema

### Notifications Table

```sql
CREATE TABLE notifications (
  id UUID PRIMARY KEY,
  student_id INTEGER NOT NULL,
  type ENUM ('Placement', 'Event', 'Result') NOT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  metadata JSONB
);
```

### Indexes

1. **Composite Index** (Most Common Query)
   ```sql
   idx_notifications_student_is_read (student_id, is_read, created_at DESC)
   ```
   Used for: GET /notifications with filtering

2. **Partial Index** (Unread Optimization)
   ```sql
   idx_notifications_student_unread (student_id, created_at DESC) WHERE is_read = FALSE
   ```
   Used for: GET /notifications/unread-count

3. **Type Filter Index**
   ```sql
   idx_notifications_student_type (student_id, type, created_at DESC)
   ```
   Used for: GET /notifications?type=Placement

4. **Timestamp Index** (Analytics)
   ```sql
   idx_notifications_created_at (created_at DESC)
   ```

5. **JSONB Index** (Metadata Search)
   ```sql
   idx_notifications_metadata USING GIN (metadata)
   ```

---

## 🏗️ Architecture

### Project Structure

```
notification/
├── server.js                      # Express app entry point
├── package.json                   # Dependencies
├── .env.example                   # Configuration template
├── schema.sql                     # Database schema
│
├── src/
│   ├── config/
│   │   ├── database.js           # PostgreSQL connection pool
│   │   ├── redis.js              # Redis cache client
│   │   └── bullQueue.js          # BullMQ queue setup
│   │
│   ├── models/
│   │   └── notificationModel.js  # Data access layer (15+ methods)
│   │
│   ├── services/
│   │   └── notificationService.js # Business logic (all 6 stages)
│   │
│   ├── controllers/
│   │   └── notificationController.js # HTTP handlers (6 endpoints)
│   │
│   ├── routes/
│   │   └── notificationRoutes.js  # API route definitions
│   │
│   ├── queue/
│   │   └── notificationWorker.js  # BullMQ worker process
│   │
│   ├── middleware/
│   │   └── authMiddleware.js     # Authentication & authorization
│   │
│   └── utils/
│       ├── errorHandler.js       # Error handling
│       ├── validation.js         # Request validation (Joi)
│       └── logger.js             # Logging utility
│
├── scripts/
│   ├── migrate.js                # Database migration
│   └── seed.js                   # Sample data seeding
│
└── README.md                      # This file
```

### Architecture Layers

```
HTTP Request
    ↓
[Routes] - Defines endpoints
    ↓
[Controllers] - Handles HTTP logic
    ↓
[Services] - Business logic + caching
    ↓
[Models] - Database queries
    ↓
[Database/Cache] - PostgreSQL + Redis
```

---

## 🚀 Performance Optimizations

### STAGE 4: Caching Strategy

| Resource | TTL | Strategy |
|----------|-----|----------|
| Unread Count | 5 min | Partial index + Redis |
| Notifications | 10 min | Composite index + Redis |
| User Preferences | 1 hour | Configuration + Redis |

### STAGE 3: Query Optimization

- **Composite Indexes**: Match query WHERE clauses exactly
- **Partial Indexes**: Only index unread notifications
- **JSONB Index**: Fast metadata searches
- **LIMIT + OFFSET**: Pagination for large result sets

### STAGE 5: Async Processing

- Non-blocking API responses
- Background job queue (BullMQ)
- Automatic retry with exponential backoff
- Mock email service for demos

---

## 📈 Load Testing

### Estimated Capacity

- **Requests/sec**: 1,000+ (with caching)
- **Database Connections**: 5-20 (configurable pool)
- **Cache Hit Rate**: 80-90%
- **Average Latency**: 50-150ms

### Load Test Example

```bash
# Using Apache Bench
ab -n 1000 -c 10 http://localhost:3000/api/v1/notifications

# Using wrk
wrk -t4 -c100 -d30s http://localhost:3000/api/v1/notifications
```

---

## 🧪 Testing

### Run Tests

```bash
# Unit tests
npm test

# Integration tests
npm run test:integration

# Load tests
npm run test:load
```

### Manual Testing with curl

```bash
# Get notifications
curl http://localhost:3000/api/v1/notifications

# Get unread count
curl http://localhost:3000/api/v1/notifications/unread-count

# Get priority inbox
curl "http://localhost:3000/api/v1/notifications/priority?topN=10"

# Create notification (requires admin token)
curl -X POST http://localhost:3000/api/v1/notifications \
  -H "Content-Type: application/json" \
  -H "X-Admin-Token: your-admin-token" \
  -d '{"studentId":1,"type":"Placement","title":"Test","message":"Test message"}'

# Mark as read
curl -X PATCH http://localhost:3000/api/v1/notifications/[id]/read \
  -H "Content-Type: application/json" \
  -d '{"studentId":1}'
```

---

## 🐛 Troubleshooting

### Database Connection Failed
```
Solution: Check DB_HOST, DB_PORT, and credentials in .env
```

### Redis Connection Failed
```
Solution: Check REDIS_HOST and REDIS_PORT
Set ENABLE_CACHING=false to disable caching temporarily
```

### Worker Not Processing Jobs
```
Solution: Check that npm run worker is running
Check BullMQ queue configuration in .env
```

### Slow Queries
```
Solution: Check PostgreSQL slow_log (>1000ms logged automatically)
Ensure indexes are created: npm run migrate
Consider increasing DB_POOL_MAX
```

---

## 📝 Scripts

```bash
# Start development server
npm run dev

# Start production server
npm start

# Run notification worker
npm run worker

# Database migration
npm run migrate

# Seed sample data
npm run seed

# Run tests
npm test
```

---

## 📄 License

MIT

---

## 🤝 Contributing

1. Create a feature branch
2. Make your changes
3. Add tests
4. Submit a pull request

---

## 📞 Support

For issues and questions:
1. Check troubleshooting section
2. Review logs in `/logs` directory
3. Check environment configuration
