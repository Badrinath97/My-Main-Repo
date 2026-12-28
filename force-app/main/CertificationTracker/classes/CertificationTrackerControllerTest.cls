/**
 * Controller tests: delegation works end to end and every failure reaches
 * the LWC as an AuraHandledException with a readable message.
 */
@IsTest
private class CertificationTrackerControllerTest {
  @TestSetup
  static void setup() {
    CertificationTestDataFactory.createTrackerUser();
  }

  @IsTest
  static void delegatesToTheService() {
    System.runAs(CertificationTestDataFactory.getTrackerUser()) {
      Assert.isFalse(
        CertificationTrackerController.getFormOptions().levels.isEmpty()
      );
      CertificationData saved = CertificationTrackerController.saveCertification(
        CertificationTestDataFactory.buildFree('AI Associate')
      );
      Assert.areEqual(
        1,
        CertificationTrackerController.getCertifications().size()
      );
      CertificationTrackerController.deleteCertification(saved.id);
      Assert.areEqual(
        0,
        CertificationTrackerController.getCertifications().size()
      );
    }
  }

  @IsTest
  static void failuresBecomeReadableAuraExceptions() {
    System.runAs(CertificationTestDataFactory.getTrackerUser()) {
      try {
        CertificationTrackerController.saveCertification(
          CertificationTestDataFactory.buildFree('')
        );
        Assert.fail('Blank name should fail');
      } catch (AuraHandledException e) {
        Assert.areEqual('Enter the certification name.', e.getMessage());
      }
      try {
        CertificationTrackerController.deleteCertification(null);
        Assert.fail('Missing Id should fail');
      } catch (AuraHandledException e) {
        Assert.areEqual(
          'Certification not found or you do not have access to it.',
          e.getMessage()
        );
      }
    }
  }

  @IsTest
  static void dmlErrorsShowOnlyTheRuleMessage() {
    Certification__c paidWithoutCost = new Certification__c(
      Name = 'Admin',
      Platform__c = 'Salesforce',
      Area_of_Expertise__c = 'Administration',
      Role__c = 'Administrator',
      Level__c = 'Professional',
      Earned_On__c = Date.today(),
      Cost_Type__c = 'Paid',
      Cost_USD__c = 200
    );
    // As the tracker user: field access comes from the permission set.
    System.runAs(CertificationTestDataFactory.getTrackerUser()) {
      try {
        insert as user paidWithoutCost;
        Assert.fail('Validation rule should require the rupee amount');
      } catch (DmlException e) {
        AuraHandledException aura = CertificationTrackerController.toAuraException(
          e
        );
        Assert.areEqual(
          'For a paid certification, enter the cost in US dollars and the amount you spent in rupees (on the To-do list the rupee amount is optional).',
          aura.getMessage()
        );
      }
    }
  }
}
