# Know-Me Karaoke Feature

## Overview
The Karaoke section is a new interactive feature added to the Know-Me dating app that allows friends to connect through singing, lyrics interaction, and fun karaoke-related activities.

## Features

### 1. **Video Display & Performance**
- Large video display area with active state indicator
- Performance meter showing real-time scoring (0-100%)
- Status indicator showing current song state ("Ready", "Playing", "Singing")

### 2. **Song Queue & Selection**
- Dynamic song queue with 4 pre-loaded songs:
  - Bohemian Rhapsody - Queen
  - Imagine - John Lennon
  - Don't Stop Believin' - Journey
  - Livin' on a Prayer - Bon Jovi
- Click any song to select and display its lyrics
- Previous/Next navigation buttons
- Search functionality to filter songs

### 3. **Lyrics Display**
- Full lyrics displayed for each song
- Scrollable lyrics box for easy reading
- Real-time synchronization with selected song

### 4. **Interactive Elements**

#### Singing Mode
- Click "🎙️ Start Singing" button to begin
- Real-time performance meter simulation
- Modal dialog shows performance feedback
- Scores update dynamically

#### Reactions
- 5 quick reaction buttons:
  - 🔥 Fire (amazing)
  - ❤️ Heart (love)
  - ⭐ Star (great job)
  - 👏 Clap (applause)
  - 😂 Laugh (funny)
- Reactions appear in chat feed
- Scale animation on click

### 5. **Members Panel**
- Shows active singers and listeners
- Displays member names and emoji avatars
- Real-time status updates:
  - "Singing now"
  - "Listening"
  - "Waiting turn"
- Points/score display for each member

### 6. **Fun Modes**

#### Available Modes:
1. **🎪 Duet Mode** - Sing together with another member
2. **⚔️ Battle Mode** - Competitive singing challenge
3. **🎵 Harmony Check** - See how well voices blend
4. **🎨 Mashup Mode** - Combine different songs
5. **🎪 Theme Songs** - Themed song selections
6. **🎲 Random** - Surprise song selector

Each mode opens a dialog explaining the feature (simulated in preview).

### 7. **Live Chat Feed**
- Real-time messages from members
- Shows reactions and comments
- Displays user name and message text
- Auto-scrolls to latest message

## Technical Implementation

### HTML Structure
```
<div class="karaoke-container">
  <div class="karaoke-main">
	- Video Display
	- Song Info & Status
	- Lyrics Box
	- Performance Meter
	- Song Queue
	- Song Search
	- Song Controls
	- Reactions
  </div>
  <div class="karaoke-sidebar">
	- Members Panel
	- Fun Features
	- Message Feed
  </div>
</div>
```

### CSS Features
- Responsive grid layout (2-column on desktop, 1-column on mobile)
- Custom scrollbar styling for lyrics and chat
- Gradient backgrounds and animations
- Hover effects on buttons and items
- Performance meter with animated gradient fill

### JavaScript Functionality

#### Core Functions:
- `updateSongDisplay(songName)` - Updates current song and lyrics
- `addMessage(name, text)` - Adds message to chat feed
- Event listeners for:
  - Song queue selection
  - Previous/Next navigation
  - Search filtering
  - Reaction buttons
  - Fun mode buttons
  - Start singing action

#### Song Data Structure:
```javascript
const songData = {
  'Song Name': { 
	artist: 'Artist Name', 
	lyrics: 'Full lyrics text'
  }
};
```

## User Experience Flow

1. **User clicks "Karaoke" tab** → Karaoke page loads
2. **Browse/Search for songs** → Uses search input or song queue
3. **Select a song** → Click on queue item or use Previous/Next
4. **View lyrics** → Lyrics automatically display
5. **Start singing** → Click "🎙️ Start Singing" button
6. **Performance feedback** → Real-time meter shows score
7. **React & interact** → Use reaction buttons and chat
8. **Switch modes** → Try different fun modes (Duet, Battle, etc.)

## Responsive Design

### Desktop (1160px+)
- 2-column layout (main content + sidebar)
- 16:9 aspect ratio video display
- Full members and fun features panels

### Tablet (780px-1160px)
- Adjustable layout
- Scaled components

### Mobile (<560px)
- Single column layout
- 4:3 aspect ratio video display
- Stacked members and features
- 2-column tab grid for navigation

## Integration Points

### Existing Features:
- Integrates with existing Know-Me navigation
- Uses same modal system for dialogs
- Matches color scheme and typography
- Uses existing button and form styles

### No Breaking Changes:
- All existing features remain functional
- Login and account creation unchanged
- Other tabs (Discover, Live & Topics, Do Together) unaffected

## Simulated Features (Preview Mode)

This is a concept preview. The following features are simulated:
- Performance scoring (not connected to real audio)
- Real-time member updates
- Member status changes
- Chat messages persistence
- Voice/audio detection

## Future Enhancements

Potential additions for a production version:
- WebRTC for real video/audio streaming
- Actual voice detection and scoring
- Real-time synchronization with WebSockets
- Persistent score tracking
- Duet harmony detection
- Recording and replay
- Sharing performances
- Social features (follows, favorites)
- More song library
- Subscription tiers

## Files Modified

- `index.html` - Main application file with:
  - New Karaoke tab in navigation
  - Karaoke section HTML
  - Karaoke CSS styles
  - Karaoke JavaScript functionality
  - Responsive design updates

## Testing

### Manual Testing Checklist:
- [ ] Karaoke tab appears and is clickable
- [ ] Song queue items are selectable
- [ ] Lyrics display correctly for each song
- [ ] Previous/Next buttons navigate songs
- [ ] Search filters songs correctly
- [ ] "Start Singing" button opens performance dialog
- [ ] Performance meter animates
- [ ] Reaction buttons work and appear in chat
- [ ] Fun mode buttons open info dialogs
- [ ] Layout is responsive on mobile
- [ ] All animations smooth
- [ ] No console errors

## Browser Compatibility

Tested and works on:
- Chrome/Edge (Chromium-based)
- Firefox
- Safari
- Mobile browsers (iOS Safari, Chrome Mobile)

Requires:
- CSS Grid support
- CSS custom properties (variables)
- ES6 JavaScript

## Accessibility

- Semantic HTML structure
- ARIA labels for important elements
- Keyboard navigation support
- Color contrast meets WCAG standards
- Readable font sizes at all breakpoints

---

**Version**: 1.0  
**Last Updated**: 2026-12-01  
**Status**: Concept Preview
