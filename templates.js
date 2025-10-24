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
  },
  
  // ===== PRESENT LEVELS PAGE =====
  "Present Levels": {
    male: {
      // Field: strengths (Strengths/Preferences/Interests)
      strengths: [
        {
          name: "Academic Strengths",
          template: "NAME demonstrates strengths in [SUBJECT AREAS]. He shows good effort and persistence when working on preferred tasks and responds well to positive reinforcement and encouragement."
        },
        {
          name: "Social/Behavioral Strengths", 
          template: "NAME is respectful to adults and peers, follows classroom routines, and demonstrates good attendance. He works well in both individual and small group settings."
        }
      ],
      
      // Field: concerns (Parent input and concerns relevant to educational progress)
      concerns: [
        {
          name: "Academic Concerns",
          template: "Areas of concern include [SUBJECT AREAS] where NAME performs below grade level expectations. He requires additional support and specialized instruction to access the general education curriculum."
        },
        {
          name: "Processing/Learning Concerns",
          template: "NAME demonstrates difficulties with [PROCESSING AREAS] which impact his ability to learn and demonstrate knowledge across academic areas. These processing challenges require accommodations and modifications."
        }
      ],
      
      // Field: communication (Communication Development)
      communication: [
        {
          name: "Bilingual - No Concerns",
          template: "NAME is bilingual, fluent in both Spanish and English. He is able to express himself at school when communicating with both peers and adults. There are no communication development concerns impeding academic progress."
        },
        {
          name: "English Only - No Concerns", 
          template: "NAME communicates effectively in English. He is able to express himself at school when communicating with both peers and adults. There are no communication development concerns impeding academic progress."
        },
        {
          name: "Communication Needs Support",
          template: "NAME demonstrates communication needs that require specialized instruction and support as outlined in this IEP."
        }
      ],
      
      // Field: fineMotor (Gross/Fine Motor Development)
      fineMotor: [
        {
          name: "Age-Appropriate Motor Skills",
          template: "NAME has age-appropriate gross and fine motor skills. He has neat and legible handwriting and is able to use school materials appropriately. He participates in PE without additional support. There are no concerns in this area related to academic progress."
        },
        {
          name: "Fine Motor Needs",
          template: "NAME demonstrates fine motor difficulties that impact his ability to complete written work and manipulate classroom materials. He requires specialized instruction and accommodations."
        },
        {
          name: "Gross Motor Needs",
          template: "NAME demonstrates gross motor difficulties that impact his participation in physical activities and navigation of the school environment. He requires specialized instruction and accommodations."
        }
      ],
      
      // Field: behavioral (Social Emotional/Behavioral)
      behavioral: [
        {
          name: "No Behavioral Concerns",
          template: "NAME is able to regulate his emotions while at school. He maintains a happy, upbeat demeanor and follows school-wide rules and expectations. Due to his social nature, he sometimes needs reminders in the classroom to stay on task; when redirected, NAME is respectful and receptive to corrective feedback."
        },
        {
          name: "Behavioral Support Needed",
          template: "NAME demonstrates social/emotional/behavioral needs that require specialized instruction and support as outlined in this IEP."
        }
      ],
      
      // Field: vocational (Vocational)
      vocational: [
        {
          name: "No Vocational Concerns",
          template: "NAME is able to follow his school schedule and keep track of his belongings without additional prompting or support. He is able to keep his desk space and materials organized. He has great attendance and arrives at school prepared for the day. There are no concerns in this area related to academic progress."
        },
        {
          name: "Vocational Support Needed",
          template: "NAME demonstrates vocational needs that require specialized instruction and support as outlined in this IEP."
        }
      ],
      
      // Field: selfHelp (Adaptive/Daily Living Skills)
      selfHelp: [
        {
          name: "No Adaptive Living Concerns",
          template: "NAME is able to navigate campus independently and take care of his independent daily needs. There are no concerns in this area related to academic progress."
        },
        {
          name: "Adaptive Living Support Needed",
          template: "NAME demonstrates adaptive/daily living skills needs that require specialized instruction and support as outlined in this IEP."
        }
      ],
      
      // Field: health (Health)
      health: [
        {
          name: "No Health Concerns",
          template: "NAME comes to school well-rested and ready to learn. Parents report that he is in good health."
        },
        {
          name: "Health Considerations",
          template: "NAME has health considerations that may impact his educational program. [SPECIFY HEALTH NEEDS AND ACCOMMODATIONS]."
        }
      ]
    },
    
    female: {
      // Field: strengths
      strengths: [
        {
          name: "Academic Strengths",
          template: "NAME demonstrates strengths in [SUBJECT AREAS]. She shows good effort and persistence when working on preferred tasks and responds well to positive reinforcement and encouragement."
        },
        {
          name: "Social/Behavioral Strengths",
          template: "NAME is respectful to adults and peers, follows classroom routines, and demonstrates good attendance. She works well in both individual and small group settings."
        }
      ],
      
      // Field: concerns
      concerns: [
        {
          name: "Academic Concerns",
          template: "Areas of concern include [SUBJECT AREAS] where NAME performs below grade level expectations. She requires additional support and specialized instruction to access the general education curriculum."
        },
        {
          name: "Processing/Learning Concerns",
          template: "NAME demonstrates difficulties with [PROCESSING AREAS] which impact her ability to learn and demonstrate knowledge across academic areas. These processing challenges require accommodations and modifications."
        }
      ],
      
      // Field: communication
      communication: [
        {
          name: "Bilingual - No Concerns",
          template: "NAME is bilingual, fluent in both Spanish and English. She is able to express herself at school when communicating with both peers and adults. There are no communication development concerns impeding academic progress."
        },
        {
          name: "English Only - No Concerns", 
          template: "NAME communicates effectively in English. She is able to express herself at school when communicating with both peers and adults. There are no communication development concerns impeding academic progress."
        },
        {
          name: "Communication Needs Support",
          template: "NAME demonstrates communication needs that require specialized instruction and support as outlined in this IEP."
        }
      ],
      
      // Field: fineMotor
      fineMotor: [
        {
          name: "Age-Appropriate Motor Skills",
          template: "NAME has age-appropriate gross and fine motor skills. She has neat and legible handwriting and is able to use school materials appropriately. She participates in PE without additional support. There are no concerns in this area related to academic progress."
        },
        {
          name: "Fine Motor Needs",
          template: "NAME demonstrates fine motor difficulties that impact her ability to complete written work and manipulate classroom materials. She requires specialized instruction and accommodations."
        },
        {
          name: "Gross Motor Needs",
          template: "NAME demonstrates gross motor difficulties that impact her participation in physical activities and navigation of the school environment. She requires specialized instruction and accommodations."
        }
      ],
      
      // Field: behavioral
      behavioral: [
        {
          name: "No Behavioral Concerns",
          template: "NAME is able to regulate her emotions while at school. She maintains a happy, upbeat demeanor and follows school-wide rules and expectations. Due to her social nature, she sometimes needs reminders in the classroom to stay on task; when redirected, NAME is respectful and receptive to corrective feedback."
        },
        {
          name: "Behavioral Support Needed",
          template: "NAME demonstrates social/emotional/behavioral needs that require specialized instruction and support as outlined in this IEP."
        }
      ],
      
      // Field: vocational
      vocational: [
        {
          name: "No Vocational Concerns",
          template: "NAME is able to follow her school schedule and keep track of her belongings without additional prompting or support. She is able to keep her desk space and materials organized. She has great attendance and arrives at school prepared for the day. There are no concerns in this area related to academic progress."
        },
        {
          name: "Vocational Support Needed",
          template: "NAME demonstrates vocational needs that require specialized instruction and support as outlined in this IEP."
        }
      ],
      
      // Field: selfHelp
      selfHelp: [
        {
          name: "No Adaptive Living Concerns",
          template: "NAME is able to navigate campus independently and take care of her independent daily needs. There are no concerns in this area related to academic progress."
        },
        {
          name: "Adaptive Living Support Needed",
          template: "NAME demonstrates adaptive/daily living skills needs that require specialized instruction and support as outlined in this IEP."
        }
      ],
      
      // Field: health
      health: [
        {
          name: "No Health Concerns",
          template: "NAME comes to school well-rested and ready to learn. Parents report that she is in good health."
        },
        {
          name: "Health Considerations",
          template: "NAME has health considerations that may impact her educational program. [SPECIFY HEALTH NEEDS AND ACCOMMODATIONS]."
        }
      ]
    }
  },
  
  // ===== SERVICES - OFFER OF FAPE PAGE =====
  "Services - Offer of FAPE": {
    male: {
      // Field: serviceOptionsConsidered (Service Options Considered by the IEP Team)
      serviceOptionsConsidered: [
        {
          name: "Complete Service Options Discussion",
          template: "General education classes in math and English\nCo-Teach classes in math and English\nResource classes in math and English\nDirective studies\nMental Health\nSpeech\nOT\n\nThe team discussed the options and determined that the appropriate placement for NAME is general education with RSP support to meet his individualized needs."
        }
      ],
      
      // Field: txtLreDesc (LRE Consideration)
      txtLreDesc: [
        {
          name: "Benefits vs. Harmful Effects",
          template: "The benefits of specialized academic instruction during study hall outweigh the negative effects, such as less access to typically developing peers."
        },
        {
          name: "Full LRE Consideration",
          template: "The team discussed the potential harmful effects to NAME, which include, but are not limited to, less exposure to Common Core curriculum and peer models, and determined that the possible benefits of specialized services, such as targeted small group instruction provided by [SERVICE/S] to address individualized needs, outweigh those potential harmful effects."
        },
        {
          name: "Simplified LRE Consideration",
          template: "The team discussed the potential harmful effects to NAME which include, but are not limited to, less exposure to common core curriculum and peer models and determined that the possible benefits of specialized services to address individualized needs outweigh those potential harmful effects."
        }
      ],
      
      // Educational Setting (FAPE) - if there's a field for this
      educationalSetting: [
        {
          name: "Specialized Academic Instruction Need",
          template: "NAME needs specialized academic instruction to access the general education curriculum, make progress, and receive educational benefit."
        },
        {
          name: "High School Transition Planning",
          template: "The team will meet with high school staff to determine NAME's needs when transitioning to high school."
        }
      ],
      
      // Field: transportationExplain (Transportation)
      transportationExplain: [
        {
          name: "No Transportation Needed",
          template: "NAME does not require special education transportation as all services are provided at his school of residence, and his disability does not impact his ability to get to school."
        }
      ],
      
      // Field: rationale (ESY Rationale)
      rationale: [
        {
          name: "No ESY Required",
          template: "NAME does not require ESY as he can recoup any lost skills in a timeline comparable to his general education peers."
        },
        {
          name: "No Regression/Good Recoupment",
          template: "NAME does not demonstrate significant regression after breaks longer than two weeks. Upon returning to school after summer, he has been able to recoup any lost learning within a reasonable amount of time and continue to make progress on his goals."
        }
      ],
      
      // Parent Information/Other
      parentInformation: [
        {
          name: "Quarterly Progress Reports",
          template: "Quarterly thru 8th grade and then every semester in high school"
        }
      ],
      
      // Transition to High School
      transitionHighSchool: [
        {
          name: "8th Grade Transition",
          template: "8th grade: Jepson SPED staff will meet with the appropriate high school staff to discuss NAME's transition to high school. There may also be an optional field trip for students to Vacaville High School in April or May to support the transition."
        },
        {
          name: "7th Grade Transition",
          template: "7th grade transition: There will be ongoing collaboration with teachers to support NAME's learning needs and ensure appropriate instructional and testing accommodations are in place."
        }
      ],
      
      // Field: Notes (Comments field for Services)
      Notes: [
        {
          name: "Standard FAPE Comments",
          template: "Minutes are averaged based on a typical weekly schedule and may change due to holidays, school events, and changes to the academic calendar."
        },
        {
          name: "Modified Schedule Comments",
          template: "Service delivery may be adjusted based on student needs, IEP team decisions, and school calendar modifications. Minutes are averaged based on a typical weekly schedule."
        },
        {
          name: "Consultation Model Comments", 
          template: "Services will be provided through consultation with general education staff. Minutes reflect collaborative planning and indirect service delivery."
        }
      ]
    },
    
    female: {
      // Field: serviceOptionsConsidered (Service Options Considered by the IEP Team)
      serviceOptionsConsidered: [
        {
          name: "Complete Service Options Discussion",
          template: "General education classes in math and English\nCo-Teach classes in math and English\nResource classes in math and English\nDirective studies\nMental Health\nSpeech\nOT\n\nThe team discussed the options and determined that the appropriate placement for NAME is general education with RSP support to meet her individualized needs."
        }
      ],
      
      // Field: txtLreDesc (LRE Consideration)
      txtLreDesc: [
        {
          name: "Benefits vs. Harmful Effects",
          template: "The benefits of specialized academic instruction during study hall outweigh the negative effects, such as less access to typically developing peers."
        },
        {
          name: "Full LRE Consideration",
          template: "The team discussed the potential harmful effects to NAME, which include, but are not limited to, less exposure to Common Core curriculum and peer models, and determined that the possible benefits of specialized services, such as targeted small group instruction provided by [SERVICE/S] to address individualized needs, outweigh those potential harmful effects."
        },
        {
          name: "Simplified LRE Consideration",
          template: "The team discussed the potential harmful effects to NAME which include, but are not limited to, less exposure to common core curriculum and peer models and determined that the possible benefits of specialized services to address individualized needs outweigh those potential harmful effects."
        }
      ],
      
      // Educational Setting (FAPE) - if there's a field for this
      educationalSetting: [
        {
          name: "Specialized Academic Instruction Need",
          template: "NAME needs specialized academic instruction to access the general education curriculum, make progress, and receive educational benefit."
        },
        {
          name: "High School Transition Planning",
          template: "The team will meet with high school staff to determine NAME's needs when transitioning to high school."
        }
      ],
      
      // Field: transportationExplain (Transportation)
      transportationExplain: [
        {
          name: "No Transportation Needed",
          template: "NAME does not require special education transportation as all services are provided at her school of residence, and her disability does not impact her ability to get to school."
        }
      ],
      
      // Field: rationale (ESY Rationale)
      rationale: [
        {
          name: "No ESY Required",
          template: "NAME does not require ESY as she can recoup any lost skills in a timeline comparable to her general education peers."
        },
        {
          name: "No Regression/Good Recoupment",
          template: "NAME does not demonstrate significant regression after breaks longer than two weeks. Upon returning to school after summer, she has been able to recoup any lost learning within a reasonable amount of time and continue to make progress on her goals."
        }
      ],
      
      // Parent Information/Other
      parentInformation: [
        {
          name: "Quarterly Progress Reports",
          template: "Quarterly thru 8th grade and then every semester in high school"
        }
      ],
      
      // Transition to High School
      transitionHighSchool: [
        {
          name: "8th Grade Transition",
          template: "8th grade: Jepson SPED staff will meet with the appropriate high school staff to discuss NAME's transition to high school. There may also be an optional field trip for students to Vacaville High School in April or May to support the transition."
        },
        {
          name: "7th Grade Transition",
          template: "7th grade transition: There will be ongoing collaboration with teachers to support NAME's learning needs and ensure appropriate instructional and testing accommodations are in place."
        }
      ],
      
      // Field: Notes (Comments field for Services)
      Notes: [
        {
          name: "Standard FAPE Comments",
          template: "Minutes are averaged based on a typical weekly schedule and may change due to holidays, school events, and changes to the academic calendar."
        },
        {
          name: "Modified Schedule Comments",
          template: "Service delivery may be adjusted based on student needs, IEP team decisions, and school calendar modifications. Minutes are averaged based on a typical weekly schedule."
        },
        {
          name: "Consultation Model Comments",
          template: "Services will be provided through consultation with general education staff. Minutes reflect collaborative planning and indirect service delivery."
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
