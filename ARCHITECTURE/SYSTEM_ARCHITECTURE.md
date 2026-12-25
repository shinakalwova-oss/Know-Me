# Know-Me System Architecture

## 🏗️ Overall Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    FRONTEND LAYER                                │
│                  (HTML/CSS/JavaScript)                           │
│            Hosted on: Netlify (FREE) or GitHub Pages             │
│                                                                   │
│  - Login/Sign Up                                                 │
│  - User Profile Management                                       │
│  - Discover Matches                                              │
│  - Karaoke Module                                                │
│  - Messages & Chat                                               │
│  - Call Requests                                                 │
└────────────────────────┬────────────────────────────────────────┘
						 │
						 │ HTTPS APIs
						 │
		┌────────────────┼────────────────┐
		│                │                │
┌───────▼──────┐  ┌──────▼─────┐  ┌──────▼─────┐
│  Firebase    │  │  Firebase  │  │  Firebase  │
│  Auth        │  │  Realtime  │  │  Storage   │
│              │  │  Database  │  │            │
│ - Login      │  │            │  │ - Photos   │
│ - Sign Up    │  │ - Users    │  │ - Videos   │
│ - Passwords  │  │ - Profiles │  │ - Karaoke  │
│ - Tokens     │  │ - Messages │  │   Clips    │
└──────────────┘  │ - Matches  │  └────────────┘
				  │ - Calls    │
				  │ - Karaoke  │
				  └────────────┘
						 │
		┌────────────────┼────────────────┐
		│                │                │
		│          PAID SERVICES          │
		│          (When Ready)           │
		│                │                │
  ┌─────▼─────┐    ┌────▼────┐    ┌──────▼─────┐
  │  Twilio   │    │  Stripe  │    │  SendGrid  │
  │  WebRTC   │    │ Payments │    │   Email    │
  │           │    │          │    │            │
  │ Video/    │    │ - Billing│    │ - Welcome  │
  │ Audio     │    │ - Subs   │    │ - Reset    │
  │ Calls     │    │ - Charges│    │ - Confirm  │
  └───────────┘    └──────────┘    └────────────┘
```

## 🔄 Data Flow Diagrams

### **User Sign Up Flow**
```
User fills form
	 ↓
Submit to Firebase Auth
	 ↓
Firebase creates user account
	 ↓
Save profile to Realtime Database
	 ↓
Return JWT token
	 ↓
Save token to device (localStorage/sessionStorage)
	 ↓
Redirect to discover page
	 ↓
User can start finding matches ✅
```

### **User Login Flow**
```
User enters email/password
	 ↓
Submit to Firebase Auth
	 ↓
Firebase validates credentials
	 ↓
Return JWT token
	 ↓
Check "Remember me" checkbox?
	 ├─ YES: Save token to localStorage (persist on phone)
	 └─ NO: Save to sessionStorage (clear on close)
	 ↓
Auto-login next time ✅
```

### **Matching Algorithm Flow**
```
User A views discover page
	 ↓
Frontend fetches all users from Database
	 ↓
Backend filters by:
   - Location (within X miles)
   - Age range (user preferences)
   - Language match
   - Interests overlap
   - Not already matched
   - Not blocked/reported
	 ↓
Sort by compatibility score
	 ↓
Display top 3 matches
	 ↓
User swipes/calls
	 ↓
Match notification to other user ✅
```

### **Call Request Flow**
```
User A clicks "Request Call"
	 ↓
Create call request in Database
	 ↓
Send notification to User B
	 ↓
User B receives notification
	 ├─ Accepts: Trigger Twilio connection
	 └─ Declines: Delete request
	 ↓
If accepted: Establish WebRTC connection
	 ↓
Real-time video/audio (Twilio/Agora)
	 ↓
Call ends: Save call history
	 ↓
