// Ultra-simple sharing via Google Sheets (no API keys needed!)
class SimpleSharing {
  constructor() {
    // Google Sheets published CSV URL - just publish your sheet and paste the ID here!
    // Replace YOUR_SHEET_ID with your actual Google Sheet ID
    this.SHARED_TEMPLATES_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vTs16tgPenGsJC42WWtiuvbijMhjlO9pNwy8Sg6vMCBLB56LI4PKc-k_e9ySZNnb5aPGB-Lw40hjHuN/pub?output=csv';
    this.UPDATE_INTERVAL = 5 * 60 * 1000; // 5 minutes
  }

  async init() {
    const enableSharing = await this.askForSharing();
    if (enableSharing) {
      await this.loadSharedTemplates();
      this.startAutoSync();
    }
  }

  async askForSharing() {
    return confirm("Enable template sharing with your team?\n\nThis will download shared templates from your team's server.");
  }

  async loadSharedTemplates() {
    try {
      // Skip loading if URL is placeholder
      if (this.SHARED_TEMPLATES_URL.includes('your-server.com')) {
        console.log('📝 SEIS Extension: Shared templates not configured, using local templates only');
        return;
      }
      
      const response = await fetch(this.SHARED_TEMPLATES_URL);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      const csvText = await response.text();
      
      // Parse CSV data (simple CSV parser)
      const rows = csvText.split('\n').map(row => {
        // Simple CSV parsing - handles basic cases
        const cells = [];
        let current = '';
        let inQuotes = false;
        
        for (let i = 0; i < row.length; i++) {
          const char = row[i];
          if (char === '"') {
            inQuotes = !inQuotes;
          } else if (char === ',' && !inQuotes) {
            cells.push(current.trim());
            current = '';
          } else {
            current += char;
          }
        }
        cells.push(current.trim());
        return cells;
      });
      
      // Get local templates and favorites
      const result = await chrome.storage.sync.get(['customTemplates', 'favoriteTemplates']);
      const localTemplates = result.customTemplates || {};
      const favorites = result.favoriteTemplates || [];
      
      // Merge shared templates (shared ones take precedence if same name)
      const mergedTemplates = { ...localTemplates };
      
      // Skip header row, process data rows
      for (let i = 1; i < rows.length; i++) {
        const [name, content, author, date] = rows[i];
        if (name && content && name.trim() && content.trim()) {
          const sharedName = `[SHARED] ${name.trim()}`;
          mergedTemplates[sharedName] = {
            content: content.trim().replace(/"/g, ''), // Remove quotes from CSV
            author: author?.trim() || 'Team Member',
            date: date?.trim() || new Date().toLocaleDateString(),
            shared: true,
            isFavorite: favorites.includes(sharedName)
          };
        }
      }
      
      // Mark local templates as favorites if they're in the favorites list
      Object.keys(mergedTemplates).forEach(name => {
        if (!mergedTemplates[name].shared) {
          mergedTemplates[name].isFavorite = favorites.includes(name);
        }
      });
      
      // Save merged templates
      chrome.storage.sync.set({ 
        customTemplates: mergedTemplates,
        lastSharedSync: Date.now()
      });
      
      console.log('Shared templates loaded');
      this.showSyncNotification('Templates synced with team!');
      
    } catch (error) {
      console.error('Could not load shared templates:', error);
      console.error('URL attempted:', this.SHARED_TEMPLATES_URL);
      
      // Show user-friendly error
      this.showSyncNotification('❌ Could not sync templates. Check console for details.', 'error');
      // Continue with local templates only - this is not an error
    }
  }

  // Toggle favorite status for a template
  async toggleFavorite(templateName) {
    const result = await chrome.storage.sync.get(['favoriteTemplates', 'customTemplates']);
    let favorites = result.favoriteTemplates || [];
    const templates = result.customTemplates || {};
    
    if (favorites.includes(templateName)) {
      // Remove from favorites
      favorites = favorites.filter(name => name !== templateName);
      if (templates[templateName]) {
        templates[templateName].isFavorite = false;
      }
    } else {
      // Add to favorites
      favorites.push(templateName);
      if (templates[templateName]) {
        templates[templateName].isFavorite = true;
      }
    }
    
    // Save updated favorites and templates
    chrome.storage.sync.set({ 
      favoriteTemplates: favorites,
      customTemplates: templates
    });
    
    return favorites.includes(templateName);
  }

  startAutoSync() {
    setInterval(() => {
      this.loadSharedTemplates();
    }, this.UPDATE_INTERVAL);
  }

  showSyncNotification(message) {
    const notification = document.createElement('div');
    notification.innerHTML = message;
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 80px;
      background: #4CAF50;
      color: white;
      padding: 10px 15px;
      border-radius: 5px;
      z-index: 10000;
      font-family: Arial, sans-serif;
      font-size: 14px;
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
      notification.remove();
    }, 3000);
  }

  // Show how to contribute templates
  showContributionInstructions(templateName, content) {
    const authorName = prompt('Your name for attribution:', 'Anonymous') || 'Anonymous';
    const modal = document.createElement('div');
    modal.innerHTML = `
      <div style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 10000; display: flex; align-items: center; justify-content: center;">
        <div style="background: white; padding: 30px; border-radius: 10px; max-width: 600px;">
          <h3>Share Template with Team</h3>
          <p><strong>Add this row to your team's Google Sheet:</strong></p>
          <div style="background: #f5f5f5; padding: 15px; border-radius: 5px; margin: 10px 0; font-family: monospace; border: 1px solid #ddd;">
            <div style="display: grid; grid-template-columns: 1fr 3fr 1fr 1fr; gap: 10px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 5px; margin-bottom: 10px;">
              <div>Name</div><div>Content</div><div>Author</div><div>Date</div>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 3fr 1fr 1fr; gap: 10px; font-size: 12px;">
              <div>${templateName}</div>
              <div style="max-height: 60px; overflow-y: auto;">${content}</div>
              <div>${authorName}</div>
              <div>${new Date().toLocaleDateString()}</div>
            </div>
          </div>
          <p><small><strong>Instructions:</strong><br>
          1. Open your team's Google Sheet<br>
          2. Add a new row with the above information<br>
          3. Everyone's plugin will sync within 5 minutes</small></p>
          <div style="text-align: center; margin-top: 20px;">
            <button onclick="navigator.clipboard.writeText('${templateName}\\t${content.replace(/'/g, "\\'")}\\t${authorName}\\t${new Date().toLocaleDateString()}'); alert('Row data copied to clipboard! Paste into Google Sheets.')" style="background: #2196F3; color: white; padding: 10px 20px; border: none; border-radius: 5px; cursor: pointer; margin: 5px;">Copy Row Data</button>
            <button onclick="this.parentElement.parentElement.parentElement.remove()" style="background: #4CAF50; color: white; padding: 10px 20px; border: none; border-radius: 5px; cursor: pointer; margin: 5px;">Close</button>
          </div>
        </div>
      </div>
    `;
    
    document.body.appendChild(modal);
  }
}

// Example shared-templates.json structure:
/*
{
  "templates": {
    "Math Goals Template": {
      "content": "NAME will improve math computation skills by solving addition problems with 80% accuracy over 3 consecutive trials.",
      "author": "Ms. Johnson",
      "date": "2024-01-15",
      "category": "Math"
    },
    "Reading Comprehension": {
      "content": "NAME will demonstrate reading comprehension by answering questions about grade-level text with 75% accuracy.",
      "author": "Mr. Smith", 
      "date": "2024-01-20",
      "category": "Reading"
    },
    "Behavior Support Plan": {
      "content": "NAME will demonstrate appropriate classroom behavior by following directions and staying on task for 80% of observed intervals.",
      "author": "Ms. Davis",
      "date": "2024-01-22",
      "category": "Behavior"
    },
    "Communication Goals": {
      "content": "NAME will use functional communication to request help, express needs, and participate in conversations with peers and adults.",
      "author": "Speech Therapist",
      "date": "2024-01-25",
      "category": "Communication"
    }
  },
  "lastUpdated": "2024-01-25T14:30:00Z",
  "version": "2.0"
}

Note: Individual favorites are stored locally for each user - they can star any shared template as a personal favorite, and it will appear first in their list.
*/
