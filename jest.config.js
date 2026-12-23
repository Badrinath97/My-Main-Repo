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
    "^c/savingsTrackerStyles$":
      "<rootDir>/force-app/main/SavingsTracker/lwc/savingsTrackerStyles/savingsTrackerStyles.css",
    "^c/ageTrackerDialogStyles$":
      "<rootDir>/force-app/main/AgeTracker/lwc/ageTrackerDialogStyles/ageTrackerDialogStyles.css"
  }
};
