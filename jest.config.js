const { jestConfig } = require("@salesforce/sfdx-lwc-jest/config");

module.exports = {
  ...jestConfig,
  modulePathIgnorePatterns: ["<rootDir>/.localdevserver"],
  // CSS-only LWC modules (imported with @import 'c/...') have no .js file,
  // so point Jest at the stylesheet itself.
  moduleNameMapper: {
    ...jestConfig.moduleNameMapper,
    "^c/mediaTrackerStyles$":
      "<rootDir>/force-app/main/MediaTracker/lwc/mediaTrackerStyles/mediaTrackerStyles.css",
    "^c/expenseTrackerStyles$":
      "<rootDir>/force-app/main/ExpenseTracker/lwc/expenseTrackerStyles/expenseTrackerStyles.css",
    "^c/expenseTrackerDarkTheme$":
      "<rootDir>/force-app/main/ExpenseTracker/lwc/expenseTrackerDarkTheme/expenseTrackerDarkTheme.css",
    "^c/expenseTrackerDialogStyles$":
      "<rootDir>/force-app/main/ExpenseTracker/lwc/expenseTrackerDialogStyles/expenseTrackerDialogStyles.css",
    "^c/savingsTrackerStyles$":
      "<rootDir>/force-app/main/SavingsTracker/lwc/savingsTrackerStyles/savingsTrackerStyles.css",
    "^c/ageTrackerDialogStyles$":
      "<rootDir>/force-app/main/AgeTracker/lwc/ageTrackerDialogStyles/ageTrackerDialogStyles.css",
    "^c/leaveTrackerDialogStyles$":
      "<rootDir>/force-app/main/LeaveTracker/lwc/leaveTrackerDialogStyles/leaveTrackerDialogStyles.css",
    "^c/cycleTrackerDialogStyles$":
      "<rootDir>/force-app/main/CycleTracker/lwc/cycleTrackerDialogStyles/cycleTrackerDialogStyles.css",
    "^c/workTrackerDialogStyles$":
      "<rootDir>/force-app/main/WorkTracker/lwc/workTrackerDialogStyles/workTrackerDialogStyles.css",
    "^c/mysteryTrackerStyles$":
      "<rootDir>/force-app/main/MysteryTracker/lwc/mysteryTrackerStyles/mysteryTrackerStyles.css"
  }
};
