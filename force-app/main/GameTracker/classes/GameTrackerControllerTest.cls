/**
 * Controller tests: delegation works end to end and every failure reaches
 * the LWC as an AuraHandledException with a readable message.
 */
@IsTest
private class GameTrackerControllerTest {
  @TestSetup
  static void setup() {
    GameTestDataFactory.createTrackerUser(
      GameTestDataFactory.TEST_USER_LAST_NAME
    );
  }

  @IsTest
  static void delegatesToTheService() {
    System.runAs(GameTestDataFactory.getTrackerUser()) {
      Assert.isFalse(GameTrackerController.getPlatforms().isEmpty());
      GameData saved = GameTrackerController.saveGame(
        GameTestDataFactory.build('Control')
      );
      Assert.areEqual(1, GameTrackerController.getGames().size());
      GameTrackerController.deleteGame(saved.id);
      Assert.areEqual(0, GameTrackerController.getGames().size());
    }
  }

  @IsTest
  static void failuresBecomeReadableAuraExceptions() {
    System.runAs(GameTestDataFactory.getTrackerUser()) {
      try {
        GameTrackerController.saveGame(GameTestDataFactory.build(''));
        Assert.fail('Blank name should fail');
      } catch (AuraHandledException e) {
        Assert.areEqual('Enter the game name.', e.getMessage());
      }
      try {
        GameTrackerController.deleteGame(null);
        Assert.fail('Missing Id should fail');
      } catch (AuraHandledException e) {
        Assert.areEqual(
          'Game not found or you do not have access to it.',
          e.getMessage()
        );
      }
    }
  }

  @IsTest
  static void dmlErrorsShowOnlyTheRuleMessage() {
    System.runAs(GameTestDataFactory.getTrackerUser()) {
      try {
        insert as user new Game__c(
          Name = 'Control',
          Platform__c = 'Epic Games',
          Release_Year__c = 'abcd'
        );
        Assert.fail('Validation rule should reject the year');
      } catch (DmlException e) {
        Assert.areEqual(
          'Enter a four-digit release year from 1950 up to this year.',
          GameTrackerController.toAuraException(e).getMessage()
        );
      }
    }
  }
}
