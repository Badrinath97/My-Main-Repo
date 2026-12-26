/**
 * Allowing sites. SeeAllData is required by ConnectApi; the changes to the
 * named credentials are rolled back like any other test data.
 */
@IsTest(SeeAllData=true)
private class ImageSiteAccessTest {
  private static Set<String> sites() {
    Set<String> sites = new Set<String>();
    for (NamedCredential slot : ImageSiteSelector.slots()) {
      sites.add(slot.MasterLabel);
    }
    return sites;
  }

  @IsTest
  static void allowingASitePointsASlotAtIt() {
    Url address = new Url('https://one.image-downloader-test.com/a.png?w=1');
    Assert.isNull(ImageSiteAccess.endpointFor(address));

    ImageDownloaderController.allowSites(
      new List<String>{
        'One.image-downloader-test.com',
        'two.image-downloader-test.com'
      }
    );

    Assert.isTrue(
      sites()
        .containsAll(
          new List<String>{
            'one.image-downloader-test.com',
            'two.image-downloader-test.com'
          }
        ),
      String.valueOf(sites())
    );
    String endpoint = ImageSiteAccess.endpointFor(address);
    Assert.isTrue(endpoint.startsWith('callout:Image_Site_'), endpoint);
    Assert.isTrue(endpoint.endsWith('/a.png?w=1'), endpoint);
  }

  @IsTest
  static void aSlotStaysEnabledAndIsNotUsedTwice() {
    List<String> site = new List<String>{ 'one.image-downloader-test.com' };
    ImageDownloaderController.allowSites(site);
    Set<String> before = sites();
    ImageDownloaderController.allowSites(site);
    Assert.areEqual(before, sites());

    String slot = ImageSiteAccess.slotsByHost.get(site[0]);
    // calloutStatus can only be read from the serialized form.
    String saved = JSON.serialize(
      ConnectApi.NamedCredentials.getNamedCredential(slot)
    );
    Assert.isTrue(saved.contains('"calloutStatus":"Enabled"'), saved);
    Assert.isTrue(
      saved.contains('"calloutUrl":"https://one.image-downloader-test.com"'),
      saved
    );
  }

  @IsTest
  static void rejectsBadOrTooManySites() {
    Assert.areEqual(10, ImageSiteSelector.slots().size());
    List<String> many = new List<String>();
    for (Integer i = 0; i <= ImageSiteSelector.slots().size(); i++) {
      many.add('s' + i + '.image-downloader-test.com');
    }
    for (
      List<String> sites : new List<List<String>>{
        many,
        new List<String>{ '10.0.0.1' },
        new List<String>{ 'example.com/path' },
        new List<String>{ null }
      }
    ) {
      try {
        ImageDownloaderController.allowSites(sites);
        Assert.fail('Expected a failure for ' + sites);
      } catch (AuraHandledException e) {
        Assert.isTrue(
          e.getMessage().contains('Too many sites') ||
          e.getMessage().contains('public website'),
          e.getMessage()
        );
      }
    }
  }
}