Show "Keep talking?" prompt ✅
```

## 📊 Database Schema

### **Firebase Realtime Database Structure**

```
know-me/
├── users/
│   ├── {userId}/
│   │   ├── email: "user@example.com"
│   │   ├── displayName: "Maya"
│   │   ├── age: 28
│   │   ├── gender: "female"
│   │   ├── location: { lat: 38.7223, lng: -9.1393 }
│   │   ├── city: "Lisbon"
│   │   ├── languages: ["English", "Portuguese"]
│   │   ├── bio: "Love music and travel"
│   │   ├── interests: ["Music", "Travel", "Coffee"]
│   │   ├── photoURL: "gs://bucket/users/userId/photo.jpg"
│   │   ├── preferences: {
│   │   │   ├── ageMin: 25
│   │   │   ├── ageMax: 35
│   │   │   ├── maxDistance: 50
│   │   │   ├── interestedIn: "everyone" // or "male", "female"
│   │   │   └── languages: ["English"]
│   │   ├── verificationStatus: "verified" // or "pending"
│   │   ├── lastActive: 1701422400000
│   │   ├── createdAt: 1700000000000
│   │   └── isActive: true
│   │
│   └── {userId2}/
│       └── (same structure)
│
├── matches/
│   ├── {matchId}/
│   │   ├── user1Id: "userId1"
│   │   ├── user2Id: "userId2"
│   │   ├── status: "pending" // or "accepted", "rejected"
│   │   ├── matchPercentage: 87
│   │   ├── matchReasons: ["Both love music", "Same language"]
│   │   ├── createdAt: 1701422400000
│   │   └── mutualLike: false
│
├── callRequests/
│   ├── {requestId}/
│   │   ├── fromUserId: "userId1"
│   │   ├── toUserId: "userId2"
│   │   ├── status: "pending" // or "accepted", "declined"
│   │   ├── requestTime: 1701422400000
│   │   ├── expiresAt: 1701422700000
│   │   └── callType: "voice" // or "video"
│
├── calls/
│   ├── {callId}/
│   │   ├── user1Id: "userId1"
│   │   ├── user2Id: "userId2"
│   │   ├── startTime: 1701422400000
│   │   ├── endTime: 1701422700000
│   │   ├── duration: 300 (seconds)
│   │   ├── recordingURL: "gs://bucket/calls/callId/recording.mp4"
│   │   └── quality: "good" // quality rating
│
├── messages/
│   ├── {matchId}/
│   │   ├── {messageId}/
│   │   │   ├── fromUserId: "userId1"
│   │   │   ├── text: "Hi! How are you?"
│   │   │   ├── timestamp: 1701422400000
│   │   │   ├── read: false
│   │   │   └── attachmentURL: null
│   │   │
│   │   └── {messageId2}/
│   │       └── (same structure)
│
├── karaoke/
│   ├── performances/
│   │   ├── {performanceId}/
│   │   │   ├── userId: "userId1"
│   │   │   ├── songName: "Bohemian Rhapsody"
│   │   │   ├── artist: "Queen"
│   │   │   ├── score: 8750
│   │   │   ├── recordingURL: "gs://bucket/karaoke/perfId/recording.mp4"
│   │   │   ├── timestamp: 1701422400000
│   │   │   └── reactions: { "🔥": 5, "❤️": 10, "⭐": 8 }
│   │   │
│   │   └── {performanceId2}/
│   │       └── (same structure)
│   │
│   └── leaderboard/
│       ├── global/
│       │   ├── {userId}/
│       │   │   ├── totalScore: 125000
│       │   │   ├── performances: 15
│       │   │   └── rank: 1
│       │   └── {userId2}/
│       │       └── (same)
│       │
│       └── monthly/
│           └── (same as global)
│
├── blocks/
│   ├── {userId}/
│   │   ├── blockedUserIds: ["userId2", "userId3"]
│   │   └── reports: [
│   │       {
│   │         "reportedUserId": "userId2",
│   │         "reason": "Inappropriate behavior",
│   │         "timestamp": 1701422400000
│   │       }
│   │     ]
│
└── notifications/
	├── {userId}/
	│   ├── {notificationId}/
	│   │   ├── type: "call_request" // or "match", "message"
	│   │   ├── fromUserId: "userId1"
	│   │   ├── message: "Maya requested a call"
	│   │   ├── timestamp: 1701422400000
	│   │   ├── read: false
	│   │   └── actionURL: "/calls/request/requestId"
	│   │
	│   └── {notificationId2}/
	│       └── (same structure)
```

## 🔐 Security Rules

### **Firebase Realtime Database Security Rules**

```json
{
  "rules": {
	"users": {
	  "$uid": {
		".read": "auth.uid == $uid || root.child('users').child(auth.uid).child('connections').child($uid).exists()",
		".write": "auth.uid == $uid",
		".validate": "newData.hasChildren(['displayName', 'email', 'age', 'city'])"
	  }
	},
	"matches": {
	  "$matchId": {
		".read": "root.child('matches').child($matchId).child('user1Id').val() == auth.uid || root.child('matches').child($matchId).child('user2Id').val() == auth.uid",
		".write": "root.child('matches').child($matchId).child('user1Id').val() == auth.uid || root.child('matches').child($matchId).child('user2Id').val() == auth.uid"
	  }
	},
	"messages": {
	  "$matchId": {
		".read": "root.child('matches').child($matchId).child('user1Id').val() == auth.uid || root.child('matches').child($matchId).child('user2Id').val() == auth.uid",
		".write": "root.child('matches').child($matchId).child('user1Id').val() == auth.uid || root.child('matches').child($matchId).child('user2Id').val() == auth.uid"
	  }
	},
	"blocks": {
	  "$uid": {
		".read": "auth.uid == $uid",
		".write": "auth.uid == $uid"
	  }
	}
  }
}
```

## 🔗 API Endpoints (Frontend to Firebase)

### **Authentication**
```
POST /auth/signup
  - email, password, displayName, age, city, language
  → Returns: { userId, token, user }

POST /auth/login
  - email, password
  → Returns: { userId, token, user }

POST /auth/logout
  → Returns: { success: true }

POST /auth/reset-password
  - email
  → Returns: { success: true }
```

### **User Profile**
```
GET /users/{userId}
  → Returns: User object with all fields

PUT /users/{userId}
  - displayName, age, bio, interests, photoURL, etc.
  → Returns: Updated user object

GET /users/{userId}/preferences
  → Returns: Matching preferences

PUT /users/{userId}/preferences
  - ageMin, ageMax, maxDistance, interestedIn
  → Returns: Updated preferences
```

### **Matching**
```
GET /matches/suggestions
  - Query params: limit=10, offset=0
  → Returns: Array of suggested matches

POST /matches/create
  - userId
  → Returns: Match object with match percentage

GET /matches/my-matches
  → Returns: Array of user's matches

PUT /matches/{matchId}/status
  - status: "accepted" | "rejected" | "blocked"
  → Returns: Updated match
```

### **Call Requests**
```
POST /calls/request
  - recipientId, callType: "voice" | "video"
  → Returns: Call request object

POST /calls/request/{requestId}/accept
  → Returns: Call object with Twilio token

POST /calls/request/{requestId}/decline
  → Returns: { success: true }

GET /calls/active
  → Returns: Current active calls

POST /calls/{callId}/end
  - duration, quality
  → Returns: Call history entry
```

### **Messages**
```
POST /messages/{matchId}/send
  - text, attachmentURL (optional)
  → Returns: Message object

GET /messages/{matchId}
  - Query params: limit=50, offset=0
  → Returns: Array of messages

PUT /messages/{messageId}/read
  → Returns: { success: true }

GET /messages/unread
  → Returns: Unread message count
```

### **Karaoke**
```
POST /karaoke/performances
  - songName, artist, score, recordingURL
  → Returns: Performance object

GET /karaoke/performances/{userId}
  → Returns: User's performance history

GET /karaoke/leaderboard
  - Query params: timeframe: "global" | "monthly", limit=10
  → Returns: Leaderboard entries

POST /karaoke/reactions
  - performanceId, reaction: "🔥" | "❤️" | "⭐" | "👏" | "😂"
  → Returns: Updated reactions count
```

## 🛡️ Authentication & Authorization

### **Firebase Auth**
- Email/Password authentication
- JWT tokens (automatically managed)
- Token refresh on expiry
- Secure password storage with bcrypt

### **Authorization Levels**
1. **Public**: Login page, sign-up page
2. **User**: Profile, discover, messages (authenticated only)
3. **Private**: Own profile data only (UID validation)
4. **Admin**: Moderation, reports, blocks (future)

## 📱 Mobile/Web Compatibility

### **Token Storage**
- **Web Browser**:
  - localStorage: "remember me" enabled
  - sessionStorage: "remember me" disabled

- **Mobile App** (future):
  - Secure Enclave (iOS)
  - Keystore (Android)
  - Or: SQLite encrypted database

### **Local Data**
```
localStorage/Device Storage:
- auth_token
- user_id
- user_preferences
- last_matches_viewed
- draft_messages
- notification_settings
```

## 🚀 Deployment Architecture

### **Frontend**
- **Hosting**: Netlify or GitHub Pages (FREE)
- **Domain**: Custom domain ($12/year)
- **CDN**: Automatic (Netlify/GitHub)
- **SSL**: Free Let's Encrypt

### **Backend**
- **Firebase Hosting**: FREE for static assets
- **Firebase Functions**: First 125k invocations/month FREE
- **Firebase Realtime DB**: 100 concurrent connections FREE

### **Storage**
- **Firebase Storage**: 5GB FREE tier
- **Photo/Video**: Compressed before upload

### **Scaling Path**
```
Phase 1 (MVP): All FREE Firebase
				↓
Phase 2 (100 users): Still FREE Firebase
				↓
Phase 3 (1000 users): $20-50/month Firebase
				↓
Phase 4 (10k+ users): Consider migration to:
					 - Supabase + RDS
					 - Custom Node.js backend
					 - Kubernetes cluster
```

## 📊 Monitoring & Analytics

### **Firebase Analytics** (FREE)
- User events tracking
- Crash reporting
- Performance monitoring
- Real-time user activity

### **Custom Metrics**
- Match success rate
- Call completion rate
- Message response time
- Karaoke participation

## 🔄 Real-Time Features

### **Firebase Realtime Database**
- Real-time message delivery
- Live call notifications
- Instant match notifications
- Presence tracking (online/offline)

### **Firebase Cloud Messaging** (FREE)
- Push notifications
- Call incoming alerts
- Match notifications
- Message alerts

## 🎥 Video/Audio Infrastructure (Paid)

### **Option 1: Twilio Programmable Video** ($0.01-0.03/min)
- Reliable, enterprise-grade
- Group video support
- Recording built-in

### **Option 2: Agora** ($0.0056/min)
- Cheaper
- Better for emerging markets
- Good performance

### **Option 3: Daily.co** ($0.0015/min + $5000 setup)
- Cheapest per-minute
- Developer friendly
- Monthly cap option

## 📈 Projected Costs

### **MVP Phase (< 100 users)**
```
Netlify Frontend:          $0
Firebase Auth:             $0
Firebase Database:         $0
Firebase Storage:          $0
Firebase Hosting:          $0
Domain:                    $1/month
Video Calls (10/day):      $5-30/month
─────────────────────────────────
TOTAL:                     $6-31/month ✅
```

### **Growth Phase (1,000 users)**
```
Netlify Frontend:          $0
Firebase (scaled):         $20-50/month
Video Calls (100/day):     $60-300/month
Email Service (SendGrid):  $10-30/month
─────────────────────────────────
TOTAL:                     $90-380/month
```

### **Scale Phase (10,000+ users)**
```
Database (Custom RDS):     $100-300/month
Video Infrastructure:      $500-5000/month (depends on usage)
Servers:                   $200-500/month
Email:                     $20-50/month
CDN/Bandwidth:             $50-200/month
─────────────────────────────────
TOTAL:                     $870-6050/month
(Can be offset with premium features/subscriptions)
```

---

## ✅ Implementation Phases

### **Phase 1: Foundation (Week 1)**
- Firebase setup ✅
- Authentication (login/signup) ✅
- User profiles ✅
- Database schema ✅

### **Phase 2: Matching (Week 2)**
- Matching algorithm ✅
- Discover page ✅
- Match notifications ✅
- Match history ✅

### **Phase 3: Messaging & Calls (Week 3)**
- Real-time messaging ✅
- Call requests ✅
- Twilio integration ✅
- Call history ✅

### **Phase 4: Karaoke (Week 4)**
- Performance scoring ✅
- Leaderboard ✅
- Recording storage ✅
- Reactions ✅

### **Phase 5: Polish & Launch (Week 5)**
- Testing & QA ✅
- Performance optimization ✅
- Security audit ✅
- Deployment ✅

---

**Version**: 1.0  
**Last Updated**: 2026-12-01  
**Status**: Architecture Finalized
