// SEIS IEP Templates organized by pages and specific field names
const IEP_TEMPLATES = {
  
  // ===== SPECIAL FACTORS PAGE =====
  "Special Factors": {
    male: {
      // Field: assistiveDevice
      assistiveDevice: [
        {
          name: "No Assistive Technology Needed",
          template: "NAME does not require assistive technology in order to access his education."
        },
        {
          name: "Assistive Technology Required", 
          template: "NAME requires the following assistive technology devices and/or services: [SPECIFY DEVICES/SERVICES]."
        }
      ],
      
      // Field: consideredDevices
      consideredDevices: [
        {
          name: "No Low Incidence Services",
          template: "NAME does not require low incidence services, equipment and/or materials to meet educational goals."
        },
        {
          name: "Low Incidence Services Required",
          template: "NAME requires the following low incidence services, equipment and/or materials: [SPECIFY SERVICES/EQUIPMENT]."
        }
      ],
      
      // Field: considerBlind
      considerBlind: [
        {
          name: "Not Visually Impaired",
          template: "NAME is not blind or visually impaired."
        },
        {
          name: "Visually Impaired - Services Needed",
          template: "NAME is blind or visually impaired and requires specialized services including: [SPECIFY SERVICES]."
        }
      ],
      
      // Field: considerDeaf
      considerDeaf: [
        {
          name: "Not Hearing Impaired", 
          template: "NAME is not deaf or hard of hearing."
        },
        {
          name: "Hearing Impaired - Services Needed",
          template: "NAME is deaf or hard of hearing and requires specialized services including: [SPECIFY SERVICES]."
        }
      ],
      
      // Field: describeImpedesLearning
      describeImpedesLearning: [
        {
          name: "No Behavioral Concerns",
          template: "NAME is able to regulate his behavior in both the general education and small group settings."
        },
        {
          name: "Behavior Impedes Learning",
          template: "NAME demonstrates behaviors that impede his learning or that of others and requires behavioral interventions and supports as outlined in this IEP."
        }
      ]
    },
    
    female: {
      // Field: assistiveDevice
      assistiveDevice: [
        {
          name: "No Assistive Technology Needed",
          template: "NAME does not require assistive technology in order to access her education."
        },
        {
          name: "Assistive Technology Required",
          template: "NAME requires the following assistive technology devices and/or services: [SPECIFY DEVICES/SERVICES]."
        }
      ],
      
      // Field: consideredDevices
      consideredDevices: [
        {
          name: "No Low Incidence Services",
          template: "NAME does not require low incidence services, equipment and/or materials to meet educational goals."
        },
        {
          name: "Low Incidence Services Required",
          template: "NAME requires the following low incidence services, equipment and/or materials: [SPECIFY SERVICES/EQUIPMENT]."
        }
      ],
      
      // Field: considerBlind
      considerBlind: [
        {
          name: "Not Visually Impaired",
          template: "NAME is not blind or visually impaired."
        },
        {
          name: "Visually Impaired - Services Needed", 
          template: "NAME is blind or visually impaired and requires specialized services including: [SPECIFY SERVICES]."
        }
      ],
      
      // Field: considerDeaf
      considerDeaf: [
        {
          name: "Not Hearing Impaired",
          template: "NAME is not deaf or hard of hearing."
        },
        {
          name: "Hearing Impaired - Services Needed",
          template: "NAME is deaf or hard of hearing and requires specialized services including: [SPECIFY SERVICES]."
        }
      ],
      
      // Field: describeImpedesLearning
      describeImpedesLearning: [
        {
          name: "No Behavioral Concerns",
          template: "NAME is able to regulate her behavior in both the general education and small group settings."
        },
        {
          name: "Behavior Impedes Learning",
          template: "NAME demonstrates behaviors that impede her learning or that of others and requires behavioral interventions and supports as outlined in this IEP."
        }
      ]
    }
  }
};

// Function to get field-specific templates
function getFieldTemplates(page, gender, fieldName) {
  return IEP_TEMPLATES[page]?.[gender]?.[fieldName] || [];
}

// Legacy function for backward compatibility
function getTemplate(gender, section) {
  if (section === "Special Factors") {
    return gender === "male" ? 
      "NAME does not require assistive technology in order to access his education.\nNAME is not blind or visually impaired.\nNAME is not deaf or hard of hearing." :
      "NAME does not require assistive technology in order to access her education.\nNAME is not blind or visually impaired.\nNAME is not deaf or hard of hearing.";
  }
  return '';
}

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { IEP_TEMPLATES, getTemplate, getFieldTemplates };
}
