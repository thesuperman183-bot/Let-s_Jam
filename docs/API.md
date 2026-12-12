# API Documentation for Let's Jam

All endpoints use HTTP POST for mutations, GET for retrievals.

## BASE URL

`VITE_API_URL` environment variable (default: `http://localhost:3001`)

## ENDPOINTS

### 1. Players

#### POST /api/players
Create a new player record.

**Request Body:**
```json
{
  "name": "Aditya Kumar",
  "email": "aditya@example.com",
  "avatarUrl": "https://example.com/avatar.jpg",
  "socialHandle": "@aditya_ai"
}
```

**Response:**
```json
{
  "id": "player_1234567890",
  "name": "Aditya Kumar",
  "avatarUrl": "https://example.com/avatar.jpg",
  "socialHandle": "@aditya_ai",
  "createdAt": "2026-12-12T10:30:00Z"
}
```

---

#### POST /api/results
Submit game results.

**Request Body:**
```json
{
  "playerId": "player_1234567890",
  "score": 8500,
  "levelReached": 4,
  "maxLevel": 5,
  "rarity": "UNIQUE",
  "timestamp": "2026-12-12T11:45:00Z"
}
```

**Response:**
```json
{
  "id": "result_9876543210",
  "playerId": "player_1234567890",
  "score": 8500,
  "levelReached": 4,
  "maxLevel": 5,
  "rarity": "UNIQUE",
  "timestamp": "2026-12-12T11:45:00Z"
}
```

---

#### GET /api/results/:id
Retrieve a specific result.

**Response:**
```json
{
  "id": "result_9876543210",
  "playerId": "player_1234567890",
  "playerName": "Aditya Kumar",
  "score": 8500,
  "levelReached": 4,
  "maxLevel": 5,
  "rarity": "UNIQUE",
  "timestamp": "2026-12-12T11:45:00Z",
  "createdAt": "2026-12-12T11:45:00Z"
}
```

---

### 2. Challenges

#### POST /api/challenges
Create a challenge for friends to play.

**Request Body:**
```json
{
  "originatorId": "result_9876543210",
  "originatorName": "Aditya Kumar",
  "originatorScore": 8500,
  "message": "Can you beat Aditya's score?"
}
```

**Response:**
```json
{
  "id": "challenge_abc123def456",
  "url": "https://jammie.ai/play?c=abc123def456",
  "originatorId": "result_9876543210",
  "originatorName": "Aditya Kumar",
  "originatorScore": 8500,
  "message": "Can you beat Aditya's score?",
  "createdAt": "2026-12-12T11:50:00Z"
}
```

---

#### GET /api/challenges/:id
Retrieve a challenge by ID.

**Response:**
```json
{
  "id": "challenge_abc123def456",
  "url": "https://jammie.ai/play?c=abc123def456",
  "originatorId": "result_9876543210",
  "originatorName": "Aditya Kumar",
  "originatorScore": 8500,
  "message": "Can you beat Aditya's score?",
  "createdAt": "2026-12-12T11:50:00Z",
  "isActive": true
}
```

---

### 3. Leaderboard

#### GET /api/leaderboard
Get top scores (for display).

**Query Parameters:**
- `limit`: Number of results to return (default: 10, max: 50)
- `includeScore`: Include score in response (default: true)

**Response:**
```json
{
  "results": [
    {
      "id": "result_9876543210",
      "playerId": "player_1234567890",
      "playerName": "Aditya Kumar",
      "score": 8500,
      "levelReached": 4
    },
    {
      "id": "result_1111111111",
      "playerId": "player_2222222222",
      "playerName": "Sara Chen",
      "score": 9200,
      "levelReached": 5,
      "rarity": "GOLD"
    }
  ]
}
```

---

### 4. Waitlist

#### POST /api/waitlist
Submit email to waitlist.

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Welcome to the Jammie waitlist!",
  "submittedAt": "2026-12-12T12:00:00Z"
}
```

---

## MOCK ADAPTER CONTRACT

When backend is unavailable, the mock adapter must return responses matching these structures. For operations that cannot be performed locally (like creating a challenge URL), return appropriate error codes or cached data if available.
