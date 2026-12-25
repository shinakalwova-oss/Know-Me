# Firebase Setup Guide for Know-Me

## 🚀 Quick Start (5 Minutes)

### **Step 1: Create Firebase Project**

1. Go to [firebase.google.com](https://firebase.google.com)
2. Click "Get Started" or "Go to Console"
3. Click "Create a project"
4. Enter project name: `know-me-dating`
5. Choose region: (closest to your users)
6. Click "Create project"
7. Wait for provisioning (1-2 minutes)

### **Step 2: Enable Services**

In Firebase Console:

**Authentication:**
- Go to "Build" → "Authentication"
- Click "Get Started"
- Enable "Email/Password"
- Enable "Google" (optional)
- Save

**Realtime Database:**
- Go to "Build" → "Realtime Database"
- Click "Create Database"
- Choose region (same as project)
- Select "Start in test mode" (we'll secure it later)
- Click "Enable"

**Storage:**
- Go to "Build" → "Storage"
- Click "Get Started"
- Accept defaults
- Click "Done"

### **Step 3: Get Configuration**

In Firebase Console:

1. Click "Project Settings" (gear icon)
2. Go to "Your Apps"
3. Click "Web" icon to add app
4. Register app as `know-me-web`
5. Copy the Firebase config:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "your-project.firebaseapp.com",
  databaseURL: "https://your-project.firebaseio.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

**Save this! You'll need it next.**

---

## 🔧 Backend Setup

### **Create `firebase-config.js`**

```javascript
// Know-Me/firebase-config.js

export const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "your-project.firebaseapp.com",
  databaseURL: "https://your-project.firebaseio.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};

// Initialize Firebase
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getDatabase } from "firebase/database";
import { getStorage } from "firebase/storage";

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const database = getDatabase(app);
export const storage = getStorage(app);

export default app;
```

### **Create `firebase-services.js`** (Core Functions)

```javascript
// Know-Me/firebase-services.js

import { auth, database, storage } from './firebase-config.js';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged
} from 'firebase/auth';
import {
  ref,
  set,
  get,
  update,
  query,
  orderByChild,
  limitToLast,
  onValue
} from 'firebase/database';
import { ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage';

// ==================== AUTHENTICATION ====================

export const signUp = async (email, password, userData) => {
  try {
	const userCred = await createUserWithEmailAndPassword(auth, email, password);
	const userId = userCred.user.uid;

	// Save user profile
	await set(ref(database, `users/${userId}`), {
	  ...userData,
	  email,
	  userId,
	  createdAt: Date.now(),
	  lastActive: Date.now(),
	  isActive: true,
	  verificationStatus: 'pending'
	});

	return { userId, user: userCred.user };
  } catch (error) {
	console.error('Sign up error:', error);
	throw error;
  }
};

export const login = async (email, password) => {
  try {
	const userCred = await signInWithEmailAndPassword(auth, email, password);
	const userId = userCred.user.uid;

	// Update last active
	await update(ref(database, `users/${userId}`), {
	  lastActive: Date.now(),
	  isActive: true
	});

	return { userId, user: userCred.user };
  } catch (error) {
	console.error('Login error:', error);
	throw error;
  }
};

export const logout = async () => {
  try {
	await signOut(auth);
	return { success: true };
  } catch (error) {
	console.error('Logout error:', error);
	throw error;
  }
};

export const resetPassword = async (email) => {
  try {
	await sendPasswordResetEmail(auth, email);
	return { success: true };
  } catch (error) {
	console.error('Reset password error:', error);
	throw error;
  }
};

export const watchAuthState = (callback) => {
  return onAuthStateChanged(auth, callback);
};

// ==================== USER PROFILE ====================

export const getUserProfile = async (userId) => {
  try {
	const snapshot = await get(ref(database, `users/${userId}`));
	return snapshot.val();
  } catch (error) {
	console.error('Get user error:', error);
	throw error;
  }
};

export const updateUserProfile = async (userId, updates) => {
  try {
	await update(ref(database, `users/${userId}`), updates);
	return { success: true };
  } catch (error) {
	console.error('Update user error:', error);
	throw error;
  }
};

export const getUserPreferences = async (userId) => {
  try {
	const snapshot = await get(ref(database, `users/${userId}/preferences`));
	return snapshot.val() || {};
  } catch (error) {
	console.error('Get preferences error:', error);
	throw error;
  }
};

export const setUserPreferences = async (userId, preferences) => {
  try {
	await set(ref(database, `users/${userId}/preferences`), preferences);
	return { success: true };
  } catch (error) {
	console.error('Set preferences error:', error);
	throw error;
  }
};

// ==================== MATCHING ====================

export const getSuggestedMatches = async (userId, limit = 10) => {
  try {
	// Get current user
	const currentUser = await getUserProfile(userId);

	// Get all users
	const usersSnapshot = await get(ref(database, 'users'));
	const users = usersSnapshot.val() || {};

	// Filter and calculate compatibility
	const matches = [];
	for (const [uid, user] of Object.entries(users)) {
	  if (uid === userId) continue;
	  if (user.blocked?.includes(userId)) continue;

	  // Calculate match percentage
	  const matchScore = calculateMatchScore(currentUser, user);

	  matches.push({
		userId: uid,
		user,
		matchPercentage: matchScore,
		timestamp: Date.now()
	  });
	}

	// Sort by match score
	return matches
	  .sort((a, b) => b.matchPercentage - a.matchPercentage)
	  .slice(0, limit);
  } catch (error) {
	console.error('Get matches error:', error);
	throw error;
  }
};

const calculateMatchScore = (user1, user2) => {
  let score = 0;

  // Age preference (20 points max)
  const pref1 = user1.preferences || {};
  const pref2 = user2.preferences || {};

  if (user2.age >= pref1.ageMin && user2.age <= pref1.ageMax) score += 20;
  if (user1.age >= pref2.ageMin && user1.age <= pref2.ageMax) score += 20;

  // Location (20 points max)
  const distance = calculateDistance(
	user1.location?.lat, user1.location?.lng,
	user2.location?.lat, user2.location?.lng
  );
  if (distance <= (pref1.maxDistance || 50)) score += 15;
  if (distance <= (pref2.maxDistance || 50)) score += 15;

  // Language match (20 points max)
  const sharedLanguages = (user1.languages || []).filter(
	lang => (user2.languages || []).includes(lang)
  );
  if (sharedLanguages.length > 0) score += 20;

  // Interests overlap (20 points max)
  const sharedInterests = (user1.interests || []).filter(
	interest => (user2.interests || []).includes(interest)
  );
  score += Math.min(sharedInterests.length * 5, 20);

  return Math.min(score, 100);
};

const calculateDistance = (lat1, lon1, lat2, lon2) => {
  // Haversine formula
  const R = 3959; // Earth's radius in miles
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
			Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
			Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
};

export const createMatch = async (userId1, userId2, matchPercentage) => {
  try {
	const matchId = `${userId1}_${userId2}`;
	await set(ref(database, `matches/${matchId}`), {
	  user1Id: userId1,
	  user2Id: userId2,
	  status: 'pending',
	  matchPercentage,
	  createdAt: Date.now(),
	  mutualLike: false
	});
	return { matchId, matchPercentage };
  } catch (error) {
	console.error('Create match error:', error);
	throw error;
  }
};

// ==================== CALL REQUESTS ====================

export const sendCallRequest = async (fromUserId, toUserId, callType = 'video') => {
  try {
	const requestId = `${fromUserId}_${Date.now()}`;
	await set(ref(database, `callRequests/${requestId}`), {
	  fromUserId,
	  toUserId,
	  callType,
	  status: 'pending',
	  requestTime: Date.now(),
	  expiresAt: Date.now() + 60000 // 1 minute expiry
	});
	return { requestId };
  } catch (error) {
	console.error('Send call request error:', error);
	throw error;
  }
};

export const acceptCallRequest = async (requestId, fromUserId, toUserId) => {
  try {
	const callId = `call_${Date.now()}`;

	// Update request status
	await update(ref(database, `callRequests/${requestId}`), {
	  status: 'accepted'
	});

	// Create call entry
	await set(ref(database, `calls/${callId}`), {
	  user1Id: fromUserId,
	  user2Id: toUserId,
	  startTime: Date.now(),
	  status: 'active',
	  quality: null
	});

	return { callId };
  } catch (error) {
	console.error('Accept call error:', error);
	throw error;
  }
};

export const declineCallRequest = async (requestId) => {
  try {
	await update(ref(database, `callRequests/${requestId}`), {
	  status: 'declined'
	});
	return { success: true };
  } catch (error) {
	console.error('Decline call error:', error);
	throw error;
  }
};

export const endCall = async (callId, duration, quality) => {
  try {
	await update(ref(database, `calls/${callId}`), {
	  status: 'ended',
	  endTime: Date.now(),
	  duration,
	  quality
	});
	return { success: true };
  } catch (error) {
	console.error('End call error:', error);
	throw error;
  }
};

// ==================== MESSAGES ====================

export const sendMessage = async (matchId, fromUserId, text) => {
  try {
	const messageId = `msg_${Date.now()}`;
	await set(ref(database, `messages/${matchId}/${messageId}`), {
	  fromUserId,
	  text,
	  timestamp: Date.now(),
	  read: false
	});
	return { messageId };
  } catch (error) {
	console.error('Send message error:', error);
	throw error;
  }
};

export const getMessages = async (matchId) => {
  try {
	const snapshot = await get(ref(database, `messages/${matchId}`));
	return snapshot.val() || {};
  } catch (error) {
	console.error('Get messages error:', error);
	throw error;
  }
};

export const watchMessages = (matchId, callback) => {
  return onValue(ref(database, `messages/${matchId}`), callback);
};

export const markMessageAsRead = async (matchId, messageId) => {
  try {
	await update(ref(database, `messages/${matchId}/${messageId}`), {
	  read: true
	});
	return { success: true };
  } catch (error) {
	console.error('Mark read error:', error);
	throw error;
  }
};

// ==================== KARAOKE ====================

export const saveKaraakePerformance = async (userId, songData, recordingURL) => {
  try {
	const performanceId = `perf_${Date.now()}`;
	await set(ref(database, `karaoke/performances/${performanceId}`), {
	  userId,
	  songName: songData.name,
	  artist: songData.artist,
	  score: songData.score,
	  recordingURL,
	  timestamp: Date.now(),
	  reactions: {}
	});

	// Update leaderboard
	const userPath = `karaoke/leaderboard/global/${userId}`;
	const leaderSnapshot = await get(ref(database, userPath));
	const current = leaderSnapshot.val() || { totalScore: 0, performances: 0 };

	await update(ref(database, userPath), {
	  totalScore: current.totalScore + songData.score,
	  performances: current.performances + 1
	});

	return { performanceId };
  } catch (error) {
	console.error('Save performance error:', error);
	throw error;
  }
};

export const getKaraakeLeaderboard = async (limit = 10) => {
  try {
	const snapshot = await get(query(
	  ref(database, 'karaoke/leaderboard/global'),
	  limitToLast(limit)
	));
	const data = snapshot.val() || {};

	// Convert to array and sort
	return Object.entries(data)
	  .map(([userId, stats]) => ({ userId, ...stats }))
	  .sort((a, b) => b.totalScore - a.totalScore)
	  .slice(0, limit);
  } catch (error) {
	console.error('Get leaderboard error:', error);
	throw error;
  }
};

export const addKaraakeReaction = async (performanceId, reaction) => {
  try {
	const path = `karaoke/performances/${performanceId}/reactions/${reaction}`;
	const snapshot = await get(ref(database, path));
	const count = (snapshot.val() || 0) + 1;

	await set(ref(database, path), count);
	return { success: true };
  } catch (error) {
	console.error('Add reaction error:', error);
	throw error;
  }
};

// ==================== BLOCKS & REPORTS ====================

export const blockUser = async (userId, blockedUserId) => {
  try {
	const blockPath = `blocks/${userId}/blockedUserIds`;
	const snapshot = await get(ref(database, blockPath));
	const blocked = snapshot.val() || [];

	if (!blocked.includes(blockedUserId)) {
	  blocked.push(blockedUserId);
	  await set(ref(database, blockPath), blocked);
	}

	return { success: true };
  } catch (error) {
	console.error('Block user error:', error);
	throw error;
  }
};

export const reportUser = async (userId, reportedUserId, reason) => {
  try {
	const reportId = `report_${Date.now()}`;
	await set(ref(database, `reports/${reportId}`), {
	  reportedBy: userId,
	  reportedUser: reportedUserId,
	  reason,
	  timestamp: Date.now(),
	  status: 'pending'
	});

	return { reportId };
  } catch (error) {
	console.error('Report user error:', error);
	throw error;
  }
};

// ==================== PHOTO UPLOAD ====================

export const uploadUserPhoto = async (userId, photoFile) => {
  try {
	const photoRef = storageRef(storage, `users/${userId}/profile-photo.jpg`);
	await uploadBytes(photoRef, photoFile);
	const photoURL = await getDownloadURL(photoRef);

	// Update user profile
	await updateUserProfile(userId, { photoURL });

	return { photoURL };
  } catch (error) {
	console.error('Upload photo error:', error);
	throw error;
  }
};

export default {
  // Auth
  signUp,
  login,
  logout,
  resetPassword,
  watchAuthState,

  // Profile
  getUserProfile,
  updateUserProfile,
  getUserPreferences,
  setUserPreferences,

  // Matching
  getSuggestedMatches,
  createMatch,

  // Calls
  sendCallRequest,
  acceptCallRequest,
  declineCallRequest,
  endCall,

  // Messages
  sendMessage,
  getMessages,
  watchMessages,
  markMessageAsRead,

  // Karaoke
  saveKaraakePerformance,
  getKaraakeLeaderboard,
  addKaraakeReaction,

  // Safety
  blockUser,
  reportUser,

  // Storage
  uploadUserPhoto
};
```

---

## 🔒 Firebase Security Rules (Copy to Rules Tab)

```json
{
  "rules": {
	"users": {
	  "$uid": {
		".read": "auth.uid === $uid || root.child('users').child(auth.uid).child('connections').child($uid).exists()",
		".write": "auth.uid === $uid",
		".validate": "newData.hasChildren(['displayName', 'email'])",
		"email": { ".validate": "newData.isString()" },
		"displayName": { ".validate": "newData.isString()" },
		"age": { ".validate": "newData.isNumber() && newData.val() >= 18" },
		"password": { ".validate": false }
	  }
	},
	"matches": {
	  "$matchId": {
		".read": "root.child('matches').child($matchId).child('user1Id').val() === auth.uid || root.child('matches').child($matchId).child('user2Id').val() === auth.uid",
		".write": "root.child('matches').child($matchId).child('user1Id').val() === auth.uid || root.child('matches').child($matchId).child('user2Id').val() === auth.uid"
	  }
	},
	"callRequests": {
	  "$requestId": {
		".read": "root.child('callRequests').child($requestId).child('fromUserId').val() === auth.uid || root.child('callRequests').child($requestId).child('toUserId').val() === auth.uid",
		".write": "auth.uid !== null"
	  }
	},
	"messages": {
	  "$matchId": {
		".read": "root.child('matches').child($matchId).child('user1Id').val() === auth.uid || root.child('matches').child($matchId).child('user2Id').val() === auth.uid",
		".write": "root.child('matches').child($matchId).child('user1Id').val() === auth.uid || root.child('matches').child($matchId).child('user2Id').val() === auth.uid"
	  }
	},
	"karaoke": {
	  "performances": {
		".read": true,
		"$perfId": {
		  ".write": "root.child('karaoke').child('performances').child($perfId).child('userId').val() === auth.uid"
		}
	  },
	  "leaderboard": {
		".read": true
	  }
	},
	"blocks": {
	  "$uid": {
		".read": "auth.uid === $uid",
		".write": "auth.uid === $uid"
	  }
	},
	".read": false,
	".write": false
  }
}
```

---

## 📦 Installation

### **In Your index.html:**

```html
<!-- Add to <head> -->
<script type="module">
  // Import Firebase services
  import { app, auth, database, storage } from './firebase-config.js';
  import firebaseServices from './firebase-services.js';

  // Make available globally for your app
  window.firebaseServices = firebaseServices;
  window.auth = auth;
  window.database = database;
</script>
```

### **Or via NPM (Recommended):**

```bash
npm install firebase
```

Then import:
```javascript
import firebaseServices from './firebase-services.js';
```

---

## ✅ Testing Checklist

- [ ] Firebase project created
- [ ] Authentication enabled
- [ ] Realtime Database created
- [ ] Storage enabled
- [ ] Configuration copied to firebase-config.js
- [ ] Security rules pasted into Firebase
- [ ] firebase-config.js added to project
- [ ] firebase-services.js added to project
- [ ] Sign up works
- [ ] Login works
- [ ] Logout works
- [ ] User profile saves
- [ ] Preferences save
- [ ] Messages send/receive
- [ ] No console errors

---

**Next Step**: Update the frontend `index.html` to use these Firebase services!

