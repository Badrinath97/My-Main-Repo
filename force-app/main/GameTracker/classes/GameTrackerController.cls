/**
 * Thin @AuraEnabled facade for the gameTracker LWC. No business logic:
 * delegates to GameService and turns exceptions into readable
 * AuraHandledExceptions (an uncaught one reaches the LWC as a generic
 * "An internal server error has occurred").
 */
public with sharing class GameTrackerController {
  /** Platform choices. Picklist values rarely change, so cacheable. */
  @AuraEnabled(cacheable=true)
  public static List<String> getPlatforms() {
    try {
      return GameService.getPlatforms();
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  /** The running user's games. Not cacheable: refreshed after every save/delete. */
  @AuraEnabled
  public static List<GameData> getGames() {
    try {
      return GameService.getGames();
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  @AuraEnabled
  public static GameData saveGame(GameData game) {
    try {
      return GameService.saveGame(game);
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  @AuraEnabled
  public static void deleteGame(Id recordId) {
    try {
      GameService.deleteGame(recordId);
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  /** DML errors use getDmlMessage(0) so the user sees just the rule's text. */
  @TestVisible
  private static AuraHandledException toAuraException(Exception e) {
    String message = e instanceof DmlException
      ? ((DmlException) e).getDmlMessage(0)
      : e.getMessage();
    AuraHandledException auraException = new AuraHandledException(message);
    auraException.setMessage(message);
    return auraException;
  }
}
