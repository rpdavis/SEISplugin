# SEIS Plugin - Team Sharing Setup Guide

Your SEIS Plugin now supports collaborative template sharing! Here are the **simplest** ways to set this up:

## 🚀 Quick Start Options (Choose ONE)

### Option 1: Email/Slack Sharing (Immediate, No Setup)
**Best for**: Small teams, immediate sharing needs

1. **How it works**: When you save a custom template, the plugin asks if you want to share it
2. **Sharing**: Copy the formatted text and send via email/Slack to teammates  
3. **Receiving**: Teammates manually copy/paste shared templates into their plugin
4. **Setup time**: 0 minutes ✅

### Option 2: Shared Network Drive (5 minutes setup)
**Best for**: School districts with shared drives

1. Create a file called `shared-templates.json` on your shared drive
2. Update the URL in `simple-sharing.js` (line 7) to point to this file
3. Team members add templates to the JSON file
4. Plugin automatically syncs every 5 minutes

**Example shared-templates.json:**
```json
{
  "templates": {
    "Math Goals": {
      "content": "NAME will solve addition problems with 80% accuracy over 3 consecutive trials.",
      "author": "Ms. Johnson",
      "date": "2024-01-15"
    },
    "Reading Fluency": {
      "content": "NAME will read grade-level text at 120 words per minute with 95% accuracy.",
      "author": "Mr. Smith", 
      "date": "2024-01-20"
    }
  },
  "lastUpdated": "2024-01-20T10:30:00Z"
}
```

### Option 3: Google Sheets (10 minutes setup)
**Best for**: Teams comfortable with Google Sheets

1. Create a Google Sheet with columns: Name | Content | Author | Date
2. Get a Google Sheets API key (free from Google Cloud Console)
3. Update the credentials in `google-sheets-sync.js`
4. Share the sheet with your team
5. Templates sync automatically

## 📋 Distribution Options

### For Small Teams (2-5 people):
1. **Zip the plugin folder**
2. **Share the zip file** via email/shared drive
3. **Each person installs** in Chrome Developer Mode
4. **Choose sharing method** above

### For Larger Teams/Districts:
1. **Package as .crx file** (Chrome extension package)
2. **Host on internal server** or submit to Chrome Web Store
3. **Distribute installation link**
4. **Set up centralized sharing** (Option 2 or 3 above)

## 🔧 Technical Setup (If Using Options 2 or 3)

### For Network Drive Sharing:
1. Edit `simple-sharing.js`, line 7:
   ```javascript
   this.SHARED_TEMPLATES_URL = 'https://your-school-server.edu/shared-templates.json';
   ```

### For Google Sheets:
1. Edit `google-sheets-sync.js`, lines 4-5:
   ```javascript
   this.SHEET_ID = 'your-google-sheet-id-here';
   this.API_KEY = 'your-google-api-key-here';
   ```

## 📖 How Team Members Will See Shared Templates

- **Shared templates** appear with `[SHARED]` prefix
- **Author attribution** shows who created each template
- **Automatic sync** every 5 minutes (Options 2 & 3)
- **Local templates** remain private unless explicitly shared

## 🎯 Recommended Approach

**Start with Option 1** (Email/Slack) for immediate sharing, then upgrade to Option 2 (Network Drive) once your team grows or wants automatic syncing.

## 📞 Support

If you need help setting up any of these options, contact your IT department or the plugin developer. All options are designed to work within your school's existing infrastructure!


