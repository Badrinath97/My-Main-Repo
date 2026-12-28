/**
 * Game Tracker service tests, run as the tracker user so sharing/CRUD apply.
 */
@IsTest
private class GameServiceTest {
  @TestSetup
  static void setup() {
    GameTestDataFactory.createTrackerUser(
      GameTestDataFactory.TEST_USER_LAST_NAME
    );
  }

  @IsTest
  static void createReadUpdateDelete() {
    System.runAs(GameTestDataFactory.getTrackerUser()) {
      GameData game = GameTestDataFactory.build('  Control  ');
      game.imageUrl = ' https://example.com/control.jpg ';
      game.actualCost = 1999.5;
      game.regularSalePrice = 799;
      game.lowestSalePrice = 399;
      GameData saved = GameService.saveGame(game);
      Assert.isNotNull(saved.id, 'Saved game should have an Id');
      Assert.areEqual('Control', saved.name, 'Name is trimmed');
      Assert.areEqual('https://example.com/control.jpg', saved.imageUrl);
      Assert.areEqual('Epic Games', saved.platform);
      Assert.areEqual(2015, saved.releaseYear);
      Assert.isTrue(saved.claimedFree);
      Assert.areEqual(1999.5, saved.actualCost);
      Assert.areEqual(799, saved.regularSalePrice);
      Assert.areEqual(399, saved.lowestSalePrice);

      saved.claimedFree = false;
      saved.lowestSalePrice = null;
      GameData updated = GameService.saveGame(saved);
      Assert.areEqual(saved.id, updated.id, 'Update keeps the same record');
      Assert.isFalse(updated.claimedFree);
      Assert.isNull(updated.lowestSalePrice, 'A price can be cleared');
      Assert.areEqual(1, GameService.getGames().size());

      GameService.deleteGame(saved.id);
      Assert.areEqual(0, GameService.getGames().size());
    }
  }

  @IsTest
  static void imageAndPricesAreOptional() {
    System.runAs(GameTestDataFactory.getTrackerUser()) {
      GameData saved = GameService.saveGame(
        GameTestDataFactory.build('Celeste')
      );
      Assert.isNull(saved.imageUrl);
      Assert.isNull(saved.actualCost);
      Assert.isNull(saved.regularSalePrice);
      Assert.isNull(saved.lowestSalePrice);
    }
  }

  @IsTest
  static void offersEveryPlatform() {
    List<String> platforms = GameService.getPlatforms();
    for (
      String platform : new List<String>{
        'Epic Games',
        'Amazon Luna',
        'GOG Games',
        'Microsoft Games',
        'Legacy Games'
      }
    ) {
      Assert.isTrue(platforms.contains(platform), platform + ' is offered');
    }
  }

  @IsTest
  static void rejectsInvalidGames() {
    System.runAs(GameTestDataFactory.getTrackerUser()) {
      assertRejected(null, 'No game was provided.');
      assertRejected(GameTestDataFactory.build(' '), 'Enter the game name.');
      assertRejected(
        GameTestDataFactory.build('x'.repeat(81)),
        'Keep the game name to 80 characters or fewer.'
      );

      GameData game = GameTestDataFactory.build('Control');
      game.platform = 'Nowhere';
      assertRejected(game, 'Choose a platform.');

      for (
        String url : new List<String>{
          'http://example.com/a.jpg',
          'https://example.com/a b.jpg'
        }
      ) {
        game = GameTestDataFactory.build('Control');
        game.imageUrl = url;
        assertRejected(
          game,
          'The image link must start with https:// and have no spaces.'
        );
      }
      game.imageUrl = 'https://example.com/' + 'x'.repeat(255);
      assertRejected(
        game,
        'The image link is too long (255 characters at most).'
      );

      String yearMessage = 'Enter a four-digit release year from 1950 up to this year.';
      for (
        Integer year : new List<Integer>{ null, 1949, Date.today().year() + 1 }
      ) {
        game = GameTestDataFactory.build('Control');
        game.releaseYear = year;
        assertRejected(game, yearMessage);
      }

      game = GameTestDataFactory.build('Control');
      game.actualCost = -1;
      assertRejected(game, 'Prices cannot be negative.');

      String orderMessage = 'The lowest sale price cannot be above the regular sale price, and neither can be above the actual cost.';
      game = GameTestDataFactory.build('Control');
      game.regularSalePrice = 300;
      game.lowestSalePrice = 400;
      assertRejected(game, orderMessage);
      game.regularSalePrice = null;
      game.actualCost = 300;
      assertRejected(game, orderMessage);
      game.lowestSalePrice = null;
      game.regularSalePrice = 400;
      assertRejected(game, orderMessage);
    }
  }

  @IsTest
  static void validationRulesGuardDirectEdits() {
    System.runAs(GameTestDataFactory.getTrackerUser()) {
      for (
        Game__c bad : new List<Game__c>{
          new Game__c(Release_Year__c = 'abcd'),
          new Game__c(
            Release_Year__c = '2015',
            Image_URL__c = 'http://example.com/a.jpg'
          ),
          new Game__c(
            Release_Year__c = String.valueOf(Date.today().year() + 1)
          ),
          new Game__c(Release_Year__c = '2015', Actual_Cost_INR__c = -1),
          new Game__c(
            Release_Year__c = '2015',
            Actual_Cost_INR__c = 100,
            Lowest_Sale_Price_INR__c = 200
          )
        }
      ) {
        bad.Name = 'Control';
        bad.Platform__c = 'Epic Games';
        Database.SaveResult result = Database.insert(
          bad,
          false,
          AccessLevel.USER_MODE
        );
        Assert.isFalse(result.isSuccess(), 'Should be rejected: ' + bad);
        Assert.areEqual(
          StatusCode.FIELD_CUSTOM_VALIDATION_EXCEPTION,
          result.getErrors()[0].getStatusCode()
        );
      }
    }
  }

  @IsTest
  static void otherUsersGamesAreOutOfReach() {
    User other = GameTestDataFactory.createTrackerUser('OtherGamer');
    GameData theirs;
    System.runAs(other) {
      theirs = GameService.saveGame(GameTestDataFactory.build('Control'));
    }
    System.runAs(GameTestDataFactory.getTrackerUser()) {
      Assert.areEqual(0, GameService.getGames().size());
      String message = 'Game not found or you do not have access to it.';
      assertRejected(theirs, message);
      try {
        GameService.deleteGame(theirs.id);
        Assert.fail('Deleting another user\'s game should fail');
      } catch (GameService.GameException e) {
        Assert.areEqual(message, e.getMessage());
      }
    }
  }

  private static void assertRejected(GameData game, String expected) {
    try {
      GameService.saveGame(game);
      Assert.fail('Expected: ' + expected);
    } catch (GameService.GameException e) {
      Assert.areEqual(expected, e.getMessage());
    }
  }
}
