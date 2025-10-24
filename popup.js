// Popup script for SEIS IEP Template Assistant
document.addEventListener('DOMContentLoaded', function() {
  const maleRadio = document.getElementById('male-radio');
  const femaleRadio = document.getElementById('female-radio');
  const templateCount = document.getElementById('template-count');
  const clearTemplatesBtn = document.getElementById('clear-templates');
  const statusDiv = document.getElementById('status');

  // Load current settings
  loadSettings();
  updateTemplateCount();

  // Gender selection handlers
  maleRadio.addEventListener('change', function() {
    if (this.checked) {
      saveGender('male');
    }
  });

  femaleRadio.addEventListener('change', function() {
    if (this.checked) {
      saveGender('female');
    }
  });

  // Clear templates handler
  clearTemplatesBtn.addEventListener('click', function() {
    if (confirm('Are you sure you want to delete all custom templates? This cannot be undone.')) {
      chrome.storage.sync.set({ customTemplates: {} }, function() {
        showStatus('All custom templates cleared!', 'success');
        updateTemplateCount();
      });
    }
  });

  // Load current settings from storage
  function loadSettings() {
    chrome.storage.sync.get(['gender'], function(result) {
      const gender = result.gender || 'male';
      if (gender === 'male') {
        maleRadio.checked = true;
      } else {
        femaleRadio.checked = true;
      }
    });
  }

  // Save gender selection
  function saveGender(gender) {
    chrome.storage.sync.set({ gender: gender }, function() {
      showStatus(`Gender set to ${gender}`, 'success');
    });
  }

  // Update custom template count
  function updateTemplateCount() {
    chrome.storage.sync.get(['customTemplates'], function(result) {
      const customTemplates = result.customTemplates || {};
      const count = Object.keys(customTemplates).length;
      templateCount.textContent = `You have ${count} custom template${count !== 1 ? 's' : ''} saved.`;
    });
  }

  // Show status message
  function showStatus(message, type) {
    statusDiv.textContent = message;
    statusDiv.className = `status ${type}`;
    statusDiv.style.display = 'block';
    
    setTimeout(function() {
      statusDiv.style.display = 'none';
    }, 3000);
  }

  // Check if we're on a SEIS page
  chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
    const currentTab = tabs[0];
    const url = currentTab.url;
    
    if (!url.includes('seis') && !url.includes('localhost')) {
      showStatus('Navigate to a SEIS page to use templates', 'error');
    }
  });
});
