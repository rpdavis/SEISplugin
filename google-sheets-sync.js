// Google Sheets API integration for collaborative templates
class GoogleSheetsSync {
  constructor() {
    this.SHEET_ID = 'YOUR_SHEET_ID_HERE'; // You'll create this
    this.API_KEY = 'YOUR_API_KEY_HERE'; // From Google Cloud Console
    this.RANGE = 'Templates!A:D'; // Sheet name and range
  }

  // Initialize Google Sheets integration
  async init() {
    try {
      // Check if user wants to enable sharing
      const enableSharing = await this.askUserForSharing();
      if (enableSharing) {
        await this.setupSharedTemplates();
      }
    } catch (error) {
      console.log('Google Sheets sync not available:', error);
    }
  }

  // Ask user if they want to enable sharing
  async askUserForSharing() {
    return new Promise((resolve) => {
      const modal = document.createElement('div');
      modal.innerHTML = `
        <div style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 10000; display: flex; align-items: center; justify-content: center;">
          <div style="background: white; padding: 30px; border-radius: 10px; max-width: 500px; text-align: center;">
            <h3>Enable Template Sharing?</h3>
            <p>Would you like to share templates with your team and see their additions?</p>
            <p><small>This will connect to a shared Google Sheet</small></p>
            <button id="enable-sharing" style="background: #4CAF50; color: white; padding: 10px 20px; border: none; border-radius: 5px; margin: 5px; cursor: pointer;">Yes, Enable Sharing</button>
            <button id="skip-sharing" style="background: #ccc; color: black; padding: 10px 20px; border: none; border-radius: 5px; margin: 5px; cursor: pointer;">No, Keep Local Only</button>
          </div>
        </div>
      `;
      
      document.body.appendChild(modal);
      
      modal.querySelector('#enable-sharing').onclick = () => {
        modal.remove();
        resolve(true);
      };
      
      modal.querySelector('#skip-sharing').onclick = () => {
        modal.remove();
        resolve(false);
      };
    });
  }

  // Setup shared templates with Google Sheets
  async setupSharedTemplates() {
    try {
      // Load shared templates from Google Sheets
      const sharedTemplates = await this.loadSharedTemplates();
      
      // Merge with local templates
      const localTemplates = await this.getLocalTemplates();
      const mergedTemplates = { ...localTemplates, ...sharedTemplates };
      
      // Update local storage
      chrome.storage.sync.set({ 
        customTemplates: mergedTemplates,
        sharingEnabled: true 
      });
      
      console.log('Shared templates loaded successfully');
    } catch (error) {
      console.error('Failed to setup shared templates:', error);
    }
  }

  // Load templates from Google Sheets
  async loadSharedTemplates() {
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${this.SHEET_ID}/values/${this.RANGE}?key=${this.API_KEY}`;
    
    try {
      const response = await fetch(url);
      const data = await response.json();
      
      if (!data.values) return {};
      
      const templates = {};
      // Skip header row
      for (let i = 1; i < data.values.length; i++) {
        const [name, content, author, timestamp] = data.values[i];
        if (name && content) {
          templates[name] = {
            content: content,
            author: author || 'Unknown',
            timestamp: timestamp || new Date().toISOString(),
            shared: true
          };
        }
      }
      
      return templates;
    } catch (error) {
      console.error('Error loading shared templates:', error);
      return {};
    }
  }

  // Save template to Google Sheets
  async saveSharedTemplate(name, content, author = 'Anonymous') {
    // For writing, you'd need OAuth2, but for simplicity, we'll show the data to copy
    this.showCopyToSheetsDialog(name, content, author);
  }

  // Show dialog with data to manually copy to sheets
  showCopyToSheetsDialog(name, content, author) {
    const modal = document.createElement('div');
    modal.innerHTML = `
      <div style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 10000; display: flex; align-items: center; justify-content: center;">
        <div style="background: white; padding: 30px; border-radius: 10px; max-width: 600px;">
          <h3>Share Template with Team</h3>
          <p>Copy this data to your shared Google Sheet:</p>
          <div style="background: #f5f5f5; padding: 15px; border-radius: 5px; margin: 10px 0; font-family: monospace;">
            <div><strong>Name:</strong> ${name}</div>
            <div><strong>Content:</strong> ${content}</div>
            <div><strong>Author:</strong> ${author}</div>
            <div><strong>Date:</strong> ${new Date().toLocaleDateString()}</div>
          </div>
          <p><small>Add this as a new row in your team's Google Sheet, then others will see it when they reload.</small></p>
          <button onclick="this.parentElement.parentElement.remove()" style="background: #4CAF50; color: white; padding: 10px 20px; border: none; border-radius: 5px; cursor: pointer;">Got it!</button>
        </div>
      </div>
    `;
    
    document.body.appendChild(modal);
  }

  // Get local templates
  async getLocalTemplates() {
    return new Promise((resolve) => {
      chrome.storage.sync.get(['customTemplates'], (result) => {
        resolve(result.customTemplates || {});
      });
    });
  }

  // Sync templates periodically
  startPeriodicSync() {
    // Sync every 5 minutes
    setInterval(async () => {
      const result = await chrome.storage.sync.get(['sharingEnabled']);
      if (result.sharingEnabled) {
        await this.setupSharedTemplates();
      }
    }, 5 * 60 * 1000);
  }
}

// Initialize when content script loads
const sheetsSync = new GoogleSheetsSync();
sheetsSync.init();
sheetsSync.startPeriodicSync();


