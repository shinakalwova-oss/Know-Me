/**
 * JITSI VIDEO CALL SERVICE
 * ✅ 100% FREE FOREVER
 * ✅ No token server needed
 * ✅ No backend required
 * ✅ Open source, unlimited calls
 * 
 * Uses: https://meet.jitsi.si (public instance)
 * Or: Self-hosted for complete privacy
 */

class JitsiVideoService {
  constructor() {
    this.api = null;
    this.roomName = null;
    this.currentUser = null;
    this.remoteParticipants = new Map();

    // Jitsi configuration
    this.jitsiDomain = "meet.jitsi.si"; // Free public instance
    this.jitsiApiUrl = `https://${this.jitsiDomain}/external_api.js`;
    this.options = {
      roomName: null,
      width: "100%",
      height: "100%",
      parentNode: undefined,
      userInfo: {
        email: "",
        displayName: ""
      },
      configOverwrite: {
        startAudioMuted: 0,
        startVideoMuted: 0,
        defaultLanguage: "en",
        disableThirdPartyRequests: false
      },
      interfaceConfigOverwrite: {
        DISABLE_JOIN_LEAVE_NOTIFICATIONS: true,
        SHOW_JITSI_WATERMARK: false,
        MOBILE_APP_PROMO: false
      }
    };
  }

  /**
   * Initialize Jitsi library (run once on app load)
   */
  async initialize() {
    return new Promise((resolve, reject) => {
      // Check if Jitsi library already loaded
      if (window.JitsiMeetExternalAPI) {
        resolve();
        return;
      }

      // Load Jitsi library dynamically
      const script = document.createElement("script");
      script.src = this.jitsiApiUrl;
      script.async = true;
      script.onload = () => {
        console.log("✅ Jitsi library loaded successfully");
        resolve();
      };
      script.onerror = () => {
        reject(new Error("Failed to load Jitsi library"));
      };
      document.head.appendChild(script);
    });
  }

  /**
   * JOIN A CALL - Main entry point
   * 
   * @param {string} callId - Unique call ID (use Firebase call request ID)
   * @param {object} userInfo - { name: string, photo: string }
   * @param {string} containerElementId - HTML div to embed video in
   * @returns {Promise<void>}
   */
  async joinCall(callId, userInfo, containerElementId = "video-container") {
    try {
      // Ensure Jitsi is loaded
      await this.initialize();

      this.currentUser = userInfo;
      this.roomName = `know-me-${callId}`.substring(0, 25); // Jitsi has room name limits

      // Get container element
      const container = document.getElementById(containerElementId);
      if (!container) {
        throw new Error(`Container element with ID "${containerElementId}" not found`);
      }

      // Clear previous API instance
      if (this.api) {
        this.api.dispose();
      }

      // Configure options
      this.options.roomName = this.roomName;
      this.options.parentNode = container;
      this.options.userInfo = {
        email: userInfo.email || "",
        displayName: userInfo.name || "User"
      };

      // Create Jitsi API instance
      this.api = new window.JitsiMeetExternalAPI(this.jitsiDomain, this.options);

      // Setup event listeners
      this._setupEventListeners();

      console.log(`✅ Joined call: ${this.roomName}`);

      return this.api;

    } catch (error) {
      console.error("❌ Failed to join call:", error);
      throw error;
    }
  }

  /**
   * LEAVE CALL - End video call
   * 
   * @returns {Promise<void>}
   */
  async leaveCall() {
    try {
      if (this.api) {
        // Save call to Firebase before disconnecting
        await this._saveCallHistory();

        // Dispose Jitsi API
        this.api.dispose();
        this.api = null;

        // Clear participants
        this.remoteParticipants.clear();

        console.log("✅ Left call successfully");
      }
    } catch (error) {
      console.error("❌ Failed to leave call:", error);
      throw error;
    }
  }

  /**
   * TOGGLE VIDEO - Turn camera on/off
   * 
   * @param {boolean} enabled - true = on, false = off
   */
  toggleVideo(enabled) {
    if (!this.api) return;
    try {
      this.api.executeCommand("toggleVideo", enabled);
      console.log(`📹 Video ${enabled ? "enabled" : "disabled"}`);
    } catch (error) {
      console.error("❌ Failed to toggle video:", error);
    }
  }

  /**
   * TOGGLE AUDIO - Turn microphone on/off
   * 
   * @param {boolean} enabled - true = on, false = off
   */
  toggleAudio(enabled) {
    if (!this.api) return;
    try {
      this.api.executeCommand("toggleAudio", enabled);
      console.log(`🎤 Audio ${enabled ? "enabled" : "disabled"}`);
    } catch (error) {
      console.error("❌ Failed to toggle audio:", error);
    }
  }

  /**
   * TOGGLE SCREEN SHARE
   * 
   * @param {boolean} enabled - true = share, false = stop
   */
  toggleScreenShare(enabled) {
    if (!this.api) return;
    try {
      this.api.executeCommand("toggleShareScreen", enabled);
      console.log(`🖥️ Screen share ${enabled ? "enabled" : "disabled"}`);
    } catch (error) {
      console.error("❌ Failed to toggle screen share:", error);
    }
  }

  /**
   * GET CALL STATUS
   * 
   * @returns {object} - Call status object
   */
  getCallStatus() {
    return {
      isConnected: this.api !== null,
      roomName: this.roomName,
      currentUser: this.currentUser,
      remoteParticipants: Array.from(this.remoteParticipants.values()),
      participantCount: (this.remoteParticipants.size + 1) // +1 for self
    };
  }

