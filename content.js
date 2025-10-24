// Content script for SEIS IEP Template Assistant
(function() {
  'use strict';

  let currentGender = 'male'; // Default gender
  let customTemplates = {}; // Store custom templates
  let isInjected = false;
  let studentDetector = null; // Student detection system

  // Initialize the extension
  async function init() {
    console.log('🚀 SEIS Extension: Starting initialization...');
    if (isInjected) {
      console.log('⚠️ SEIS Extension: Already injected, skipping');
      return;
    }
    isInjected = true;
    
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

  // Load stored data from Chrome storage
  function loadStoredData() {
    chrome.storage.sync.get(['gender', 'customTemplates'], function(result) {
      currentGender = result.gender || 'male';
      customTemplates = result.customTemplates || {};
    });
  }

  // Save data to Chrome storage
  function saveData(key, value) {
    chrome.storage.sync.set({ [key]: value });
  }

  // Create floating template button
  function createTemplateButton() {
    const button = document.createElement('div');
    button.id = 'seis-template-btn';
    button.innerHTML = '📝';
    button.title = 'SEIS IEP Templates';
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
        <h3>IEP Templates</h3>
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
      <div class="gender-selector" style="display: none;">
        <label>
          <input type="radio" name="gender" value="male" ${displayGender === 'male' ? 'checked' : ''}> Male
        </label>
        <label>
          <input type="radio" name="gender" value="female" ${displayGender === 'female' ? 'checked' : ''}> Female
        </label>
      </div>
      <div class="template-sections">
        ${generateSectionButtons()}
      </div>
      <div class="goals-section">
        <h4>IEP Goals by Grade Level</h4>
        <div class="grade-selector">
          <select id="grade-select" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-bottom: 10px;">
            <option value="">Select Grade Level...</option>
            ${generateGradeOptions()}
          </select>
        </div>
        <div class="goal-areas" id="goal-areas" style="display: none;">
          <!-- Goal areas will be populated based on grade selection -->
        </div>
        <div class="goal-templates" id="goal-templates" style="display: none;">
          <!-- Individual goals will be populated based on area selection -->
        </div>
      </div>
      <div class="custom-template-section">
        <h4>Custom Templates ${getFavoritesCountText()}</h4>
        <div class="custom-controls">
          <input type="text" id="custom-name" placeholder="Template name">
          <button id="save-custom">Save Current Field</button>
        </div>
        <div class="custom-templates">
          ${generateCustomTemplateButtons()}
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

  // Generate section buttons
  function generateSectionButtons() {
    const sections = [
      'Communication Development',
      'Gross/Fine Motor Development', 
      'Social Emotional/Behavioral',
      'Vocational',
      'Adaptive/Daily Living Skills',
      'Health',
      'Special Factors',
      'English Learner',
      'Behavior',
      'Service Options',
      'LRE Consideration',
      'FAPE',
      'Transportation',
      'ESY',
      'Regression/Recoupment',
      'Transition'
    ];

    return sections.map(section => 
      `<button class="section-btn" data-section="${section}">${section}</button>`
    ).join('');
  }

  // Generate grade options for goals
  function generateGradeOptions() {
    if (typeof getAllGrades === 'undefined') return '';
    
    const grades = getAllGrades();
    return grades.map(grade => 
      `<option value="${grade}">${grade === '6th' ? '6th Grade' : 
                                    grade === '7th' ? '7th Grade' : 
                                    grade === '8th' ? '8th Grade' :
                                    grade === '9th' ? '9th Grade' :
                                    grade === '10th' ? '10th Grade' :
                                    grade === '11th' ? '11th Grade' :
                                    grade === '12th' ? '12th Grade' : grade}</option>`
    ).join('');
  }

  // Generate goal areas for selected grade
  function generateGoalAreas(grade) {
    if (typeof getGoalAreas === 'undefined') return '';
    
    const areas = getGoalAreas(grade);
    return areas.map(area => 
      `<button class="goal-area-btn" data-grade="${grade}" data-area="${area}" style="display: block; width: 100%; margin: 5px 0; padding: 8px; background: #f8f9fa; border: 1px solid #ddd; border-radius: 4px; cursor: pointer; text-align: left;">${area}</button>`
    ).join('');
  }

  // Generate individual goals for selected area
  function generateGoalTemplates(grade, area) {
    if (typeof getGoalsForArea === 'undefined') return '';
    
    const goals = getGoalsForArea(grade, area);
    return Object.entries(goals).map(([goalName, goalData]) => 
      `<button class="goal-template-btn" data-grade="${grade}" data-area="${area}" data-goal="${goalName}" style="display: block; width: 100%; margin: 5px 0; padding: 10px; background: #e8f5e8; border: 1px solid #4CAF50; border-radius: 4px; cursor: pointer; text-align: left;">
        <strong>${goalName}</strong><br>
        <small style="color: #666;">Area: ${goalData.area}</small>
      </button>`
    ).join('');
  }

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
    
    // Gender selection
    panel.querySelectorAll('input[name="gender"]').forEach(radio => {
      radio.addEventListener('change', function() {
        currentGender = this.value;
        saveData('gender', currentGender);
      });
    });
    
    // Section buttons
    panel.querySelectorAll('.section-btn').forEach(btn => {
      btn.addEventListener('click', async function() {
        const section = this.dataset.section;
        await insertTemplate(section);
        panel.remove();
      });
    });
    
    // Goals system event listeners
    const gradeSelect = panel.querySelector('#grade-select');
    if (gradeSelect) {
      gradeSelect.addEventListener('change', function() {
        const grade = this.value;
        const goalAreasDiv = panel.querySelector('#goal-areas');
        const goalTemplatesDiv = panel.querySelector('#goal-templates');
        
        if (grade) {
          goalAreasDiv.innerHTML = `<h5>Select Subject Area:</h5>${generateGoalAreas(grade)}`;
          goalAreasDiv.style.display = 'block';
          goalTemplatesDiv.style.display = 'none';
          
          // Add event listeners to area buttons
          goalAreasDiv.querySelectorAll('.goal-area-btn').forEach(areaBtn => {
            areaBtn.addEventListener('click', function() {
              const selectedGrade = this.dataset.grade;
              const selectedArea = this.dataset.area;
              
              goalTemplatesDiv.innerHTML = `<h5>Select Goal Template:</h5>${generateGoalTemplates(selectedGrade, selectedArea)}`;
              goalTemplatesDiv.style.display = 'block';
              
              // Add event listeners to goal template buttons
              goalTemplatesDiv.querySelectorAll('.goal-template-btn').forEach(goalBtn => {
                goalBtn.addEventListener('click', async function() {
                  const goalGrade = this.dataset.grade;
                  const goalArea = this.dataset.area;
                  const goalName = this.dataset.goal;
                  
                  await insertGoalTemplate(goalGrade, goalArea, goalName);
                  panel.remove();
                });
              });
            });
          });
        } else {
          goalAreasDiv.style.display = 'none';
          goalTemplatesDiv.style.display = 'none';
        }
      });
    }
    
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
        
        // Ask if user wants to share this template
        if (confirm('Template saved! Would you like to share this with your team?')) {
          showSharingInstructions(name, activeField.value);
        }
        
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
     
     // Find the template in the nested structure
     let templateData = null;
     let templates = null;
     
     // First check IEP_TEMPLATES (main templates)
     if (typeof IEP_TEMPLATES !== 'undefined') {
       for (const [pageName, pageData] of Object.entries(IEP_TEMPLATES)) {
         if (pageData[gender] && pageData[gender][fieldKey]) {
           templates = pageData[gender][fieldKey];
           console.log(`✅ Found templates in ${pageName} for ${fieldKey}`);
           break;
         }
       }
     }
     
     // If not found in main templates, check if it's a goal field and look in IEP_GOALS
     if (!templates) {
       const goalRelatedFields = ['goal', 'goalTitle', 'areaOfNeed', 'standardNum', 'baseline1'];
       const isGoalField = goalRelatedFields.some(field => 
         fieldKey === field || fieldKey.toLowerCase() === field.toLowerCase()
       );
       
       if (isGoalField && typeof IEP_GOALS !== 'undefined') {
         console.log(`🎯 Looking for goal templates for field: ${fieldKey}`);
         
         // Get the goal templates that were generated earlier
         const goalResult = getFieldSpecificTemplates(fieldKey, gender);
         if (goalResult && goalResult.templates) {
           templates = goalResult.templates;
           console.log(`✅ Found ${templates.length} goal templates for ${fieldKey}`);
         }
       }
     }
     
     if (!templates || !templates[templateIndex]) {
       console.log(`❌ Template not found: templates=${templates}, templateIndex=${templateIndex}`);
       if (templates) {
         console.log(`Available templates:`, templates.map(t => t.name));
       }
       alert('Template not found.');
       return;
     }

     templateData = templates[templateIndex];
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

   // Insert goal template
  async function insertGoalTemplate(grade, area, goalName) {
    const activeField = document.activeElement;
    if (!activeField || (activeField.tagName !== 'TEXTAREA' && activeField.tagName !== 'INPUT')) {
      alert('Please click on a text field first, then select a goal template.');
      return;
    }

    // Ensure student info is available
    if (studentDetector && !studentDetector.hasStudentInfo()) {
      const studentInfo = await studentDetector.showStudentInfoDialog();
      if (!studentInfo) {
        return; // User cancelled
      }
    }

    if (typeof getGoalsForArea === 'undefined') {
      alert('Goals system not loaded properly.');
      return;
    }

    const goals = getGoalsForArea(grade, area);
    const goalData = goals[goalName];
    
    if (goalData) {
      // Format the complete goal
      let goalText = `Goal Description:\n${goalName}\n\n`;
      goalText += `Area of need:\n${goalData.area}\n\n`;
      goalText += `Goal:\n${goalData.goal}\n\n`;
      goalText += `Enables student to be involved/progress in general curriculum/state standard:\n${goalData.standard}\n\n`;
      goalText += `Person(s) Responsible:\n${goalData.responsible}`;
      
      // Process template with student info
      if (studentDetector) {
        goalText = studentDetector.processTemplate(goalText);
      }
      
      insertTextAtCursor(activeField, goalText);
    } else {
      alert('Goal template not found.');
    }
  }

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

  // Get field-specific templates from the new nested structure
  function getFieldSpecificTemplates(fieldName, gender) {
    console.log(`🔍 Looking for templates for field: "${fieldName}", gender: "${gender}"`);
    
    // First check IEP_TEMPLATES (main templates)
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
    
    // Check for goal templates if field is goal-related
    const goalRelatedFields = ['goal', 'goalTitle', 'areaOfNeed', 'standardNum', 'baseline1'];
    const isGoalField = goalRelatedFields.some(field => 
      fieldName === field || fieldName.toLowerCase() === field.toLowerCase()
    );
    
    if (isGoalField && typeof IEP_GOALS !== 'undefined') {
      console.log(`🎯 Checking IEP_GOALS for field: ${fieldName}`);
      
      // Convert goals structure to field-specific template format
      const goalTemplates = [];
      
      for (const [grade, subjects] of Object.entries(IEP_GOALS)) {
        for (const [subject, goals] of Object.entries(subjects)) {
          for (const [goalName, goalData] of Object.entries(goals)) {
            // Format the complete goal template
            let fullGoalTemplate = '';
            
            if (fieldName === 'goal') {
              // For goal field, just use the goal text
              fullGoalTemplate = goalData.goal || goalName;
            } else if (fieldName === 'goalTitle' || fieldName === 'goaltitle') {
              // For goal title field, use a shorter description
              fullGoalTemplate = goalName;
            } else if (fieldName === 'areaOfNeed' || fieldName === 'areaofneed') {
              // For area of need field, use the area
              fullGoalTemplate = goalData.area || subject;
            } else if (fieldName === 'standardNum' || fieldName === 'standardnum') {
              // For standard field, use the standard
              fullGoalTemplate = goalData.standard || '';
            } else {
              // Default: use the goal text
              fullGoalTemplate = goalData.goal || goalName;
            }
            
            goalTemplates.push({
              name: `${grade}th Grade - ${subject}: ${goalName}`,
              template: fullGoalTemplate
            });
          }
        }
      }
      
      if (goalTemplates.length > 0) {
        console.log(`✅ Found ${goalTemplates.length} goal templates`);
        return {
          type: 'field-specific',
          fieldKey: fieldName,
          templates: goalTemplates,
          page: 'IEP Goals'
        };
      }
    }
    
    console.log(`❌ No templates found for field: ${fieldName}`);
    return null;
  }

  // Field detection mapping - maps field identifiers to template sections
  // Based on actual SEIS Present Levels page structure
  const fieldMapping = {
    // Present Levels sections (exact matches from SEIS)
    'communication development': 'Communication Development',
    'communication': 'Communication Development',
    'comm development': 'Communication Development',
    'comm': 'Communication Development',
    'language': 'Communication Development',
    'speech': 'Communication Development',
    
    // Motor skills fields (exact SEIS section name)
    'gross/fine motor development': 'Gross/Fine Motor Development',
    'gross fine motor development': 'Gross/Fine Motor Development',
    'motor development': 'Gross/Fine Motor Development',
    'motor': 'Gross/Fine Motor Development',
    'fine motor': 'Gross/Fine Motor Development',
    'gross motor': 'Gross/Fine Motor Development',
    'physical': 'Gross/Fine Motor Development',
    'handwriting': 'Gross/Fine Motor Development',
    
    // Social/Emotional/Behavioral (exact SEIS section name)
    'social emotional/behavioral': 'Social Emotional/Behavioral',
    'social emotional behavioral': 'Social Emotional/Behavioral',
    'social emotional': 'Social Emotional/Behavioral',
    'social': 'Social Emotional/Behavioral',
    'emotional': 'Social Emotional/Behavioral', 
    'behavior': 'Social Emotional/Behavioral',
    'behavioral': 'Social Emotional/Behavioral',
    'conduct': 'Social Emotional/Behavioral',
    'regulate': 'Social Emotional/Behavioral',
    'demeanor': 'Social Emotional/Behavioral',
    
    // Vocational (exact SEIS section name)
    'vocational': 'Vocational',
    'work': 'Vocational',
    'job': 'Vocational',
    'career': 'Vocational',
    'schedule': 'Vocational',
    'belongings': 'Vocational',
    'organized': 'Vocational',
    'attendance': 'Vocational',
    
    // Adaptive/Daily Living Skills (exact SEIS section name)
    'adaptive/daily living skills': 'Adaptive/Daily Living Skills',
    'adaptive daily living skills': 'Adaptive/Daily Living Skills',
    'adaptive': 'Adaptive/Daily Living Skills',
    'daily living': 'Adaptive/Daily Living Skills',
    'daily': 'Adaptive/Daily Living Skills',
    'living skills': 'Adaptive/Daily Living Skills',
    'living': 'Adaptive/Daily Living Skills',
    'self care': 'Adaptive/Daily Living Skills',
    'independence': 'Adaptive/Daily Living Skills',
    'navigate': 'Adaptive/Daily Living Skills',
    'independent': 'Adaptive/Daily Living Skills',
    
    // Health (exact SEIS section name)
    'health': 'Health',
    'medical': 'Health',
    'nurse': 'Health',
    'well-rested': 'Health',
    'good health': 'Health',
    
    // Special Factors (exact SEIS section name)
    'special factors': 'Special Factors',
    'special': 'Special Factors',
    'factors': 'Special Factors',
    'assistive technology': 'Special Factors',
    'assistive': 'Special Factors',
    'technology': 'Special Factors',
    'blind': 'Special Factors',
    'visually impaired': 'Special Factors',
    'deaf': 'Special Factors',
    'hard of hearing': 'Special Factors',
    
    // English Learner (exact SEIS section name)
    'english learner': 'English Learner',
    'english': 'English Learner',
    'ell': 'English Learner',
    'esl': 'English Learner',
    'avid excel': 'English Learner',
    'bilingual': 'English Learner',
    'participating': 'English Learner',
    
    // Behavior (separate from Social Emotional in SEIS)
    'behavior': 'Behavior',
    'regulate his behavior': 'Behavior',
    'regulate her behavior': 'Behavior',
    'general education': 'Behavior',
    'small group': 'Behavior',
    
    // Service Options (exact SEIS section name)
    'service options considered': 'Service Options',
    'service options': 'Service Options',
    'services': 'Service Options',
    'placement': 'Service Options',
    'setting': 'Service Options',
    'co-teach': 'Service Options',
    'resource classes': 'Service Options',
    'general education classes': 'Service Options',
    
    // LRE Consideration (exact SEIS section name)
    'least restrictive environment': 'LRE Consideration',
    'lre consideration': 'LRE Consideration',
    'lre': 'LRE Consideration',
    'restrictive': 'LRE Consideration',
    'environment': 'LRE Consideration',
    'inclusion': 'LRE Consideration',
    'specialized academic instruction': 'LRE Consideration',
    'typically developing peers': 'LRE Consideration',
    'harmful effects': 'LRE Consideration',
    'common core curriculum': 'LRE Consideration',
    
    // FAPE (exact SEIS section names)
    'free appropriate public education': 'FAPE',
    'fape': 'FAPE',
    'appropriate': 'FAPE',
    'educational setting': 'FAPE',
    'specialized academic instruction': 'FAPE',
    'general education curriculum': 'FAPE',
    'educational benefit': 'FAPE',
    'minutes are averaged': 'FAPE',
    'weekly schedule': 'FAPE',
    'high school staff': 'FAPE',
    
    // Transportation (exact SEIS section name)
    'transportation': 'Transportation',
    'transport': 'Transportation',
    'bus': 'Transportation',
    'special education transportation': 'Transportation',
    'school of residence': 'Transportation',
    
    // Extended School Year (exact SEIS section name)
    'extended school year': 'ESY',
    'esy': 'ESY',
    'summer': 'ESY',
    'extended': 'ESY',
    'recoup any lost skills': 'ESY',
    'general education peers': 'ESY',
    
    // Regression/Recoupment (exact SEIS section name)
    'regression/recoupment': 'Regression/Recoupment',
    'regression': 'Regression/Recoupment',
    'recoup': 'Regression/Recoupment',
    'recoupment': 'Regression/Recoupment',
    'significant regression': 'Regression/Recoupment',
    'breaks longer than two weeks': 'Regression/Recoupment',
    'lost learning': 'Regression/Recoupment',
    'reasonable amount of time': 'Regression/Recoupment',
    
    // Transition (exact SEIS section name)
    'transition': 'Transition',
    'transition to high school': 'Transition',
    'high school': 'Transition',
    'quarterly': 'Transition',
    'semester': 'Transition',
    'jepson sped': 'Transition',
    'vacaville high school': 'Transition',
    '7th grade transition': 'Transition',
    'collaboration with teachers': 'Transition',
    'instructional and testing accommodations': 'Transition'
  };

  // Detect field-specific templates or general template section
  function detectTemplateSection(field) {
    if (!field) return null;
    
    // Get field context (name, id, labels, nearby text)
    const fieldName = field.name || '';
    const fieldId = field.id || '';
    const fieldClass = (field.className || '').toLowerCase();
    
    // First check for exact field name matches in field-specific templates
    console.log(`🔍 Checking field: name="${fieldName}", id="${fieldId}"`);
    console.log(`🔍 IEP_TEMPLATES available:`, typeof IEP_TEMPLATES !== 'undefined');
    
    // Get current gender for template lookup
    const gender = studentDetector ? studentDetector.getCurrentStudent().gender : currentGender;
    
    // Check for direct field name matches
    let fieldResult = getFieldSpecificTemplates(fieldName, gender);
    if (!fieldResult && fieldId !== fieldName) {
      fieldResult = getFieldSpecificTemplates(fieldId, gender);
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
    
    // Look for nearby labels or headers
    let contextText = '';
    const label = field.closest('label') || document.querySelector(`label[for="${field.id}"]`);
    if (label) {
      contextText += ' ' + label.textContent.toLowerCase();
    }
    
    // Check parent elements for context (SEIS often has section headers in parent divs)
    let parent = field.parentElement;
    for (let i = 0; i < 5 && parent; i++) {
      const parentText = parent.textContent || '';
      // Look for section headers - they're usually shorter and more specific
      if (parentText.length < 300) {
        contextText += ' ' + parentText.toLowerCase();
      }
      parent = parent.parentElement;
    }
    
    // Check for headings near the field (SEIS uses various heading levels)
    const headings = document.querySelectorAll('h1, h2, h3, h4, h5, h6, strong, b, .section-header, .field-label');
    for (const heading of headings) {
      const rect = heading.getBoundingClientRect();
      const fieldRect = field.getBoundingClientRect();
      if (Math.abs(rect.top - fieldRect.top) < 300) { // Within 300px vertically for SEIS layout
        const headingText = heading.textContent.toLowerCase();
        // Give extra weight to section headers
        contextText += ' ' + headingText + ' ' + headingText; // Duplicate for emphasis
      }
    }
    
    // Look for preceding text elements that might indicate section (common in SEIS)
    const fieldRect = field.getBoundingClientRect();
    const allElements = document.querySelectorAll('*');
    for (const element of allElements) {
      const elementRect = element.getBoundingClientRect();
      // Check if element is above and relatively close to the field
      if (elementRect.bottom <= fieldRect.top && 
          elementRect.bottom >= fieldRect.top - 150 &&
          Math.abs(elementRect.left - fieldRect.left) < 200) {
        const elementText = element.textContent || '';
        if (elementText.length > 5 && elementText.length < 100) {
          contextText += ' ' + elementText.toLowerCase();
        }
      }
    }
    
    // Combine all context
    const allContext = (fieldName + ' ' + fieldId + ' ' + fieldClass + ' ' + contextText).toLowerCase();
    
    // Find best matching template section with improved scoring
    let bestMatch = null;
    let bestScore = 0;
    
    for (const [keyword, section] of Object.entries(fieldMapping)) {
      if (allContext.includes(keyword)) {
        // Score based on keyword length and specificity
        let score = keyword.length;
        
        // Bonus points for exact section name matches
        if (keyword.includes('/') || keyword.includes('development') || keyword.includes('factors')) {
          score += 10;
        }
        
        // Bonus for multi-word phrases (more specific)
        if (keyword.includes(' ')) {
          score += 5;
        }
        
        // Extra bonus if the keyword appears multiple times (section headers often repeat)
        const occurrences = (allContext.match(new RegExp(keyword, 'g')) || []).length;
        score += (occurrences - 1) * 3;
        
        if (score > bestScore) {
          bestScore = score;
          bestMatch = section;
        }
      }
    }
    
    // Debug logging (remove in production)
    if (bestMatch) {
      console.log(`SEIS Template Assistant: Detected "${bestMatch}" for field`, field);
      console.log('Context:', allContext.substring(0, 200) + '...');
    }
    
    return bestMatch;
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
    
    const suggestion = document.createElement('div');
    suggestion.id = 'seis-auto-suggestion';
    
    // Handle field-specific templates vs general templates
    if (detectionResult.type === 'field-specific') {
      const { fieldKey, templates } = detectionResult;
      
      let templateOptionsHtml = templates.map((template, index) => `
        <div class="template-option" data-field-key="${fieldKey}" data-template-index="${index}">
          <div class="template-name">${template.name}</div>
          <div class="template-preview">${template.template.substring(0, 300)}${template.template.length > 300 ? '...' : ''}</div>
          <button class="use-field-template-btn" data-field-key="${fieldKey}" data-template-index="${index}">Use This Template</button>
        </div>
      `).join('');
      
      suggestion.innerHTML = `
        <div class="suggestion-content">
          <div class="suggestion-header">
            <strong>🎯 Templates for: ${fieldKey}</strong>
            <button class="dismiss-btn">×</button>
          </div>
          <div style="margin-bottom: 12px; font-size: 13px; color: #666;">
            Choose a template to insert into this field:
          </div>
          <div class="template-options">
            ${templateOptionsHtml}
          </div>
        </div>
      `;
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
    
    // Position near the field
    const fieldRect = field.getBoundingClientRect();
    
    suggestion.style.cssText = `
      position: fixed;
      top: ${fieldRect.bottom + 5}px;
      left: ${fieldRect.left}px;
      z-index: 10002;
    `;
    
    document.body.appendChild(suggestion);
    
    // Add event listeners
    if (detectionResult.type === 'field-specific') {
      // Field-specific template buttons
      suggestion.querySelectorAll('.use-field-template-btn').forEach(btn => {
        btn.addEventListener('click', async function() {
          const fieldKey = this.dataset.fieldKey;
          const templateIndex = parseInt(this.dataset.templateIndex);
          await insertFieldSpecificTemplate(fieldKey, templateIndex);
          suggestion.remove();
        });
      });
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
    
    // Dismiss button
    const dismissBtn = suggestion.querySelector('.dismiss-btn');
    if (dismissBtn) {
      dismissBtn.addEventListener('click', function() {
        suggestion.remove();
      });
    }
    
    // Auto-dismiss after 15 seconds (longer for field-specific)
    setTimeout(() => {
      if (suggestion.parentNode) {
        suggestion.remove();
      }
    }, 15000);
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
        
        // Detect and suggest template after a short delay
        setTimeout(() => {
          const suggestedSection = detectTemplateSection(target);
          console.log(`⏰ Auto-suggestion timeout fired for field:`, target, `Result:`, suggestedSection);
          if (suggestedSection && (target === document.activeElement || target === window.lastFocusedField)) {
            console.log(`🎯 Showing auto-suggestion for:`, suggestedSection);
            showAutoSuggestion(target, suggestedSection);
          } else {
            console.log(`❌ Not showing suggestion - field not active or no result`);
          }
        }, 1000); // 1 second delay to avoid being too aggressive
      }
    });
    
    document.addEventListener('focusout', function(e) {
      const target = e.target;
      if (target.tagName === 'TEXTAREA' || 
          target.tagName === 'INPUT' || 
          target.classList.contains('form-control') ||
          target.hasAttribute('contenteditable')) {
        
        target.style.boxShadow = '';
        
        // Remove auto-suggestion when field loses focus
        setTimeout(() => {
          const suggestion = document.getElementById('seis-auto-suggestion');
          if (suggestion && !suggestion.matches(':hover')) {
            suggestion.remove();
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

  // Show sharing instructions
  function showSharingInstructions(templateName, content) {
    const modal = document.createElement('div');
    modal.innerHTML = `
      <div style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 10001; display: flex; align-items: center; justify-content: center;">
        <div style="background: white; padding: 30px; border-radius: 10px; max-width: 600px; font-family: Arial, sans-serif;">
          <h3>Share "${templateName}" with Team</h3>
          <p><strong>Option 1 - Email/Slack:</strong> Copy and share this info:</p>
          <textarea readonly style="width: 100%; height: 120px; margin: 10px 0; padding: 10px; border: 1px solid #ccc; border-radius: 5px; font-family: monospace;">Template Name: ${templateName}
Content: ${content}
Author: ${prompt('Your name for attribution:', 'Anonymous')}
Date: ${new Date().toLocaleDateString()}</textarea>
          
          <p><strong>Option 2 - Shared File:</strong> Add to your team's shared template file</p>
          <p><strong>Option 3 - Google Sheet:</strong> Add as new row in shared spreadsheet</p>
          
          <div style="text-align: center; margin-top: 20px;">
            <button onclick="this.closest('div').parentElement.remove()" style="background: #4CAF50; color: white; padding: 10px 20px; border: none; border-radius: 5px; cursor: pointer; margin: 5px;">Got it!</button>
            <button onclick="navigator.clipboard.writeText(this.parentElement.parentElement.querySelector('textarea').value); alert('Copied to clipboard!')" style="background: #2196F3; color: white; padding: 10px 20px; border: none; border-radius: 5px; cursor: pointer; margin: 5px;">Copy to Clipboard</button>
          </div>
        </div>
      </div>
    `;
    
    document.body.appendChild(modal);
  }

  // Initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Initialize simple sharing if available
  if (typeof SimpleSharing !== 'undefined') {
    const simpleSharing = new SimpleSharing();
    simpleSharing.init();
  }

})();
