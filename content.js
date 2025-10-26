// Content script for SEIS IEP Template Assistant
(function() {
  'use strict';

  let currentGender = 'male'; // Default gender
  let customTemplates = {}; // Store custom templates
  let isInjected = false;
  let studentDetector = null; // Student detection system
  let autoSuggestionsEnabled = true; // Control auto-suggestions
  let popupPosition = 'under'; // Popup position: 'under', 'above', 'right', 'mini'
  let templateColors = { default: 'rgb(78, 78, 78)' }; // Default color for all templates

  // Export all templates to JSON file (overrides + customs only for small file size)
  function exportAllTemplates() {
    // Build list of all keys to export (including category-based goal storage)
    const goalCategories = ['ELA', 'Math', 'Speech', 'Behavior', 'Executive_Functioning', 'Self_Advocacy', 'Other'];
    const accommodationTypes = ['Instruction', 'Assessment'];
    const keysToExport = [
      'custom_goal_templates',
      ...accommodationTypes.map(type => `custom_accommodations_${type}`),
      ...accommodationTypes.map(type => `accommodation_overrides_${type}`),
      ...accommodationTypes.map(type => `deleted_accommodations_${type}`),
      'field_template_overrides', 'deleted_field_templates',
      'hidden_standard_templates', 'hidden_standard_accommodations',
      'standard_template_colors',
      ...goalCategories.map(cat => `goal_overrides_${cat}`),
      ...goalCategories.map(cat => `deleted_goals_${cat}`)
    ];
    
    chrome.storage.sync.get(keysToExport, function(result) {
      const exportData = {
        // Goal overrides by category
        goalOverrides: {},
        deletedGoals: {},
        customGoals: result.custom_goal_templates || [],
        
        // Accommodation overrides and customs by type
        accommodationOverrides: {},
        deletedAccommodations: {},
        customAccommodations: {},
        
        fieldTemplateOverrides: result.field_template_overrides || {},
        deletedFieldTemplates: result.deleted_field_templates || [],
        hiddenStandardTemplates: result.hidden_standard_templates || [],
        hiddenStandardAccommodations: result.hidden_standard_accommodations || [],
        templateColors: result.standard_template_colors || {},
        
        version: '2.2',
        exportDate: new Date().toISOString(),
        exportType: 'overrides_and_customs_v3'
      };
      
      // Consolidate category-based goals into export structure
      goalCategories.forEach(cat => {
        exportData.goalOverrides[cat] = result[`goal_overrides_${cat}`] || {};
        exportData.deletedGoals[cat] = result[`deleted_goals_${cat}`] || [];
      });
      
      // Consolidate type-based accommodations into export structure
      accommodationTypes.forEach(type => {
        exportData.customAccommodations[type] = result[`custom_accommodations_${type}`] || [];
        exportData.accommodationOverrides[type] = result[`accommodation_overrides_${type}`] || {};
        exportData.deletedAccommodations[type] = result[`deleted_accommodations_${type}`] || [];
      });
      
      const jsonStr = JSON.stringify(exportData, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `seis-iep-customizations-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      
      console.log('📥 Exported customizations:', (jsonStr.length / 1024).toFixed(2), 'KB');
      alert('Templates exported successfully! This file contains only your customizations (edits, deletions, and custom templates).');
    });
  }
  
  // Import templates from JSON file
  function importTemplates() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json';
    input.onchange = function(e) {
      const file = e.target.files[0];
      if (!file) return;
      
      const reader = new FileReader();
      reader.onload = function(event) {
        try {
          const importData = JSON.parse(event.target.result);
          
          if (!['overrides_and_customs_v3', 'overrides_and_customs_v2', 'overrides_and_customs'].includes(importData.exportType)) {
            alert('Invalid or outdated template file format. Please export templates using the latest version.');
            return;
          }
          
          const importDataToSet = {
            custom_goal_templates: importData.customGoals || [],
            field_template_overrides: importData.fieldTemplateOverrides || {},
            deleted_field_templates: importData.deletedFieldTemplates || [],
            hidden_standard_templates: importData.hiddenStandardTemplates || [],
            hidden_standard_accommodations: importData.hiddenStandardAccommodations || [],
            standard_template_colors: importData.templateColors || {}
          };
          
          // Import category-based goal data
          const goalCategories = ['ELA', 'Math', 'Speech', 'Behavior', 'Executive_Functioning', 'Self_Advocacy', 'Other'];
          if (importData.goalOverrides && typeof importData.goalOverrides === 'object') {
            goalCategories.forEach(cat => {
              importDataToSet[`goal_overrides_${cat}`] = importData.goalOverrides[cat] || {};
              importDataToSet[`deleted_goals_${cat}`] = importData.deletedGoals?.[cat] || [];
            });
          }
          
          // Import type-based accommodation data
          const accommodationTypes = ['Instruction', 'Assessment'];
          if (importData.customAccommodations && typeof importData.customAccommodations === 'object') {
            accommodationTypes.forEach(type => {
              importDataToSet[`custom_accommodations_${type}`] = importData.customAccommodations[type] || [];
              importDataToSet[`accommodation_overrides_${type}`] = importData.accommodationOverrides?.[type] || {};
              importDataToSet[`deleted_accommodations_${type}`] = importData.deletedAccommodations?.[type] || [];
            });
          }
          
          chrome.storage.sync.set(importDataToSet, function() {
            if (chrome.runtime.lastError) {
              alert('Import failed: ' + chrome.runtime.lastError.message);
              return;
            }
            console.log('📤 Customizations imported successfully');
            alert('Templates imported successfully! Reloading page...');
            setTimeout(() => location.reload(), 1000);
          });
        } catch (error) {
          alert('Error reading file: ' + error.message);
        }
      };
      reader.readAsText(file);
    };
    input.click();
  }
  
  // Reset templates to factory defaults (clears all overrides and deletions)
  function resetToDefaults() {
    if (!confirm('This will clear all edits and deletions, restoring original templates. Custom templates you created will be preserved. Continue?')) {
      return;
    }
    
    // Clear all override and deletion data (including category-based goal and type-based accommodation storage)
    const goalCategories = ['ELA', 'Math', 'Speech', 'Behavior', 'Executive_Functioning', 'Self_Advocacy', 'Other'];
    const accommodationTypes = ['Instruction', 'Assessment'];
    
    const resetData = {
      field_template_overrides: {},
      deleted_field_templates: [],
      hidden_standard_templates: [],
      hidden_standard_accommodations: [],
      standard_template_colors: {}
    };
    
    // Add category-based goal keys
    goalCategories.forEach(cat => {
      resetData[`goal_overrides_${cat}`] = {};
      resetData[`deleted_goals_${cat}`] = [];
    });
    
    // Add type-based accommodation keys
    accommodationTypes.forEach(type => {
      resetData[`accommodation_overrides_${type}`] = {};
      resetData[`deleted_accommodations_${type}`] = [];
    });
    
    chrome.storage.sync.set(resetData, function() {
      if (chrome.runtime.lastError) {
        alert('Reset failed: ' + chrome.runtime.lastError.message);
        return;
      }
      console.log('🔄 Cleared all overrides - templates reset to factory defaults');
      alert('Templates reset to defaults! Reloading page...');
      setTimeout(() => location.reload(), 1000);
    });
  }

  // No migration needed - keeping hard-coded templates as base
  // Users can create overrides which are stored separately
  async function migrateTemplatesToStorage() {
    // Migration disabled - we're keeping hard-coded templates and using override system
    console.log('ℹ️ Using hard-coded templates with override system (no migration needed)');
    return Promise.resolve();
  }

  // Initialize the extension
  async function init() {
    console.log('🚀 SEIS Extension: Starting initialization...');
    if (isInjected) {
      console.log('⚠️ SEIS Extension: Already injected, skipping');
      return;
    }
    isInjected = true;
    
    // Run migration first
    await migrateTemplatesToStorage();
    
    try {
      // Initialize student detector
      if (typeof StudentDetector !== 'undefined') {
        console.log('📝 SEIS Extension: Initializing StudentDetector...');
        studentDetector = new StudentDetector();
        await studentDetector.init();
      } else {
        console.log('⚠️ SEIS Extension: StudentDetector not available');
      }
    
    loadStoredData();
    createTemplateButton();
    attachFieldListeners();
    checkAndCreateManageTemplatesButton(); // Create Manage Templates button if on appropriate page
    checkAndCreateAddGoalButton(); // Create Add Goal button if on Goals page
    observePageChanges(); // Watch for page navigation
      console.log('✅ SEIS IEP Template Assistant loaded successfully!');
      console.log('🎯 IEP_TEMPLATES available:', typeof IEP_TEMPLATES !== 'undefined');
      console.log('🎯 IEP_GOALS available:', typeof IEP_GOALS !== 'undefined');
      if (typeof IEP_GOALS !== 'undefined') {
        const goalCount = Object.keys(IEP_GOALS).length;
        console.log(`🎯 Found ${goalCount} goal grade levels`);
      }
    } catch (error) {
      console.error('❌ SEIS Extension: Error during initialization:', error);
    }
  }
  
   // Observe page changes to remove buttons when leaving their respective pages
   function observePageChanges() {
     // Watch for title changes
     const titleObserver = new MutationObserver(() => {
       const pageTitle = document.title;
       const isGoalsPage = pageTitle === 'SEIS - Goal' || pageTitle === 'SEIS -  Goal';
       const isSupplementaryAidsPage = pageTitle.includes('supplementary aid');
       
       const existingGoalBtn = document.getElementById('seis-add-goal-btn');
       const existingSaveGoalBtn = document.getElementById('seis-save-goal-btn');
       const existingAccommodationBtn = document.getElementById('seis-add-accommodation-btn');
       const existingManageTemplatesBtn = document.getElementById('seis-manage-templates-btn');
       
       if (existingGoalBtn && !isGoalsPage) {
         console.log(`🔄 Page changed away from Goals (${document.title}) - removing Add Goal button`);
         existingGoalBtn.remove();
       }
       
       if (existingSaveGoalBtn && !isGoalsPage) {
         console.log(`🔄 Page changed away from Goals (${document.title}) - removing Save Goal button`);
         existingSaveGoalBtn.remove();
       }
       
       // Create goal buttons when navigating TO Goals page
       if (isGoalsPage && !existingGoalBtn && !existingSaveGoalBtn) {
         console.log(`🔄 Page changed to Goals (${document.title}) - creating goal buttons`);
         checkAndCreateAddGoalButton();
       }
       
       if (existingAccommodationBtn && !isSupplementaryAidsPage) {
         console.log(`🔄 Page changed away from Supplementary Aids (${document.title}) - removing Add Accommodations button`);
         existingAccommodationBtn.remove();
       }
       
       // Check if we need to show/hide the Manage Templates button
       const currentPage = detectCurrentSEISPage();
       const pagesWithFieldTemplates = ['Present Levels', 'Special Factors', 'Services', 'Educational Setting'];
       const shouldShowManageTemplates = pagesWithFieldTemplates.includes(currentPage);
       
       if (existingManageTemplatesBtn && !shouldShowManageTemplates) {
         console.log(`🔄 Page changed away from field template page (${document.title}) - removing Manage Templates button`);
         existingManageTemplatesBtn.remove();
       } else if (!existingManageTemplatesBtn && shouldShowManageTemplates) {
         console.log(`🔄 Page changed to field template page (${document.title}) - creating Manage Templates button`);
         checkAndCreateManageTemplatesButton();
       }
     });
     
     // Observe the title element
     const titleElement = document.querySelector('title');
     if (titleElement) {
       titleObserver.observe(titleElement, {
         childList: true,
         characterData: true,
         subtree: true
       });
     }
  }

  // Load stored data from Chrome storage
  function loadStoredData() {
    chrome.storage.sync.get(['gender', 'customTemplates', 'autoSuggestionsEnabled', 'popupPosition', 'templateColors'], function(result) {
      currentGender = result.gender || 'male';
      customTemplates = result.customTemplates || {};
      autoSuggestionsEnabled = result.autoSuggestionsEnabled !== false; // Default to true
      popupPosition = result.popupPosition || 'under'; // Default to under
      templateColors = result.templateColors || { default: 'rgb(78, 78, 78)' };
    });
  }

  // Save data to Chrome storage
  function saveData(key, value) {
    chrome.storage.sync.set({ [key]: value });
  }

  // Create floating template button
  function createTemplateButton() {
    // Only create button if auto-suggestions are enabled (plugin is on)
    if (!autoSuggestionsEnabled) {
      console.log('🚫 Plugin disabled - not showing menu button');
      return;
    }
    
    const button = document.createElement('div');
    button.id = 'seis-template-btn';
    button.innerHTML = `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <line x1="4" x2="20" y1="6" y2="6"/>
        <line x1="4" x2="20" y1="12" y2="12"/>
        <line x1="4" x2="20" y1="18" y2="18"/>
      </svg>
    `;
     button.title = 'Open SEIS Template Menu - Access templates, settings, and tools';
    button.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      width: 50px;
      height: 50px;
      background: #4CAF50;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
      cursor: pointer;
      z-index: 10000;
      box-shadow: 0 2px 10px rgba(0,0,0,0.3);
      transition: all 0.3s ease;
    `;
    
    button.addEventListener('click', toggleTemplatePanel);
    button.addEventListener('mouseenter', function() {
      this.style.transform = 'scale(1.1)';
    });
    button.addEventListener('mouseleave', function() {
      this.style.transform = 'scale(1)';
    });
    
    document.body.appendChild(button);
  }

  // Create and toggle template panel
  async function toggleTemplatePanel() {
    let panel = document.getElementById('seis-template-panel');
    
    if (panel) {
      panel.remove();
      return;
    }

    // Check if student info is available, if not, prompt for it
    if (studentDetector && !studentDetector.hasStudentInfo()) {
      const studentInfo = await studentDetector.showStudentInfoDialog();
      if (!studentInfo) {
        return; // User cancelled
      }
    }

    // Get current student info for display
    const studentInfo = studentDetector ? studentDetector.getCurrentStudent() : null;
    const displayName = studentInfo?.firstName || 'Student';
    const displayGender = studentInfo?.gender || currentGender;

    panel = document.createElement('div');
    panel.id = 'seis-template-panel';
    panel.innerHTML = `
      <div class="template-header">
        <h3>📝 SEIS IEP Assistant</h3>
        <button id="close-panel">×</button>
      </div>
      ${studentInfo && studentInfo.name ? 
        `<div class="student-info" style="background: #e8f5e8; padding: 10px; border-radius: 5px; margin-bottom: 15px;">
          <strong>Student:</strong> ${studentInfo.name} (${studentInfo.gender === 'male' ? 'he/him' : 'she/her'})
          <button id="change-student" style="float: right; background: #007bff; color: white; border: none; padding: 4px 8px; border-radius: 3px; cursor: pointer; font-size: 12px;">Change</button>
        </div>` : 
        `<div class="student-info" style="background: #fff3cd; padding: 10px; border-radius: 5px; margin-bottom: 15px;">
          <strong>⚠ No student info set</strong>
          <button id="set-student" style="float: right; background: #ffc107; color: black; border: none; padding: 4px 8px; border-radius: 3px; cursor: pointer; font-size: 12px;">Set Student Info</button>
        </div>`
      }
      <div class="auto-suggestions-toggle" style="background: #f0f8ff; padding: 12px; border-radius: 6px; margin-bottom: 15px; border-left: 4px solid #2196F3;">
        <label style="display: flex; align-items: center; cursor: pointer; margin: 0;">
          <input type="checkbox" id="auto-suggestions-toggle" ${autoSuggestionsEnabled ? 'checked' : ''} style="margin-right: 8px; transform: scale(1.2);">
          <span style="font-weight: 500; font-size: 14px;">Enable Auto-Suggestions</span>
        </label>
        <div style="font-size: 12px; color: #666; margin-top: 6px;">
          ${autoSuggestionsEnabled ? '✅ Templates will appear automatically when you click fields' : '⏸️ Auto-suggestions paused - use manual template selection only'}
        </div>
      </div>
      <div class="popup-controls" style="background: #f0f8f0; padding: 12px; border-radius: 6px; margin-bottom: 15px; border-left: 4px solid #4CAF50;">
        <div style="margin-bottom: 12px;">
          <label style="font-weight: 500; font-size: 14px; margin-bottom: 8px; display: block;">📍 Popup Position</label>
          <select id="popup-position-select" style="width: 100%; padding: 6px; border: 1px solid #ddd; border-radius: 4px; font-size: 13px;">
            <option value="under" ${popupPosition === 'under' ? 'selected' : ''}>Under Field</option>
            <option value="above" ${popupPosition === 'above' ? 'selected' : ''}>Above Field</option>
            <option value="right" ${popupPosition === 'right' ? 'selected' : ''}>Right of Field</option>
          </select>
        </div>
        <div>
          <label style="font-weight: 500; font-size: 14px; margin-bottom: 8px; display: block;">📏 Popup Size</label>
          <div style="display: flex; gap: 15px;">
            <label style="display: flex; align-items: center; cursor: pointer; font-size: 12px;">
              <input type="radio" name="popup-size" value="normal" ${popupPosition !== 'mini' ? 'checked' : ''} style="margin-right: 6px;"> Normal (Full Details)
            </label>
            <label style="display: flex; align-items: center; cursor: pointer; font-size: 12px;">
              <input type="radio" name="popup-size" value="mini" ${popupPosition === 'mini' ? 'checked' : ''} style="margin-right: 6px;"> Mini (Titles Only)
            </label>
          </div>
        </div>
        <div style="font-size: 12px; color: #666; margin-top: 6px;">
          Choose popup position and size for template suggestions
        </div>
      </div>
      <div class="gender-selector" style="display: none;">
        <label>
          <input type="radio" name="gender" value="male" ${displayGender === 'male' ? 'checked' : ''}> Male
        </label>
        <label>
          <input type="radio" name="gender" value="female" ${displayGender === 'female' ? 'checked' : ''}> Female
        </label>
      </div>
        <div class="template-management" style="background: #fff3e0; padding: 12px; border-radius: 6px; margin-top: 15px; border-left: 4px solid #FF9800;">
          <h4 style="margin: 0 0 10px 0; color: #F57C00; font-size: 14px;">📦 Template Management</h4>
          <div style="display: flex; flex-direction: column; gap: 8px;">
            <button id="export-templates-btn" style="background: #4CAF50; color: white; border: none; padding: 8px 12px; border-radius: 4px; cursor: pointer; font-size: 13px;">📥 Export All Templates</button>
            <button id="import-templates-btn" style="background: #2196F3; color: white; border: none; padding: 8px 12px; border-radius: 4px; cursor: pointer; font-size: 13px;">📤 Import Templates</button>
            <button id="reset-defaults-btn" style="background: #f44336; color: white; border: none; padding: 8px 12px; border-radius: 4px; cursor: pointer; font-size: 13px;">🔄 Reset to Defaults</button>
      </div>
          <div style="font-size: 11px; color: #666; margin-top: 8px;">
            Export to backup or share templates. Import to restore from file. Reset to restore original templates.
        </div>
        </div>
        <div style="background: #e3f2fd; padding: 12px; border-radius: 6px; margin-top: 15px; border-left: 4px solid #2196F3; font-size: 12px; line-height: 1.5;">
          <strong style="display: block; margin-bottom: 8px; font-size: 13px;">🎯 How to Use:</strong>
          <ul style="margin: 0; padding-left: 20px;">
            <li><strong>Field Templates:</strong> Click any text field to see suggested templates with full verbiage. Use the ✎ icon to edit or color selector to organize templates.</li>
            <li><strong>Goals:</strong> On the Goal page, use the ➕ icon to add complete goals or 💾 to save current goal fields as templates.</li>
            <li><strong>Accommodations:</strong> On Supplementary Aids page (when "Other" selected), use the ➕ icon to select multiple accommodations at once.</li>
            <li><strong>Manage Templates:</strong> Use the 📝 icon (appears on Present Levels, Special Factors, Services, Educational Setting pages) to edit or organize all field templates.</li>
            <li><strong>Save Custom Templates:</strong> When viewing field templates, click the green 💾 button to save your current field content as a reusable template.</li>
            <li><strong>Customize View:</strong> Use settings above to adjust popup position (under/above/right), size (normal/mini), and save your preferences.</li>
          </ul>
        </div>
      </div>
    `;
    
    panel.style.cssText = `
      position: fixed;
      top: 80px;
      right: 20px;
      width: 350px;
      max-height: 80vh;
      background: white;
      border: 1px solid #ddd;
      border-radius: 8px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.3);
      z-index: 10001;
      padding: 20px;
      overflow-y: auto;
      font-family: Arial, sans-serif;
    `;
    
    document.body.appendChild(panel);
    attachPanelListeners(panel);
  }

  // Legacy section buttons removed - now using field-specific templates

  // Legacy goal dropdown functions removed - now using dedicated "Add Goal" button

  // Get favorites count text
  function getFavoritesCountText() {
    const favoriteCount = Object.values(customTemplates).filter(template => 
      (typeof template === 'object' && template.isFavorite) || false
    ).length;
    
    if (favoriteCount === 0) return '';
    return `<span style="color: #ffc107; font-size: 0.9em;">(⭐ ${favoriteCount} favorite${favoriteCount !== 1 ? 's' : ''})</span>`;
  }

  // Generate custom template buttons (favorites first)
  function generateCustomTemplateButtons() {
    const templateEntries = Object.entries(customTemplates);
    
    // Sort templates: favorites first, then alphabetical
    const sortedTemplates = templateEntries.sort((a, b) => {
      const [nameA, templateA] = a;
      const [nameB, templateB] = b;
      
      const isFavoriteA = (typeof templateA === 'object' && templateA.isFavorite) || false;
      const isFavoriteB = (typeof templateB === 'object' && templateB.isFavorite) || false;
      
      // Favorites first
      if (isFavoriteA && !isFavoriteB) return -1;
      if (!isFavoriteA && isFavoriteB) return 1;
      
      // Then alphabetical
      return nameA.localeCompare(nameB);
    });
    
    return sortedTemplates.map(([name, template]) => {
      const isFavorite = (typeof template === 'object' && template.isFavorite) || false;
      const isShared = (typeof template === 'object' && template.shared) || false;
      const author = (typeof template === 'object' && template.author) || '';
      
      const starIcon = isFavorite ? '⭐' : '☆';
      const starTitle = isFavorite ? 'Remove from favorites' : 'Add to favorites';
      const authorText = author ? ` (by ${author})` : '';
      
      return `<div class="custom-template-item" style="display: flex; align-items: center; margin: 5px 0; ${isFavorite ? 'background: #fff3cd; border-radius: 5px; padding: 5px;' : ''}">
        <button class="favorite-btn" data-template="${name}" title="${starTitle}" style="background: none; border: none; font-size: 16px; cursor: pointer; margin-right: 5px;">${starIcon}</button>
        <button class="custom-btn" data-template="${name}" style="flex: 1; text-align: left; background: ${isFavorite ? '#ffc107' : '#f8f9fa'}; border: 1px solid #ddd; padding: 8px; border-radius: 3px; cursor: pointer;">${name}${authorText}</button>
        ${!isShared ? `<button class="delete-custom" data-template="${name}" style="background: #dc3545; color: white; border: none; border-radius: 3px; width: 25px; height: 25px; cursor: pointer; margin-left: 5px;">×</button>` : ''}
      </div>`;
    }).join('');
  }

  // Attach panel event listeners
  function attachPanelListeners(panel) {
    // Close panel
    panel.querySelector('#close-panel').addEventListener('click', () => panel.remove());
    
    // Student info buttons
    const changeBtn = panel.querySelector('#change-student');
    const setBtn = panel.querySelector('#set-student');
    
    if (changeBtn) {
      changeBtn.addEventListener('click', async () => {
        if (studentDetector) {
          await studentDetector.showStudentInfoDialog();
          panel.remove(); // Refresh panel
          toggleTemplatePanel();
        }
      });
    }
    
    if (setBtn) {
      setBtn.addEventListener('click', async () => {
        if (studentDetector) {
          await studentDetector.showStudentInfoDialog();
          panel.remove(); // Refresh panel
          toggleTemplatePanel();
        }
      });
    }
    
    // Auto-suggestions toggle
    const autoSuggestionsToggle = panel.querySelector('#auto-suggestions-toggle');
    if (autoSuggestionsToggle) {
      autoSuggestionsToggle.addEventListener('change', function() {
        autoSuggestionsEnabled = this.checked;
        saveData('autoSuggestionsEnabled', autoSuggestionsEnabled);
        console.log(`🔄 Auto-suggestions ${autoSuggestionsEnabled ? 'enabled' : 'disabled'}`);
        
        // Show or hide menu button based on enabled state
        const menuBtn = document.getElementById('seis-template-btn');
        if (autoSuggestionsEnabled && !menuBtn) {
          createTemplateButton();
        } else if (!autoSuggestionsEnabled && menuBtn) {
          menuBtn.remove();
        }
        
        // Update the status text
        const statusDiv = panel.querySelector('.auto-suggestions-toggle div');
        if (statusDiv) {
          statusDiv.textContent = autoSuggestionsEnabled ? 
            '✅ Templates will appear automatically when you click fields' : 
            '⏸️ Auto-suggestions paused - use manual template selection only';
        }
      });
    }
    
    // Popup position selector (removed - now handled below with mini mode)
    
    // Popup size radio buttons
    // Parse current popup position to separate size and position
    let popupSize = 'normal';
    let popupPositionOnly = 'under';
    
    if (popupPosition === 'mini') {
      popupSize = 'mini';
      popupPositionOnly = 'under';
    } else if (popupPosition.startsWith('mini-')) {
      popupSize = 'mini';
      popupPositionOnly = popupPosition.replace('mini-', '');
    } else {
      popupSize = 'normal';
      popupPositionOnly = popupPosition;
    }
    
    panel.querySelectorAll('input[name="popup-size"]').forEach(radio => {
      radio.addEventListener('change', function() {
        popupSize = this.value;
        
        // Update combined position
        if (popupSize === 'mini') {
          popupPosition = `mini-${popupPositionOnly}`;
        } else {
          popupPosition = popupPositionOnly;
        }
        
        saveData('popupPosition', popupPosition);
        console.log(`📏 Popup size changed to: ${popupSize}, combined position: ${popupPosition}`);
      });
    });
    
    // Update position selector to work with mini mode
    const positionSelect = panel.querySelector('#popup-position-select');
    if (positionSelect) {
      positionSelect.addEventListener('change', function() {
        popupPositionOnly = this.value;
        
        // Update combined position
        if (popupSize === 'mini') {
          popupPosition = `mini-${popupPositionOnly}`;
        } else {
          popupPosition = popupPositionOnly;
        }
        
        saveData('popupPosition', popupPosition);
        console.log(`📍 Position changed to: ${popupPositionOnly}, combined: ${popupPosition}`);
      });
    }
    
    // Gender selection
    panel.querySelectorAll('input[name="gender"]').forEach(radio => {
      radio.addEventListener('change', function() {
        currentGender = this.value;
        saveData('gender', currentGender);
      });
    });
    
    // Export templates button
    const exportBtn = panel.querySelector('#export-templates-btn');
    if (exportBtn) {
      exportBtn.addEventListener('click', function() {
        exportAllTemplates();
      });
    }
    
    // Import templates button
    const importBtn = panel.querySelector('#import-templates-btn');
    if (importBtn) {
      importBtn.addEventListener('click', function() {
        importTemplates();
      });
    }
    
    // Reset to defaults button
    const resetBtn = panel.querySelector('#reset-defaults-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', function() {
        resetToDefaults();
      });
    }
    
    // Section buttons (removed - using field-specific templates now)
    
    // Goals system removed - now using dedicated "Add Goal" button
    
    // Save custom template
    panel.querySelector('#save-custom').addEventListener('click', function() {
      const name = panel.querySelector('#custom-name').value.trim();
      const activeField = document.activeElement;
      
      if (name && activeField && (activeField.tagName === 'TEXTAREA' || activeField.tagName === 'INPUT')) {
        customTemplates[name] = {
          content: activeField.value,
          author: 'You',
          date: new Date().toLocaleDateString(),
          local: true
        };
        saveData('customTemplates', customTemplates);
        panel.querySelector('#custom-name').value = '';
        
        // Refresh custom templates display
        const customSection = panel.querySelector('.custom-templates');
        customSection.innerHTML = generateCustomTemplateButtons();
        attachCustomTemplateListeners(panel);
        
        // Template saved successfully
        
        alert('Custom template saved!');
      } else {
        alert('Please enter a name and click on a text field first.');
      }
    });
    
    
    attachCustomTemplateListeners(panel);
  }

  // Attach custom template listeners
  function attachCustomTemplateListeners(panel) {
    // Custom template buttons
    panel.querySelectorAll('.custom-btn').forEach(btn => {
      btn.addEventListener('click', function() {
        const templateName = this.dataset.template;
        insertCustomTemplate(templateName);
        panel.remove();
      });
    });
    
    // Favorite buttons
    panel.querySelectorAll('.favorite-btn').forEach(btn => {
      btn.addEventListener('click', async function() {
        const templateName = this.dataset.template;
        await toggleTemplateFavorite(templateName);
        
        // Refresh display
        const customSection = panel.querySelector('.custom-templates');
        customSection.innerHTML = generateCustomTemplateButtons();
        attachCustomTemplateListeners(panel);
      });
    });
    
    // Delete custom template
    panel.querySelectorAll('.delete-custom').forEach(btn => {
      btn.addEventListener('click', function() {
        const templateName = this.dataset.template;
        if (confirm(`Delete template "${templateName}"?`)) {
          delete customTemplates[templateName];
          saveData('customTemplates', customTemplates);
          
          // Also remove from favorites if it was favorited
          removeFavorite(templateName);
          
          // Refresh display
          const customSection = panel.querySelector('.custom-templates');
          customSection.innerHTML = generateCustomTemplateButtons();
          attachCustomTemplateListeners(panel);
        }
      });
    });
  }

  // Insert template text
  async function insertTemplate(section) {
    const activeField = document.activeElement;
    console.log('🔍 Active field:', activeField, 'Tag:', activeField?.tagName, 'Type:', activeField?.type);
    
    // Check for valid input fields (including Angular/SEIS special fields)
    if (!activeField || 
        (activeField.tagName !== 'TEXTAREA' && 
         activeField.tagName !== 'INPUT' && 
         !activeField.hasAttribute('contenteditable') &&
         !activeField.classList.contains('form-control'))) {
      
      // Try to find a recently focused field or use the stored reference
      let recentField = document.querySelector('textarea:focus, input:focus, .form-control:focus, [contenteditable]:focus');
      if (!recentField && window.lastFocusedField) {
        recentField = window.lastFocusedField;
        console.log('🎯 Using stored focused field:', recentField);
      }
      
      if (recentField) {
        console.log('🎯 Found field to insert into:', recentField);
        const template = await getProcessedTemplate(section);
        if (template) {
          insertTextAtCursor(recentField, template);
        }
        return;
      }
      
      alert('Please click on a text field first, then select a template.');
      return;
    }

     const template = await getProcessedTemplate(section);
    if (template) {
      insertTextAtCursor(activeField, template);
    } else {
      alert('Template not found for this section.');
    }
  }

   // Insert field-specific template using new nested structure
   async function insertFieldSpecificTemplate(fieldKey, templateIndex) {
     console.log(`📝 insertFieldSpecificTemplate called: fieldKey="${fieldKey}", templateIndex=${templateIndex}`);
     
     // Get current gender
     const gender = studentDetector ? studentDetector.getCurrentStudent().gender : currentGender;
     console.log(`👤 Using gender: ${gender}`);
     
     // Get the combined templates (same as what was shown in dialog)
     const combinedResult = await getCombinedFieldTemplates(fieldKey, gender);
     if (!combinedResult || !combinedResult.templates) {
       console.log(`❌ No combined templates found for ${fieldKey}`);
       alert('Templates not found.');
       return;
     }
     
     const templates = combinedResult.templates;
     console.log(`📊 Available templates:`, templates.map((t, i) => `${i}: ${t.name}`));
     
     // Use the template at the specified index from combined templates
     if (!templates || !templates[templateIndex]) {
       console.log(`❌ Template not found at index ${templateIndex}. Available templates:`, templates?.length || 0);
       if (templates) {
         console.log(`Template list:`, templates.map((t, i) => `${i}: ${t.name}`));
       }
       alert('Template not found.');
       return;
     }

     const templateData = templates[templateIndex];
     console.log(`✅ Using template at index ${templateIndex}:`, templateData.name);
     let template = templateData.template;

     // Process template with student info
     if (studentDetector && studentDetector.hasStudentInfo()) {
       template = studentDetector.processTemplate(template);
     } else {
       // Replace NAME placeholder with generic placeholder if no student info
       template = template.replace(/NAME/g, '[STUDENT NAME]');
     }

     // Get the target field
     const activeField = document.activeElement;
     let targetField = activeField;
     
     if (!targetField || 
         (targetField.tagName !== 'TEXTAREA' && 
          targetField.tagName !== 'INPUT' && 
          !targetField.hasAttribute('contenteditable') &&
          !targetField.classList.contains('form-control'))) {
       
       targetField = window.lastFocusedField;
     }

     if (targetField) {
       insertTextAtCursor(targetField, template);
       console.log(`✅ Inserted field-specific template: ${templateData.name}`);
       
       // If this is a goal field, offer to fill related fields
       const goalRelatedFields = ['goal', 'goalTitle', 'areaOfNeed', 'standardNum', 'baseline1'];
       const isGoalField = goalRelatedFields.some(field => 
         fieldKey === field || fieldKey.toLowerCase() === field.toLowerCase()
       );
       
       if (isGoalField && typeof IEP_GOALS !== 'undefined') {
         // Find the original goal data
         const goalData = findOriginalGoalData(templateData.name);
         if (goalData && confirm('Would you like to fill in all related goal fields automatically?')) {
           fillAllGoalFields(goalData, gender);
         }
       }
     } else {
       alert('Please click on a text field first, then select a template.');
     }
   }
   
   // Find the original goal data from the template name
   function findOriginalGoalData(templateName) {
     for (const [grade, subjects] of Object.entries(IEP_GOALS)) {
       for (const [subject, goals] of Object.entries(subjects)) {
         for (const [goalName, goalData] of Object.entries(goals)) {
           const expectedName = `${grade}th Grade - ${subject}: ${goalName}`;
           if (templateName === expectedName) {
             return {
               ...goalData,
               goalName: goalName,
               subject: subject,
               grade: grade
             };
           }
         }
       }
     }
     return null;
   }
   
   // Fill all goal-related fields
   function fillAllGoalFields(goalData, gender) {
     console.log(`🎯 Filling all goal fields with:`, goalData);
     
     const fieldsToFill = [
       {
         selector: '#goalTitle',
         content: goalData.goalName
       },
       {
         selector: '#areaOfNeed', 
         content: goalData.area
       },
       {
         selector: '#goal',
         content: goalData.goal
       },
       {
         selector: '#standardNum',
         content: goalData.standard
       },
       {
         selector: '#personsResponsible',
         content: 'Education Specialist/RSP teacher'
       }
     ];
     
     let filledCount = 0;
     
     fieldsToFill.forEach(fieldInfo => {
       const field = document.querySelector(fieldInfo.selector);
       if (field && fieldInfo.content) {
         // Process template with student info
         let content = fieldInfo.content;
         if (studentDetector && studentDetector.hasStudentInfo()) {
           content = studentDetector.processTemplate(content);
         } else {
           content = content.replace(/NAME/g, '[STUDENT NAME]');
         }
         
         insertTextAtCursor(field, content);
         filledCount++;
         console.log(`✅ Filled ${fieldInfo.selector} with: ${content.substring(0, 50)}...`);
       }
     });
     
     if (filledCount > 0) {
       alert(`Successfully filled ${filledCount} goal fields!`);
     } else {
       alert('No goal fields found to fill.');
     }
   }

   // Get processed template with student info
   async function getProcessedTemplate(section) {
     // Ensure student info is available
     if (studentDetector && !studentDetector.hasStudentInfo()) {
       const studentInfo = await studentDetector.showStudentInfoDialog();
       if (!studentInfo) {
         return null; // User cancelled
       }
     }

     // Get template from templates.js
     const gender = studentDetector ? studentDetector.getCurrentStudent().gender : currentGender;
     let template = getTemplateText(gender, section);
     
     if (template) {
       // Process template with student info
       if (studentDetector) {
         template = studentDetector.processTemplate(template);
       }
     }
     
     return template;
   }

   // Legacy insertGoalTemplate function removed - now using dedicated "Add Goal" button

  // Insert custom template
  async function insertCustomTemplate(templateName) {
    const activeField = document.activeElement;
    if (!activeField || (activeField.tagName !== 'TEXTAREA' && activeField.tagName !== 'INPUT')) {
      alert('Please click on a text field first, then select a template.');
      return;
    }

    // Ensure student info is available
    if (studentDetector && !studentDetector.hasStudentInfo()) {
      const studentInfo = await studentDetector.showStudentInfoDialog();
      if (!studentInfo) {
        return; // User cancelled
      }
    }

    const template = customTemplates[templateName];
    if (template) {
      let content = typeof template === 'string' ? template : template.content;
      
      // Process template with student info
      if (studentDetector) {
        content = studentDetector.processTemplate(content);
      }
      
      insertTextAtCursor(activeField, content);
    }
  }

  // Get template text (using the templates from templates.js)
  function getTemplateText(gender, section) {
    // This would normally import from templates.js, but for content scripts we'll inline it
    const templates = {
      male: {
        "Communication Development": "NAME is bilingual, fluent in both Spanish and English. He is able to express himself at school when communicating with both peers and adults. There are no communication development concerns impeding academic progress.",
        "Gross/Fine Motor Development": "NAME has age-appropriate gross and fine motor skills. He has neat and legible handwriting and is able to use school materials appropriately. He participates in PE without additional support. There are no concerns in this area related to academic progress.",
        "Social Emotional/Behavioral": "NAME is able to regulate his emotions while at school. He maintains a happy, upbeat demeanor and follows school-wide rules and expectations. Due to his social nature, he sometimes needs reminders in the classroom to stay on task; when redirected, NAME is respectful and receptive to corrective feedback.",
        "Vocational": "NAME is able to follow his school schedule and keep track of his belongings without additional prompting or support. He is able to keep his desk space and materials organized. He has great attendance and arrives at school prepared for the day. There are no concerns in this area related to academic progress.",
        "Adaptive/Daily Living Skills": "NAME is able to navigate campus independently and take care of his independent daily needs. There are no concerns in this area related to academic progress.",
        "Health": "NAME comes to school well-rested and ready to learn. Parents report that he is in good health.",
        "Special Factors": "NAME does not require assistive technology in order to access his education.\nNAME is not blind or visually impaired.\nNAME is not deaf or hard of hearing.",
        "English Learner": "The student who is an English Learner is currently participating in:\nComments:\nNAME is enrolled in AVID Excel which is a class specifically designed to support English Language Learners",
        "Behavior": "NAME is able to regulate his behavior in both the general education and small group settings.",
        "Service Options": "General education classes in math and English\nCo-Teach classes in math and English\nResource classes in math and English\n\nThe team discussed the options and determined that the appropriate placement for NAME is general education math and English with RSP study hall for support.",
        "LRE Consideration": "The benefits of specialized academic instruction during study hall outweigh the negative effects, such as less access to typically developing peers.\nThe team discussed the potential harmful effects to NAME, which include, but are not limited to, less exposure to Common Core curriculum and peer models, and determined that the possible benefits of specialized services, such as targeted small group instruction provided by [SERVICE/S] to address individualized needs, outweigh those potential harmful effects.\n\nThe team discussed the potential harmful effects to NAME which include, but are not limited to, less exposure to common core curriculum and peer models and determined that the possible benefits of specialized services to address individualized needs outweigh those potential harmful effects.",
        "FAPE": "Minutes are averaged based on a typical weekly schedule and may change due to holidays, school events, and changes to the academic calendar.\nNAME needs specialized academic instruction to access the general education curriculum, make progress, and receive educational benefit.\nThe team will meet with high school staff to determine NAME's needs when transitioning to high school.",
        "Transportation": "NAME does not require special education transportation as all services are provided at his school of residence, and his disability does not impact his ability to get to school.",
        "ESY": "NAME does not require ESY as he can recoup any lost skills in a timeline comparable to his general education peers.",
        "Regression/Recoupment": "NAME does not demonstrate significant regression after breaks longer than two weeks. Upon returning to school after summer, he has been able to recoup any lost learning within a reasonable amount of time and continue to make progress on his goals.",
        "Transition": "Quarterly thru 8th grade and then every semester in high school\nTransition to High School\nJepson SPED staff will meet with the appropriate high school staff to discuss NAME's transition to high school. There may also be an optional field trip for students to Vacaville High School in April or May to support the transition.\n7th grade transition: There will be ongoing collaboration with teachers to support NAME's learning needs and ensure appropriate instructional and testing accommodations are in place."
      },
      female: {
        "Communication Development": "NAME is bilingual, fluent in both Spanish and English. She is able to express herself at school when communicating with both peers and adults. There are no communication development concerns impeding academic progress.",
        "Gross/Fine Motor Development": "NAME has age-appropriate gross and fine motor skills. She has neat and legible handwriting and is able to use school materials appropriately. She participates in PE without additional support. There are no concerns in this area related to academic progress.",
        "Social Emotional/Behavioral": "NAME is able to regulate her emotions while at school. She maintains a happy, upbeat demeanor and follows school-wide rules and expectations. Due to her social nature, she sometimes needs reminders in the classroom to stay on task; when redirected, NAME is respectful and receptive to corrective feedback.",
        "Vocational": "NAME is able to follow her school schedule and keep track of her belongings without additional prompting or support. She is able to keep her desk space and materials organized. She has great attendance and arrives at school prepared for the day. There are no concerns in this area related to academic progress.",
        "Adaptive/Daily Living Skills": "NAME is able to navigate campus independently and take care of her independent daily needs. There are no concerns in this area related to academic progress.",
        "Health": "NAME comes to school well-rested and ready to learn. Parents report that she is in good health.",
        "Special Factors": "NAME does not require assistive technology in order to access her education.\nNAME is not blind or visually impaired.\nNAME is not deaf or hard of hearing.",
        "English Learner": "The student who is an English Learner is currently participating in:\nComments:\nNAME is enrolled in AVID Excel which is a class specifically designed to support English Language Learners",
        "Behavior": "NAME is able to regulate her behavior in both the general education and small group settings.",
        "Service Options": "General education classes in math and English\nCo-Teach classes in math and English\nResource classes in math and English\n\nThe team discussed the options and determined that the appropriate placement for NAME is general education math and English with RSP study hall for support.",
        "LRE Consideration": "The benefits of specialized academic instruction during study hall outweigh the negative effects, such as less access to typically developing peers.\nThe team discussed the potential harmful effects to NAME, which include, but are not limited to, less exposure to Common Core curriculum and peer models, and determined that the possible benefits of specialized services, such as targeted small group instruction provided by [SERVICE/S] to address individualized needs, outweigh those potential harmful effects.\n\nThe team discussed the potential harmful effects to NAME which include, but are not limited to, less exposure to common core curriculum and peer models and determined that the possible benefits of specialized services to address individualized needs outweigh those potential harmful effects.",
        "FAPE": "Minutes are averaged based on a typical weekly schedule and may change due to holidays, school events, and changes to the academic calendar.\nNAME needs specialized academic instruction to access the general education curriculum, make progress, and receive educational benefit.\nThe team will meet with high school staff to determine NAME's needs when transitioning to high school.",
        "Transportation": "NAME does not require special education transportation as all services are provided at her school of residence, and her disability does not impact her ability to get to school.",
        "ESY": "NAME does not require ESY as she can recoup any lost skills in a timeline comparable to her general education peers.",
        "Regression/Recoupment": "NAME does not demonstrate significant regression after breaks longer than two weeks. Upon returning to school after summer, she has been able to recoup any lost learning within a reasonable amount of time and continue to make progress on her goals.",
        "Transition": "Quarterly thru 8th grade and then every semester in high school\nTransition to High School\nJepson SPED staff will meet with the appropriate high school staff to discuss NAME's transition to high school. There may also be an optional field trip for students to Vacaville High School in April or May to support the transition.\n7th grade transition: There will be ongoing collaboration with teachers to support NAME's learning needs and ensure appropriate instructional and testing accommodations are in place."
      }
    };

    return templates[gender]?.[section] || '';
  }

  // Insert text at cursor position (enhanced for Angular/SEIS fields)
  function insertTextAtCursor(field, text) {
    console.log('📝 Inserting text into field:', field, 'Text length:', text.length);
    
    // Handle different field types
    if (field.hasAttribute('contenteditable')) {
      // For contenteditable fields
      const selection = window.getSelection();
      const range = selection.getRangeAt(0);
      range.deleteContents();
      range.insertNode(document.createTextNode(text));
      selection.removeAllRanges();
    } else {
      // For regular input/textarea fields
      const start = field.selectionStart || 0;
      const end = field.selectionEnd || 0;
      const currentValue = field.value || '';
    
    field.value = currentValue.substring(0, start) + text + currentValue.substring(end);
    field.selectionStart = field.selectionEnd = start + text.length;
    }
    
    field.focus();
    
    // Trigger multiple events to ensure Angular picks up the change
    const events = ['input', 'change', 'keyup', 'blur'];
    events.forEach(eventType => {
      field.dispatchEvent(new Event(eventType, { bubbles: true }));
    });
    
    // Special handling for Angular ng-model
    if (field.hasAttribute('ng-model')) {
      // Trigger Angular digest cycle
      setTimeout(() => {
    field.dispatchEvent(new Event('input', { bubbles: true }));
      }, 100);
    }
    
    console.log('✅ Text inserted successfully');
   }

   // Check and create Add Goal button for Goals page
   function checkAndCreateAddGoalButton() {
     // Remove existing buttons first
     const existingAddBtn = document.getElementById('seis-add-goal-btn');
     const existingSaveBtn = document.getElementById('seis-save-goal-btn');
     if (existingAddBtn) {
       existingAddBtn.remove();
     }
     if (existingSaveBtn) {
       existingSaveBtn.remove();
     }
     
     // Check if we're on a goals page by checking page title
     const pageTitle = document.title;
     const isGoalsPage = pageTitle === 'SEIS - Goal' || pageTitle === 'SEIS -  Goal';
     
     console.log(`🔍 Page title: "${document.title}", isGoalsPage: ${isGoalsPage}`);
     
     // Only show buttons if we're on the Goals page
     if (!isGoalsPage) {
       console.log(`❌ Not on Goals page - not showing goal buttons`);
       return;
     }
     
     console.log(`🎯 Creating goal buttons for Goals page`);
     
     const addGoalBtn = document.createElement('div');
     addGoalBtn.id = 'seis-add-goal-btn';
     addGoalBtn.innerHTML = `
       <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
         <path d="M5 12h14"/>
         <path d="M12 5v14"/>
       </svg>
     `;
     addGoalBtn.title = 'Add IEP Goal';
     addGoalBtn.style.cssText = `
       position: fixed;
       top: 20px;
       right: 140px;
       width: 50px;
       height: 50px;
       background: rgb(78, 78, 78);
       border-radius: 50%;
       display: flex;
       align-items: center;
       justify-content: center;
       color: white;
       cursor: pointer;
       z-index: 10000;
       box-shadow: 0 2px 10px rgba(0,0,0,0.3);
       transition: all 0.3s ease;
     `;
     
     addGoalBtn.addEventListener('click', async function() {
       await showGoalSelectionDialog();
     });
     addGoalBtn.addEventListener('mouseenter', function() {
       this.style.transform = 'scale(1.05)';
       this.style.background = 'rgb(60, 60, 60)';
     });
     addGoalBtn.addEventListener('mouseleave', function() {
       this.style.transform = 'scale(1)';
       this.style.background = 'rgb(78, 78, 78)';
     });
     
     document.body.appendChild(addGoalBtn);
     
     // Create Save Goal button
     const saveGoalBtn = document.createElement('div');
     saveGoalBtn.id = 'seis-save-goal-btn';
     saveGoalBtn.innerHTML = `
       <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
         <path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/>
         <path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"/>
         <path d="M7 3v4a1 1 0 0 0 1 1h8"/>
       </svg>
     `;
     saveGoalBtn.title = 'Save Goal - Save current goal fields';
     saveGoalBtn.style.cssText = `
       position: fixed;
       top: 20px;
       right: 80px;
       width: 50px;
       height: 50px;
       background: rgb(78, 78, 78);
       border-radius: 50%;
       display: flex;
       align-items: center;
       justify-content: center;
       color: white;
       cursor: pointer;
       z-index: 10000;
       box-shadow: 0 2px 10px rgba(0,0,0,0.3);
       transition: all 0.3s ease;
     `;
     
     saveGoalBtn.addEventListener('mouseenter', function() {
       this.style.transform = 'scale(1.05)';
       this.style.background = 'rgb(60, 60, 60)';
     });
     
     saveGoalBtn.addEventListener('mouseleave', function() {
       this.style.transform = 'scale(1)';
       this.style.background = 'rgb(78, 78, 78)';
     });
     
     saveGoalBtn.addEventListener('click', function() {
       showSaveGoalDialog();
     });
     
     document.body.appendChild(saveGoalBtn);
   }

   // Check and create Manage Templates button when on pages with field templates
   function checkAndCreateManageTemplatesButton() {
     const currentPage = detectCurrentSEISPage();
     const pagesWithFieldTemplates = ['Present Levels', 'Special Factors', 'Services', 'Educational Setting'];
     
     // Remove existing button first
     const existingButton = document.getElementById('seis-manage-templates-btn');
     if (existingButton) {
       existingButton.remove();
     }
     
     if (!pagesWithFieldTemplates.includes(currentPage)) {
       console.log(`🚫 Page "${currentPage}" doesn't have field templates, skipping Manage Templates button`);
       return;
     }
     
     console.log(`📝 On ${currentPage} page, creating Manage Templates button`);
     
     const button = document.createElement('div');
     button.id = 'seis-manage-templates-btn';
     button.innerHTML = `
       <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
         <path d="m18 5-3-3H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2"/>
         <path d="M8 18h1"/>
         <path d="M18.4 9.6a2 2 0 1 1 3 3L16 18l-4 1 1-4Z"/>
       </svg>
     `;
     button.title = 'Manage Templates - Edit, delete, and organize all field templates for this page';
     button.style.cssText = `
       position: fixed;
       top: 20px;
       right: 80px;
       width: 50px;
       height: 50px;
       background: rgb(78, 78, 78);
       border-radius: 50%;
       display: flex;
       align-items: center;
       justify-content: center;
       color: white;
       cursor: pointer;
       z-index: 10000;
       box-shadow: 0 2px 10px rgba(0,0,0,0.3);
       transition: all 0.3s ease;
     `;
     
     button.addEventListener('mouseenter', function() {
       this.style.transform = 'scale(1.05)';
       this.style.background = 'rgb(60, 60, 60)';
     });
     
     button.addEventListener('mouseleave', function() {
       this.style.transform = 'scale(1)';
       this.style.background = 'rgb(78, 78, 78)';
     });
     
     button.addEventListener('click', function() {
       showCustomTemplateManager();
     });
     
     document.body.appendChild(button);
     console.log('✅ Manage Templates button created');
   }
   
   // Check and create Add Accommodations button for Supplementary Aids page
   function checkAndCreateAddAccommodationsButton() {
     // Remove existing button first
     const existingBtn = document.getElementById('seis-add-accommodation-btn');
     if (existingBtn) {
       existingBtn.remove();
     }
     
     // Check if we're on Supplementary Aids page
     const pageTitle = document.title.toLowerCase();
     const isSupplementaryAidsPage = pageTitle.includes('supplementary aid');
     
     // Check if "Other" is selected and the textarea is present
     const otherTextarea = document.querySelector('textarea[ng-model*="AidOther"]');
     
     console.log(`🔍 Page title: "${document.title}", isSupplementaryAidsPage: ${isSupplementaryAidsPage}, otherTextarea: ${!!otherTextarea}`);
     
     // Only show button if we're on Supplementary Aids page AND Other textarea exists
     if (!isSupplementaryAidsPage || !otherTextarea) {
       console.log(`❌ Not on Supplementary Aids page or Other not selected - not showing Add Accommodations button`);
       return;
     }
     
     console.log(`🎯 Creating Add Accommodations button for Supplementary Aids page`);
     
     const addAccommodationBtn = document.createElement('div');
     addAccommodationBtn.id = 'seis-add-accommodation-btn';
     addAccommodationBtn.innerHTML = `
       <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
         <path d="M5 12h14"/>
         <path d="M12 5v14"/>
       </svg>
     `;
     addAccommodationBtn.title = 'Add Accommodations - Select multiple accommodations from standard and custom lists';
     addAccommodationBtn.style.cssText = `
       position: fixed;
       top: 20px;
       right: 80px;
       width: 50px;
       height: 50px;
       background: rgb(78, 78, 78);
       border-radius: 50%;
       display: flex;
       align-items: center;
       justify-content: center;
       color: white;
       cursor: pointer;
       z-index: 10000;
       box-shadow: 0 2px 10px rgba(0,0,0,0.3);
       transition: all 0.3s ease;
     `;
     
     addAccommodationBtn.addEventListener('click', async function() {
       await showAccommodationSelectionDialog();
     });
     addAccommodationBtn.addEventListener('mouseenter', function() {
       this.style.transform = 'scale(1.05)';
       this.style.background = 'rgb(60, 60, 60)';
     });
     addAccommodationBtn.addEventListener('mouseleave', function() {
       this.style.transform = 'scale(1)';
       this.style.background = 'rgb(78, 78, 78)';
     });
     
     document.body.appendChild(addAccommodationBtn);
   }

   // Load custom goal templates
   async function loadCustomGoalTemplates() {
     return new Promise((resolve) => {
       chrome.storage.sync.get(['custom_goal_templates'], function(result) {
         const customGoals = result.custom_goal_templates || [];
         console.log(`📂 Loaded ${customGoals.length} custom goal templates`);
         resolve(customGoals);
       });
     });
   }
   
   // Load custom accommodation templates (from both type categories)
   async function loadCustomAccommodationTemplates() {
     return new Promise((resolve) => {
       chrome.storage.sync.get(['custom_accommodations_Instruction', 'custom_accommodations_Assessment'], function(result) {
         const instructionAccommodations = (result.custom_accommodations_Instruction || []).map((acc, idx) => ({
           ...acc,
           customIndex: idx,
           customType: 'Instruction'
         }));
         const assessmentAccommodations = (result.custom_accommodations_Assessment || []).map((acc, idx) => ({
           ...acc,
           customIndex: idx,
           customType: 'Assessment'
         }));
         const allCustomAccommodations = [...instructionAccommodations, ...assessmentAccommodations];
         console.log(`📂 Loaded ${allCustomAccommodations.length} custom accommodation templates (${instructionAccommodations.length} Instruction, ${assessmentAccommodations.length} Assessment)`);
         resolve(allCustomAccommodations);
       });
     });
   }

   // Generate available grade options based on actual goals data (including custom goals)
   async function generateAvailableGradeOptions() {
     const allGrades = new Set();
     
     // Add grades from hard-coded goals
     if (typeof IEP_GOALS !== 'undefined') {
       Object.keys(IEP_GOALS).forEach(grade => allGrades.add(grade));
     }
     
     // Add grades from all override categories
     const categories = ['ELA', 'Math', 'Speech', 'Behavior', 'Executive_Functioning', 'Self_Advocacy', 'Other'];
     const allOverridePromises = categories.map(cat =>
       new Promise(resolve => {
         chrome.storage.sync.get([`goal_overrides_${cat}`], function(result) {
           resolve(result[`goal_overrides_${cat}`] || {});
         });
       })
     );
     const allOverrides = await Promise.all(allOverridePromises);
     allOverrides.forEach(overrides => {
       Object.keys(overrides).forEach(key => {
         const [grade] = key.split('|||');
         if (grade) allGrades.add(grade);
       });
     });
     
     // Add grades from custom goals
     const customGoals = await loadCustomGoalTemplates();
     customGoals.forEach(goal => {
       if (goal.grade) {
         allGrades.add(goal.grade);
       }
     });
     
     // Sort grades (K, 1st, 2nd, 3rd, etc.)
     const sortedGrades = Array.from(allGrades).sort((a, b) => {
       if (a === 'K') return -1;
       if (b === 'K') return 1;
       // Extract numbers for proper sorting
       const numA = parseInt(a);
       const numB = parseInt(b);
       return numA - numB;
     });
     
     return sortedGrades.map(grade => {
       let gradeLabel;
       if (grade === 'K') {
         gradeLabel = 'Kindergarten';
       } else if (grade === '1st') {
         gradeLabel = '1st Grade';
       } else if (grade === '2nd') {
         gradeLabel = '2nd Grade';
       } else if (grade === '3rd') {
         gradeLabel = '3rd Grade';
       } else {
         gradeLabel = grade.includes('th') ? `${grade} Grade` : `${grade}th Grade`;
       }
       return `<option value="${grade}">${gradeLabel}</option>`;
     }).join('');
   }
   
   // Generate available subject options based on actual goals data (including custom goals)
   async function generateAvailableSubjectOptions() {
     const allSubjects = new Set();
     
     // Add subjects from hard-coded goals
     if (typeof IEP_GOALS !== 'undefined') {
       Object.values(IEP_GOALS).forEach(gradeData => {
         Object.keys(gradeData).forEach(subject => {
           allSubjects.add(subject);
         });
       });
     }
     
     // Add subjects from all override categories
     const categories = ['ELA', 'Math', 'Speech', 'Behavior', 'Executive_Functioning', 'Self_Advocacy', 'Other'];
     const allOverridePromises = categories.map(cat =>
       new Promise(resolve => {
         chrome.storage.sync.get([`goal_overrides_${cat}`], function(result) {
           resolve(result[`goal_overrides_${cat}`] || {});
         });
       })
     );
     const allOverrides = await Promise.all(allOverridePromises);
     allOverrides.forEach(overrides => {
       Object.keys(overrides).forEach(key => {
         const [, subject] = key.split('|||');
         if (subject) allSubjects.add(subject);
       });
     });
     
     // Add subjects from custom goals
     const customGoals = await loadCustomGoalTemplates();
     customGoals.forEach(goal => {
       if (goal.subject) {
         allSubjects.add(goal.subject);
       }
     });
     
     // Remove "Other" if it exists
     allSubjects.delete('Other');
     
     return Array.from(allSubjects).sort().map(subject => 
       `<option value="${subject}">${subject}</option>`
     ).join('');
   }

   // Show goal selection dialog
   async function showGoalSelectionDialog() {
     // Remove any existing dialog
     const existingDialog = document.getElementById('seis-goal-dialog');
     if (existingDialog) {
       existingDialog.remove();
     }
     
     if (typeof IEP_GOALS === 'undefined') {
       alert('Goal templates not loaded. Please reload the page.');
       return;
     }
     
     const dialog = document.createElement('div');
     dialog.id = 'seis-goal-dialog';
     
     // Generate filtering controls (await for async filter generation)
     const gradeOptions = await generateAvailableGradeOptions();
     const subjectOptions = await generateAvailableSubjectOptions();
     
     const filterControlsHtml = `
       <div class="goal-filters" style="background: #f0f8ff; padding: 15px; border-radius: 8px; margin-bottom: 20px; border-left: 4px solid #2196F3;">
         <h4 style="margin: 0 0 10px 0; color: #1976D2;">🎯 Filter Goal Templates</h4>
         <div style="display: flex; gap: 15px; align-items: center; flex-wrap: wrap;">
             <div>
               <label style="font-weight: 500; margin-right: 5px;">Grade:</label>
               <select id="goal-filter-grade" style="padding: 6px; border: 1px solid #ddd; border-radius: 4px;">
                 <option value="">All Grades</option>
                 ${gradeOptions}
               </select>
             </div>
             <div>
               <label style="font-weight: 500; margin-right: 5px;">Subject:</label>
               <select id="goal-filter-subject" style="padding: 6px; border: 1px solid #ddd; border-radius: 4px;">
                 <option value="">All Subjects</option>
                 ${subjectOptions}
               </select>
             </div>
           <button id="apply-goal-filters" style="background: #2196F3; color: white; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer;">Apply Filters</button>
           <button id="clear-goal-filters" style="background: #666; color: white; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer;">Show All</button>
         </div>
       </div>
     `;
     
    // Generate goal options (initially show all) - includes both standard and custom goals
    async function generateGoalOptionsHtml(filterGrade = '', filterSubject = '') {
      let goalOptionsHtml = '';
      
      // Start with hard-coded goals as base
      const combinedGoals = typeof IEP_GOALS !== 'undefined' ? JSON.parse(JSON.stringify(IEP_GOALS)) : {};
      
      // Load custom goals (user-created goals)
      const customGoals = await loadCustomGoalTemplates();
      
      // Load goal overrides from all category-based storage keys
      const categories = ['ELA', 'Math', 'Speech', 'Behavior', 'Executive_Functioning', 'Self_Advocacy', 'Other'];
      const overridePromises = categories.map(cat => 
        new Promise(resolve => {
          chrome.storage.sync.get([`goal_overrides_${cat}`], function(result) {
            resolve(result[`goal_overrides_${cat}`] || {});
          });
        })
      );
      const deletedPromises = categories.map(cat =>
        new Promise(resolve => {
          chrome.storage.sync.get([`deleted_goals_${cat}`], function(result) {
            resolve(result[`deleted_goals_${cat}`] || []);
          });
        })
      );
      
      const allOverrides = await Promise.all(overridePromises);
      const allDeleted = await Promise.all(deletedPromises);
      
      // Combine all category overrides into one object
      const goalOverrides = Object.assign({}, ...allOverrides);
      
      // Combine all category deleted lists into one array
      const deletedGoals = allDeleted.flat();
      
      // Remove deleted goals from combined structure
      deletedGoals.forEach(deletedKey => {
        const [grade, subject, goalName] = deletedKey.split('|||');
        if (combinedGoals[grade]?.[subject]?.[goalName]) {
          delete combinedGoals[grade][subject][goalName];
        }
      });
      
      // Apply overrides to standard goals
      Object.entries(goalOverrides).forEach(([overrideKey, goalData]) => {
        const [grade, subject, goalName] = overrideKey.split('|||');
        if (!combinedGoals[grade]) combinedGoals[grade] = {};
        if (!combinedGoals[grade][subject]) combinedGoals[grade][subject] = {};
        combinedGoals[grade][subject][goalName] = goalData;
      });
       
       // Add custom goals to the appropriate grade/subject
       customGoals.forEach((customGoal, customIndex) => {
         const grade = customGoal.grade || 'Other';
         const subject = customGoal.subject || 'Other';
         
         // Create grade if it doesn't exist
         if (!combinedGoals[grade]) {
           combinedGoals[grade] = {};
         }
         
         // Create subject if it doesn't exist
         if (!combinedGoals[grade][subject]) {
           combinedGoals[grade][subject] = {};
         }
         
         // Add the custom goal with a special marker
         combinedGoals[grade][subject][customGoal.name] = {
           isCustom: true,
           customIndex: customIndex,
           goal: customGoal.goalData?.goal || 'Custom goal template',
           goalData: customGoal.goalData
         };
       });
       
       // Now iterate through combined structure
       for (const [grade, subjects] of Object.entries(combinedGoals)) {
         // Apply grade filter
         if (filterGrade && grade !== filterGrade) continue;
         
         let hasVisibleSubjects = false;
         let gradeHtml = `<div class="grade-section" data-grade="${grade}">
           <h4>${grade === 'Other' ? 'Other / Unspecified' : grade + 'th Grade'}</h4>`;
         
         for (const [subject, goals] of Object.entries(subjects)) {
           // Apply subject filter
           if (filterSubject && subject !== filterSubject) continue;
           
           hasVisibleSubjects = true;
           gradeHtml += `<div class="subject-section" data-subject="${subject}">
             <h5>${subject}</h5>`;
           
           for (const [goalName, goalData] of Object.entries(goals)) {
             const isCustomGoal = goalData.isCustom;
             const customIndex = goalData.customIndex;
             const goalPreview = goalData.goal ? goalData.goal.substring(0, 200) : '';
             
             if (isCustomGoal) {
               // Custom goal - use custom buttons
               gradeHtml += `
                 <div class="goal-option custom" data-custom-index="${customIndex}">
                   <div class="goal-name">${goalName}</div>
                   <div class="goal-preview">${goalPreview}...</div>
                   <div class="goal-actions" style="display: flex; gap: 6px; margin-top: 8px;">
                     <button class="add-custom-goal-btn" data-custom-index="${customIndex}" style="flex: 1;">Add This Goal</button>
                     <button class="edit-custom-goal-btn" data-custom-index="${customIndex}" style="background: #2196F3; color: white; border: none; padding: 6px 10px; border-radius: 4px; cursor: pointer; font-size: 11px;" title="Edit">✎ Edit</button>
                     <button class="delete-custom-goal-btn" data-custom-index="${customIndex}" style="background: #f44336; color: white; border: none; padding: 6px 10px; border-radius: 4px; cursor: pointer; font-size: 11px;" title="Delete">✕ Delete</button>
                   </div>
                 </div>
               `;
             } else {
               // Standard goal
               gradeHtml += `
                 <div class="goal-option" data-grade="${grade}" data-subject="${subject}" data-goal-name="${goalName}">
                   <div class="goal-name">${goalName}</div>
                   <div class="goal-preview">${goalPreview}...</div>
                   <div class="goal-actions" style="display: flex; gap: 6px; margin-top: 8px;">
                     <button class="add-goal-btn" data-grade="${grade}" data-subject="${subject}" data-goal-name="${goalName}" style="flex: 1;">Add This Goal</button>
                     <button class="edit-goal-btn" data-grade="${grade}" data-subject="${subject}" data-goal-name="${goalName}" style="background: #2196F3; color: white; border: none; padding: 6px 10px; border-radius: 4px; cursor: pointer; font-size: 11px;" title="Edit">✎ Edit</button>
                     <button class="delete-goal-btn" data-grade="${grade}" data-subject="${subject}" data-goal-name="${goalName}" style="background: #f44336; color: white; border: none; padding: 6px 10px; border-radius: 4px; cursor: pointer; font-size: 11px;" title="Delete">✕ Delete</button>
                   </div>
                 </div>
               `;
             }
           }
           gradeHtml += `</div>`;
         }
         gradeHtml += `</div>`;
         
         // Only add grade section if it has visible subjects
         if (hasVisibleSubjects) {
           goalOptionsHtml += gradeHtml;
         }
       }
       
       if (!goalOptionsHtml) {
         goalOptionsHtml = '<div class="no-goals" style="text-align: center; color: #666; padding: 40px; font-style: italic;">No goals available. Create your first custom goal using the "+" button on goal fields!</div>';
       }
       
       return goalOptionsHtml;
     }
     
     const initialGoalOptionsHtml = await generateGoalOptionsHtml();
     
     dialog.innerHTML = `
       <div class="goal-dialog-overlay">
         <div class="goal-dialog-content">
           <div class="goal-dialog-header">
             <h3>🎯 Select IEP Goal Template</h3>
             <button class="close-goal-dialog">×</button>
           </div>
           <div class="goal-dialog-body">
             ${filterControlsHtml}
             <div id="goal-options-container">
               ${initialGoalOptionsHtml}
             </div>
           </div>
         </div>
       </div>
     `;
     
     dialog.style.cssText = `
       position: fixed;
       top: 0;
       left: 0;
       width: 100%;
       height: 100%;
       background: rgba(0,0,0,0.5);
       z-index: 10003;
       display: flex;
       align-items: center;
       justify-content: center;
     `;
     
     document.body.appendChild(dialog);
     
     // Add event listeners
     dialog.querySelector('.close-goal-dialog').addEventListener('click', () => dialog.remove());
     dialog.querySelector('.goal-dialog-overlay').addEventListener('click', (e) => {
       if (e.target === e.currentTarget) dialog.remove();
     });
     
     // Filter event listeners
     const applyFiltersBtn = dialog.querySelector('#apply-goal-filters');
     const clearFiltersBtn = dialog.querySelector('#clear-goal-filters');
     const gradeFilter = dialog.querySelector('#goal-filter-grade');
     const subjectFilter = dialog.querySelector('#goal-filter-subject');
     
     async function applyGoalFilters() {
       const selectedGrade = gradeFilter.value;
       const selectedSubject = subjectFilter.value;
       
       console.log(`🔍 Applying goal filters: Grade=${selectedGrade}, Subject=${selectedSubject}`);
       
       const filteredHtml = await generateGoalOptionsHtml(selectedGrade, selectedSubject);
       const container = dialog.querySelector('#goal-options-container');
       container.innerHTML = filteredHtml;
       
       // Re-attach event listeners to new goal buttons
       attachGoalButtonListeners(container);
     }
     
     function clearGoalFilters() {
       gradeFilter.value = '';
       subjectFilter.value = '';
       applyGoalFilters();
     }
     
     applyFiltersBtn.addEventListener('click', applyGoalFilters);
     clearFiltersBtn.addEventListener('click', clearGoalFilters);
     
     // Initial goal button event listeners
     function attachGoalButtonListeners(container) {
       // Standard goal buttons
       container.querySelectorAll('.add-goal-btn').forEach(btn => {
         btn.addEventListener('click', async function() {
           const grade = this.dataset.grade;
           const subject = this.dataset.subject;
           const goalName = this.dataset.goalName;
           
           await addSelectedGoal(grade, subject, goalName);
           dialog.remove();
         });
       });
       
       // Custom goal buttons
       container.querySelectorAll('.add-custom-goal-btn').forEach(btn => {
         btn.addEventListener('click', async function() {
           const customIndex = parseInt(this.dataset.customIndex);
           await addSelectedCustomGoal(customIndex);
           dialog.remove();
         });
       });
       
       // Edit goal buttons (standard)
       container.querySelectorAll('.edit-goal-btn').forEach(btn => {
         btn.addEventListener('click', function() {
           const grade = this.dataset.grade;
           const subject = this.dataset.subject;
           const goalName = this.dataset.goalName;
           
           editGoalTemplate(grade, subject, goalName, dialog);
         });
       });
       
       // Edit custom goal buttons
       container.querySelectorAll('.edit-custom-goal-btn').forEach(btn => {
         btn.addEventListener('click', function() {
           const customIndex = parseInt(this.dataset.customIndex);
           editCustomGoalTemplate(customIndex, dialog);
         });
       });
       
       // Delete goal buttons (standard)
       container.querySelectorAll('.delete-goal-btn').forEach(btn => {
         btn.addEventListener('click', function() {
           const grade = this.dataset.grade;
           const subject = this.dataset.subject;
           const goalName = this.dataset.goalName;
           
           if (confirm(`Delete goal template "${goalName}"?`)) {
             deleteGoalTemplate(grade, subject, goalName, dialog);
           }
         });
       });
       
       // Delete custom goal buttons
       container.querySelectorAll('.delete-custom-goal-btn').forEach(btn => {
         btn.addEventListener('click', function() {
           const customIndex = parseInt(this.dataset.customIndex);
           if (confirm(`Delete this custom goal template?`)) {
             deleteCustomGoalTemplate(customIndex, dialog);
           }
         });
       });
     }
     
     // Attach listeners to initial goals
     attachGoalButtonListeners(dialog);
   }
   
   // Add selected goal to all fields
   async function addSelectedGoal(grade, subject, goalName) {
     const goalData = IEP_GOALS[grade][subject][goalName];
     if (!goalData) {
       alert('Goal data not found.');
       return;
     }
     
     const enhancedGoalData = {
       ...goalData,
       goalName: goalName,
       subject: subject,
       grade: grade
     };
     
     const gender = studentDetector ? studentDetector.getCurrentStudent().gender : currentGender;
     fillAllGoalFields(enhancedGoalData, gender);
   }
   
   // Add selected custom goal to all fields
   async function addSelectedCustomGoal(customIndex) {
     const customGoals = await loadCustomGoalTemplates();
     const customGoal = customGoals[customIndex];
     
     if (!customGoal || !customGoal.goalData) {
       alert('Custom goal not found.');
       return;
     }
     
     console.log(`🎯 Adding custom goal: ${customGoal.name}`);
     
     // Fill all goal fields with custom goal data
     const fieldsToFill = [
       { selector: '#goalTitle', content: customGoal.goalData.goalTitle },
       { selector: '#areaOfNeed', content: customGoal.goalData.areaOfNeed },
       { selector: '#goal', content: customGoal.goalData.goal },
       { selector: '#standardNum', content: customGoal.goalData.standardNum },
       { selector: '#personsResponsible', content: customGoal.goalData.personsResponsible }
     ];
     
     let filledCount = 0;
     const gender = studentDetector ? studentDetector.getCurrentStudent().gender : currentGender;
     
     fieldsToFill.forEach(fieldInfo => {
       const field = document.querySelector(fieldInfo.selector);
       if (field && fieldInfo.content) {
         // Process template with student info
         let content = fieldInfo.content;
         if (studentDetector && studentDetector.hasStudentInfo()) {
           content = studentDetector.processTemplate(content);
         } else {
           content = content.replace(/NAME/g, '[STUDENT NAME]');
         }
         
         insertTextAtCursor(field, content);
         filledCount++;
         console.log(`✅ Filled ${fieldInfo.selector} with custom goal content`);
       }
     });
     
     if (filledCount > 0) {
       alert(`Successfully filled ${filledCount} goal fields with custom goal "${customGoal.name}"!`);
     }
   }
   
   // Show save goal dialog
   function showSaveGoalDialog() {
     console.log('💾 Opening Save Goal dialog');
     
     // Get current goal field values
     const goalFields = {
       goal: document.querySelector('textarea[ng-model*="goal"]')?.value || '',
       goalTitle: document.querySelector('input[ng-model*="goalTitle"]')?.value || '',
       areaOfNeed: document.querySelector('select[ng-model*="areaOfNeed"]')?.value || '',
       standardNum: document.querySelector('input[ng-model*="standardNum"]')?.value || '',
       baseline1: document.querySelector('textarea[ng-model*="baseline1"]')?.value || '',
       personsResponsible: document.querySelector('input[ng-model*="personsResponsible"]')?.value || ''
     };
     
     // Check if there's content to save
     const hasContent = Object.values(goalFields).some(value => value.trim() !== '');
     if (!hasContent) {
       alert('Please fill in some goal fields before saving.');
       return;
     }
     
     const dialog = document.createElement('div');
     dialog.innerHTML = `
       <div style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.6); z-index: 10008; display: flex; align-items: center; justify-content: center;">
         <div style="background: white; padding: 30px; border-radius: 12px; max-width: 600px; width: 90%; max-height: 85vh; overflow-y: auto;">
           <h3>💾 Save Goal as Template</h3>
           <div style="margin-bottom: 15px;">
             <label>Goal Name:</label>
             <input type="text" id="save-goal-name" placeholder="e.g. Reading Comprehension Goal" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px;">
           </div>
           <div style="margin-bottom: 15px;">
             <label>Grade Level:</label>
             <select id="save-goal-grade" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px;">
               <option value="">Select Grade</option>
               <option value="K">Kindergarten</option>
               <option value="1st">1st Grade</option>
               <option value="2nd">2nd Grade</option>
               <option value="3rd">3rd Grade</option>
               <option value="4th">4th Grade</option>
               <option value="5th">5th Grade</option>
               <option value="6th">6th Grade</option>
               <option value="7th">7th Grade</option>
               <option value="8th">8th Grade</option>
               <option value="9th">9th Grade</option>
               <option value="10th">10th Grade</option>
               <option value="11th">11th Grade</option>
               <option value="12th">12th Grade</option>
               <option value="Other">Other</option>
             </select>
           </div>
           <div style="margin-bottom: 15px;">
             <label>Subject:</label>
             <input type="text" id="save-goal-subject" placeholder="e.g. ELA, Math, Behavior" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px;">
           </div>
           <div style="margin-bottom: 20px;">
             <h4>Goal Content Preview:</h4>
             <div style="background: #f5f5f5; padding: 15px; border-radius: 6px; max-height: 200px; overflow-y: auto; font-size: 12px;">
               ${Object.entries(goalFields).map(([field, value]) => 
                 value.trim() ? `<strong>${field}:</strong> ${value.substring(0, 100)}${value.length > 100 ? '...' : ''}<br>` : ''
               ).join('')}
             </div>
           </div>
           <div style="display: flex; gap: 10px; justify-content: flex-end;">
             <button id="save-goal-template" style="background: #4CAF50; color: white; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer;">💾 Save Template</button>
             <button id="cancel-save-goal" style="background: #666; color: white; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer;">Cancel</button>
           </div>
         </div>
       </div>
     `;
     
     document.body.appendChild(dialog);
     
     // Focus on name input
     dialog.querySelector('#save-goal-name').focus();
     
     // Cancel button
     dialog.querySelector('#cancel-save-goal').addEventListener('click', () => dialog.remove());
     
     // Save button
     dialog.querySelector('#save-goal-template').addEventListener('click', async function() {
       const goalName = dialog.querySelector('#save-goal-name').value.trim();
       const grade = dialog.querySelector('#save-goal-grade').value;
       const subject = dialog.querySelector('#save-goal-subject').value.trim();
       
       if (!goalName || !grade || !subject) {
         alert('Please fill in all fields (Name, Grade, Subject).');
         return;
       }
       
       // Save the custom goal
       const customGoals = await loadCustomGoalTemplates();
       const newGoal = {
         name: goalName,
         grade: grade,
         subject: subject,
         goalData: {
           goal: goalFields.goal,
           goalTitle: goalFields.goalTitle,
           areaOfNeed: goalFields.areaOfNeed,
           standardNum: goalFields.standardNum,
           baseline1: goalFields.baseline1,
           personsResponsible: goalFields.personsResponsible
         },
         author: 'You',
         date: new Date().toLocaleDateString()
       };
       
       customGoals.push(newGoal);
       
       chrome.storage.sync.set({ custom_goal_templates: customGoals }, function() {
         console.log(`✅ Saved custom goal template: ${goalName}`);
         alert(`Goal template "${goalName}" saved successfully!`);
         dialog.remove();
       });
     });
   }
   
   // Edit custom goal template
   async function editCustomGoalTemplate(customIndex, parentDialog) {
     const customGoals = await loadCustomGoalTemplates();
     const customGoal = customGoals[customIndex];
     
     if (!customGoal) {
       alert('Custom goal not found.');
       return;
     }
     
     // Show edit dialog with all custom goal data
     const editDialog = document.createElement('div');
     editDialog.innerHTML = `
       <div style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.6); z-index: 10007; display: flex; align-items: center; justify-content: center;">
         <div style="background: white; padding: 30px; border-radius: 12px; max-width: 800px; width: 90%; max-height: 85vh; overflow-y: auto;">
           <h3>✏️ Edit Custom Goal Template</h3>
           <div style="margin-bottom: 15px;">
             <label>Template Name:</label>
             <input type="text" id="edit-custom-goal-name" value="${customGoal.name}" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px;">
           </div>
           <div style="display: flex; gap: 15px; margin-bottom: 15px;">
             <div style="flex: 1;">
               <label>Grade:</label>
               <select id="edit-custom-goal-grade" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px;">
                 <option value="" ${!customGoal.grade ? 'selected' : ''}>Not Specified</option>
                 <option value="K" ${customGoal.grade === 'K' ? 'selected' : ''}>Kindergarten</option>
                 <option value="1st" ${customGoal.grade === '1st' ? 'selected' : ''}>1st Grade</option>
                 <option value="2nd" ${customGoal.grade === '2nd' ? 'selected' : ''}>2nd Grade</option>
                 <option value="3rd" ${customGoal.grade === '3rd' ? 'selected' : ''}>3rd Grade</option>
                 <option value="4th" ${customGoal.grade === '4th' ? 'selected' : ''}>4th Grade</option>
                 <option value="5th" ${customGoal.grade === '5th' ? 'selected' : ''}>5th Grade</option>
                 <option value="6th" ${customGoal.grade === '6th' ? 'selected' : ''}>6th Grade</option>
                 <option value="7th" ${customGoal.grade === '7th' ? 'selected' : ''}>7th Grade</option>
                 <option value="8th" ${customGoal.grade === '8th' ? 'selected' : ''}>8th Grade</option>
                 <option value="9th" ${customGoal.grade === '9th' ? 'selected' : ''}>9th Grade</option>
                 <option value="10th" ${customGoal.grade === '10th' ? 'selected' : ''}>10th Grade</option>
                 <option value="11th" ${customGoal.grade === '11th' ? 'selected' : ''}>11th Grade</option>
                 <option value="12th" ${customGoal.grade === '12th' ? 'selected' : ''}>12th Grade</option>
               </select>
             </div>
             <div style="flex: 1;">
               <label>Subject:</label>
               <input type="text" id="edit-custom-goal-subject" value="${customGoal.subject || ''}" placeholder="e.g. Math, ELA, Science" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px;">
             </div>
           </div>
           <div style="margin-bottom: 15px;">
             <label>Goal Title:</label>
             <input type="text" id="edit-custom-goal-title" value="${customGoal.goalData.goalTitle || ''}" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px;">
           </div>
           <div style="margin-bottom: 15px;">
             <label>Area of Need:</label>
             <input type="text" id="edit-custom-area" value="${customGoal.goalData.areaOfNeed || ''}" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px;">
           </div>
           <div style="margin-bottom: 15px;">
             <label>Goal Content:</label>
             <textarea id="edit-custom-goal-content" style="width: 100%; height: 200px; padding: 10px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px; font-family: monospace; font-size: 12px;">${customGoal.goalData.goal || ''}</textarea>
           </div>
           <div style="margin-bottom: 15px;">
             <label>Standard:</label>
             <input type="text" id="edit-custom-standard" value="${customGoal.goalData.standardNum || ''}" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px;">
           </div>
           <div style="margin-bottom: 15px;">
             <label>Person Responsible:</label>
             <input type="text" id="edit-custom-responsible" value="${customGoal.goalData.personsResponsible || ''}" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px;">
           </div>
           <div style="font-size: 12px; color: #666; margin-bottom: 20px;">
             💡 Use "NAME" for student names and "he/his" for pronouns (will auto-convert based on student gender)
           </div>
           <div style="display: flex; gap: 10px; justify-content: flex-end;">
             <button id="save-custom-goal-edit" style="background: #4CAF50; color: white; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer;">Save Changes</button>
             <button id="cancel-custom-goal-edit" style="background: #666; color: white; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer;">Cancel</button>
           </div>
         </div>
       </div>
     `;
     
     document.body.appendChild(editDialog);
     
     // Event listeners
     editDialog.querySelector('#cancel-custom-goal-edit').addEventListener('click', () => editDialog.remove());
     editDialog.querySelector('#save-custom-goal-edit').addEventListener('click', async function() {
       const newName = editDialog.querySelector('#edit-custom-goal-name').value.trim();
       const newGrade = editDialog.querySelector('#edit-custom-goal-grade').value;
       const newSubject = editDialog.querySelector('#edit-custom-goal-subject').value.trim();
       const newGoalTitle = editDialog.querySelector('#edit-custom-goal-title').value.trim();
       const newArea = editDialog.querySelector('#edit-custom-area').value.trim();
       const newContent = editDialog.querySelector('#edit-custom-goal-content').value.trim();
       const newStandard = editDialog.querySelector('#edit-custom-standard').value.trim();
       const newResponsible = editDialog.querySelector('#edit-custom-responsible').value.trim();
       
       if (!newName || !newContent) {
         alert('Please fill in at least the template name and goal content.');
         return;
       }
       
       // Update the custom goal
       const customGoals = await loadCustomGoalTemplates();
       customGoals[customIndex] = {
         ...customGoals[customIndex],
         name: newName,
         grade: newGrade,
         subject: newSubject,
         goalData: {
           goalTitle: newGoalTitle,
           areaOfNeed: newArea,
           goal: newContent,
           standardNum: newStandard,
           personsResponsible: newResponsible
         },
         date: new Date().toLocaleDateString() + ' (edited)'
       };
       
       // Save back to storage
       chrome.storage.sync.set({ custom_goal_templates: customGoals }, function() {
         console.log(`✅ Updated custom goal: ${newName}`);
         alert(`Custom goal "${newName}" updated successfully!`);
         
         editDialog.remove();
         parentDialog.remove();
         
         // Reopen goal dialog to show changes
         setTimeout(() => showGoalSelectionDialog(), 100);
       });
     });
   }
   
   // Delete custom goal template
   async function deleteCustomGoalTemplate(customIndex, parentDialog) {
     const customGoals = await loadCustomGoalTemplates();
     
     if (!customGoals[customIndex]) {
       alert('Custom goal not found.');
       return;
     }
     
     const goalName = customGoals[customIndex].name;
     customGoals.splice(customIndex, 1);
     
     chrome.storage.sync.set({ custom_goal_templates: customGoals }, function() {
       console.log(`🗑️ Deleted custom goal: ${goalName}`);
       alert(`Custom goal "${goalName}" deleted successfully!`);
       
       parentDialog.remove();
       
       // Reopen goal dialog to show changes
       setTimeout(() => showGoalSelectionDialog(), 100);
     });
   }
   
   // ============================================
   // ACCOMMODATION FUNCTIONS
   // ============================================
   
   // Show accommodation selection dialog
   async function showAccommodationSelectionDialog() {
     // Remove any existing dialog
     const existingDialog = document.getElementById('seis-accommodation-dialog');
     if (existingDialog) {
       existingDialog.remove();
     }
     
     // Use hard-coded accommodations as base
     if (typeof IEP_ACCOMMODATIONS === 'undefined') {
       alert('Accommodation templates not loaded. Please reload the page.');
       return;
     }
     
     const dialog = document.createElement('div');
     dialog.id = 'seis-accommodation-dialog';
     
     // Generate filtering controls (await for async filter generation)
     const typeOptions = await generateAvailableAccommodationTypeOptions();
     const categoryOptions = await generateAvailableAccommodationCategoryOptions();
     
     const filterControlsHtml = `
       <div class="accommodation-filters" style="background: #e3f2fd; padding: 15px; border-radius: 8px; margin-bottom: 20px; border-left: 4px solid #2196F3;">
         <h4 style="margin: 0 0 10px 0; color: #1976D2;">🛠️ Filter Accommodation Templates</h4>
         <div style="display: flex; gap: 15px; align-items: center; flex-wrap: wrap;">
             <div>
               <label style="font-weight: 500; margin-right: 5px;">Type:</label>
               <select id="accommodation-filter-type" style="padding: 6px; border: 1px solid #ddd; border-radius: 4px;">
                 <option value="">All Types</option>
                 ${typeOptions}
               </select>
             </div>
             <div>
               <label style="font-weight: 500; margin-right: 5px;">Category:</label>
               <select id="accommodation-filter-category" style="padding: 6px; border: 1px solid #ddd; border-radius: 4px;">
                 <option value="">All Categories</option>
                 ${categoryOptions}
               </select>
             </div>
           <button id="apply-accommodation-filters" style="background: #2196F3; color: white; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer;">Apply Filters</button>
           <button id="clear-accommodation-filters" style="background: #666; color: white; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer;">Show All</button>
         </div>
       </div>
     `;
     
     // Generate accommodation options
     async function generateAccommodationOptionsHtml(filterType = '', filterCategory = '') {
       let accommodationOptionsHtml = '';
       
       // Load custom accommodations and hidden standard ones
       const customAccommodations = await loadCustomAccommodationTemplates();
       const hiddenAccommodations = await new Promise(resolve => {
         chrome.storage.sync.get(['hidden_standard_accommodations'], function(result) {
           resolve(result.hidden_standard_accommodations || []);
         });
       });
       
       // Use hard-coded as base
       const combinedAccommodations = JSON.parse(JSON.stringify(IEP_ACCOMMODATIONS));
       
       // Add custom accommodations to appropriate type/category
       customAccommodations.forEach((customAccommodation, customIndex) => {
         const type = customAccommodation.type || 'Other';
         const category = customAccommodation.category || 'Other';
         
         if (!combinedAccommodations[type]) {
           combinedAccommodations[type] = {};
         }
         if (!combinedAccommodations[type][category]) {
           combinedAccommodations[type][category] = {};
         }
         
         combinedAccommodations[type][category][customAccommodation.name] = {
           isCustom: true,
           customIndex: customIndex,
           description: customAccommodation.description || 'Custom accommodation'
         };
       });
       
       // Iterate through combined structure
       for (const [type, categories] of Object.entries(combinedAccommodations)) {
         if (filterType && type !== filterType) continue;
         
         let hasVisibleCategories = false;
         let typeHtml = `<div class="type-section" data-type="${type}">
           <h4>${type}</h4>`;
         
         for (const [category, accommodations] of Object.entries(categories)) {
           if (filterCategory && category !== filterCategory) continue;
           
           hasVisibleCategories = true;
           typeHtml += `<div class="category-section" data-category="${category}">
             <h5>${category}</h5>`;
           
           for (const [accommodationName, accommodationData] of Object.entries(accommodations)) {
             const isCustom = accommodationData.isCustom;
             const customIndex = accommodationData.customIndex;
             const description = accommodationData.description || '';
             
             // Skip hidden standard accommodations
             if (!isCustom && hiddenAccommodations.includes(accommodationName)) {
               continue;
             }
             
             if (isCustom) {
               typeHtml += `
                 <div class="accommodation-option compact" data-custom-index="${customIndex}" style="display: flex; align-items: center; gap: 10px; padding: 8px 12px; border: 1px solid #e0e0e0; border-radius: 6px; margin-bottom: 6px; background: #fafafa;">
                   <input type="checkbox" class="accommodation-checkbox" data-custom-index="${customIndex}" data-description="${description.replace(/"/g, '&quot;')}" style="width: 18px; height: 18px; cursor: pointer; flex-shrink: 0;">
                   <div style="flex: 1;">
                     <div style="font-weight: 500; font-size: 13px; color: #333;">${accommodationName}</div>
                     <div style="font-size: 10px; color: #666; margin-top: 2px; line-height: 1.3;">${description.substring(0, 200)}${description.length > 200 ? '...' : ''}</div>
                   </div>
                   <div style="display: flex; gap: 4px; flex-shrink: 0;">
                     <button class="edit-custom-accommodation-btn" data-custom-index="${customIndex}" style="background: #2196F3; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 11px;" title="Edit">✎</button>
                     <button class="delete-custom-accommodation-btn" data-custom-index="${customIndex}" style="background: #f44336; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 11px;" title="Delete">✕</button>
                   </div>
                 </div>
               `;
             } else {
               typeHtml += `
                 <div class="accommodation-option compact" data-type="${type}" data-category="${category}" data-accommodation-name="${accommodationName}" style="display: flex; align-items: center; gap: 10px; padding: 8px 12px; border: 1px solid #e0e0e0; border-radius: 6px; margin-bottom: 6px; background: #fafafa;">
                   <input type="checkbox" class="accommodation-checkbox" data-type="${type}" data-category="${category}" data-accommodation-name="${accommodationName}" data-description="${description.replace(/"/g, '&quot;')}" style="width: 18px; height: 18px; cursor: pointer; flex-shrink: 0;">
                   <div style="flex: 1;">
                     <div style="font-weight: 500; font-size: 13px; color: #333;">${accommodationName}</div>
                     <div style="font-size: 10px; color: #666; margin-top: 2px; line-height: 1.3;">${description.substring(0, 200)}${description.length > 200 ? '...' : ''}</div>
                   </div>
                   <div style="display: flex; gap: 4px; flex-shrink: 0;">
                     <button class="edit-accommodation-btn" data-type="${type}" data-category="${category}" data-accommodation-name="${accommodationName}" data-description="${description.replace(/"/g, '&quot;')}" style="background: #2196F3; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 11px;" title="Edit">✎</button>
                     <button class="delete-accommodation-btn" data-type="${type}" data-category="${category}" data-accommodation-name="${accommodationName}" style="background: #f44336; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 11px;" title="Delete">✕</button>
                   </div>
                 </div>
               `;
             }
           }
           typeHtml += `</div>`;
         }
         typeHtml += `</div>`;
         
         if (hasVisibleCategories) {
           accommodationOptionsHtml += typeHtml;
         }
       }
       
       if (!accommodationOptionsHtml) {
         accommodationOptionsHtml = '<div class="no-accommodations" style="text-align: center; color: #666; padding: 40px; font-style: italic;">No accommodations match the selected filters.</div>';
       }
       
       return accommodationOptionsHtml;
     }
     
     const initialAccommodationOptionsHtml = await generateAccommodationOptionsHtml();
     
     dialog.innerHTML = `
       <div class="accommodation-dialog-overlay" style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.6); z-index: 10006; display: flex; align-items: center; justify-content: center;">
         <div class="accommodation-dialog-content" style="background: white; padding: 30px; border-radius: 12px; max-width: 900px; width: 90%; max-height: 85vh; overflow-y: auto; position: relative;">
           <div class="accommodation-dialog-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
             <h3 style="margin: 0;">🛠️ Select Accommodation Templates</h3>
             <div style="display: flex; gap: 10px; align-items: center;">
               <button id="add-new-accommodation-btn" style="background: #4CAF50; color: white; border: none; padding: 8px 16px; border-radius: 6px; cursor: pointer; font-size: 13px; font-weight: 500;">➕ New Accommodation</button>
               <button class="close-accommodation-dialog" style="background: none; border: none; font-size: 32px; cursor: pointer; color: #666; line-height: 1;">×</button>
             </div>
           </div>
           ${filterControlsHtml}
           <div id="accommodation-options-container">
             ${initialAccommodationOptionsHtml}
           </div>
           <div id="add-selected-accommodations-btn" style="position: fixed; bottom: 30px; right: 30px; background: #4CAF50; color: white; padding: 12px 24px; border-radius: 25px; cursor: pointer; font-weight: bold; box-shadow: 0 4px 12px rgba(76, 175, 80, 0.4); display: none; z-index: 10007; font-size: 14px; transition: all 0.3s ease;">
             ➕ Add Selected (<span id="selected-count">0</span>)
           </div>
         </div>
       </div>
     `;
     
     document.body.appendChild(dialog);
     
     // Close button
     dialog.querySelector('.close-accommodation-dialog').addEventListener('click', () => dialog.remove());
     dialog.querySelector('.accommodation-dialog-overlay').addEventListener('click', (e) => {
       if (e.target === e.currentTarget) dialog.remove();
     });
     
     // Filter controls
     const applyFiltersBtn = dialog.querySelector('#apply-accommodation-filters');
     const clearFiltersBtn = dialog.querySelector('#clear-accommodation-filters');
     const typeFilter = dialog.querySelector('#accommodation-filter-type');
     const categoryFilter = dialog.querySelector('#accommodation-filter-category');
     
     async function applyAccommodationFilters() {
       const selectedType = typeFilter.value;
       const selectedCategory = categoryFilter.value;
       
       console.log(`🔍 Applying accommodation filters: Type=${selectedType}, Category=${selectedCategory}`);
       
       const filteredHtml = await generateAccommodationOptionsHtml(selectedType, selectedCategory);
       const container = dialog.querySelector('#accommodation-options-container');
       container.innerHTML = filteredHtml;
       
       attachAccommodationButtonListeners(container);
     }
     
     function clearAccommodationFilters() {
       typeFilter.value = '';
       categoryFilter.value = '';
       applyAccommodationFilters();
     }
     
     applyFiltersBtn.addEventListener('click', applyAccommodationFilters);
     clearFiltersBtn.addEventListener('click', clearAccommodationFilters);
     
     // Update selected count and show/hide floating button
     function updateSelectedCount() {
       const checkboxes = dialog.querySelectorAll('.accommodation-checkbox:checked');
       const count = checkboxes.length;
       const addButton = dialog.querySelector('#add-selected-accommodations-btn');
       const countSpan = dialog.querySelector('#selected-count');
       
       countSpan.textContent = count;
       addButton.style.display = count > 0 ? 'block' : 'none';
     }
     
     // Accommodation button listeners
     function attachAccommodationButtonListeners(container) {
       // Checkbox change listeners
       container.querySelectorAll('.accommodation-checkbox').forEach(checkbox => {
         checkbox.addEventListener('change', updateSelectedCount);
       });
       
       // Edit standard accommodation buttons (creates custom copy)
       container.querySelectorAll('.edit-accommodation-btn').forEach(btn => {
         btn.addEventListener('click', function(e) {
           e.stopPropagation();
           const type = this.dataset.type;
           const category = this.dataset.category;
           const accommodationName = this.dataset.accommodationName;
           const description = this.dataset.description.replace(/&quot;/g, '"');
           
           createCustomAccommodationFromStandard(accommodationName, type, category, description, dialog);
         });
       });
       
       // Delete standard accommodation buttons (hides them)
       container.querySelectorAll('.delete-accommodation-btn').forEach(btn => {
         btn.addEventListener('click', function(e) {
           e.stopPropagation();
           const accommodationName = this.dataset.accommodationName;
           
           if (confirm(`Hide standard accommodation "${accommodationName}"? (This won't delete it, just hide it from view)`)) {
             hideStandardAccommodation(accommodationName, dialog);
           }
         });
       });
       
       // Edit custom accommodation buttons
       container.querySelectorAll('.edit-custom-accommodation-btn').forEach(btn => {
         btn.addEventListener('click', function(e) {
           e.stopPropagation();
           const customIndex = parseInt(this.dataset.customIndex);
           editCustomAccommodationTemplate(customIndex, dialog);
         });
       });
       
       // Delete custom accommodation buttons
       container.querySelectorAll('.delete-custom-accommodation-btn').forEach(btn => {
         btn.addEventListener('click', function(e) {
           e.stopPropagation();
           const customIndex = parseInt(this.dataset.customIndex);
           if (confirm(`Delete this custom accommodation template?`)) {
             deleteCustomAccommodationTemplate(customIndex, dialog);
           }
         });
       });
     }
     
     attachAccommodationButtonListeners(dialog);
     
     // Add selected accommodations button
     dialog.querySelector('#add-selected-accommodations-btn').addEventListener('click', async function() {
       const checkboxes = dialog.querySelectorAll('.accommodation-checkbox:checked');
       const textarea = document.querySelector('textarea[ng-model*="AidOther"]');
       
       if (!textarea) {
         alert('Could not find the accommodation textarea.');
         return;
       }
       
       const accommodationsToAdd = [];
       
       checkboxes.forEach(checkbox => {
         const description = checkbox.dataset.description.replace(/&quot;/g, '"');
         accommodationsToAdd.push(description);
       });
       
       // Process each accommodation with student info if available
       const processedAccommodations = accommodationsToAdd.map(desc => {
         let processed = desc;
         if (studentDetector && studentDetector.hasStudentInfo()) {
           processed = studentDetector.processTemplate(desc);
         }
         return '- ' + processed; // Add bullet point
       });
       
       // Join with line breaks
       let combinedText = processedAccommodations.join('\n');
       
       // If textarea already has content, add line break before new content
       const currentContent = textarea.value.trim();
       if (currentContent) {
         combinedText = '\n' + combinedText;
       }
       
       insertTextAtCursor(textarea, combinedText);
       
       dialog.remove();
     });
     
     // Add New Accommodation button
     dialog.querySelector('#add-new-accommodation-btn').addEventListener('click', function() {
       showCreateNewAccommodationDialog(dialog);
     });
   }
   
   // Show dialog to create a new accommodation from scratch
   function showCreateNewAccommodationDialog(parentDialog) {
     const createDialog = document.createElement('div');
     createDialog.innerHTML = `
       <div style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.6); z-index: 10008; display: flex; align-items: center; justify-content: center;">
         <div style="background: white; padding: 30px; border-radius: 12px; max-width: 700px; width: 90%; max-height: 85vh; overflow-y: auto;">
           <h3>➕ Create New Accommodation</h3>
           <div style="margin-bottom: 15px;">
             <label>Accommodation Name:</label>
             <input type="text" id="new-accommodation-name" placeholder="e.g. Preferential Seating" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px;">
           </div>
           <div style="display: flex; gap: 15px; margin-bottom: 15px;">
             <div style="flex: 1;">
               <label>Type:</label>
               <select id="new-accommodation-type" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px;">
                 <option value="Instruction">Instruction</option>
                 <option value="Assessment">Assessment</option>
               </select>
             </div>
             <div style="flex: 1;">
               <label>Category:</label>
               <input type="text" id="new-accommodation-category" placeholder="e.g. Environment, Timing" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px;">
             </div>
           </div>
           <div style="margin-bottom: 15px;">
             <label>Description:</label>
             <textarea id="new-accommodation-description" placeholder="Enter the full accommodation description..." style="width: 100%; height: 150px; padding: 10px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px; font-size: 12px;"></textarea>
           </div>
           <div style="font-size: 12px; color: #666; margin-bottom: 20px;">
             💡 Use "NAME" for student names and "he/his" for pronouns (will auto-convert based on student gender)
           </div>
           <div style="display: flex; gap: 10px; justify-content: flex-end;">
             <button id="save-new-accommodation" style="background: #4CAF50; color: white; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer;">Create Accommodation</button>
             <button id="cancel-new-accommodation" style="background: #666; color: white; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer;">Cancel</button>
           </div>
         </div>
       </div>
     `;
     
     document.body.appendChild(createDialog);
     
     createDialog.querySelector('#cancel-new-accommodation').addEventListener('click', () => createDialog.remove());
     createDialog.querySelector('#save-new-accommodation').addEventListener('click', async function() {
       const name = createDialog.querySelector('#new-accommodation-name').value.trim();
       const type = createDialog.querySelector('#new-accommodation-type').value;
       const category = createDialog.querySelector('#new-accommodation-category').value.trim();
       const description = createDialog.querySelector('#new-accommodation-description').value.trim();
       
       if (!name || !description) {
         alert('Please fill in at least the name and description.');
         return;
       }
       
       // Save to type-specific storage key
       const storageKey = `custom_accommodations_${type}`;
       
       chrome.storage.sync.get([storageKey], async function(result) {
         const customAccommodations = result[storageKey] || [];
         
         customAccommodations.push({
           name: name,
           type: type,
           category: category,
           description: description,
           author: 'You',
           date: new Date().toLocaleDateString()
         });
         
         chrome.storage.sync.set({ [storageKey]: customAccommodations }, function() {
           console.log(`✅ Created new accommodation: ${name}`);
           alert(`Accommodation "${name}" created successfully!`);
           
           createDialog.remove();
           parentDialog.remove();
           
           setTimeout(() => showAccommodationSelectionDialog(), 100);
         });
       });
     });
   }
   
   // Create custom accommodation from standard (when editing standard)
   function createCustomAccommodationFromStandard(name, type, category, description, parentDialog) {
     const createDialog = document.createElement('div');
     createDialog.innerHTML = `
       <div style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.6); z-index: 10008; display: flex; align-items: center; justify-content: center;">
         <div style="background: white; padding: 30px; border-radius: 12px; max-width: 700px; width: 90%; max-height: 85vh; overflow-y: auto;">
           <h3>✏️ Edit Accommodation (Creates Custom Copy)</h3>
           <div style="background: #fff3cd; border: 1px solid #ffc107; border-radius: 6px; padding: 12px; margin-bottom: 15px; font-size: 13px;">
             ℹ️ Editing a standard accommodation will create a custom copy that you can modify.
           </div>
           <div style="margin-bottom: 15px;">
             <label>Accommodation Name:</label>
             <input type="text" id="edit-std-accommodation-name" value="${name}" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px;">
           </div>
           <div style="display: flex; gap: 15px; margin-bottom: 15px;">
             <div style="flex: 1;">
               <label>Type:</label>
               <select id="edit-std-accommodation-type" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px;">
                 <option value="Instruction" ${type === 'Instruction' ? 'selected' : ''}>Instruction</option>
                 <option value="Assessment" ${type === 'Assessment' ? 'selected' : ''}>Assessment</option>
               </select>
             </div>
             <div style="flex: 1;">
               <label>Category:</label>
               <input type="text" id="edit-std-accommodation-category" value="${category}" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px;">
             </div>
           </div>
           <div style="margin-bottom: 15px;">
             <label>Description:</label>
             <textarea id="edit-std-accommodation-description" style="width: 100%; height: 150px; padding: 10px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px; font-size: 12px;">${description}</textarea>
           </div>
           <div style="display: flex; gap: 10px; justify-content: flex-end;">
             <button id="save-std-accommodation-edit" style="background: #4CAF50; color: white; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer;">Save as Custom</button>
             <button id="cancel-std-accommodation-edit" style="background: #666; color: white; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer;">Cancel</button>
           </div>
         </div>
       </div>
     `;
     
     document.body.appendChild(createDialog);
     
     createDialog.querySelector('#cancel-std-accommodation-edit').addEventListener('click', () => createDialog.remove());
     createDialog.querySelector('#save-std-accommodation-edit').addEventListener('click', async function() {
       const newName = createDialog.querySelector('#edit-std-accommodation-name').value.trim();
       const newType = createDialog.querySelector('#edit-std-accommodation-type').value;
       const newCategory = createDialog.querySelector('#edit-std-accommodation-category').value.trim();
       const newDescription = createDialog.querySelector('#edit-std-accommodation-description').value.trim();
       
       if (!newName || !newDescription) {
         alert('Please fill in at least the name and description.');
         return;
       }
       
       // Save to type-specific storage key
       const storageKey = `custom_accommodations_${newType}`;
       
       chrome.storage.sync.get([storageKey], function(result) {
         const customAccommodations = result[storageKey] || [];
         
         customAccommodations.push({
           name: newName,
           type: newType,
           category: newCategory,
           description: newDescription,
           author: 'You',
           date: new Date().toLocaleDateString()
         });
         
         chrome.storage.sync.set({ [storageKey]: customAccommodations }, function() {
           console.log(`✅ Created custom accommodation from standard: ${newName}`);
           alert(`Custom accommodation "${newName}" created successfully!`);
           
           createDialog.remove();
           parentDialog.remove();
           
           setTimeout(() => showAccommodationSelectionDialog(), 100);
         });
       });
     });
   }
   
   // Hide standard accommodation
   async function hideStandardAccommodation(accommodationName, parentDialog) {
     const hiddenAccommodations = await new Promise(resolve => {
       chrome.storage.sync.get(['hidden_standard_accommodations'], function(result) {
         resolve(result.hidden_standard_accommodations || []);
       });
     });
     
     if (!hiddenAccommodations.includes(accommodationName)) {
       hiddenAccommodations.push(accommodationName);
     }
     
     chrome.storage.sync.set({ hidden_standard_accommodations: hiddenAccommodations }, function() {
       console.log(`🙈 Hidden standard accommodation: ${accommodationName}`);
       alert(`Accommodation "${accommodationName}" has been hidden.`);
       
       parentDialog.remove();
       setTimeout(() => showAccommodationSelectionDialog(), 100);
     });
   }
   
   // Generate available accommodation type options
   async function generateAvailableAccommodationTypeOptions() {
     const allTypes = new Set();
     
     if (typeof IEP_ACCOMMODATIONS !== 'undefined') {
       Object.keys(IEP_ACCOMMODATIONS).forEach(type => allTypes.add(type));
     }
     
     const customAccommodations = await loadCustomAccommodationTemplates();
     customAccommodations.forEach(accommodation => {
       if (accommodation.type) {
         allTypes.add(accommodation.type);
       }
     });
     
     allTypes.delete('Other');
     
     return Array.from(allTypes).sort().map(type => 
       `<option value="${type}">${type}</option>`
     ).join('');
   }
   
   // Generate available accommodation category options
   async function generateAvailableAccommodationCategoryOptions() {
     const allCategories = new Set();
     
     if (typeof IEP_ACCOMMODATIONS !== 'undefined') {
       Object.values(IEP_ACCOMMODATIONS).forEach(typeData => {
         Object.keys(typeData).forEach(category => allCategories.add(category));
       });
     }
     
     const customAccommodations = await loadCustomAccommodationTemplates();
     customAccommodations.forEach(accommodation => {
       if (accommodation.category) {
         allCategories.add(accommodation.category);
       }
     });
     
     allCategories.delete('Other');
     
     return Array.from(allCategories).sort().map(category => 
       `<option value="${category}">${category}</option>`
     ).join('');
   }
   
   // Add selected standard accommodation
   async function addSelectedAccommodation(type, category, accommodationName) {
     // Use hard-coded accommodations (overrides handled in display)
     const accommodationData = IEP_ACCOMMODATIONS[type]?.[category]?.[accommodationName];
     if (!accommodationData) {
       alert('Accommodation not found.');
       return;
     }
     
     const textarea = document.querySelector('textarea[ng-model*="AidOther"]');
     if (textarea) {
       const currentContent = textarea.value.trim();
       const textToInsert = currentContent ? '\n' + accommodationData.description : accommodationData.description;
       insertTextAtCursor(textarea, textToInsert);
     } else {
       alert('Could not find the accommodation textarea. Please select "Other" first.');
     }
   }
   
   // Add selected custom accommodation
   async function addSelectedCustomAccommodation(customIndex) {
     const customAccommodations = await loadCustomAccommodationTemplates();
     const customAccommodation = customAccommodations[customIndex];
     
     if (!customAccommodation) {
       alert('Custom accommodation not found.');
       return;
     }
     
     const textarea = document.querySelector('textarea[ng-model*="AidOther"]');
     if (textarea) {
       let description = customAccommodation.description;
       
       // Process with student info if available
       if (studentDetector && studentDetector.hasStudentInfo()) {
         description = studentDetector.processTemplate(description);
       }
       
       const currentContent = textarea.value.trim();
       const textToInsert = currentContent ? '\n' + description : description;
       insertTextAtCursor(textarea, textToInsert);
     } else {
       alert('Could not find the accommodation textarea. Please select "Other" first.');
     }
   }
   
   // Edit custom accommodation template
   async function editCustomAccommodationTemplate(customIndex, parentDialog) {
     const customAccommodations = await loadCustomAccommodationTemplates();
     const customAccommodation = customAccommodations[customIndex];
     
     if (!customAccommodation) {
       alert('Custom accommodation not found.');
       return;
     }
     
     const editDialog = document.createElement('div');
     editDialog.innerHTML = `
       <div style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.6); z-index: 10007; display: flex; align-items: center; justify-content: center;">
         <div style="background: white; padding: 30px; border-radius: 12px; max-width: 800px; width: 90%; max-height: 85vh; overflow-y: auto;">
           <h3>✏️ Edit Custom Accommodation Template</h3>
           <div style="margin-bottom: 15px;">
             <label>Template Name:</label>
             <input type="text" id="edit-custom-accommodation-name" value="${customAccommodation.name}" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px;">
           </div>
           <div style="display: flex; gap: 15px; margin-bottom: 15px;">
             <div style="flex: 1;">
               <label>Type:</label>
               <select id="edit-custom-accommodation-type" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px;">
                 <option value="Instruction" ${customAccommodation.type === 'Instruction' ? 'selected' : ''}>Instruction</option>
                 <option value="Assessment" ${customAccommodation.type === 'Assessment' ? 'selected' : ''}>Assessment</option>
               </select>
             </div>
             <div style="flex: 1;">
               <label>Category:</label>
               <input type="text" id="edit-custom-accommodation-category" value="${customAccommodation.category || ''}" placeholder="e.g. Environment, Timing" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px;">
             </div>
           </div>
           <div style="margin-bottom: 15px;">
             <label>Description:</label>
             <textarea id="edit-custom-accommodation-description" style="width: 100%; height: 200px; padding: 10px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px; font-family: monospace; font-size: 12px;">${customAccommodation.description || ''}</textarea>
           </div>
           <div style="font-size: 12px; color: #666; margin-bottom: 20px;">
             💡 Use "NAME" for student names and "he/his" for pronouns (will auto-convert based on student gender)
           </div>
           <div style="display: flex; gap: 10px; justify-content: flex-end;">
             <button id="save-custom-accommodation-edit" style="background: #4CAF50; color: white; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer;">Save Changes</button>
             <button id="cancel-custom-accommodation-edit" style="background: #666; color: white; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer;">Cancel</button>
           </div>
         </div>
       </div>
     `;
     
     document.body.appendChild(editDialog);
     
     editDialog.querySelector('#cancel-custom-accommodation-edit').addEventListener('click', () => editDialog.remove());
     editDialog.querySelector('#save-custom-accommodation-edit').addEventListener('click', async function() {
       const newName = editDialog.querySelector('#edit-custom-accommodation-name').value.trim();
       const newType = editDialog.querySelector('#edit-custom-accommodation-type').value;
       const newCategory = editDialog.querySelector('#edit-custom-accommodation-category').value.trim();
       const newDescription = editDialog.querySelector('#edit-custom-accommodation-description').value.trim();
       
       if (!newName || !newDescription) {
         alert('Please fill in at least the name and description.');
         return;
       }
       
       // Get the original type to know which storage key to update
       const originalType = customAccommodation.customType || customAccommodation.type;
       const oldStorageKey = `custom_accommodations_${originalType}`;
       const newStorageKey = `custom_accommodations_${newType}`;
       
       chrome.storage.sync.get([oldStorageKey, newStorageKey], function(result) {
         const oldAccommodations = result[oldStorageKey] || [];
         let newAccommodations = result[newStorageKey] || [];
         
         // If type changed, remove from old storage and add to new
         if (originalType !== newType) {
           // Remove from old storage
           oldAccommodations.splice(customAccommodation.customIndex, 1);
           
           // Add to new storage
           newAccommodations.push({
             name: newName,
             type: newType,
             category: newCategory,
             description: newDescription,
             author: customAccommodation.author || 'You',
             date: new Date().toLocaleDateString() + ' (edited)'
           });
           
           // Save both
           const saveData = {};
           saveData[oldStorageKey] = oldAccommodations;
           saveData[newStorageKey] = newAccommodations;
           
           chrome.storage.sync.set(saveData, function() {
             console.log(`✅ Updated custom accommodation: ${newName} (moved to ${newType})`);
             alert(`Custom accommodation "${newName}" updated successfully!`);
             editDialog.remove();
             parentDialog.remove();
             setTimeout(() => showAccommodationSelectionDialog(), 100);
           });
         } else {
           // Same type, just update in place
           oldAccommodations[customAccommodation.customIndex] = {
             ...oldAccommodations[customAccommodation.customIndex],
             name: newName,
             type: newType,
             category: newCategory,
             description: newDescription,
             date: new Date().toLocaleDateString() + ' (edited)'
           };
           
           chrome.storage.sync.set({ [oldStorageKey]: oldAccommodations }, function() {
             console.log(`✅ Updated custom accommodation: ${newName}`);
             alert(`Custom accommodation "${newName}" updated successfully!`);
             editDialog.remove();
             parentDialog.remove();
             setTimeout(() => showAccommodationSelectionDialog(), 100);
           });
         }
       });
     });
   }
   
   // Delete custom accommodation template
   async function deleteCustomAccommodationTemplate(customIndex, parentDialog) {
     const allCustomAccommodations = await loadCustomAccommodationTemplates();
     const customAccommodation = allCustomAccommodations[customIndex];
     
     if (!customAccommodation) {
       alert('Custom accommodation not found.');
       return;
     }
     
     const accommodationType = customAccommodation.customType || customAccommodation.type;
     const storageKey = `custom_accommodations_${accommodationType}`;
     
     chrome.storage.sync.get([storageKey], function(result) {
       const accommodations = result[storageKey] || [];
       
       // Remove the accommodation at the correct index
       accommodations.splice(customAccommodation.customIndex, 1);
       
       chrome.storage.sync.set({ [storageKey]: accommodations }, function() {
         console.log(`🗑️ Deleted custom accommodation: ${customAccommodation.name}`);
         alert(`Custom accommodation "${customAccommodation.name}" deleted successfully!`);
         
         parentDialog.remove();
         setTimeout(() => showAccommodationSelectionDialog(), 100);
       });
     });
   }
   
   // ============================================
   // END ACCOMMODATION FUNCTIONS
   // ============================================
   
   // Edit goal template
   async function editGoalTemplate(grade, subject, goalName, parentDialog) {
     // Load goal data (first check overrides, then hard-coded)
     const goalOverrides = await new Promise(resolve => {
       chrome.storage.sync.get(['goal_overrides'], function(result) {
         resolve(result.goal_overrides || {});
       });
     });
     
     const overrideKey = `${grade}|||${subject}|||${goalName}`;
     let goalData = goalOverrides[overrideKey] || (IEP_GOALS[grade]?.[subject]?.[goalName]);
     
     if (!goalData) {
       alert('Goal not found.');
       return;
     }
     
     const editDialog = document.createElement('div');
     editDialog.innerHTML = `
       <div style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.6); z-index: 10007; display: flex; align-items: center; justify-content: center;">
         <div style="background: white; padding: 30px; border-radius: 12px; max-width: 800px; width: 90%; max-height: 85vh; overflow-y: auto;">
           <h3>✏️ Edit Goal Template</h3>
           <div style="margin-bottom: 15px;">
             <label>Goal Name:</label>
             <input type="text" id="edit-goal-name" value="${goalName}" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px;">
           </div>
           <div style="display: flex; gap: 15px; margin-bottom: 15px;">
             <div style="flex: 1;">
               <label>Grade:</label>
               <select id="edit-goal-grade" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px;">
                 <option value="K" ${grade === 'K' ? 'selected' : ''}>Kindergarten</option>
                 <option value="1st" ${grade === '1st' ? 'selected' : ''}>1st Grade</option>
                 <option value="2nd" ${grade === '2nd' ? 'selected' : ''}>2nd Grade</option>
                 <option value="3rd" ${grade === '3rd' ? 'selected' : ''}>3rd Grade</option>
                 <option value="4th" ${grade === '4th' ? 'selected' : ''}>4th Grade</option>
                 <option value="5th" ${grade === '5th' ? 'selected' : ''}>5th Grade</option>
                 <option value="6th" ${grade === '6th' ? 'selected' : ''}>6th Grade</option>
                 <option value="7th" ${grade === '7th' ? 'selected' : ''}>7th Grade</option>
                 <option value="8th" ${grade === '8th' ? 'selected' : ''}>8th Grade</option>
                 <option value="9th" ${grade === '9th' ? 'selected' : ''}>9th Grade</option>
                 <option value="10th" ${grade === '10th' ? 'selected' : ''}>10th Grade</option>
                 <option value="11th" ${grade === '11th' ? 'selected' : ''}>11th Grade</option>
                 <option value="12th" ${grade === '12th' ? 'selected' : ''}>12th Grade</option>
               </select>
             </div>
             <div style="flex: 1;">
               <label>Subject:</label>
               <input type="text" id="edit-goal-subject" value="${subject}" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px;">
             </div>
             <div style="flex: 1;">
               <label>Storage Category:</label>
               <select id="edit-goal-storage-category" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px;">
                 <option value="ELA" ${(goalData.storageCategory || subject) === 'ELA' ? 'selected' : ''}>ELA</option>
                 <option value="Math" ${(goalData.storageCategory || subject) === 'Math' ? 'selected' : ''}>Math</option>
                 <option value="Speech" ${(goalData.storageCategory || subject) === 'Speech' ? 'selected' : ''}>Speech</option>
                 <option value="Behavior" ${(goalData.storageCategory || subject) === 'Behavior' ? 'selected' : ''}>Behavior</option>
                 <option value="Executive_Functioning" ${(goalData.storageCategory || subject) === 'Executive Functioning' || (goalData.storageCategory || subject) === 'Executive_Functioning' ? 'selected' : ''}>Executive Functioning</option>
                 <option value="Self_Advocacy" ${(goalData.storageCategory || subject) === 'Self Advocacy' || (goalData.storageCategory || subject) === 'Self_Advocacy' ? 'selected' : ''}>Self Advocacy</option>
                 <option value="Other" ${(goalData.storageCategory || subject) === 'Other' ? 'selected' : ''}>Other</option>
               </select>
               <div style="font-size: 11px; color: #666; margin-top: 3px;">For storage optimization (separate 8KB limit per category)</div>
             </div>
           </div>
           <div style="margin-bottom: 15px;">
             <label>Area:</label>
             <input type="text" id="edit-goal-area" value="${goalData.area}" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px;">
           </div>
           <div style="margin-bottom: 15px;">
             <label>Goal Content:</label>
             <textarea id="edit-goal-content" style="width: 100%; height: 200px; padding: 10px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px; font-family: monospace; font-size: 12px;">${goalData.goal}</textarea>
           </div>
           <div style="margin-bottom: 15px;">
             <label>Standard:</label>
             <input type="text" id="edit-goal-standard" value="${goalData.standard}" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px;">
           </div>
           <div style="margin-bottom: 15px;">
             <label>Person Responsible:</label>
             <input type="text" id="edit-goal-responsible" value="${goalData.responsible}" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px;">
           </div>
           <div style="font-size: 12px; color: #666; margin-bottom: 20px;">
             💡 Use "NAME" for student names and "he/his" for pronouns (will auto-convert based on student gender)
           </div>
           <div style="display: flex; gap: 10px; justify-content: flex-end;">
             <button id="save-goal-edit" style="background: #4CAF50; color: white; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer;">Save Changes</button>
             <button id="cancel-goal-edit" style="background: #666; color: white; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer;">Cancel</button>
           </div>
         </div>
       </div>
     `;
     
     document.body.appendChild(editDialog);
     
     // Event listeners
     editDialog.querySelector('#cancel-goal-edit').addEventListener('click', () => editDialog.remove());
     editDialog.querySelector('#save-goal-edit').addEventListener('click', function() {
       const newName = editDialog.querySelector('#edit-goal-name').value.trim();
       const newGrade = editDialog.querySelector('#edit-goal-grade').value;
       const newSubject = editDialog.querySelector('#edit-goal-subject').value.trim();
       const newStorageCategory = editDialog.querySelector('#edit-goal-storage-category').value;
       const newArea = editDialog.querySelector('#edit-goal-area').value.trim();
       const newContent = editDialog.querySelector('#edit-goal-content').value.trim();
       const newStandard = editDialog.querySelector('#edit-goal-standard').value.trim();
       const newResponsible = editDialog.querySelector('#edit-goal-responsible').value.trim();
       
       if (!newName || !newGrade || !newSubject || !newArea || !newContent || !newStorageCategory) {
         alert('Please fill in all required fields (name, grade, subject, storage category, area, and content).');
         return;
       }
       
       // Determine old storage category (default to subject if not set)
       const oldStorageCategory = goalData.storageCategory || subject || 'Other';
       const oldStorageKey = `goal_overrides_${oldStorageCategory}`;
       const newStorageKey = `goal_overrides_${newStorageCategory}`;
       
       // Determine deleted list keys
       const oldDeletedKey = `deleted_goals_${oldStorageCategory}`;
       const newDeletedKey = `deleted_goals_${newStorageCategory}`;
       
       // Save as override using category-based storage
       chrome.storage.sync.get([oldStorageKey, newStorageKey, oldDeletedKey, newDeletedKey], function(result) {
         const oldOverrides = result[oldStorageKey] || {};
         const newOverrides = result[newStorageKey] || {};
         const oldDeletedGoals = result[oldDeletedKey] || [];
         const newDeletedGoals = result[newDeletedKey] || [];
         
         // If moving to different location, mark old location as deleted
         if (grade !== newGrade || subject !== newSubject || goalName !== newName || oldStorageCategory !== newStorageCategory) {
           const oldKey = `${grade}|||${subject}|||${goalName}`;
           if (!oldDeletedGoals.includes(oldKey)) {
             oldDeletedGoals.push(oldKey);
           }
           delete oldOverrides[oldKey]; // Remove old override if it exists
         }
         
         // Save new/updated goal as override in appropriate category
         const newKey = `${newGrade}|||${newSubject}|||${newName}`;
         newOverrides[newKey] = {
           area: newArea,
           goal: newContent,
           standard: newStandard,
           responsible: newResponsible,
           storageCategory: newStorageCategory
         };
         
         // Save both overrides and deleted lists to their respective category keys
         const saveData = {};
         saveData[oldStorageKey] = oldOverrides;
         saveData[newStorageKey] = newOverrides;
         saveData[oldDeletedKey] = oldDeletedGoals;
         saveData[newDeletedKey] = newDeletedGoals;
         
         chrome.storage.sync.set(saveData, function() {
           if (chrome.runtime.lastError) {
             alert('Error saving changes: ' + chrome.runtime.lastError.message);
             return;
           }
           
           console.log(`✅ Goal saved as override: ${newName}`);
           alert(`Goal "${newName}" updated successfully!`);
           editDialog.remove();
           parentDialog.remove();
           setTimeout(() => showGoalSelectionDialog(), 100);
         });
       });
     });
     
     // Focus on goal content
     setTimeout(() => {
       editDialog.querySelector('#edit-goal-content').focus();
     }, 100);
   }
   
   // Delete goal template
   async function deleteGoalTemplate(grade, subject, goalName, parentDialog) {
     // Determine storage category based on subject (default to subject or Other)
     const storageCategory = ['ELA', 'Math', 'Speech', 'Behavior', 'Executive_Functioning', 'Self_Advocacy'].includes(subject.replace(/\s+/g, '_')) 
       ? subject.replace(/\s+/g, '_') 
       : 'Other';
     
     const deletedKey = `deleted_goals_${storageCategory}`;
     const overridesKey = `goal_overrides_${storageCategory}`;
     
     // Add to deleted list (hides from display without modifying hard-coded)
     chrome.storage.sync.get([deletedKey, overridesKey], function(result) {
       const deletedGoals = result[deletedKey] || [];
       const goalOverrides = result[overridesKey] || {};
       
       const goalKey = `${grade}|||${subject}|||${goalName}`;
       
       // Add to deleted list
       if (!deletedGoals.includes(goalKey)) {
         deletedGoals.push(goalKey);
       }
       
       // Also remove from overrides if it was overridden
       delete goalOverrides[goalKey];
       
       // Save back to storage
       const saveData = {};
       saveData[deletedKey] = deletedGoals;
       saveData[overridesKey] = goalOverrides;
       
       chrome.storage.sync.set(saveData, function() {
         if (chrome.runtime.lastError) {
           alert('Error deleting goal: ' + chrome.runtime.lastError.message);
           return;
         }
         
         console.log(`🗑️ Goal marked as deleted: ${goalName}`);
         alert(`Goal template "${goalName}" deleted successfully!`);
         
         parentDialog.remove();
         setTimeout(() => showGoalSelectionDialog(), 100);
       });
     });
   }

   // Get field-specific templates from the new nested structure
  async function getFieldSpecificTemplates(fieldName, gender) {
    console.log(`🔍 Looking for templates for field: "${fieldName}", gender: "${gender}"`);
    
    // Use hard-coded templates as base
    if (typeof IEP_TEMPLATES !== 'undefined') {
      for (const [pageName, pageData] of Object.entries(IEP_TEMPLATES)) {
        console.log(`🔍 Checking page: ${pageName}`);
        
        if (pageData[gender]) {
          // Check for exact match first
          if (pageData[gender][fieldName]) {
            console.log(`✅ Found exact match for ${fieldName} in ${pageName}`);
            return {
              type: 'field-specific',
              fieldKey: fieldName,
              templates: pageData[gender][fieldName],
              page: pageName
            };
          }
          
          // Check for case-insensitive match
          for (const [templateKey, templates] of Object.entries(pageData[gender])) {
            if (templateKey.toLowerCase() === fieldName.toLowerCase()) {
              console.log(`✅ Found case-insensitive match: ${templateKey} for ${fieldName} in ${pageName}`);
              return {
                type: 'field-specific',
                fieldKey: templateKey, // Use the original template key
                templates: templates,
                page: pageName
              };
            }
          }
        }
      }
    }
    
     // Don't show auto-suggestions for goal fields - they have a dedicated "Add Goal" button
     const goalRelatedFields = ['goal', 'goalTitle', 'areaOfNeed', 'standardNum', 'baseline1', 'personsResponsible'];
     const isGoalField = goalRelatedFields.some(field => 
       fieldName === field || fieldName.toLowerCase() === field.toLowerCase()
     );
     
     if (isGoalField) {
       console.log(`🎯 Goal field detected: ${fieldName} - checking for Add Goal button`);
       checkAndCreateAddGoalButton();
       return null; // Don't show auto-suggestions for goal fields - use Add Goal button instead
     }
    
    console.log(`❌ No templates found for field: ${fieldName}`);
    return null;
  }

  // Known SEIS fields that have specific templates (only show suggestions for these)
  const knownSEISFields = [
    // Special Factors page
    'assistiveDevice', 'consideredDevices', 'considerBlind', 'considerDeaf', 'describeImpedesLearning',
    'txtEldLangSupportOther', 'behaviorIntervention', 'ELNeeds',
    
    // Present Levels page  
    'strengths', 'concerns', 'communication', 'fineMotor', 'behavioral', 'vocational', 'selfHelp', 'health',
    'txtFitnessGram', 'otherData', 'preAcademicSkills', 'EdBenAreasOfNeed',
    
    // Services - Offer of FAPE page
    'serviceOptionsConsidered', 'txtLreDesc', 'transportationExplain', 'rationale', 'Notes',
    'educationalSetting', 'parentInformation', 'transitionHighSchool',
    
    // Goals page
    'goal', 'goalTitle', 'areaOfNeed', 'standardNum', 'baseline1', 'personsResponsible',
    'objective1', 'objective2', 'objective3'
  ];
  
  // Check if field is a known SEIS field
  function isKnownSEISField(fieldName, fieldId) {
    return knownSEISFields.some(knownField => 
      knownField.toLowerCase() === fieldName.toLowerCase() ||
      knownField.toLowerCase() === fieldId.toLowerCase()
    );
  }

  // Detect field-specific templates or general template section
  async function detectTemplateSection(field) {
    if (!field) return null;
    
    // Get field context (name, id, labels, nearby text, ng-model)
    let fieldName = field.name || '';
    let fieldId = field.id || '';
    const fieldClass = (field.className || '').toLowerCase();
    const ngModel = field.getAttribute('ng-model') || '';
    
    console.log(`🔍 Raw field detection: name="${fieldName}", id="${fieldId}", ng-model="${ngModel}"`);
    
    // If no name/id, try to extract from ng-model (e.g., "$ctrl.aid.AidOther1" -> "AidOther1")
    if ((!fieldName || !fieldId) && ngModel) {
      const modelParts = ngModel.split('.');
      const extractedName = modelParts[modelParts.length - 1]; // Get last part
      if (!fieldName) fieldName = extractedName;
      if (!fieldId) fieldId = extractedName;
      console.log(`📝 Extracted field name from ng-model: "${extractedName}" -> fieldName="${fieldName}", fieldId="${fieldId}"`);
    }
    
    // Check for accommodation fields BEFORE the known field check (AidOther fields)
    const isAccommodationField = fieldName.toLowerCase().includes('aidother') || 
                                  fieldId.toLowerCase().includes('aidother') ||
                                  (ngModel && ngModel.includes('AidOther'));
    
    if (isAccommodationField) {
      console.log(`🛠️ Accommodation field detected: ${fieldName} - checking for Add Accommodations button`);
      checkAndCreateAddAccommodationsButton();
      return null; // Don't show auto-suggestions for accommodation fields - use Add Accommodations button instead
    }
    
    // First check if this is a known SEIS field
    if (!isKnownSEISField(fieldName, fieldId)) {
      console.log(`❌ Field "${fieldName}" or "${fieldId}" is not a known SEIS field - skipping suggestions`);
      return null;
    }
    
    // First check for exact field name matches in field-specific templates
    console.log(`🔍 Checking known SEIS field: name="${fieldName}", id="${fieldId}"`);
    console.log(`🔍 IEP_TEMPLATES available:`, typeof IEP_TEMPLATES !== 'undefined');
    
    // Get current gender for template lookup
    const gender = studentDetector ? studentDetector.getCurrentStudent().gender : currentGender;
    
    // Check for direct field name matches (including custom templates)
    let fieldResult = await getCombinedFieldTemplates(fieldName, gender);
    if (!fieldResult && fieldId !== fieldName) {
      fieldResult = await getCombinedFieldTemplates(fieldId, gender);
    }
    
    console.log(`🔍 Field result for "${fieldName}" or "${fieldId}":`, fieldResult);
    
    // Also check if the field matches any of the known SEIS field IDs
    const knownFieldIds = ['serviceOptionsConsidered', 'txtLreDesc', 'transportationExplain', 'rationale'];
    if (!fieldResult && knownFieldIds.some(id => id.toLowerCase() === fieldId.toLowerCase())) {
      console.log(`🎯 Found known SEIS field ID: ${fieldId}`);
      fieldResult = getFieldSpecificTemplates(fieldId, gender);
    }
    
    if (fieldResult) {
      console.log(`🎯 Found field-specific templates for: ${fieldResult.fieldKey} in ${fieldResult.page} page`);
      return fieldResult;
    }
    
    // If no field-specific templates found, don't show generic suggestions
    console.log(`❌ No field-specific templates found for field: "${fieldName}" or "${fieldId}" - not showing suggestions`);
    return null;
  }

  // Show auto-suggestion popup (enhanced for field-specific templates)
  function showAutoSuggestion(field, detectionResult) {
    console.log(`🎯 showAutoSuggestion called for field:`, field, `with result:`, detectionResult);
    
    // Remove any existing suggestion
    const existingSuggestion = document.getElementById('seis-auto-suggestion');
    if (existingSuggestion) {
      console.log(`🗑️ Removing existing suggestion popup`);
      existingSuggestion.remove();
    }
    
    // Remove any existing external button containers
    const existingBtnContainer = document.querySelector('.template-external-buttons');
    if (existingBtnContainer) {
      console.log(`🗑️ Removing existing external button container`);
      existingBtnContainer.remove();
    }
    
    const suggestion = document.createElement('div');
    suggestion.id = 'seis-auto-suggestion';
    
    // Handle mini mode in all positions - DECLARE EARLY
    const isMiniMode = popupPosition.startsWith('mini-') || popupPosition === 'mini';
    const actualPosition = isMiniMode ? popupPosition.replace('mini-', '') || 'under' : popupPosition;
    
    // Handle field-specific templates vs general templates
    if (detectionResult.type === 'field-specific') {
      const { fieldKey, templates } = detectionResult;
      
      let templateOptionsHtml = templates.map((template, index) => {
        const isCustom = template.isCustom;
        const isStandard = template.isStandard;
        // Get individual template color (if set) or default category color
        const templateColor = template.color || templateColors.default || 'rgb(78, 78, 78)';
        const borderColor = templateColor;
        const bgColor = lightenColor(templateColor, 0.9);
        
        // Mini mode - show only titles with color and edit options
        if (isMiniMode) {
          return `
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 6px; border-left: 3px solid ${borderColor}; padding-left: 6px; margin-bottom: 2px;">
            <span class="template-name" style="font-size: 12px; font-weight: 500; flex: 1;">${template.name}</span>
            <button class="use-field-template-btn mini" data-field-key="${fieldKey}" data-template-index="${index}" style="background: ${borderColor}; color: white; border: none; padding: 3px 8px; border-radius: 3px; cursor: pointer; font-size: 11px;">Use</button>
            <select class="template-color-select mini" data-field-key="${fieldKey}" data-template-index="${index}" style="padding: 1px; border: 1px solid #ddd; border-radius: 2px; font-size: 10px; cursor: pointer;">
              <option value="#4CAF50" ${templateColor === '#4CAF50' ? 'selected' : ''}>🟢</option>
              <option value="#FF9800" ${templateColor === '#FF9800' ? 'selected' : ''}>🟠</option>
              <option value="#2196F3" ${templateColor === '#2196F3' ? 'selected' : ''}>🔵</option>
              <option value="#f44336" ${templateColor === '#f44336' ? 'selected' : ''}>🔴</option>
              <option value="#9c27b0" ${templateColor === '#9c27b0' ? 'selected' : ''}>🟣</option>
              <option value="#ffeb3b" ${templateColor === '#ffeb3b' ? 'selected' : ''}>🟡</option>
              <option value="rgb(78, 78, 78)" ${templateColor === 'rgb(78, 78, 78)' || templateColor === '#607d8b' ? 'selected' : ''}>⚫</option>
            </select>
            <button class="edit-template-btn mini" data-field-key="${fieldKey}" data-template-index="${index}" data-is-custom="${isCustom}" style="background: none; border: none; cursor: pointer; font-size: 14px; padding: 0;">✎</button>
          </div>
          `;
        }
        
        // Full mode - exactly matching the user's desired structure
        return `
        <div style="display: flex; align-items: flex-start; gap: 6px;">
          <div class="template-preview" style="flex: 1; font-size: 10px; color: #666; line-height: 1.2; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-box-orient: vertical; padding: 4px;">
            <div class="template-name" style="font-weight: 500; font-size: 11px; line-height: 1.1; margin-bottom: 2px;">${template.name}</div>${template.template}
          </div>
          <button class="use-field-template-btn" data-field-key="${fieldKey}" data-template-index="${index}" style="background: ${borderColor}; color: white; border: none; padding: 2px 4px; border-radius: 2px; font-size: 9px; cursor: pointer; white-space: nowrap;">Use</button>
          <select class="template-color-select" data-field-key="${fieldKey}" data-template-index="${index}" style="padding: 0; border: 1px solid #ddd; border-radius: 2px; font-size: 9px; cursor: pointer; width: 22px;">
            <option value="#4CAF50" ${templateColor === '#4CAF50' ? 'selected' : ''}>🟢</option>
            <option value="#FF9800" ${templateColor === '#FF9800' ? 'selected' : ''}>🟠</option>
            <option value="#2196F3" ${templateColor === '#2196F3' ? 'selected' : ''}>🔵</option>
            <option value="#f44336" ${templateColor === '#f44336' ? 'selected' : ''}>🔴</option>
            <option value="#9c27b0" ${templateColor === '#9c27b0' ? 'selected' : ''}>🟣</option>
            <option value="#ffeb3b" ${templateColor === '#ffeb3b' ? 'selected' : ''}>🟡</option>
            <option value="rgb(78, 78, 78)" ${templateColor === 'rgb(78, 78, 78)' || templateColor === '#607d8b' ? 'selected' : ''}>⚫</option>
          </select>
          <button class="edit-template-btn" data-field-key="${fieldKey}" data-template-index="${index}" data-is-custom="${isCustom}" style="background: none; border: none; cursor: pointer; font-size: 14px; padding: 0;">✎</button>
        </div>
        `;
      }).join('');
      
      // Determine if icons should be on left or right based on orientation
      const iconsOnLeft = actualPosition === 'right';
      const iconSidebar = `
        <div style="display: flex; flex-direction: column; gap: 4px;">
          <button class="close-suggestion-btn" style="background: #f44336; border: none; cursor: pointer; padding: 4px; border-radius: 3px; width: 24px; height: 24px; display: flex; align-items: center; justify-content: center; color: white; font-size: 14px;" title="Close templates">×</button>
          <button class="save-field-btn" data-field-key="${fieldKey}" style="background: #4CAF50; border: none; cursor: pointer; padding: 4px; border-radius: 3px; width: 24px; height: 24px; display: flex; align-items: center; justify-content: center;" title="Save current field content as template">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/>
              <path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"/>
              <path d="M7 3v4a1 1 0 0 0 1 1h8"/>
            </svg>
          </button>
        </div>
      `;
      
      suggestion.innerHTML = templateOptionsHtml;
    } else {
      // Original general template suggestion
      suggestion.innerHTML = `
        <div class="suggestion-content">
          <div class="suggestion-text">
            <strong>Suggested Template:</strong><br>
            ${detectionResult}
          </div>
          <div class="suggestion-buttons">
            <button class="use-template-btn" data-section="${detectionResult}">Use Template</button>
            <button class="dismiss-btn">×</button>
          </div>
        </div>
      `;
    }
    
    // Position based on user preference
    const fieldRect = field.getBoundingClientRect();
    let positionCSS = '';
    
    if (isMiniMode) {
      suggestion.classList.add('mini-mode');
    }
    
    switch (actualPosition) {
      case 'above':
        positionCSS = `
          position: fixed;
          bottom: ${window.innerHeight - fieldRect.top + 5}px;
          left: ${fieldRect.left}px;
          z-index: 10002;
          padding: 10px;
        `;
        if (isMiniMode) suggestion.classList.add('above-position');
        break;
        
      case 'right':
        positionCSS = `
          position: fixed;
          top: ${fieldRect.top}px;
          left: ${fieldRect.right + 10}px;
          z-index: 10002;
          padding: 10px;
          width: 17vw;
        `;
        if (isMiniMode) suggestion.classList.add('right-position');
        break;
        
      default: // 'under'
        positionCSS = `
          position: fixed;
          top: ${fieldRect.bottom + 5}px;
          left: ${fieldRect.left}px;
          z-index: 10002;
          padding: 10px;
        `;
    }
    
    suggestion.style.cssText = positionCSS;
    
    document.body.appendChild(suggestion);
    
    // Add external save/close buttons for field-specific templates
    if (detectionResult.type === 'field-specific') {
      const { fieldKey } = detectionResult;
      
      const buttonContainer = document.createElement('div');
      buttonContainer.className = 'template-external-buttons';
      
      // Calculate button position based on orientation
      let btnLeft, btnTop;
      if (actualPosition === 'right') {
        // When popup is on right, buttons go on left of the field
        btnLeft = fieldRect.right - 30;
        btnTop = fieldRect.top;
      } else if (actualPosition === 'above') {
        // When popup is above or under, use fixed left position based on mode
        btnLeft = isMiniMode ? 355.5 : 635.5;
        btnTop = window.innerHeight - fieldRect.top - 60;
      } else {
        // When popup is under, use fixed left position based on mode
        btnLeft = isMiniMode ? 355.5 : 635.5;
        btnTop = fieldRect.bottom + 15;
      }
      
      buttonContainer.style.cssText = `
        position: fixed;
        left: ${btnLeft}px;
        top: ${btnTop}px;
        display: flex;
        flex-direction: column;
        gap: 4px;
        z-index: 10003;
      `;
      
      const closeBtn = document.createElement('button');
      closeBtn.className = 'close-suggestion-btn-external';
      closeBtn.innerHTML = '×';
      closeBtn.title = 'Close templates';
      closeBtn.style.cssText = `
        background: #f44336;
        border: none;
        cursor: pointer;
        border-radius: 50%;
        width: 24px;
        height: 24px;
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-size: 14px;
        box-shadow: 0 2px 6px rgba(0,0,0,0.3);
      `;
      
      const saveBtn = document.createElement('button');
      saveBtn.className = 'save-field-btn-external';
      saveBtn.dataset.fieldKey = fieldKey;
      saveBtn.title = 'Save current field content as template';
      saveBtn.innerHTML = `
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/>
          <path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"/>
          <path d="M7 3v4a1 1 0 0 0 1 1h8"/>
        </svg>
      `;
      saveBtn.style.cssText = `
        background: #4CAF50;
        border: none;
        cursor: pointer;
        border-radius: 50%;
        width: 24px;
        height: 24px;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 2px 6px rgba(0,0,0,0.3);
      `;
      
      buttonContainer.appendChild(closeBtn);
      buttonContainer.appendChild(saveBtn);
      document.body.appendChild(buttonContainer);
    }
    
    // Add event listeners
    if (detectionResult.type === 'field-specific') {
      // External save field button
      const saveFieldBtnExt = document.querySelector('.save-field-btn-external');
      if (saveFieldBtnExt) {
        saveFieldBtnExt.addEventListener('click', function() {
          showSaveTemplateDialog(field);
        });
      }
      
      // External close suggestion button
      const closeBtnExt = document.querySelector('.close-suggestion-btn-external');
      if (closeBtnExt) {
        closeBtnExt.addEventListener('click', function() {
          suggestion.remove();
          // Remove the button container
          const btnContainer = this.parentElement;
          if (btnContainer) btnContainer.remove();
          // Also remove the save button that appears on the field
          const saveBtnField = document.getElementById('seis-save-btn');
          if (saveBtnField) saveBtnField.remove();
        });
      }
      
      // Field-specific template buttons
      suggestion.querySelectorAll('.use-field-template-btn').forEach(btn => {
        btn.addEventListener('click', async function() {
          const fieldKey = this.dataset.fieldKey;
          const templateIndex = parseInt(this.dataset.templateIndex);
          await insertFieldSpecificTemplate(fieldKey, templateIndex);
          suggestion.remove();
          // Remove external button container
          const extBtnContainer = document.querySelector('.close-suggestion-btn-external')?.parentElement;
          if (extBtnContainer) extBtnContainer.remove();
        });
      });
      
      // Individual template color selectors (both normal and mini)
      suggestion.querySelectorAll('.template-color-select').forEach(select => {
        select.addEventListener('change', async function() {
          const fieldKey = this.dataset.fieldKey;
          const templateIndex = parseInt(this.dataset.templateIndex);
          const newColor = this.value;
          
          await updateTemplateColor(fieldKey, templateIndex, newColor);
          
          // Refresh the suggestion dialog to show new color
          suggestion.remove();
          setTimeout(async () => {
            const fieldResult = await getCombinedFieldTemplates(fieldKey, currentGender);
            if (fieldResult) {
              showAutoSuggestion(window.lastFocusedField, fieldResult);
            }
          }, 100);
        });
      });
      
      // Edit template buttons (both normal and mini)
      suggestion.querySelectorAll('.edit-template-btn').forEach(btn => {
        btn.addEventListener('click', async function() {
          const fieldKey = this.dataset.fieldKey;
          const templateIndex = parseInt(this.dataset.templateIndex);
          const isCustom = this.dataset.isCustom === 'true';
          
          await editTemplateInline(fieldKey, templateIndex, isCustom);
          suggestion.remove();
          // Remove external button container
          const extBtnContainer = document.querySelector('.close-suggestion-btn-external')?.parentElement;
          if (extBtnContainer) extBtnContainer.remove();
        });
      });
      
      
      // Save custom field template button
      const saveCustomBtn = suggestion.querySelector('#save-field-custom');
      if (saveCustomBtn) {
        saveCustomBtn.addEventListener('click', function() {
          const customName = suggestion.querySelector('#custom-field-name').value.trim();
          const targetField = window.lastFocusedField || document.activeElement;
          
          if (!customName) {
            alert('Please enter a name for your custom template.');
            return;
          }
          
          if (!targetField || (!targetField.value && !targetField.textContent)) {
            alert('Please make sure the field has content to save.');
            return;
          }
          
          const fieldContent = targetField.value || targetField.textContent || '';
          if (!fieldContent.trim()) {
            alert('Field appears to be empty. Please add content first.');
            return;
          }
          
          saveCustomFieldTemplate(detectionResult.fieldKey, customName, fieldContent);
          suggestion.querySelector('#custom-field-name').value = '';
          
          // Refresh the suggestion dialog to show the new custom template
          suggestion.remove();
          setTimeout(() => {
            showAutoSuggestion(targetField, detectionResult);
          }, 100);
        });
      }
    } else {
      // General template button
      const useBtn = suggestion.querySelector('.use-template-btn');
      if (useBtn) {
        useBtn.addEventListener('click', async function() {
          const section = this.dataset.section;
          await insertTemplate(section);
          suggestion.remove();
        });
      }
    }
    
    
    // Auto-dismiss disabled for styling work
    // setTimeout(() => {
    //   if (suggestion.parentNode) {
    //     suggestion.remove();
    //   }
    // }, 15000);
  }

  // Attach listeners to form fields
  function attachFieldListeners() {
    // Add visual indicator when fields are focused
    document.addEventListener('focusin', function(e) {
      const target = e.target;
      // Check for various field types including Angular/SEIS fields
      if (target.tagName === 'TEXTAREA' || 
          target.tagName === 'INPUT' || 
          target.classList.contains('form-control') ||
          target.hasAttribute('contenteditable')) {
        
        target.style.boxShadow = '0 0 5px #4CAF50';
        console.log('🎯 Field focused:', target);
        
        // Store the focused field for later reference
        window.lastFocusedField = target;
        
        // Save button disabled - using external buttons in template popup
        // showSaveButton(target);
        
        // Detect and suggest template after a short delay (if enabled)
        setTimeout(async () => {
          if (!autoSuggestionsEnabled) {
            console.log(`⏸️ Auto-suggestions are paused - skipping field detection`);
            return;
          }
          
          const suggestedSection = await detectTemplateSection(target);
          console.log(`⏰ Auto-suggestion timeout fired for field:`, target, `Result:`, suggestedSection);
          if (suggestedSection && (target === document.activeElement || target === window.lastFocusedField)) {
            console.log(`🎯 Showing auto-suggestion for:`, suggestedSection);
            showAutoSuggestion(target, suggestedSection);
          } else {
            console.log(`❌ Not showing suggestion - field not active or no result`);
          }
        }, 300); // 300ms delay for quick response
      }
    });
    
    document.addEventListener('focusout', function(e) {
      const target = e.target;
      if (target.tagName === 'TEXTAREA' || 
          target.tagName === 'INPUT' || 
          target.classList.contains('form-control') ||
          target.hasAttribute('contenteditable')) {
        
        target.style.boxShadow = '';
        
        // Remove save button when field loses focus
        setTimeout(() => {
          const saveBtn = document.getElementById('seis-save-btn');
          if (saveBtn && !saveBtn.matches(':hover')) {
            saveBtn.remove();
          }
          
          // Remove template popup and external buttons when field loses focus
          const suggestion = document.getElementById('seis-auto-suggestion');
          if (suggestion && !suggestion.matches(':hover')) {
            suggestion.remove();
          }
          
          const extBtnContainer = document.querySelector('.template-external-buttons');
          if (extBtnContainer && !extBtnContainer.matches(':hover')) {
            extBtnContainer.remove();
          }
        }, 200);
      }
    });
    
    // Also listen for clicks on SEIS form fields
    document.addEventListener('click', function(e) {
      const target = e.target;
      if (target.classList.contains('form-control') || target.hasAttribute('ng-model')) {
        console.log('🖱️ SEIS field clicked:', target);
        window.lastFocusedField = target;
      }
    });
  }

   // Show save button next to focused field
   function showSaveButton(field) {
     // Remove any existing save button
     const existingSaveBtn = document.getElementById('seis-save-btn');
     if (existingSaveBtn) {
       existingSaveBtn.remove();
     }
     
     // Only show save button for known SEIS fields
     const fieldName = field.name || '';
     const fieldId = field.id || '';
     if (!isKnownSEISField(fieldName, fieldId)) {
       return;
     }
     
     const fieldRect = field.getBoundingClientRect();
     const saveBtn = document.createElement('div');
     saveBtn.id = 'seis-save-btn';
     saveBtn.innerHTML = `
       <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
         <path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/>
         <path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"/>
         <path d="M7 3v4a1 1 0 0 0 1 1h8"/>
       </svg>
     `;
     saveBtn.title = 'Save current field content as a custom template for future use';
     
     // Position the save button
     let buttonPosition = '';
     const goalRelatedFields = ['goal', 'goalTitle', 'areaOfNeed', 'standardNum', 'baseline1', 'personsResponsible'];
     const isGoalField = goalRelatedFields.some(gField => 
       fieldName === gField || fieldId === gField || 
       fieldName.toLowerCase() === gField.toLowerCase() || fieldId.toLowerCase() === gField.toLowerCase()
     );
     
     if (isGoalField) {
       // For goal fields, position next to the Add Goal button
       buttonPosition = `
         position: fixed;
         top: 80px;
         right: 150px;
         width: 40px;
         height: 40px;
       `;
     } else {
       // For other fields, position at bottom-right of field
       buttonPosition = `
         position: fixed;
         top: ${fieldRect.bottom - 25}px;
         left: ${fieldRect.right - 25}px;
         width: 30px;
         height: 30px;
       `;
     }
     
     saveBtn.style.cssText = `
       ${buttonPosition}
       background: #FF9800;
       border-radius: 50%;
       display: flex;
       align-items: center;
       justify-content: center;
       font-size: 18px;
       font-weight: bold;
       color: white;
       cursor: pointer;
       z-index: 9999;
       box-shadow: 0 2px 8px rgba(0,0,0,0.3);
       transition: all 0.3s ease;
     `;
     
     saveBtn.addEventListener('click', () => {
       console.log(`💾 Save button clicked for field:`, field);
       showSaveTemplateDialog(field);
     });
     saveBtn.addEventListener('mouseenter', function() {
       this.style.transform = 'scale(1.1)';
       this.style.background = '#F57C00';
     });
     saveBtn.addEventListener('mouseleave', function() {
       this.style.transform = 'scale(1)';
       this.style.background = '#FF9800';
     });
     
     document.body.appendChild(saveBtn);
   }
   
   // Show save template dialog
   function showSaveTemplateDialog(field) {
     console.log(`💾 showSaveTemplateDialog called for field:`, field);
     const fieldName = field.name || field.id || 'field';
     console.log(`📝 Field name: ${fieldName}`);
     
     // Check if this is a goal field and validate all goal fields are filled
     const goalRelatedFields = ['goal', 'goalTitle', 'areaOfNeed', 'standardNum', 'baseline1', 'personsResponsible'];
     const isGoalField = goalRelatedFields.some(gField => 
       fieldName === gField || fieldName.toLowerCase() === gField.toLowerCase()
     );
     console.log(`🎯 Is goal field: ${isGoalField}`);
     
     if (isGoalField) {
       // Validate all goal fields are filled
       const requiredGoalFields = ['#goalTitle', '#areaOfNeed', '#goal', '#standardNum', '#personsResponsible'];
       const emptyFields = [];
       
       requiredGoalFields.forEach(selector => {
         const goalField = document.querySelector(selector);
         if (!goalField || !goalField.value || goalField.value.trim() === '') {
           emptyFields.push(selector.replace('#', ''));
         }
       });
       
       if (emptyFields.length > 0) {
         alert(`Please fill out all goal fields before saving:\n- ${emptyFields.join('\n- ')}`);
         return;
       }
     }
     
     // Create save dialog
     const dialog = document.createElement('div');
     dialog.id = 'seis-save-dialog';
     dialog.innerHTML = `
       <div class="save-dialog-overlay">
         <div class="save-dialog-content">
           <div class="save-dialog-header">
             <h3>💾 Save Custom Template</h3>
             <button class="close-save-dialog">×</button>
           </div>
           <div class="save-dialog-body">
             <div class="field-info">
               <strong>Field:</strong> ${fieldName}
               ${isGoalField ? '<br><span style="color: #FF9800;">🎯 This will save all 5 goal fields as one template</span>' : ''}
             </div>
             <div class="template-name-input">
               <label for="save-template-name">Template Name:</label>
               <input type="text" id="save-template-name" placeholder="Enter a name for this template" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px;">
             </div>
             ${isGoalField ? `
               <div style="display: flex; gap: 15px; margin-top: 15px;">
                 <div style="flex: 1;">
                   <label for="save-goal-grade">Grade:</label>
                   <select id="save-goal-grade" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px;">
                     <option value="">Not Specified</option>
                     <option value="K">Kindergarten</option>
                     <option value="1st">1st Grade</option>
                     <option value="2nd">2nd Grade</option>
                     <option value="3rd">3rd Grade</option>
                     <option value="4th">4th Grade</option>
                     <option value="5th">5th Grade</option>
                     <option value="6th">6th Grade</option>
                     <option value="7th">7th Grade</option>
                     <option value="8th">8th Grade</option>
                     <option value="9th">9th Grade</option>
                     <option value="10th">10th Grade</option>
                     <option value="11th">11th Grade</option>
                     <option value="12th">12th Grade</option>
                   </select>
                 </div>
                 <div style="flex: 1;">
                   <label for="save-goal-subject">Subject:</label>
                   <input type="text" id="save-goal-subject" placeholder="e.g. Math, ELA, Science" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px;">
                 </div>
               </div>
             ` : ''}
             <div class="template-preview-section">
               <label>Content Preview:</label>
               <div class="content-preview" style="background: #f9f9f9; padding: 10px; border-radius: 4px; max-height: 150px; overflow-y: auto; font-size: 12px; margin-top: 5px;">
                 ${getFieldContentForSave(field, isGoalField)}
               </div>
             </div>
             <div class="save-dialog-actions">
               <button id="confirm-save-template" style="background: #4CAF50; color: white; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer; margin-right: 10px;">Save Template</button>
               <button id="cancel-save-template" style="background: #666; color: white; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer;">Cancel</button>
             </div>
           </div>
         </div>
       </div>
     `;
     
     dialog.style.cssText = `
       position: fixed;
       top: 0;
       left: 0;
       width: 100%;
       height: 100%;
       background: rgba(0,0,0,0.5);
       z-index: 10004;
       display: flex;
       align-items: center;
       justify-content: center;
     `;
     
     document.body.appendChild(dialog);
     
     // Add event listeners
     dialog.querySelector('.close-save-dialog').addEventListener('click', () => dialog.remove());
     dialog.querySelector('#cancel-save-template').addEventListener('click', () => dialog.remove());
     dialog.querySelector('.save-dialog-overlay').addEventListener('click', (e) => {
       if (e.target === e.currentTarget) dialog.remove();
     });
     
     dialog.querySelector('#confirm-save-template').addEventListener('click', function() {
       console.log(`💾 Confirm save button clicked`);
       const templateName = dialog.querySelector('#save-template-name').value.trim();
       console.log(`📝 Template name: "${templateName}"`);
       
       if (!templateName) {
         alert('Please enter a template name.');
         return;
       }
       
       if (isGoalField) {
         console.log(`🎯 Saving custom goal template for field: ${fieldName}`);
         
         // Get grade and subject
         const grade = dialog.querySelector('#save-goal-grade')?.value || '';
         const subject = dialog.querySelector('#save-goal-subject')?.value.trim() || '';
         
         console.log(`📝 Grade: "${grade}", Subject: "${subject}"`);
         
         // Get edited content from all goal field textareas in dialog
         const editedGoalData = {};
         const textareas = dialog.querySelectorAll('.editable-content');
         console.log(`📝 Found ${textareas.length} editable textareas in dialog`);
         
         textareas.forEach((textarea, index) => {
           const fieldSelector = textarea.dataset.field;
           const fieldKey = fieldSelector.replace('#', '');
           editedGoalData[fieldKey] = textarea.value;
           console.log(`📝 Field ${index}: ${fieldKey} = ${textarea.value.substring(0, 50)}...`);
         });
         
         console.log(`📊 Final edited goal data:`, editedGoalData);
         saveCustomGoalTemplateWithEdits(templateName, editedGoalData, grade, subject);
       } else {
         // Get edited content from single textarea in dialog
         const editedContent = dialog.querySelector('.editable-content').value;
         if (!editedContent.trim()) {
           alert('Template content appears to be empty. Please add content first.');
           return;
         }
         saveCustomFieldTemplate(fieldName, templateName, editedContent);
       }
       
       dialog.remove();
       
       // Remove the save button
       const saveBtn = document.getElementById('seis-save-btn');
       if (saveBtn) saveBtn.remove();
     });
     
     // Focus on the name input
     setTimeout(() => {
       const nameInput = dialog.querySelector('#save-template-name');
       if (nameInput) nameInput.focus();
     }, 100);
   }
   
   // Convert text to template format (replace names and pronouns with placeholders)
   function convertToTemplateFormat(text) {
     if (!text) return '';
     
     let templateText = text;
     
     // Get current student info for replacement
     const currentStudent = studentDetector ? studentDetector.getCurrentStudent() : null;
     
     if (currentStudent && currentStudent.firstName) {
       // Replace actual student name with NAME placeholder
       const nameRegex = new RegExp(`\\b${currentStudent.firstName}\\b`, 'gi');
       templateText = templateText.replace(nameRegex, 'NAME');
       
       // Also try full name if available
       if (currentStudent.name) {
         const fullNameRegex = new RegExp(`\\b${currentStudent.name}\\b`, 'gi');
         templateText = templateText.replace(fullNameRegex, 'NAME');
       }
     }
     
     // Replace gender-specific pronouns with male pronouns (standard format)
     if (currentStudent && currentStudent.gender === 'female') {
       // Convert female pronouns to male (standard template format)
       templateText = templateText.replace(/\bshe\b/gi, 'he');
       templateText = templateText.replace(/\bher\b/gi, 'his');
       templateText = templateText.replace(/\bShe\b/g, 'He');
       templateText = templateText.replace(/\bHer\b/g, 'His');
     }
     
     // Also try to detect and replace any other names that might be in the text
     const commonNamePatterns = [
       /\b[A-Z][a-z]+ [A-Z][a-z]+\b/g, // First Last format
       /\b[A-Z][a-z]+\b(?=\s+(?:is|was|will|can|has|does|demonstrates))/g // First name before verbs
     ];
     
     commonNamePatterns.forEach(pattern => {
       templateText = templateText.replace(pattern, 'NAME');
     });
     
     return templateText;
   }
   
   // Get field content for save preview with editing capability
   function getFieldContentForSave(field, isGoalField) {
     if (isGoalField) {
       // Show all goal fields content with editing
       const goalFields = [
         { selector: '#goalTitle', label: 'Goal Title' },
         { selector: '#areaOfNeed', label: 'Area of Need' },
         { selector: '#goal', label: 'Goal' },
         { selector: '#standardNum', label: 'Standard' },
         { selector: '#personsResponsible', label: 'Person Responsible' }
       ];
       
       let preview = '';
       goalFields.forEach((fieldInfo, index) => {
         const goalField = document.querySelector(fieldInfo.selector);
         const rawContent = goalField ? (goalField.value || '') : '';
         const templateContent = convertToTemplateFormat(rawContent);
         
         preview += `
           <div class="field-content-section" style="margin-bottom: 15px;">
             <strong>${fieldInfo.label}:</strong>
             <textarea class="editable-content" data-field="${fieldInfo.selector}" style="width: 100%; min-height: 60px; padding: 8px; border: 1px solid #ddd; border-radius: 4px; font-size: 12px; margin-top: 5px;">${templateContent}</textarea>
           </div>
         `;
       });
       
       return preview;
     } else {
       // Show single field content with editing
       const rawContent = field.value || field.textContent || '';
       const templateContent = convertToTemplateFormat(rawContent);
       
       return `
         <textarea class="editable-content" data-field="single" style="width: 100%; min-height: 100px; padding: 10px; border: 1px solid #ddd; border-radius: 4px; font-size: 13px;">${templateContent}</textarea>
         <div style="font-size: 11px; color: #666; margin-top: 5px;">
           💡 Names and pronouns have been converted to placeholders (NAME, he/his). You can edit the text above before saving.
         </div>
       `;
     }
   }
   
   // Save custom goal template with edited content (all 5 fields)
   function saveCustomGoalTemplateWithEdits(templateName, editedGoalData, grade = '', subject = '') {
     console.log(`💾 Attempting to save custom goal template: ${templateName}`);
     console.log(`📝 Goal data:`, editedGoalData);
     console.log(`📝 Grade: "${grade}", Subject: "${subject}"`);
     
     const customKey = 'custom_goal_templates';
     console.log(`🔑 Using storage key: ${customKey}`);
     
     chrome.storage.sync.get([customKey], function(result) {
       console.log(`📂 Current goal templates in storage:`, result);
       let customGoalTemplates = result[customKey] || [];
       
       const newTemplate = {
         name: templateName,
         goalData: editedGoalData, // Use edited content with placeholders
         grade: grade,
         subject: subject,
         author: 'You',
         date: new Date().toLocaleDateString(),
         type: 'goal'
       };
       
       customGoalTemplates.push(newTemplate);
       console.log(`📝 Adding goal template to array:`, newTemplate);
       console.log(`📊 Total goal templates:`, customGoalTemplates.length);
       
       chrome.storage.sync.set({ [customKey]: customGoalTemplates }, function() {
         if (chrome.runtime.lastError) {
           console.error(`❌ Error saving goal template:`, chrome.runtime.lastError);
           alert(`Error saving goal template: ${chrome.runtime.lastError.message}`);
         } else {
           console.log(`✅ Successfully saved custom goal template: ${templateName}`);
           console.log('Final goal data:', editedGoalData);
           alert(`Custom goal template "${templateName}" saved! It includes all 5 goal fields with placeholders.`);
         }
       });
     });
   }

   // Lighten a hex color by a percentage
   function lightenColor(color, percent) {
     let r, g, b;
     
     if (!color) {
       color = 'rgb(78, 78, 78)'; // fallback
     }
     
     // Handle rgb() format
     if (color.startsWith('rgb(')) {
       const rgbMatch = color.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
       if (rgbMatch) {
         r = parseInt(rgbMatch[1]);
         g = parseInt(rgbMatch[2]);
         b = parseInt(rgbMatch[3]);
       }
     }
     // Handle hex format
     else if (color.startsWith('#')) {
       r = parseInt(color.slice(1, 3), 16);
       g = parseInt(color.slice(3, 5), 16);
       b = parseInt(color.slice(5, 7), 16);
     }
     // Fallback
     else {
       r = 78; g = 78; b = 78;
     }
     
     // Lighten each component
     const newR = Math.min(255, Math.round(r + (255 - r) * percent));
     const newG = Math.min(255, Math.round(g + (255 - g) * percent));
     const newB = Math.min(255, Math.round(b + (255 - b) * percent));
     
     // Return as rgb format
     return `rgb(${newR}, ${newG}, ${newB})`;
   }

   // Detect current SEIS page type
   function detectCurrentSEISPage() {
     const url = window.location.href.toLowerCase();
     const title = document.title.toLowerCase();
     
     // Check URL patterns
     if (url.includes('specialfactors') || title.includes('special factors')) {
       return 'Special Factors';
     }
     if (url.includes('presentlevels') || title.includes('present levels')) {
       return 'Present Levels';
     }
     if (url.includes('goals') || url.includes('goal') || title.includes('goal')) {
       return 'Goals';
     }
     if (url.includes('services') || title.includes('services') || url.includes('fape')) {
       return 'Services';
     }
     
     // Check for page headers
     const headers = document.querySelectorAll('h1, h2, h3, .panel-title');
     for (const header of headers) {
       const headerText = header.textContent.toLowerCase();
       if (headerText.includes('special factors')) return 'Special Factors';
       if (headerText.includes('present levels')) return 'Present Levels';
       if (headerText.includes('goal')) return 'Goals';
       if (headerText.includes('services') || headerText.includes('fape')) return 'Services';
     }
     
     return 'Unknown';
   }
   
   // Get field types for current page
   function getFieldTypesForPage(pageName) {
     const pageFieldMapping = {
       'Special Factors': ['assistiveDevice', 'consideredDevices', 'considerBlind', 'considerDeaf', 'describeImpedesLearning', 'txtEldLangSupportOther', 'behaviorIntervention', 'ELNeeds'],
       'Present Levels': ['strengths', 'concerns', 'communication', 'fineMotor', 'behavioral', 'vocational', 'selfHelp', 'health', 'txtFitnessGram', 'otherData', 'preAcademicSkills', 'EdBenAreasOfNeed'],
       'Services': ['serviceOptionsConsidered', 'txtLreDesc', 'transportationExplain', 'rationale', 'Notes', 'educationalSetting', 'parentInformation', 'transitionHighSchool'],
       'Goals': ['goal', 'goalTitle', 'areaOfNeed', 'standardNum', 'baseline1', 'personsResponsible']
     };
     
     return pageFieldMapping[pageName] || [];
   }
   
   // Get user-friendly display name for field
   function getFieldDisplayName(fieldName) {
     const displayNames = {
       // Special Factors
       'assistiveDevice': 'Assistive Technology',
       'consideredDevices': 'Low Incidence Services', 
       'considerBlind': 'Visual Impairment Considerations',
       'considerDeaf': 'Hearing Impairment Considerations',
       'describeImpedesLearning': 'Behavior Description',
       'txtEldLangSupportOther': 'ELD Language Support',
       'behaviorIntervention': 'Behavior Interventions',
       'ELNeeds': 'English Learner Comments',
       
       // Present Levels
       'strengths': 'Strengths/Preferences/Interests',
       'concerns': 'Parent Input and Concerns',
       'communication': 'Communication Development',
       'fineMotor': 'Gross/Fine Motor Development',
       'behavioral': 'Social Emotional/Behavioral',
       'vocational': 'Vocational',
       'selfHelp': 'Adaptive/Daily Living Skills',
       'health': 'Health',
       'txtFitnessGram': 'Physical Education Testing',
       'otherData': 'Other Assessment Data',
       'preAcademicSkills': 'Preacademic/Academic/Functional Skills',
       'EdBenAreasOfNeed': 'Areas of Need for Educational Benefit',
       
       // Services
       'serviceOptionsConsidered': 'Service Options Considered',
       'txtLreDesc': 'LRE Consideration',
       'transportationExplain': 'Transportation',
       'rationale': 'ESY Rationale',
       'Notes': 'Service Comments',
       
       // Goals
       'goal': 'Goal Templates',
       'goalTitle': 'Goal Titles',
       'areaOfNeed': 'Areas of Need',
       'standardNum': 'Standards',
       'baseline1': 'Baselines',
       'personsResponsible': 'Persons Responsible'
     };
     
     return displayNames[fieldName] || fieldName;
   }

   // Show custom template manager dialog
   async function showCustomTemplateManager() {
     console.log(`📝 Opening template manager (all templates)`);
     
     // Detect current page type
     const currentPage = detectCurrentSEISPage();
     console.log(`📄 Current SEIS page: ${currentPage}`);
     
     const dialog = document.createElement('div');
     dialog.id = 'seis-custom-manager';
     
     let templatesByField = {};
     
     // Get hidden standard templates
     const hiddenTemplates = await new Promise(resolve => {
       try {
         chrome.storage.sync.get(['hidden_standard_templates'], function(result) {
           if (chrome.runtime.lastError) {
             console.log('⚠️ Chrome storage error (context invalidated):', chrome.runtime.lastError);
             resolve([]);
             return;
           }
           resolve(result.hidden_standard_templates || []);
         });
       } catch (error) {
         console.log('⚠️ Extension context invalidated, using empty hidden templates');
         resolve([]);
       }
     });
     
     // Get all templates for the current page (both standard and custom)
     if (typeof IEP_TEMPLATES !== 'undefined' && IEP_TEMPLATES[currentPage]) {
       const currentGender = studentDetector ? studentDetector.getCurrentStudent().gender : 'male';
       const pageTemplates = IEP_TEMPLATES[currentPage][currentGender] || {};
       
       // Add standard templates (skip hidden ones)
       Object.entries(pageTemplates).forEach(([fieldName, standardTemplates]) => {
         if (!templatesByField[fieldName]) {
           templatesByField[fieldName] = [];
         }
         
         // Add standard templates with isStandard flag
         standardTemplates.forEach(template => {
           const hideKey = `${fieldName}_${template.name}`;
           if (!hiddenTemplates.includes(hideKey)) {
             templatesByField[fieldName].push({
               ...template,
               isStandard: true,
               fieldName: fieldName
             });
           }
         });
       });
     }
     
     // Get all custom templates from storage and add them
     const allCustomTemplates = await getAllCustomTemplates();
     Object.entries(allCustomTemplates).forEach(([storageKey, templates]) => {
       if (storageKey.startsWith('custom_') && storageKey.endsWith('_templates')) {
         const fieldName = storageKey.replace('custom_', '').replace('_templates', '');
         
         // Only include if it's for the current page
         const relevantFieldTypes = getFieldTypesForPage(currentPage);
         if (currentPage === 'Unknown' || relevantFieldTypes.includes(fieldName)) {
           if (!templatesByField[fieldName]) {
             templatesByField[fieldName] = [];
           }
           
           // Add custom templates with isCustom flag and original index
           templates.forEach((template, originalIndex) => {
             templatesByField[fieldName].push({
               ...template,
               isCustom: true,
               customIndex: originalIndex,
               fieldName: fieldName
             });
           });
         }
       }
     });
     
     // Generate filtering controls for Goals page
     let filterControlsHtml = '';
     if (currentPage === 'Goals') {
       filterControlsHtml = `
         <div class="goal-filters" style="background: #f0f8ff; padding: 15px; border-radius: 8px; margin-bottom: 20px; border-left: 4px solid #2196F3;">
           <h4 style="margin: 0 0 10px 0; color: #1976D2;">🎯 Goal Template Filters</h4>
           <div style="display: flex; gap: 15px; align-items: center;">
             <div>
               <label style="font-weight: 500; margin-right: 5px;">Grade:</label>
               <select id="filter-grade" style="padding: 5px; border: 1px solid #ddd; border-radius: 4px;">
                 <option value="">All Grades</option>
                 <option value="7th">7th Grade</option>
                 <option value="8th">8th Grade</option>
               </select>
             </div>
             <div>
               <label style="font-weight: 500; margin-right: 5px;">Subject:</label>
               <select id="filter-subject" style="padding: 5px; border: 1px solid #ddd; border-radius: 4px;">
                 <option value="">All Subjects</option>
                 <option value="ELA">ELA</option>
                 <option value="Math">Math</option>
                 <option value="Behavior">Behavior</option>
                 <option value="Task Completion">Task Completion</option>
                 <option value="Self Advocacy">Self Advocacy</option>
                 <option value="Speech">Speech</option>
               </select>
             </div>
             <button id="apply-filters" style="background: #2196F3; color: white; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer;">Apply Filters</button>
           </div>
         </div>
       `;
     }
     
     // Generate HTML for each field's templates
     let fieldsHtml = '';
     Object.entries(templatesByField).forEach(([fieldName, templates]) => {
       if (templates.length > 0) {
         const fieldDisplayName = getFieldDisplayName(fieldName);
         fieldsHtml += `
           <div class="field-templates-section" data-field="${fieldName}">
             <h4>${fieldDisplayName} (${templates.length} template${templates.length !== 1 ? 's' : ''})</h4>
             <div class="field-templates">
               ${templates.map((template, index) => {
                 const isStandard = template.isStandard;
                 const isCustom = template.isCustom;
                 const customIndex = template.customIndex;
                 
                 return `
                   <div class="template-item" data-field="${fieldName}" data-index="${index}" data-is-standard="${isStandard}" data-custom-index="${customIndex || ''}">
                     <div class="template-info">
                       <div class="template-name">${template.name}</div>
                       <div class="template-preview">${template.template ? template.template.substring(0, 200) : (template.goalData ? 'Goal Template' : 'No content')}${(template.template && template.template.length > 200) ? '...' : ''}</div>
                       <div class="template-meta">${template.date ? `Created: ${template.date}` : 'Standard template'} ${template.author ? `by ${template.author}` : ''}</div>
                     </div>
                     <div class="template-actions">
                       <button class="edit-template-btn" data-field="${fieldName}" data-index="${index}" data-is-standard="${isStandard}" data-custom-index="${customIndex || ''}">✎ Edit</button>
                       <button class="delete-template-btn" data-field="${fieldName}" data-index="${index}" data-is-standard="${isStandard}" data-custom-index="${customIndex || ''}">✕ Delete</button>
                     </div>
                   </div>
                 `;
               }).join('')}
             </div>
           </div>
         `;
       }
     });
     
     if (fieldsHtml === '') {
       fieldsHtml = `<div class="no-templates">No templates found for ${currentPage} page.<br><br>This page may not have field-specific templates available.</div>`;
     }
     
     dialog.innerHTML = `
       <div class="custom-manager-overlay">
         <div class="custom-manager-content">
           <div class="custom-manager-header">
             <h3>📝 Manage Templates - ${currentPage} Page</h3>
             <button class="close-custom-manager">×</button>
           </div>
           <div class="custom-manager-body">
             ${filterControlsHtml}
             ${fieldsHtml}
           </div>
         </div>
       </div>
     `;
     
     dialog.style.cssText = `
       position: fixed;
       top: 0;
       left: 0;
       width: 100%;
       height: 100%;
       background: rgba(0,0,0,0.5);
       z-index: 10005;
       display: flex;
       align-items: center;
       justify-content: center;
     `;
     
     document.body.appendChild(dialog);
     
     // Add event listeners
     dialog.querySelector('.close-custom-manager').addEventListener('click', () => dialog.remove());
     dialog.querySelector('.custom-manager-overlay').addEventListener('click', (e) => {
       if (e.target === e.currentTarget) dialog.remove();
     });
     
     // Edit template buttons (handles both standard and custom)
     dialog.querySelectorAll('.edit-template-btn').forEach(btn => {
       btn.addEventListener('click', function() {
         const fieldName = this.dataset.field;
         const templateIndex = parseInt(this.dataset.index);
         const isStandard = this.dataset.isStandard === 'true';
         const customIndex = this.dataset.customIndex;
         const template = templatesByField[fieldName][templateIndex];
         
         if (isStandard) {
           // Edit standard template - create custom copy
           editStandardTemplateInManager(fieldName, template, dialog);
         } else {
           // Edit custom template directly
           editCustomTemplateInManager(fieldName, parseInt(customIndex), dialog);
         }
       });
     });
     
     // Delete template buttons (handles both standard and custom)
     dialog.querySelectorAll('.delete-template-btn').forEach(btn => {
       btn.addEventListener('click', function() {
         const fieldName = this.dataset.field;
         const templateIndex = parseInt(this.dataset.index);
         const isStandard = this.dataset.isStandard === 'true';
         const customIndex = this.dataset.customIndex;
         const template = templatesByField[fieldName][templateIndex];
         
         if (isStandard) {
           // Hide standard template
           if (confirm(`Hide template "${template.name}"? (This won't delete it, just hide it from view)`)) {
             hideStandardTemplateInManager(fieldName, template.name, dialog);
           }
         } else {
           // Delete custom template
           if (confirm(`Delete template "${template.name}"?`)) {
             deleteCustomTemplateInManager(fieldName, parseInt(customIndex), dialog);
           }
         }
       });
     });
   }
   
   // Edit standard template in manager (creates custom copy)
   function editStandardTemplateInManager(fieldName, template, parentDialog) {
     const editDialog = document.createElement('div');
     editDialog.innerHTML = `
       <div style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.6); z-index: 10008; display: flex; align-items: center; justify-content: center;">
         <div style="background: white; padding: 30px; border-radius: 12px; max-width: 700px; width: 90%; max-height: 85vh; overflow-y: auto;">
           <h3>✎ Edit Template (Creates Custom Copy)</h3>
           <div style="background: #fff3cd; border: 1px solid #ffc107; border-radius: 6px; padding: 12px; margin-bottom: 15px; font-size: 13px;">
             ℹ️ Editing a standard template will create a custom copy that you can modify.
           </div>
           <div style="margin-bottom: 15px;">
             <label>Template Name:</label>
             <input type="text" id="edit-standard-name" value="${template.name}" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px;">
           </div>
           <div style="margin-bottom: 15px;">
             <label>Template Content:</label>
             <textarea id="edit-standard-content" style="width: 100%; height: 200px; padding: 10px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px; font-family: monospace; font-size: 12px;">${template.template}</textarea>
           </div>
           <div style="font-size: 12px; color: #666; margin-bottom: 20px;">
             💡 Use "NAME" for student names and "he/his" for pronouns (will auto-convert based on student gender)
           </div>
           <div style="display: flex; gap: 10px; justify-content: flex-end;">
             <button id="save-standard-edit" style="background: #4CAF50; color: white; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer;">Save as Custom</button>
             <button id="cancel-standard-edit" style="background: #666; color: white; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer;">Cancel</button>
           </div>
         </div>
       </div>
     `;
     
     document.body.appendChild(editDialog);
     
     editDialog.querySelector('#cancel-standard-edit').addEventListener('click', () => editDialog.remove());
     editDialog.querySelector('#save-standard-edit').addEventListener('click', async function() {
       const newName = editDialog.querySelector('#edit-standard-name').value.trim();
       const newContent = editDialog.querySelector('#edit-standard-content').value.trim();
       
       if (!newName || !newContent) {
         alert('Please fill in both name and content.');
         return;
       }
       
       // Save as new custom template
       const customKey = `custom_${fieldName}_templates`;
       chrome.storage.sync.get([customKey], function(result) {
         let customTemplates = result[customKey] || [];
         
         customTemplates.push({
           name: newName,
           template: newContent,
           author: 'You',
           date: new Date().toLocaleDateString(),
           fieldKey: fieldName
         });
         
         chrome.storage.sync.set({ [customKey]: customTemplates }, function() {
           console.log(`✅ Created custom template from standard: ${newName}`);
           alert(`Template "${newName}" saved as custom template!`);
           
           editDialog.remove();
           parentDialog.remove();
           
           setTimeout(() => showCustomTemplateManager(), 100);
         });
       });
     });
   }
   
   // Edit custom template in manager
   function editCustomTemplateInManager(fieldName, customIndex, parentDialog) {
     const customKey = `custom_${fieldName}_templates`;
     
     chrome.storage.sync.get([customKey], function(result) {
       const templates = result[customKey] || [];
       const template = templates[customIndex];
       
       if (!template) {
         alert('Template not found.');
         return;
       }
       
       const editDialog = document.createElement('div');
       editDialog.innerHTML = `
         <div style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.6); z-index: 10008; display: flex; align-items: center; justify-content: center;">
           <div style="background: white; padding: 30px; border-radius: 12px; max-width: 700px; width: 90%; max-height: 85vh; overflow-y: auto;">
             <h3>✎ Edit Template</h3>
             <div style="margin-bottom: 15px;">
               <label>Template Name:</label>
               <input type="text" id="edit-custom-name" value="${template.name}" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px;">
             </div>
             <div style="margin-bottom: 15px;">
               <label>Template Content:</label>
               <textarea id="edit-custom-content" style="width: 100%; height: 200px; padding: 10px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px; font-family: monospace; font-size: 12px;">${template.template}</textarea>
             </div>
             <div style="font-size: 12px; color: #666; margin-bottom: 20px;">
               💡 Use "NAME" for student names and "he/his" for pronouns (will auto-convert based on student gender)
             </div>
             <div style="display: flex; gap: 10px; justify-content: flex-end;">
               <button id="save-custom-edit" style="background: #4CAF50; color: white; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer;">Save Changes</button>
               <button id="cancel-custom-edit" style="background: #666; color: white; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer;">Cancel</button>
             </div>
           </div>
         </div>
       `;
       
       document.body.appendChild(editDialog);
       
       editDialog.querySelector('#cancel-custom-edit').addEventListener('click', () => editDialog.remove());
       editDialog.querySelector('#save-custom-edit').addEventListener('click', function() {
         const newName = editDialog.querySelector('#edit-custom-name').value.trim();
         const newContent = editDialog.querySelector('#edit-custom-content').value.trim();
         
         if (!newName || !newContent) {
           alert('Please fill in both name and content.');
           return;
         }
         
         // Update the template
         templates[customIndex] = {
           ...templates[customIndex],
           name: newName,
           template: newContent,
           date: new Date().toLocaleDateString() + ' (edited)'
         };
         
         chrome.storage.sync.set({ [customKey]: templates }, function() {
           console.log(`✅ Updated custom template: ${newName}`);
           alert(`Template "${newName}" updated successfully!`);
           
           editDialog.remove();
           parentDialog.remove();
           
           setTimeout(() => showCustomTemplateManager(), 100);
         });
       });
     });
   }
   
   // Hide standard template in manager
   async function hideStandardTemplateInManager(fieldName, templateName, parentDialog) {
     const hiddenTemplates = await new Promise(resolve => {
       try {
         chrome.storage.sync.get(['hidden_standard_templates'], function(result) {
           if (chrome.runtime.lastError) {
             console.log('⚠️ Chrome storage error (context invalidated):', chrome.runtime.lastError);
             resolve([]);
             return;
           }
           resolve(result.hidden_standard_templates || []);
         });
       } catch (error) {
         console.log('⚠️ Extension context invalidated, using empty hidden templates');
         resolve([]);
       }
     });
     
     const hideKey = `${fieldName}_${templateName}`;
     if (!hiddenTemplates.includes(hideKey)) {
       hiddenTemplates.push(hideKey);
     }
     
     try {
       chrome.storage.sync.set({ hidden_standard_templates: hiddenTemplates }, function() {
         if (chrome.runtime.lastError) {
           console.log('⚠️ Chrome storage error (context invalidated):', chrome.runtime.lastError);
           alert('Unable to save changes - extension context invalidated. Please reload the page.');
           return;
         }
         console.log(`🙈 Hidden standard template: ${hideKey}`);
         alert(`Template "${templateName}" has been hidden.`);
         
         parentDialog.remove();
         setTimeout(() => showCustomTemplateManager(), 100);
       });
     } catch (error) {
       console.log('⚠️ Extension context invalidated, cannot save changes');
       alert('Unable to save changes - extension context invalidated. Please reload the page.');
     }
   }
   
   // Delete custom template in manager
   function deleteCustomTemplateInManager(fieldName, customIndex, parentDialog) {
     const customKey = `custom_${fieldName}_templates`;
     
     chrome.storage.sync.get([customKey], function(result) {
       const templates = result[customKey] || [];
       
       if (!templates[customIndex]) {
         alert('Template not found.');
         return;
       }
       
       const templateName = templates[customIndex].name;
       templates.splice(customIndex, 1);
       
       chrome.storage.sync.set({ [customKey]: templates }, function() {
         console.log(`🗑️ Deleted custom template: ${templateName}`);
         alert(`Template "${templateName}" deleted successfully!`);
         
         parentDialog.remove();
         setTimeout(() => showCustomTemplateManager(), 100);
       });
     });
   }
   
   // Get all custom templates from storage
   async function getAllCustomTemplates() {
     return new Promise((resolve) => {
       chrome.storage.sync.get(null, function(result) {
         const customTemplates = {};
         Object.keys(result).forEach(key => {
           if (key.startsWith('custom_') && key.endsWith('_templates')) {
             customTemplates[key] = result[key];
           }
         });
         resolve(customTemplates);
       });
     });
   }
   
   // Edit custom template
   async function editCustomTemplate(fieldName, templateIndex) {
     const customKey = `custom_${fieldName}_templates`;
     
     chrome.storage.sync.get([customKey], function(result) {
       const templates = result[customKey] || [];
       const template = templates[templateIndex];
       
       if (!template) {
         alert('Template not found.');
         return;
       }
       
       // Show edit dialog
       const editDialog = document.createElement('div');
       editDialog.innerHTML = `
         <div style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 10006; display: flex; align-items: center; justify-content: center;">
           <div style="background: white; padding: 30px; border-radius: 12px; max-width: 600px; width: 90%; max-height: 80vh; overflow-y: auto;">
             <h3>✏️ Edit Custom Template</h3>
             <div style="margin-bottom: 15px;">
               <label>Template Name:</label>
               <input type="text" id="edit-template-name" value="${template.name}" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px;">
             </div>
             <div style="margin-bottom: 15px;">
               <label>Template Content:</label>
               <textarea id="edit-template-content" style="width: 100%; height: 200px; padding: 10px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px; font-family: monospace;">${template.template}</textarea>
             </div>
             <div style="font-size: 12px; color: #666; margin-bottom: 20px;">
               💡 Use "NAME" for student names and "he/his" for pronouns (will auto-convert based on student gender)
             </div>
             <div style="display: flex; gap: 10px; justify-content: flex-end;">
               <button id="save-edit-template" style="background: #4CAF50; color: white; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer;">Save Changes</button>
               <button id="cancel-edit-template" style="background: #666; color: white; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer;">Cancel</button>
             </div>
           </div>
         </div>
       `;
       
       document.body.appendChild(editDialog);
       
       // Event listeners
       editDialog.querySelector('#cancel-edit-template').addEventListener('click', () => editDialog.remove());
       editDialog.querySelector('#save-edit-template').addEventListener('click', function() {
         const newName = editDialog.querySelector('#edit-template-name').value.trim();
         const newContent = editDialog.querySelector('#edit-template-content').value.trim();
         
         if (!newName || !newContent) {
           alert('Please fill in both name and content.');
           return;
         }
         
         // Update the template
         templates[templateIndex] = {
           ...template,
           name: newName,
           template: newContent,
           date: new Date().toLocaleDateString() + ' (edited)'
         };
         
         // Save back to storage
         chrome.storage.sync.set({ [customKey]: templates }, function() {
           console.log(`✅ Updated custom template: ${newName}`);
           alert(`Template "${newName}" updated successfully!`);
           editDialog.remove();
         });
       });
       
       // Focus on name input
       setTimeout(() => {
         editDialog.querySelector('#edit-template-name').focus();
       }, 100);
     });
   }
   
   // Delete custom template
   async function deleteCustomTemplate(fieldName, templateIndex) {
     const customKey = `custom_${fieldName}_templates`;
     
     chrome.storage.sync.get([customKey], function(result) {
       let templates = result[customKey] || [];
       
       if (templates[templateIndex]) {
         const deletedTemplate = templates[templateIndex];
         templates.splice(templateIndex, 1);
         
         chrome.storage.sync.set({ [customKey]: templates }, function() {
           console.log(`🗑️ Deleted custom template: ${deletedTemplate.name}`);
           alert(`Template "${deletedTemplate.name}" deleted successfully!`);
         });
       }
     });
   }

   // Update individual template color
   async function updateTemplateColor(fieldKey, templateIndex, newColor) {
     console.log(`🎨 Updating template color: ${fieldKey}[${templateIndex}] to ${newColor}`);
     
     // Get combined templates to determine if it's custom or standard
     const gender = studentDetector ? studentDetector.getCurrentStudent().gender : currentGender;
     const combinedResult = await getCombinedFieldTemplates(fieldKey, gender);
     
     if (!combinedResult || !combinedResult.templates[templateIndex]) {
       console.log(`❌ Template not found for color update`);
       return;
     }
     
     const template = combinedResult.templates[templateIndex];
     
     if (template.isCustom) {
       // Update custom template color
       const customKey = `custom_${fieldKey}_templates`;
       chrome.storage.sync.get([customKey], function(result) {
         let templates = result[customKey] || [];
         const customIndex = templates.findIndex(t => t.name === template.name.replace(' (Custom)', ''));
         
         if (customIndex >= 0) {
           templates[customIndex].color = newColor;
           chrome.storage.sync.set({ [customKey]: templates });
           console.log(`✅ Updated custom template color`);
         }
       });
     } else {
       // Update standard template color (store as override)
       const standardColorKey = `standard_template_colors`;
       chrome.storage.sync.get([standardColorKey], function(result) {
         let colorOverrides = result[standardColorKey] || {};
         const templateKey = `${fieldKey}_${template.name}`;
         colorOverrides[templateKey] = newColor;
         
         chrome.storage.sync.set({ [standardColorKey]: colorOverrides });
         console.log(`✅ Updated standard template color override`);
       });
     }
   }
   
   // Edit template inline (works for both standard and custom)
   async function editTemplateInline(fieldKey, templateIndex, isCustom) {
     const gender = studentDetector ? studentDetector.getCurrentStudent().gender : currentGender;
     const combinedResult = await getCombinedFieldTemplates(fieldKey, gender);
     
     if (!combinedResult || !combinedResult.templates[templateIndex]) {
       alert('Template not found.');
       return;
     }
     
     const template = combinedResult.templates[templateIndex];
     const templateName = isCustom ? template.name.replace(' (Custom)', '') : template.name;
     
     // Show edit dialog
     const editDialog = document.createElement('div');
     editDialog.innerHTML = `
       <div style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 10006; display: flex; align-items: center; justify-content: center;">
         <div style="background: white; padding: 30px; border-radius: 12px; max-width: 700px; width: 90%; max-height: 80vh; overflow-y: auto;">
           <h3>✏️ Edit Template</h3>
           <div style="margin-bottom: 15px;">
             <label>Template Name:</label>
             <input type="text" id="edit-template-name" value="${templateName}" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px;">
           </div>
           <div style="margin-bottom: 15px;">
             <label>Template Content:</label>
             <textarea id="edit-template-content" style="width: 100%; height: 250px; padding: 10px; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px; font-family: monospace; font-size: 13px;">${template.template}</textarea>
           </div>
           <div style="font-size: 12px; color: #666; margin-bottom: 20px;">
             💡 Use "NAME" for student names and "he/his" for pronouns (will auto-convert based on student gender)
           </div>
           <div style="display: flex; gap: 10px; justify-content: space-between;">
             <button id="delete-edit-template" style="background: #f44336; color: white; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer;">✕ Delete Template</button>
             <div style="display: flex; gap: 10px;">
               <button id="save-edit-template" style="background: #4CAF50; color: white; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer;">Save Changes</button>
               <button id="cancel-edit-template" style="background: #666; color: white; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer;">Cancel</button>
             </div>
           </div>
         </div>
       </div>
     `;
     
     document.body.appendChild(editDialog);
     
     // Event listeners
     editDialog.querySelector('#cancel-edit-template').addEventListener('click', () => editDialog.remove());
     
     // Delete button
     editDialog.querySelector('#delete-edit-template').addEventListener('click', async function() {
       if (confirm('Delete this template?')) {
         await deleteTemplateInline(fieldKey, templateIndex, isCustom);
         editDialog.remove();
       }
     });
     editDialog.querySelector('#save-edit-template').addEventListener('click', function() {
       const newName = editDialog.querySelector('#edit-template-name').value.trim();
       const newContent = editDialog.querySelector('#edit-template-content').value.trim();
       
       if (!newName || !newContent) {
         alert('Please fill in both name and content.');
         return;
       }
       
       if (isCustom) {
         // Update custom template
         updateCustomTemplate(fieldKey, templateIndex, newName, newContent);
       } else {
         // Create custom version of standard template
         createCustomFromStandard(fieldKey, newName, newContent);
       }
       
       editDialog.remove();
     });
     
     // Focus on content textarea
     setTimeout(() => {
       editDialog.querySelector('#edit-template-content').focus();
     }, 100);
   }
   
   // Delete template inline (works for both standard and custom)
   async function deleteTemplateInline(fieldKey, templateIndex, isCustom) {
     if (isCustom) {
       // Delete custom template
       const customKey = `custom_${fieldKey}_templates`;
       chrome.storage.sync.get([customKey], function(result) {
         let templates = result[customKey] || [];
         const gender = studentDetector ? studentDetector.getCurrentStudent().gender : currentGender;
         
         // Find the actual custom template (accounting for combined array)
         getCombinedFieldTemplates(fieldKey, gender).then(combinedResult => {
           const template = combinedResult.templates[templateIndex];
           const customIndex = templates.findIndex(t => t.name === template.name.replace(' (Custom)', ''));
           
           if (customIndex >= 0) {
             const deletedTemplate = templates[customIndex];
             templates.splice(customIndex, 1);
             
             chrome.storage.sync.set({ [customKey]: templates }, function() {
               console.log(`🗑️ Deleted custom template: ${deletedTemplate.name}`);
               alert(`Custom template "${deletedTemplate.name}" deleted!`);
             });
           }
         });
       });
     } else {
       // Hide standard template (don't actually delete, just mark as hidden)
       const gender = studentDetector ? studentDetector.getCurrentStudent().gender : currentGender;
       
       getCombinedFieldTemplates(fieldKey, gender).then(combinedResult => {
         const template = combinedResult.templates[templateIndex];
         
         const hiddenKey = `hidden_standard_templates`;
         chrome.storage.sync.get([hiddenKey], function(result) {
           let hiddenTemplates = result[hiddenKey] || [];
           const templateKey = `${fieldKey}_${template.name}`;
           
           if (!hiddenTemplates.includes(templateKey)) {
             hiddenTemplates.push(templateKey);
             chrome.storage.sync.set({ [hiddenKey]: hiddenTemplates }, function() {
               console.log(`👁️ Hidden standard template: ${templateKey}`);
               alert(`Standard template "${template.name}" hidden!`);
             });
           }
         });
       });
     }
   }
   
   // Update custom template
   function updateCustomTemplate(fieldKey, templateIndex, newName, newContent) {
     const customKey = `custom_${fieldKey}_templates`;
     chrome.storage.sync.get([customKey], function(result) {
       let templates = result[customKey] || [];
       const gender = studentDetector ? studentDetector.getCurrentStudent().gender : currentGender;
       
       getCombinedFieldTemplates(fieldKey, gender).then(combinedResult => {
         const template = combinedResult.templates[templateIndex];
         const customIndex = templates.findIndex(t => t.name === template.name.replace(' (Custom)', ''));
         
         if (customIndex >= 0) {
           templates[customIndex] = {
             ...templates[customIndex],
             name: newName,
             template: newContent,
             date: new Date().toLocaleDateString() + ' (edited)'
           };
           
           chrome.storage.sync.set({ [customKey]: templates }, function() {
             console.log(`✅ Updated custom template: ${newName}`);
             alert(`Template "${newName}" updated!`);
           });
         }
       });
     });
   }
   
   // Create custom version from standard template
   function createCustomFromStandard(fieldKey, newName, newContent) {
     const customKey = `custom_${fieldKey}_templates`;
     chrome.storage.sync.get([customKey], function(result) {
       let templates = result[customKey] || [];
       
       const newTemplate = {
         name: newName,
         template: newContent,
         author: 'You',
         date: new Date().toLocaleDateString(),
         fieldKey: fieldKey,
         originallyStandard: true
       };
       
       templates.push(newTemplate);
       
       chrome.storage.sync.set({ [customKey]: templates }, function() {
         console.log(`✅ Created custom version of standard template: ${newName}`);
         alert(`Custom version "${newName}" created! The original standard template remains unchanged.`);
       });
     });
   }

   // Save custom field template
   function saveCustomFieldTemplate(fieldKey, templateName, content) {
     console.log(`💾 Attempting to save custom template:`, { fieldKey, templateName, content: content.substring(0, 100) + '...' });
     
     const customKey = `custom_${fieldKey}_templates`;
     console.log(`🔑 Using storage key: ${customKey}`);
     
     chrome.storage.sync.get([customKey], function(result) {
       console.log(`📂 Current storage for ${customKey}:`, result);
       let fieldCustomTemplates = result[customKey] || [];
       
       // Add new custom template
       const newTemplate = {
         name: templateName,
         template: content,
         author: 'You',
         date: new Date().toLocaleDateString(),
         fieldKey: fieldKey
       };
       
       fieldCustomTemplates.push(newTemplate);
       console.log(`📝 Adding template to array:`, newTemplate);
       console.log(`📊 Total templates for ${fieldKey}:`, fieldCustomTemplates.length);
       
       // Save to storage
       chrome.storage.sync.set({ [customKey]: fieldCustomTemplates }, function() {
         if (chrome.runtime.lastError) {
           console.error(`❌ Error saving template:`, chrome.runtime.lastError);
           alert(`Error saving template: ${chrome.runtime.lastError.message}`);
         } else {
           console.log(`✅ Successfully saved custom template "${templateName}" for field ${fieldKey}`);
           alert(`Custom template "${templateName}" saved for ${fieldKey} field!`);
         }
       });
     });
   }
   
   // Load custom field templates
   function loadCustomFieldTemplates(fieldKey) {
     return new Promise((resolve) => {
       const customKey = `custom_${fieldKey}_templates`;
       chrome.storage.sync.get([customKey], function(result) {
         const customTemplates = result[customKey] || [];
         resolve(customTemplates);
       });
     });
   }
   
   // Get combined templates (standard + custom) for a field
   async function getCombinedFieldTemplates(fieldKey, gender) {
     // Don't return templates for goal fields - they use the dedicated "Add Goal" button
     const goalRelatedFields = ['goal', 'goalTitle', 'areaOfNeed', 'standardNum', 'baseline1', 'personsResponsible'];
     const isGoalField = goalRelatedFields.some(field => 
       fieldKey === field || fieldKey.toLowerCase() === field.toLowerCase()
     );
     
     if (isGoalField) {
       console.log(`🎯 Skipping field-specific templates for goal field: ${fieldKey} - use Add Goal button instead`);
       return {
         type: 'field-specific',
         fieldKey: fieldKey,
         templates: [], // Empty array for goal fields
         page: 'Goals'
       };
     }
     
     // Get standard templates (now async)
     const standardResult = await getFieldSpecificTemplates(fieldKey, gender);
     let allTemplates = [];
     
     // Load color overrides for standard templates
     const colorOverrides = await new Promise(resolve => {
       try {
         chrome.storage.sync.get(['standard_template_colors'], function(result) {
           if (chrome.runtime.lastError) {
             console.log('⚠️ Chrome storage error (context invalidated):', chrome.runtime.lastError);
             resolve({});
             return;
           }
           resolve(result.standard_template_colors || {});
         });
       } catch (error) {
         console.log('⚠️ Extension context invalidated, using default colors');
         resolve({});
       }
     });
     
     if (standardResult && standardResult.templates) {
       // Add standard templates with color overrides
       allTemplates = standardResult.templates.map(template => ({
         ...template,
         isStandard: true,
           color: colorOverrides[`${fieldKey}_${template.name}`] || templateColors.default || 'rgb(78, 78, 78)'
       }));
     }
     
     // Get custom templates for this field (only for non-goal fields)
     const customTemplates = await loadCustomFieldTemplates(fieldKey);
     const customTemplatesFormatted = customTemplates.map(template => ({
       name: template.name,
       template: template.template,
       isCustom: true,
       author: template.author,
       date: template.date,
       color: template.color || templateColors.default || 'rgb(78, 78, 78)'
     }));
     
     // Combine: custom templates first, then standard templates
     allTemplates = [...customTemplatesFormatted, ...allTemplates];
     
     console.log(`🔍 Combined templates for ${fieldKey}:`, allTemplates.map((t, i) => `${i}: ${t.name} (${t.color})`));
     
     return {
       type: 'field-specific',
       fieldKey: fieldKey,
       templates: allTemplates,
       page: standardResult?.page || 'Custom Templates'
     };
   }

   // Toggle template favorite status
  async function toggleTemplateFavorite(templateName) {
    const result = await chrome.storage.sync.get(['favoriteTemplates', 'customTemplates']);
    let favorites = result.favoriteTemplates || [];
    const templates = result.customTemplates || {};
    
    if (favorites.includes(templateName)) {
      // Remove from favorites
      favorites = favorites.filter(name => name !== templateName);
      if (templates[templateName]) {
        if (typeof templates[templateName] === 'object') {
          templates[templateName].isFavorite = false;
        }
      }
    } else {
      // Add to favorites
      favorites.push(templateName);
      if (templates[templateName]) {
        if (typeof templates[templateName] === 'string') {
          // Convert string template to object
          templates[templateName] = {
            content: templates[templateName],
            author: 'You',
            date: new Date().toLocaleDateString(),
            local: true,
            isFavorite: true
          };
        } else {
          templates[templateName].isFavorite = true;
        }
      }
    }
    
    // Update global variable
    customTemplates = templates;
    
    // Save to storage
    chrome.storage.sync.set({ 
      favoriteTemplates: favorites,
      customTemplates: templates
    });
    
    return favorites.includes(templateName);
  }

  // Remove from favorites (when deleting template)
  async function removeFavorite(templateName) {
    const result = await chrome.storage.sync.get(['favoriteTemplates']);
    let favorites = result.favoriteTemplates || [];
    
    favorites = favorites.filter(name => name !== templateName);
    
    chrome.storage.sync.set({ favoriteTemplates: favorites });
  }

  // Legacy sharing instructions removed - now using individual user templates

  // Initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Legacy simple sharing removed - now using individual user templates

})();
