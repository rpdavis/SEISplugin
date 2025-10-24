# Setting Up Local JSON Template File

## 🚀 Quick Setup Options

### Option 1: Simple File Hosting (Easiest)

#### Step 1: Create Your JSON File
1. Copy the `sample-shared-templates.json` file
2. Rename it to `shared-templates.json`
3. Edit the templates to match your team's needs

#### Step 2: Host the File
**Choose one of these hosting methods:**

**A. School Web Server (Recommended)**
- Upload `shared-templates.json` to your school's web server
- Get the URL (e.g., `https://yourschool.edu/iep/shared-templates.json`)

**B. Google Drive (Easy)**
1. Upload `shared-templates.json` to Google Drive
2. Right-click → Get link → Change to "Anyone with the link"
3. Change the URL format:
   - From: `https://drive.google.com/file/d/FILE_ID/view?usp=sharing`
   - To: `https://drive.google.com/uc?export=download&id=FILE_ID`

**C. GitHub (Free & Reliable)**
1. Create a GitHub account (free)
2. Create a new repository called "seis-templates"
3. Upload `shared-templates.json`
4. Use the raw file URL: `https://raw.githubusercontent.com/USERNAME/seis-templates/main/shared-templates.json`

**D. Local Network Share**
- Place file on shared network drive
- Use file:// URL: `file://server/share/shared-templates.json`

#### Step 3: Update the Plugin
Edit `simple-sharing.js` line 7:
```javascript
this.SHARED_TEMPLATES_URL = 'YOUR_URL_HERE';
```

### Option 2: Advanced Local Server Setup

If you want more control, set up a simple local server:

#### Using Python (if available):
```bash
# Navigate to your plugin folder
cd "/Users/rd/SEIS Plug-in"

# Start simple HTTP server
python -m http.server 8000
```

Then use: `http://localhost:8000/shared-templates.json`

#### Using Node.js (if available):
```bash
# Install http-server globally
npm install -g http-server

# Navigate to plugin folder and start server
cd "/Users/rd/SEIS Plug-in"
http-server -p 8000 --cors
```

## 📝 JSON File Structure

Your `shared-templates.json` should look like this:

```json
{
  "templates": {
    "Template Name": {
      "content": "The actual template text with NAME placeholders",
      "author": "Teacher Name",
      "date": "2024-01-15",
      "category": "Present Levels"
    },
    "Math Goals 7th": {
      "content": "Goal Description:\nSolve Linear Equations\n\nArea of need:\nMathematics\n\nGoal:\nBy DATE, NAME will solve linear equations with 80% accuracy...",
      "author": "Math Team",
      "date": "2024-01-20",
      "category": "Goals"
    }
  },
  "lastUpdated": "2024-01-20T10:30:00Z",
  "version": "2.0"
}
```

## 🔧 Step-by-Step Setup Example

### Using Google Drive (Most Common):

1. **Create the JSON file:**
   - Copy `sample-shared-templates.json`
   - Edit templates for your needs
   - Save as `shared-templates.json`

2. **Upload to Google Drive:**
   - Go to drive.google.com
   - Upload your `shared-templates.json`
   - Right-click → Share → "Anyone with the link can view"
   - Copy the sharing URL

3. **Convert the URL:**
   - Original: `https://drive.google.com/file/d/1ABC123XYZ/view?usp=sharing`
   - Convert to: `https://drive.google.com/uc?export=download&id=1ABC123XYZ`

4. **Update the Plugin:**
   - Edit `simple-sharing.js`
   - Change line 7 to your converted URL:
   ```javascript
   this.SHARED_TEMPLATES_URL = 'https://drive.google.com/uc?export=download&id=1ABC123XYZ';
   ```

5. **Test:**
   - Reload the extension
   - Visit a SEIS page
   - Templates should sync automatically

## 🏫 School Network Setup

If your school has a web server or shared drive:

1. **Contact IT Department:**
   - Ask for a web-accessible folder for IEP templates
   - Request URL like: `https://yourschool.edu/seis/shared-templates.json`

2. **Upload JSON file** to that location

3. **Update plugin** with the school URL

4. **Distribute to team** with the updated plugin

## 🔄 Updating Templates

To add new templates:

1. **Edit your JSON file** (add new templates)
2. **Update the `lastUpdated` timestamp**
3. **Re-upload** to your hosting location
4. **Plugin auto-syncs** every 5 minutes

## 🛠️ Troubleshooting

### Common Issues:

**Templates not loading:**
- Check the URL is publicly accessible
- Verify JSON syntax is correct
- Check browser console for errors

**CORS errors:**
- Use Google Drive or GitHub (CORS-enabled)
- Or set up proper CORS headers on your server

**JSON syntax errors:**
- Use a JSON validator online
- Check for missing commas, quotes, brackets

### Testing Your Setup:

1. **Test URL directly:** Paste your JSON URL in browser - should download/display the file
2. **Check browser console:** Look for error messages
3. **Verify sync:** Plugin shows "Templates synced with team!" notification

## 📋 Quick Checklist

- [ ] JSON file created with your templates
- [ ] File uploaded to accessible location
- [ ] URL updated in `simple-sharing.js`
- [ ] Extension reloaded
- [ ] Tested on SEIS page
- [ ] Team members have updated plugin

## 🎯 Recommended Workflow

1. **Start with Google Drive** (easiest for most schools)
2. **Test with a few templates** first
3. **Gradually add more** as team adopts
4. **Move to school server** later if preferred
5. **Regular updates** as curriculum changes

Need help with any of these steps? The Google Drive method works for 90% of schools and is the easiest to set up!


