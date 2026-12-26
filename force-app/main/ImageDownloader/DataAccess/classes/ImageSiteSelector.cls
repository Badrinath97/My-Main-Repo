/**
 * Reads the site slots: the Image_Site_* named credentials. System mode,
 * because named credentials are setup records that most users cannot query.
 * The label holds the site: Endpoint is always empty for this kind of credential.
 */
public inherited sharing class ImageSiteSelector {
  /** Least recently changed first. */
  public static List<NamedCredential> slots() {
    return [
      SELECT DeveloperName, MasterLabel
      FROM NamedCredential
      WHERE DeveloperName LIKE 'Image_Site_%'
      WITH SYSTEM_MODE
      ORDER BY LastModifiedDate, DeveloperName
    ];
  }
}