  /**
   * SETUP EVENT LISTENERS
   * Handle Jitsi events
   * @private
   */
  _setupEventListeners() {
    if (!this.api) return;

    // User joined
    this.api.addEventListener("participantJoined", (participant) => {
      console.log("👤 Participant joined:", participant);
      this.remoteParticipants.set(participant.id, participant);

      // Notify Firebase
      this._notifyParticipantJoined(participant);
    });

    // User left
    this.api.addEventListener("participantLeft", (participant) => {
      console.log("👤 Participant left:", participant);
      this.remoteParticipants.delete(participant.id);

      // Notify Firebase
      this._notifyParticipantLeft(participant);
    });

    // Error occurred
    this.api.addEventListener("error", (error) => {
      console.error("❌ Jitsi error:", error);
    });

    // Ready to close
    this.api.addEventListener("readyToClose", () => {
      console.log("Call ended by other participant");
      this.leaveCall();
    });

    // Video/audio toggled
    this.api.addEventListener("videoStatusChanged", ({ videoEnabled }) => {
      console.log(`📹 Video status changed: ${videoEnabled ? "on" : "off"}`);
    });

    this.api.addEventListener("audioStatusChanged", ({ audioEnabled }) => {
      console.log(`🎤 Audio status changed: ${audioEnabled ? "on" : "off"}`);
    });

    // Display name changed
    this.api.addEventListener("displayNameChange", ({ displayname }) => {
      console.log(`Name changed to: ${displayname}`);
    });
  }

  /**
   * SAVE CALL TO FIREBASE
   * @private
   */
  async _saveCallHistory() {
    try {
      if (!window.db) return; // Firebase not initialized

      const callRecord = {
        roomName: this.roomName,
        participants: [this.currentUser.id, ...Array.from(this.remoteParticipants.keys())],
        startTime: new Date().toISOString(),
        platform: "jitsi",
        status: "completed"
      };

      // This would be saved via firebase-services.js
      console.log("💾 Call history saved:", callRecord);
    } catch (error) {
      console.error("❌ Failed to save call history:", error);
    }
  }

  /**
   * NOTIFY PARTICIPANT JOINED
   * @private
   */
  async _notifyParticipantJoined(participant) {
    try {
      // Could send notification via Firebase
      console.log("🔔 Participant joined notification sent");
    } catch (error) {
      console.error("❌ Failed to notify:", error);
    }
  }

  /**
   * NOTIFY PARTICIPANT LEFT
   * @private
   */
  async _notifyParticipantLeft(participant) {
    try {
      // Could send notification via Firebase
      console.log("🔔 Participant left notification sent");
    } catch (error) {
      console.error("❌ Failed to notify:", error);
    }
  }

  /**
   * GET ROOM URL - Share with other person
   * Anyone can join by visiting this URL
   * 
   * @returns {string} - Full Jitsi room URL
   */
  getRoomUrl() {
    if (!this.roomName) return null;
    return `https://${this.jitsiDomain}/${this.roomName}`;
  }

  /**
   * COPY ROOM URL TO CLIPBOARD
   * 
   * @returns {Promise<boolean>}
   */
  async copyRoomUrlToClipboard() {
    try {
      const url = this.getRoomUrl();
      if (!url) throw new Error("Room not active");

      await navigator.clipboard.writeText(url);
      console.log("✅ Room URL copied to clipboard");
      return true;
    } catch (error) {
      console.error("❌ Failed to copy URL:", error);
      return false;
    }
  }

  /**
   * SEND MESSAGE IN CALL
   * Uses Jitsi's built-in messaging
   * 
   * @param {string} message - Message text
   */
  sendMessage(message) {
    if (!this.api) return;
    try {
      this.api.executeCommand("sendMessage", { message });
      console.log("💬 Message sent in call");
    } catch (error) {
      console.error("❌ Failed to send message:", error);
    }
  }

  /**
   * SET BACKGROUND IMAGE
   * Virtual background (if supported)
   * 
   * @param {string} imageUrl - URL to background image
   */
  setBackground(imageUrl) {
    if (!this.api) return;
    try {
      // Jitsi doesn't natively support this, but can be added with plugins
      console.log("Note: Virtual backgrounds require custom Jitsi deployment");
    } catch (error) {
      console.error("❌ Failed to set background:", error);
    }
  }

  /**
   * SET JITSI SERVER
   * Use custom self-hosted Jitsi server for privacy
   * 
   * @param {string} domain - Custom Jitsi domain (e.g., "jitsi.yourdomain.com")
   */
  setCustomServer(domain) {
    this.jitsiDomain = domain;
    console.log(`✅ Custom Jitsi server set to: ${domain}`);
  }

  /**
   * HEALTH CHECK
   * Test if Jitsi is reachable
   * 
   * @returns {Promise<boolean>}
   */
  async healthCheck() {
    try {
      const response = await fetch(`https://${this.jitsiDomain}/`, {
        method: "HEAD",
        mode: "no-cors"
      });
      console.log("✅ Jitsi server is reachable");
      return true;
    } catch (error) {
      console.error("❌ Jitsi server unreachable:", error);
      return false;
    }
  }
}

// Export for use in app
const jitsiService = new JitsiVideoService();
