// Student Name and Gender Detection System
class StudentDetector {
  constructor() {
    this.currentStudent = {
      name: '',
      gender: 'male', // default
      firstName: '',
      lastName: '',
      detected: false
    };
    this.pronouns = {
      male: { he: 'he', him: 'him', his: 'his', He: 'He', Him: 'Him', His: 'His' },
      female: { he: 'she', him: 'her', his: 'her', He: 'She', Him: 'Her', His: 'Her' }
    };
  }

  // Initialize detection system
  async init() {
    await this.loadStoredStudentInfo();
    this.detectStudentInfo();
    this.setupStudentInfoUI();
  }

  // Try to detect student name and gender from page elements
  detectStudentInfo() {
    const detectionMethods = [
      () => this.detectFromPageTitle(),
      () => this.detectFromHeaders(),
      () => this.detectFromLabels(),
      () => this.detectFromInputFields(),
      () => this.detectFromBreadcrumbs(),
      () => this.detectFromURL(),
      () => this.detectFromTableHeaders(),
      () => this.detectFromMetaTags()
    ];

    for (const method of detectionMethods) {
      try {
        const result = method();
        if (result && result.name) {
          this.currentStudent = { ...this.currentStudent, ...result, detected: true };
          this.saveStudentInfo();
          console.log('Student detected:', this.currentStudent);
          return;
        }
      } catch (error) {
        console.log('Detection method failed:', error);
      }
    }

    console.log('No student info detected automatically');
  }

