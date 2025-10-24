# SEIS IEP Template Assistant

A Chrome extension designed to speed up the IEP process in SEIS (Special Education Information System) by providing template verbiage that automatically adjusts based on student name and gender, with collaborative sharing capabilities.

## Features

### 🎯 **Smart Student Detection**
- **Automatic Detection**: Tries to identify student name and gender from SEIS page elements
- **Manual Input Fallback**: Easy dialog to set student info if auto-detection fails
- **Persistent Storage**: Remembers student info for the current session
- **Real-time Processing**: Templates automatically use correct name and pronouns

### 📝 **Template System**
- **Auto-Template Suggestions**: Automatically detects field context and suggests relevant templates when you click on form fields
- **Dynamic Text Replacement**: All templates automatically replace "NAME" with student's actual first name
- **Gender-Based Pronouns**: Automatically switches pronouns (he/him/his vs she/her/hers) based on student gender
- **Pre-Built Templates**: Includes comprehensive IEP section templates for:
  - Communication Development
  - Gross/Fine Motor Development
  - Social Emotional/Behavioral
  - Vocational
  - Adaptive/Daily Living Skills
  - Health
  - Special Factors
  - English Learner
  - Behavior
  - Service Options
  - LRE Consideration
  - FAPE
  - Transportation
  - ESY
  - Regression/Recoupment
  - Transition

### 🎯 **IEP Goals by Grade Level**
- **Comprehensive Goal Library**: Pre-built goals for grades 6-12
- **Subject Areas**: Reading Comprehension, Mathematics, Writing, and more
- **Standards Aligned**: Each goal includes corresponding state standards
- **Complete Format**: Includes goal description, area of need, measurable goal, standards alignment, and responsible parties
- **Grade-Specific**: Goals are developmentally appropriate for each grade level
- **Easy Selection**: Three-step process: Select Grade → Select Subject Area → Select Specific Goal

### 🌟 **Favorites & Organization**
- **Personal Favorites**: Star your most-used templates - they appear first in the list
- **Smart Field Detection**: Analyzes field names, IDs, labels, and surrounding text to suggest the most appropriate template
- **Custom Templates**: Save your own frequently-used text snippets for reuse

### 🤝 **Team Collaboration**
- **Shared Templates**: JSON-based sharing system for team template libraries
- **Template Attribution**: See who created each shared template
- **Personal Favorites**: Each user can favorite different templates from the shared library
- **Easy Integration**: Works seamlessly with SEIS forms through both auto-suggestions and a floating button interface

## Installation

### Option 1: Download from GitHub (Recommended)
1. Go to [https://github.com/rpdavis/SEISplugin](https://github.com/rpdavis/SEISplugin)
2. Click the green "Code" button → "Download ZIP"
3. Extract the ZIP file to a folder on your computer
4. Open Chrome and go to `chrome://extensions/`
5. Enable "Developer mode" in the top right corner
6. Click "Load unpacked" and select the extracted folder
7. The extension should now appear in your Chrome extensions

### Option 2: Clone with Git
```bash
git clone https://github.com/rpdavis/SEISplugin.git
cd SEISplugin
```
Then follow steps 4-7 above.

### Option 3: Manual File Transfer
1. Get the plugin files from a colleague
2. Follow steps 4-7 above

## Usage

### Basic Usage

#### Auto-Suggestion Mode (NEW!)
1. Navigate to your SEIS IEP form
2. Set the student's gender using the extension popup (click the extension icon in the toolbar)
3. Click on any text field in the SEIS form
4. Wait 1 second - if the extension detects the field type, it will show an auto-suggestion popup
5. Click "Use Template" to insert the suggested template, or "×" to dismiss
6. The template text will be inserted into the field with the correct gender pronouns

#### Manual Mode
1. Navigate to your SEIS IEP form
2. Set the student's gender using the extension popup (click the extension icon in the toolbar)
3. Click on any text field in the SEIS form where you want to insert template text
4. Click the green 📝 button that appears on the page
5. Select the appropriate template section from the panel
6. The template text will be inserted into the field with the correct gender pronouns

### Custom Templates
1. Type your custom text in any SEIS form field
2. Click the green 📝 button to open the template panel
3. Enter a name for your custom template in the "Template name" field
4. Click "Save Current Field"
5. Your custom template is now saved and can be used in any IEP

### Managing Templates
- Use the extension popup to clear all custom templates if needed
- Delete individual custom templates using the × button next to each template
- Switch between male and female templates using the gender selector

## Template Customization

All template text uses "NAME" as a placeholder for the student's name. The templates automatically adjust pronouns based on the selected gender:

- **Male**: he, him, his
- **Female**: she, her, hers

## Files Structure

- `manifest.json` - Extension configuration
- `content.js` - Main script that runs on SEIS pages
- `popup.html` - Extension popup interface
- `popup.js` - Popup functionality
- `styles.css` - Styling for the template panel
- `templates.js` - Template data storage

## Browser Compatibility

This extension is designed for Google Chrome and other Chromium-based browsers using Manifest V3.

## Privacy

All data is stored locally in Chrome's storage. No information is sent to external servers.

## Version

Current version: 1.0

## Support

For issues or feature requests, please contact your system administrator or the extension developer.
