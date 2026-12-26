/**
 * Thin @AuraEnabled facade for the imageDownloader LWC. No business logic:
 * delegates and turns exceptions into readable AuraHandledExceptions.
 */
public with sharing class ImageDownloaderController {
  @AuraEnabled
  public static ImageFetchData fetchPage(String url) {
    try {
      return ImageFetchService.fetchPage(url);
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  @AuraEnabled
  public static ImageFetchData fetchImagePart(String url, Integer offset) {
    try {
      return ImageFetchService.fetchImagePart(url, offset);
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  /** Its own request: a callout cannot follow a setup change in the same one. */
  @AuraEnabled
  public static void allowSites(List<String> sites) {
    try {
      ImageSiteAccess.allow(sites);
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  private static AuraHandledException toAuraException(Exception e) {
    AuraHandledException auraException = new AuraHandledException(
      e.getMessage()
    );
    auraException.setMessage(e.getMessage());
    return auraException;
  }
}