  // Method 1: Check page title
  detectFromPageTitle() {
    const title = document.title;
    const patterns = [
      /IEP.*?for\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/i,
      /([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\s*-\s*IEP/i,
      /Student:\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/i
    ];

    for (const pattern of patterns) {
      const match = title.match(pattern);
      if (match) {
        return { name: match[1].trim(), firstName: match[1].split(' ')[0] };
      }
    }
    return null;
  }

  // Method 2: Check page headers (h1, h2, h3)
  detectFromHeaders() {
    const headers = document.querySelectorAll('h1, h2, h3, h4');
    const patterns = [
      /IEP.*?for\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/i,
      /([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\s*-\s*IEP/i,
      /Student:\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/i,
      /([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)'s\s+IEP/i
    ];

    for (const header of headers) {
      const text = header.textContent || '';
      for (const pattern of patterns) {
        const match = text.match(pattern);
        if (match) {
          return { name: match[1].trim(), firstName: match[1].split(' ')[0] };
        }
      }
    }
    return null;
  }

  // Method 3: Check form labels
  detectFromLabels() {
    const labels = document.querySelectorAll('label, .label, .field-label');
    const namePatterns = [
      /student\s*name/i,
      /first\s*name/i,
      /last\s*name/i,
      /full\s*name/i
    ];

    for (const label of labels) {
      const labelText = label.textContent || '';
      for (const pattern of namePatterns) {
        if (pattern.test(labelText)) {
          // Look for associated input or nearby text
          const input = label.querySelector('input') || 
                       document.querySelector(`input[id="${label.getAttribute('for')}"]`) ||
                       label.nextElementSibling;
          
          if (input && input.value && input.value.trim()) {
            const name = input.value.trim();
            if (this.isValidName(name)) {
              return { name: name, firstName: name.split(' ')[0] };
            }
          }

          // Check for text content after the label
          const parentText = label.parentElement?.textContent || '';
          const nameMatch = parentText.match(/:\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/);
          if (nameMatch && this.isValidName(nameMatch[1])) {
            return { name: nameMatch[1].trim(), firstName: nameMatch[1].split(' ')[0] };
          }
        }
      }
    }
    return null;
  }

  // Method 4: Check input field values
  detectFromInputFields() {
    const inputs = document.querySelectorAll('input[type="text"], input[type="hidden"]');
    const namePatterns = [
      /student.*name/i,
      /first.*name/i,
      /last.*name/i,
      /full.*name/i,
      /pupil.*name/i
    ];

    for (const input of inputs) {
      const name = input.name || input.id || '';
      const value = input.value || '';
      
      for (const pattern of namePatterns) {
        if (pattern.test(name) && value.trim() && this.isValidName(value.trim())) {
          return { name: value.trim(), firstName: value.trim().split(' ')[0] };
        }
      }
    }
    return null;
  }

  // Method 5: Check breadcrumbs
  detectFromBreadcrumbs() {
    const breadcrumbs = document.querySelectorAll('.breadcrumb, .breadcrumbs, nav a, .nav-link');
    
    for (const breadcrumb of breadcrumbs) {
      const text = breadcrumb.textContent || '';
      const match = text.match(/([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/);
      if (match && this.isValidName(match[1])) {
        return { name: match[1].trim(), firstName: match[1].split(' ')[0] };
      }
    }
    return null;
  }

  // Method 6: Check URL parameters
  detectFromURL() {
    const url = new URL(window.location.href);
    const params = url.searchParams;
    
    const nameParams = ['student', 'name', 'studentName', 'pupil', 'child'];
    for (const param of nameParams) {
      const value = params.get(param);
      if (value && this.isValidName(value)) {
        return { name: value.trim(), firstName: value.trim().split(' ')[0] };
      }
    }
    return null;
  }

  // Method 7: Check table headers and cells
  detectFromTableHeaders() {
    const tables = document.querySelectorAll('table');
    
    for (const table of tables) {
      const cells = table.querySelectorAll('td, th');
      for (const cell of cells) {
        const text = cell.textContent || '';
        if (/student.*name|name.*student/i.test(text)) {
          // Look for name in next cell or same row
          const nextCell = cell.nextElementSibling;
          if (nextCell) {
            const nameText = nextCell.textContent?.trim();
            if (nameText && this.isValidName(nameText)) {
              return { name: nameText, firstName: nameText.split(' ')[0] };
            }
          }
        }
      }
    }
    return null;
  }

  // Method 8: Check meta tags
  detectFromMetaTags() {
    const metaTags = document.querySelectorAll('meta');
    
    for (const meta of metaTags) {
      const name = meta.getAttribute('name') || '';
      const content = meta.getAttribute('content') || '';
      
      if (/student|pupil/i.test(name) && content && this.isValidName(content)) {
        return { name: content.trim(), firstName: content.trim().split(' ')[0] };
      }
    }
    return null;
  }

  // Validate if text looks like a real name
  isValidName(text) {
    if (!text || text.length < 2 || text.length > 50) return false;
    
    // Must start with capital letter
    if (!/^[A-Z]/.test(text)) return false;
    
    // Should only contain letters, spaces, hyphens, apostrophes
    if (!/^[A-Za-z\s\-']+$/.test(text)) return false;
    
    // Exclude common non-names
    const excludeWords = [
      'Student', 'Name', 'First', 'Last', 'Full', 'Enter', 'Type', 'Input',
      'Text', 'Field', 'Value', 'Data', 'Information', 'Details', 'Form',
      'Page', 'Section', 'Title', 'Header', 'Label', 'Button', 'Link'
    ];
    
    if (excludeWords.some(word => text.toLowerCase().includes(word.toLowerCase()))) {
      return false;
    }
    
    return true;
  }

  // Detect gender from name (basic approach)
  detectGenderFromName(firstName) {
    const maleNames = [
      'Aaron', 'Adam', 'Adrian', 'Alan', 'Albert', 'Alex', 'Alexander', 'Andrew', 'Anthony', 'Antonio',
      'Benjamin', 'Brandon', 'Brian', 'Bruce', 'Bryan', 'Carlos', 'Charles', 'Christian', 'Christopher',
      'Daniel', 'David', 'Diego', 'Donald', 'Edward', 'Eric', 'Ethan', 'Frank', 'Gabriel', 'George',
      'Henry', 'Isaac', 'Jack', 'Jacob', 'James', 'Jason', 'Jeffrey', 'Jeremy', 'Jesse', 'Jesus',
      'John', 'Jonathan', 'Jordan', 'Jose', 'Joseph', 'Joshua', 'Juan', 'Justin', 'Keith', 'Kenneth',
      'Kevin', 'Kyle', 'Larry', 'Lawrence', 'Louis', 'Lucas', 'Luis', 'Luke', 'Manuel', 'Mark',
      'Matthew', 'Michael', 'Miguel', 'Nathan', 'Nicholas', 'Noah', 'Oliver', 'Oscar', 'Patrick',
      'Paul', 'Peter', 'Philip', 'Ralph', 'Raymond', 'Richard', 'Robert', 'Roger', 'Ronald', 'Roy',
      'Russell', 'Ryan', 'Samuel', 'Scott', 'Sean', 'Stephen', 'Steven', 'Thomas', 'Timothy', 'Tyler',
      'Victor', 'Vincent', 'Walter', 'Wayne', 'William', 'Willie', 'Zachary'
    ];

    const femaleNames = [
      'Abigail', 'Amanda', 'Amy', 'Andrea', 'Angela', 'Anna', 'Ashley', 'Barbara', 'Betty', 'Brenda',
      'Carol', 'Carolyn', 'Catherine', 'Charlotte', 'Christina', 'Christine', 'Cynthia', 'Deborah',
      'Debra', 'Diana', 'Donna', 'Doris', 'Dorothy', 'Elizabeth', 'Emily', 'Emma', 'Frances', 'Gloria',
      'Grace', 'Hannah', 'Helen', 'Isabella', 'Janet', 'Janice', 'Jean', 'Jennifer', 'Jessica', 'Joan',
      'Joyce', 'Judith', 'Judy', 'Julia', 'Julie', 'Karen', 'Katherine', 'Kathleen', 'Kathryn', 'Kelly',
      'Kimberly', 'Laura', 'Lauren', 'Linda', 'Lisa', 'Lori', 'Louise', 'Madison', 'Margaret', 'Maria',
      'Marie', 'Marilyn', 'Martha', 'Mary', 'Megan', 'Michelle', 'Nancy', 'Nicole', 'Olivia', 'Pamela',
      'Patricia', 'Rachel', 'Rebecca', 'Rose', 'Ruth', 'Sandra', 'Sara', 'Sarah', 'Sharon', 'Shirley',
      'Sophia', 'Stephanie', 'Susan', 'Teresa', 'Theresa', 'Virginia', 'Wanda'
    ];

    const name = firstName?.toLowerCase();
    if (maleNames.some(n => n.toLowerCase() === name)) return 'male';
    if (femaleNames.some(n => n.toLowerCase() === name)) return 'female';
    
    return null; // Unknown
  }

  // Setup UI for manual student info input
  setupStudentInfoUI() {
    // Add student info button to main template button
    const existingBtn = document.getElementById('seis-template-btn');
    if (existingBtn && !this.currentStudent.detected) {
      existingBtn.title = 'SEIS IEP Templates - Click to set student info';
      existingBtn.style.background = '#ff9800'; // Orange to indicate setup needed
    }
  }

  // Show student info input dialog
  showStudentInfoDialog() {
    return new Promise((resolve) => {
      const modal = document.createElement('div');
      modal.innerHTML = `
        <div style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 10002; display: flex; align-items: center; justify-content: center;">
          <div style="background: white; padding: 30px; border-radius: 10px; max-width: 500px; font-family: Arial, sans-serif;">
            <h3>Student Information</h3>
            <p>Please provide the student's information for accurate template text:</p>
            
            <div style="margin: 15px 0;">
              <label style="display: block; margin-bottom: 5px; font-weight: bold;">Student Name:</label>
              <input type="text" id="student-name" placeholder="First Last" value="${this.currentStudent.name}" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
            </div>
            
            <div style="margin: 15px 0;">
              <label style="display: block; margin-bottom: 10px; font-weight: bold;">Gender (for pronouns):</label>
              <label style="margin-right: 20px;">
                <input type="radio" name="student-gender" value="male" ${this.currentStudent.gender === 'male' ? 'checked' : ''}> Male (he/him/his)
              </label>
              <label>
                <input type="radio" name="student-gender" value="female" ${this.currentStudent.gender === 'female' ? 'checked' : ''}> Female (she/her/hers)
              </label>
            </div>
            
            ${this.currentStudent.detected ? '<p style="color: #4CAF50; font-size: 0.9em;">✓ Auto-detected from page</p>' : '<p style="color: #ff9800; font-size: 0.9em;">⚠ Could not auto-detect from page</p>'}
            
            <div style="text-align: center; margin-top: 25px;">
              <button id="save-student-info" style="background: #4CAF50; color: white; padding: 12px 24px; border: none; border-radius: 5px; cursor: pointer; margin: 5px;">Save & Continue</button>
              <button id="cancel-student-info" style="background: #ccc; color: black; padding: 12px 24px; border: none; border-radius: 5px; cursor: pointer; margin: 5px;">Cancel</button>
            </div>
          </div>
        </div>
      `;
      
      document.body.appendChild(modal);
      
      const nameInput = modal.querySelector('#student-name');
      nameInput.focus();
      nameInput.select();
      
      modal.querySelector('#save-student-info').onclick = () => {
        const name = nameInput.value.trim();
        const gender = modal.querySelector('input[name="student-gender"]:checked')?.value || 'male';
        
        if (!name) {
          alert('Please enter the student name');
          return;
        }
        
        this.currentStudent = {
          name: name,
          gender: gender,
          firstName: name.split(' ')[0],
          lastName: name.split(' ').slice(1).join(' '),
          detected: false
        };
        
        this.saveStudentInfo();
        modal.remove();
        resolve(this.currentStudent);
      };
      
      modal.querySelector('#cancel-student-info').onclick = () => {
        modal.remove();
        resolve(null);
      };
    });
  }

  // Replace NAME and pronouns in template text
  processTemplate(templateText) {
    if (!templateText) return '';
    
    let processed = templateText;
    
    // Replace NAME with actual student name
    processed = processed.replace(/\bNAME\b/g, this.currentStudent.firstName || 'NAME');
    
    // Replace pronouns based on gender
    const pronounMap = this.pronouns[this.currentStudent.gender] || this.pronouns.male;
    
    Object.entries(pronounMap).forEach(([male, replacement]) => {
      const regex = new RegExp(`\\b${male}\\b`, 'g');
      processed = processed.replace(regex, replacement);
    });
    
    return processed;
  }

  // Save student info to storage
  async saveStudentInfo() {
    chrome.storage.sync.set({ 
      currentStudent: this.currentStudent,
      studentInfoTimestamp: Date.now()
    });
    
    // Update button appearance
    const btn = document.getElementById('seis-template-btn');
    if (btn) {
      btn.style.background = '#4CAF50'; // Green when info is set
      btn.title = `SEIS IEP Templates - ${this.currentStudent.firstName} (${this.currentStudent.gender})`;
    }
  }

  // Load stored student info
  async loadStoredStudentInfo() {
    return new Promise((resolve) => {
      chrome.storage.sync.get(['currentStudent', 'studentInfoTimestamp'], (result) => {
        if (result.currentStudent && result.studentInfoTimestamp) {
          // Check if info is from today (reset daily)
          const today = new Date().toDateString();
          const stored = new Date(result.studentInfoTimestamp).toDateString();
          
          if (today === stored) {
            this.currentStudent = result.currentStudent;
          }
        }
        resolve();
      });
    });
  }

  // Get current student info
  getCurrentStudent() {
    return this.currentStudent;
  }

  // Check if student info is set
  hasStudentInfo() {
    return !!(this.currentStudent.name && this.currentStudent.firstName);
  }
}

// Export for use in content script
if (typeof window !== 'undefined') {
  window.StudentDetector = StudentDetector;
}


