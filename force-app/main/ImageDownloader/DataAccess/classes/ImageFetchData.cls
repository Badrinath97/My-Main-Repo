/**
 * What one request to a website gave back. When blockedSite is set, that site
 * has not been allowed yet and nothing else is filled in.
 */
public inherited sharing class ImageFetchData {
  @AuraEnabled
  public String blockedSite;
  /** The address after redirects. */
  @AuraEnabled
  public String url;
  /** The page's HTML; empty when the address is an image. */
  @AuraEnabled
  public String html;
  @AuraEnabled
  public Boolean isImage;
  /** One part of an image. */
  @AuraEnabled
  public String base64Data;
  /** Size of the whole image, not of this part. */
  @AuraEnabled
  public Integer totalBytes;
}
