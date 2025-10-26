// IEP Accommodation Templates
// Organized by type (Instruction/Assessment) and category

const IEP_ACCOMMODATIONS = {
  "Instruction": {
    "Environment": {
      "Preferential Seating": {
        description: "Preferential seating (near the point of instructions, near a positive peer, or an area with the least distractions)"
      },
      "Flexible Seating Arrangements": {
        description: "Flexible seating arrangements (e.g., near windows, low-traffic areas)"
      },
      "Access to Noise-Canceling Headphones": {
        description: "Access to noise-canceling headphones or a quiet space for focus"
      },
      "Use of Sensory Tools": {
        description: "Allow use of sensory tools (e.g., fidgets, stress balls) if they help regulate focus"
      }
    },
    "Materials & Tools": {
      "Use of Multiplication Chart and Calculator": {
        description: "Use of multiplication chart and calculator (when not assessing computational skills)"
      },
      "Access to Multiplication Chart and Number Line": {
        description: "Access to multiplication chart and number line as needed"
      },
      "Calculator for Computation Accuracy": {
        description: "Use of calculator to check for computation accuracy when calculations are not the primary focus of the assessment"
      },
      "Access to Notes or Cloze Notes": {
        description: "Access to notes or cloze notes"
      },
      "Graphic Organizer Checklist": {
        description: "Use of graphic organizer checklist for organizing larger writing assignments"
      },
      "Access to Word Bank": {
        description: "Access to word bank as needed"
      },
      "Access to Audiobooks": {
        description: "Access to audiobooks or other audio supports (teacher read aloud) for longer reading materials, as needed"
      }
    },
    "Directions & Instructions": {
      "Simplified Directions": {
        description: "Simplified, repeated, or rephrased directions as needed"
      },
      "Chunk Instructions": {
        description: '"Chunk" instructions/visual checklists as needed.'
      },
      "Check for Understanding": {
        description: "Check for understanding and work completion"
      }
    },
    "Assignment Modifications": {
      "Shortened Assignments": {
        description: "Shortened assignments: when appropriate and when they do not compromise the integrity of the learning objectives, ensuring the student can demonstrate understanding as determined by the teacher."
      },
      "Divide Larger Projects": {
        description: "Divide larger projects or assignments into manageable parts with incremental deadlines."
      }
    },
    "Time & Breaks": {
      "Extended Time on Assignments": {
        description: "Extended time on assignments (up to 2 weeks, not to exceed the grading period)"
      },
      "Allow for Short Breaks": {
        description: "Allow for short breaks"
      },
      "Allow for Breaks When Needed": {
        description: "Allow for breaks when needed"
      }
    },
    "Response Options": {
      "Alternative Formats": {
        description: "Option to use alternative formats (typing vs. handwriting)"
      }
    }
  },
  "Assessment": {
    "Setting": {
      "Separate Setting for Assessments": {
        description: "Separate setting for assessments (RSP room or other smaller setting)"
      },
      "Separate Setting - Student Discretion": {
        description: "Separate setting for assessments (RSP room or other smaller setting), student discretion"
      }
    },
    "Timing": {
      "Extended Time for Assessments": {
        description: "Extended time for assessments (time and a half)"
      },
      "Test Re-takes": {
        description: "Allow for test re-takes if the score is below average (less than 2 on a 4-point scale, less than 70%)"
      }
    },
    "Materials & Supports": {
      "Access to Student Generated Notes": {
        description: "Access to student generated notes"
      },
      "Access to Notes During Tests": {
        description: "Access to notes during tests when necessary"
      },
      "Calculator for Computation Accuracy": {
        description: "Use of calculator to check for computation accuracy when calculations are not the primary focus of the assessment"
      }
    },
    "Directions & Clarification": {
      "Directions Read, Clarified, or Simplified": {
        description: "Directions to be read, clarified, or simplified as needed"
      },
      "Simplify Math Instructions": {
        description: "Simplify instructions or allow verbal clarification of math assessment items"
      },
      "Clarify or Rephrase Directions": {
        description: "Option to clarify or rephrase directions for tests"
      }
    },
    "Assessment Modifications": {
      "Shortened Assessments": {
        description: "Shortened Assessments: (when appropriate and does not compromise the integrity of the learning objectives)"
      }
    },
    "Response Options": {
      "Alternative Formats": {
        description: "Option to use alternative formats (typing vs. handwriting)"
      }
    }
  }
};

// Make it available globally
if (typeof window !== 'undefined') {
  window.IEP_ACCOMMODATIONS = IEP_ACCOMMODATIONS;
}

