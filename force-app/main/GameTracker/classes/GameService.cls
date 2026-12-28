/**
 * Service layer for the Game Tracker: reads, validates and saves games.
 * No SOQL (see GameSelector) and nothing UI-specific.
 */
public with sharing class GameService {
  private static final Integer FIRST_YEAR = 1950;

  private static GameSelector selector = new GameSelector();

  /** Business-rule failures; the message is shown to the user as is. */
  public class GameException extends Exception {
  }

  /** The running user's games, most recently added first. */
  public static List<GameData> getGames() {
    List<GameData> result = new List<GameData>();
    for (Game__c rec : selector.selectMine()) {
      result.add(new GameData(rec));
    }
    return result;
  }

  /**
   * The platforms offered in the form, read from the picklist so a value
   * added in Setup appears without a code change.
   */
  public static List<String> getPlatforms() {
    List<String> result = new List<String>();
    for (
      Schema.PicklistEntry entry : Game__c.Platform__c.getDescribe()
        .getPicklistValues()
    ) {
      if (entry.isActive()) {
        result.add(entry.getValue());
      }
    }
    return result;
  }

  /**
   * Creates or updates a game. Checked here (as well as by the required
   * fields and validation rules) so the user gets one clear message instead
   * of a generic DML error.
   */
  public static GameData saveGame(GameData game) {
    if (game == null) {
      throw new GameException('No game was provided.');
    }
    if (String.isBlank(game.name)) {
      throw new GameException('Enter the game name.');
    }
    if (game.name.trim().length() > 80) {
      throw new GameException('Keep the game name to 80 characters or fewer.');
    }
    requireImageUrl(game.imageUrl);
    if (!getPlatforms().contains(game.platform)) {
      throw new GameException('Choose a platform.');
    }
    if (
      game.releaseYear == null ||
      game.releaseYear < FIRST_YEAR ||
      game.releaseYear > Date.today().year()
    ) {
      throw new GameException(
        'Enter a four-digit release year from 1950 up to this year.'
      );
    }
    if (
      isAbove(0, game.actualCost) ||
      isAbove(0, game.regularSalePrice) ||
      isAbove(0, game.lowestSalePrice)
    ) {
      throw new GameException('Prices cannot be negative.');
    }
    if (
      isAbove(game.lowestSalePrice, game.regularSalePrice) ||
      isAbove(game.lowestSalePrice, game.actualCost) ||
      isAbove(game.regularSalePrice, game.actualCost)
    ) {
      throw new GameException(
        'The lowest sale price cannot be above the regular sale price, and neither can be above the actual cost.'
      );
    }
    if (game.id != null) {
      requireGame(game.id); // ownership check
    }
    Game__c rec = game.toRecord();
    upsert as user rec;
    return new GameData(requireGame(rec.Id));
  }

  /** Deletes one of the running user's games. */
  public static void deleteGame(Id recordId) {
    delete as user requireGame(recordId);
  }

  /** The running user's record, or an exception; another user's Id reads as "not found". */
  private static Game__c requireGame(Id recordId) {
    Game__c rec = selector.selectById(recordId);
    if (rec == null) {
      throw new GameException(
        'Game not found or you do not have access to it.'
      );
    }
    return rec;
  }

  /**
   * The image link is optional. When given it must be https (Lightning
   * blocks http images on an https page) and fit the 255-character field.
   */
  private static void requireImageUrl(String url) {
    if (String.isBlank(url)) {
      return;
    }
    String trimmed = url.trim();
    if (
      !trimmed.toLowerCase().startsWith('https://') ||
      trimmed.containsWhitespace()
    ) {
      throw new GameException(
        'The image link must start with https:// and have no spaces.'
      );
    }
    if (trimmed.length() > 255) {
      throw new GameException(
        'The image link is too long (255 characters at most).'
      );
    }
  }

  /** True when both prices are known and the first is the higher one. */
  private static Boolean isAbove(Decimal price, Decimal ceiling) {
    return price != null && ceiling != null && price > ceiling;
  }
}
