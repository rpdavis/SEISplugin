# 📊 Super Simple Google Sheets Setup

## 🚀 5-Minute Setup (No API Keys, No Exports!)

### Step 1: Create Your Google Sheet

1. **Go to [sheets.google.com](https://sheets.google.com)**
2. **Click "Blank" to create a new sheet**
3. **Add these column headers in Row 1:**
   - **A1:** `Name`
   - **B1:** `Content` 
   - **C1:** `Author`
   - **D1:** `Date`

### Step 2: Add Some Sample Templates

Add a few rows like this:

| Name | Content | Author | Date |
|------|---------|--------|------|
| Math Goals | NAME will solve math problems with 80% accuracy | Ms. Johnson | 1/15/2024 |
| Reading Goal | NAME will read grade-level text with comprehension | Mr. Smith | 1/20/2024 |
| Behavior Plan | NAME will follow directions within 10 seconds | Ms. Davis | 1/22/2024 |

### Step 3: Publish Your Sheet

1. **Click "File" → "Share" → "Publish to web"**
2. **Choose "Entire Document"**
3. **Select "Comma-separated values (.csv)"**
4. **Check "Automatically republish when changes are made"**
5. **Click "Publish"**
6. **Copy the published URL** (it will look like a long Google link)

### Step 4: Get Your Sheet ID

From your sheet URL: `https://docs.google.com/spreadsheets/d/1ABC123XYZ456/edit#gid=0`

Your **Sheet ID** is: `1ABC123XYZ456` (the part between `/d/` and `/edit`)

### Step 5: Update Your Plugin

Open `simple-sharing.js` and replace line 6:

```javascript
this.SHARED_TEMPLATES_URL = 'https://docs.google.com/spreadsheets/d/1ABC123XYZ456/export?format=csv&gid=0';
```

Replace `1ABC123XYZ456` with your actual Sheet ID.

## ✅ Done! That's It!

### How It Works:

1. **Team members edit the Google Sheet** directly (just like any spreadsheet)
2. **Plugin automatically syncs** every 5 minutes
3. **New templates appear** with `[SHARED]` prefix
4. **Everyone can favorite** their preferred templates
5. **Names and pronouns** get replaced automatically

### Adding New Templates:

1. **Open your Google Sheet**
2. **Add a new row** with:
   - Template name
   - Template content (use "NAME" for student name)
   - Your name
   - Today's date
3. **Save** (auto-saves)
4. **Plugin syncs within 5 minutes**

### Team Sharing:

When someone saves a custom template in the plugin, they get a dialog showing:
- Exactly what to copy
- Where to paste it in the sheet
- One-click copy button

## 🎯 Example Sheet Structure

```
| Name                    | Content                                           | Author      | Date     |
|------------------------|---------------------------------------------------|-------------|----------|
| 7th Grade Math Goal    | By DATE, NAME will solve linear equations...     | Math Team   | 1/15/24  |
| Reading Comprehension  | NAME will answer questions about text...         | ELA Team    | 1/16/24  |
| Behavior Support       | NAME will follow classroom rules...              | Ms. Johnson | 1/17/24  |
| Communication Goal     | NAME will use complete sentences...              | SLP         | 1/18/24  |
```

## 🔧 Troubleshooting

**Templates not loading?**
- Make sure sheet is published to web
- Check that Sheet ID is correct in plugin
- Verify sheet has the right column headers

**Permission errors?**
- Sheet must be published (not just shared)
- Use "Publish to web", not regular sharing

**Templates not updating?**
- Check "Automatically republish when changes are made" is enabled
- Plugin syncs every 5 minutes, wait a bit

## 🎉 Benefits of This Approach

- ✅ **No API keys needed**
- ✅ **No file uploads/downloads**
- ✅ **Real-time collaboration** 
- ✅ **Easy to edit** (just use Google Sheets)
- ✅ **Automatic sync** every 5 minutes
- ✅ **Works with favorites** system
- ✅ **Student name/pronoun** replacement

This is the simplest possible setup - just create a sheet, publish it, and paste the ID!


