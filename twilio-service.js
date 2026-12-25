// twilio-service.js
// Twilio Programmable Video Integration for Know-Me Dating App
// Handles real video/audio calls between users

import { auth, database } from './firebase-config.js';
import { ref, update, get } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-database.js";

// ⚠️ IMPORTANT: This needs a backend server to generate tokens securely!
// Never expose your Twilio API key in frontend code!

class TwilioVideoService {
  constructor() {
    this.room = null;
    this.participants = new Map();
    this.localParticipant = null;
  }

  /**
   * Initialize Twilio Video
   * Requires: Twilio SDK loaded in HTML
   */
  async initializeTwilio() {
    // Check if Twilio SDK is loaded
    if (!window.Twilio || !window.Twilio.Video) {
      console.error('Twilio SDK not loaded. Add to HTML <head>:');
      console.error('<script src="https://sdk.twilio.com/js/video/releases/2.28.1/twilio-video.min.js"></script>');
      throw new Error('Twilio SDK not loaded');
    }
    console.log('✅ Twilio Video SDK loaded');
    return window.Twilio.Video;
  }

  /**
   * Get access token from your backend server
   * Backend should call Twilio to generate token
   * 
   * @param {string} identity - User's unique ID
   * @param {string} roomName - Room name for the call
   * @returns {Promise<string>} - Twilio access token
   */
  async getAccessToken(identity, roomName) {
    try {
      // ⚠️ IMPORTANT: Call YOUR backend server, not Twilio directly!
      // Example backend endpoint:
      // POST /api/twilio/token
      // Body: { identity, roomName }

      const response = await fetch('/api/twilio/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identity, roomName })
      });

      if (!response.ok) {
        throw new Error('Failed to get access token');
      }

      const data = await response.json();
      console.log('✅ Access token received');
      return data.token;
    } catch (error) {
      console.error('Get token error:', error.message);
      throw error;
    }
  }

  /**
   * Join a video call
   * 
   * @param {string} callId - Unique call ID
   * @param {string} userId - Current user's ID
   * @param {string} otherUserId - Other participant's ID
   * @returns {Promise<Room>} - Twilio Room object
   */
  async joinCall(callId, userId, otherUserId) {
    try {
      const Twilio = await this.initializeTwilio();

      // Create unique room name from call ID
      const roomName = `call-${callId}`;

      // Get access token from backend
      const token = await this.getAccessToken(userId, roomName);

      // Join room with video and audio enabled
      this.room = await Twilio.connect(token, {
        name: roomName,
        audio: { 
          enabled: true,
          name: 'default'
        },
        video: { 
          enabled: true,
          width: 640,
          height: 480,
          frameRate: 24
        },
        dominantSpeaker: true,
        // Track events
        events: ['dominantSpeakerChanged'],
        // Network quality
        networkQuality: {
          local: 1,
          remote: 1
        }
      });

      console.log('✅ Joined call:', roomName);

      // Setup local participant
      this.localParticipant = this.room.localParticipant;
      this.setupLocalParticipant(userId);

      // Setup existing participants
      this.room.participants.forEach(participantConnected => {
        this.setupRemoteParticipant(participantConnected);
      });

      // Listen for new participants
      this.room.on('participantConnected', participantConnected => {
        console.log('Participant connected:', participantConnected.sid);
        this.setupRemoteParticipant(participantConnected);
      });

      // Listen for participant disconnection
      this.room.on('participantDisconnected', participantDisconnected => {
        console.log('Participant disconnected:', participantDisconnected.sid);
        this.participants.delete(participantDisconnected.sid);
        this.removeParticipantElement(participantDisconnected);
      });

      // Update Firebase with call status
      await update(ref(database, `calls/${callId}`), {
        status: 'connected',
        startTime: Date.now()
      });

      return this.room;
    } catch (error) {
      console.error('Join call error:', error.message);
      throw error;
    }
  }

  /**
   * Setup local participant video/audio
   */
  setupLocalParticipant(userId) {
    try {
      const participantDiv = document.getElementById('local-participant');

      if (!participantDiv) {
        console.warn('Local participant container not found');
        return;
      }

      participantDiv.innerHTML = '';

      // Add video track
      this.localParticipant.videoTracks.forEach(videoTrack => {
        const videoElement = document.createElement('video');
        videoElement.muted = true; // Mute local audio
        videoElement.autoplay = true;
        videoElement.style.width = '100%';
        videoElement.style.height = '100%';
        videoElement.style.objectFit = 'cover';

        videoElement.appendChild(videoTrack.attach());
        participantDiv.appendChild(videoElement);
      });

      // Listen for new video tracks
      this.localParticipant.on('videoTrackSubscribed', videoTrack => {
        participantDiv.appendChild(videoTrack.attach());
      });

      // Listen for video unsubscribe
      this.localParticipant.on('videoTrackUnsubscribed', videoTrack => {
        videoTrack.detach().forEach(el => el.remove());
      });

      console.log('✅ Local participant setup complete');
    } catch (error) {
      console.error('Setup local participant error:', error.message);
    }
  }

  /**
   * Setup remote participant (other user)
   */
  setupRemoteParticipant(participant) {
    try {
      this.participants.set(participant.sid, participant);

      const participantDiv = document.getElementById('remote-participant');

      if (!participantDiv) {
        console.warn('Remote participant container not found');
        return;
      }

      participantDiv.innerHTML = '';

      // Add video track
      participant.videoTracks.forEach(videoTrack => {
        const videoElement = document.createElement('video');
        videoElement.autoplay = true;
        videoElement.style.width = '100%';
        videoElement.style.height = '100%';
        videoElement.style.objectFit = 'cover';

        videoElement.appendChild(videoTrack.attach());
        participantDiv.appendChild(videoElement);
      });

      // Listen for new video tracks
      participant.on('videoTrackSubscribed', videoTrack => {
        participantDiv.appendChild(videoTrack.attach());
      });

      // Listen for video unsubscribe
      participant.on('videoTrackUnsubscribed', videoTrack => {
        videoTrack.detach().forEach(el => el.remove());
      });

      console.log('✅ Remote participant setup complete:', participant.sid);
    } catch (error) {
      console.error('Setup remote participant error:', error.message);
    }
  }

  /**
   * Leave the call
   * 
   * @param {string} callId - Call ID to end
   * @param {number} duration - Call duration in seconds
   * @param {string} quality - Quality rating (good/fair/poor)
   */
  async leaveCall(callId, duration, quality = 'good') {
    try {
      if (this.room) {
        // Disconnect from room
        this.room.participants.forEach(participantDisconnected => {
          this.removeParticipantElement(participantDisconnected);
        });

        this.room.localParticipant.videoTracks.forEach(videoTrack => {
          videoTrack.stop();
        });

        this.room.disconnect();
        this.room = null;

        console.log('✅ Left call');
      }

      // Update Firebase with call end time
      await update(ref(database, `calls/${callId}`), {
        status: 'ended',
        endTime: Date.now(),
        duration: duration,
        quality: quality
      });

      console.log('✅ Call ended and saved');
    } catch (error) {
      console.error('Leave call error:', error.message);
      throw error;
    }
  }

  /**
   * Toggle video on/off
   */
  toggleVideo(enable = true) {
    try {
      if (this.localParticipant) {
        this.localParticipant.videoTracks.forEach(videoTrack => {
          if (enable) {
            videoTrack.enable();
          } else {
            videoTrack.disable();
          }
        });
        console.log(`✅ Video ${enable ? 'enabled' : 'disabled'}`);
      }
    } catch (error) {
      console.error('Toggle video error:', error.message);
    }
  }

  /**
   * Toggle audio on/off
   */
  toggleAudio(enable = true) {
    try {
      if (this.localParticipant) {
        this.localParticipant.audioTracks.forEach(audioTrack => {
          if (enable) {
            audioTrack.enable();
          } else {
            audioTrack.disable();
          }
        });
        console.log(`✅ Audio ${enable ? 'enabled' : 'disabled'}`);
      }
    } catch (error) {
      console.error('Toggle audio error:', error.message);
    }
  }

  /**
   * Get current call quality
   */
  getNetworkQuality() {
    try {
      if (this.room) {
        return {
          local: this.room.localParticipant.networkQualityLevel,
          remote: Array.from(this.room.participants.values()).map(p => ({
            participant: p.sid,
            quality: p.networkQualityLevel
          }))
        };
      }
      return null;
    } catch (error) {
      console.error('Get network quality error:', error.message);
      return null;
    }
  }

  /**
   * Remove participant video element
   */
  removeParticipantElement(participant) {
    try {
      const participantDiv = document.getElementById('remote-participant');
      if (participantDiv) {
        participantDiv.innerHTML = '';
      }
      this.participants.delete(participant.sid);
    } catch (error) {
      console.error('Remove participant error:', error.message);
    }
  }
}

// Export singleton instance
export const twilioService = new TwilioVideoService();

export default twilioService;
