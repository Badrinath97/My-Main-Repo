/** Page and image requests: parts, redirects, blocked sites and failures. */
@IsTest
private class ImageFetchServiceTest {
  private class Site implements HttpCalloutMock {
    Integer status = 200;
    Map<String, String> headers = new Map<String, String>();
    Blob body = Blob.valueOf('<img src="a.png">');
    String redirectOnceTo;
    List<HttpRequest> requests = new List<HttpRequest>();

    public HttpResponse respond(HttpRequest request) {
      requests.add(request);
      HttpResponse response = new HttpResponse();
      if (redirectOnceTo != null) {
        response.setStatusCode(302);
        response.setHeader('Location', redirectOnceTo);
        redirectOnceTo = null;
        return response;
      }
      response.setStatusCode(status);
      for (String name : headers.keySet()) {
        response.setHeader(name, headers.get(name));
      }
      response.setBodyAsBlob(body);
      return response;
    }
  }

  private static Site mockSite() {
    ImageSiteAccess.slotsByHost = new Map<String, String>{
      'example.com' => 'Image_Site_01',
      'www.example.com' => 'Image_Site_02'
    };
    Site site = new Site();
    Test.setMock(HttpCalloutMock.class, site);
    return site;
  }

  private static void assertPageFails(String url, String expected) {
    try {
      ImageDownloaderController.fetchPage(url);
      Assert.fail('Expected a failure for ' + url);
    } catch (AuraHandledException e) {
      Assert.isTrue(e.getMessage().contains(expected), e.getMessage());
    }
  }

  private static void assertImageFails(Integer offset, String expected) {
    try {
      ImageDownloaderController.fetchImagePart(
        'https://example.com/a.png',
        offset
      );
      Assert.fail('Expected a failure');
    } catch (AuraHandledException e) {
      Assert.isTrue(e.getMessage().contains(expected), e.getMessage());
    }
  }

  @IsTest
  static void readsAPageThroughItsSlot() {
    Site site = mockSite();
    ImageFetchData page = ImageDownloaderController.fetchPage(
      'http://Example.com/shop?q={!x}'
    );
    Assert.areEqual('<img src="a.png">', page.html);
    Assert.isFalse(page.isImage);
    Assert.isNull(page.blockedSite);
    Assert.areEqual(
      'callout:Image_Site_01/shop?q=%7B!x%7D',
      site.requests[0].getEndpoint()
    );
  }

  @IsTest
  static void recognisesAnImageAddress() {
    Site site = mockSite();
    site.headers.put('content-type', 'image/png');
    ImageFetchData page = ImageDownloaderController.fetchPage(
      'https://example.com/a.png'
    );
    Assert.isTrue(page.isImage);
    Assert.isNull(page.html);
  }

  @IsTest
  static void reportsASiteThatIsNotAllowed() {
    Site site = mockSite();
    Assert.areEqual(
      'other.org',
      ImageDownloaderController.fetchPage('https://other.org/').blockedSite
    );
    Assert.areEqual(
      'cdn.other.org',
      ImageDownloaderController.fetchImagePart('https://cdn.other.org/a.png', 0)
        .blockedSite
    );
    Assert.areEqual(0, site.requests.size());
  }

  @IsTest
  static void followsRedirects() {
    Site site = mockSite();
    site.redirectOnceTo = 'http://www.example.com/home';
    Assert.areEqual(
      'https://www.example.com/home',
      ImageDownloaderController.fetchPage('https://example.com').url
    );
    site.redirectOnceTo = '/moved';
    Assert.areEqual(
      'https://example.com/moved',
      ImageDownloaderController.fetchPage('https://example.com/a/b').url
    );
    site.redirectOnceTo = 'https://other.org/';
    Assert.areEqual(
      'other.org',
      ImageDownloaderController.fetchPage('https://example.com').blockedSite
    );
    site.status = 301;
    site.headers.put('location', '/again');
    assertPageFails('https://example.com', 'too many times');
  }

  @IsTest
  static void rejectsAddressesThatAreNotPublicWebsites() {
    mockSite();
    assertPageFails('not a url', 'not a valid');
    assertPageFails(null, 'not a valid');
    assertPageFails('ftp://example.com/a', 'not a valid');
    assertPageFails('https://me@example.com/', 'not a valid');
    assertPageFails('https://example.com:8443/', 'not a valid');
    assertPageFails('https://127.0.0.1/', 'public website');
    assertPageFails('https://localhost/', 'public website');
  }

  @IsTest
  static void explainsFailedRequests() {
    Site site = mockSite();
    site.status = 403;
    assertPageFails('https://example.com/', 'refused the request (status 403)');
    site.status = 404;
    assertImageFails(0, 'did not send this address (status 404)');
  }

  @IsTest
  static void readsAnImageInParts() {
    Site site = mockSite();
    site.status = 206;
    site.body = Blob.valueOf('part');
    // Lower case, as many sites send it.
    site.headers.put('content-range', 'bytes 1200000-1200003/1200004');
    ImageFetchData part = ImageDownloaderController.fetchImagePart(
      'https://example.com/a.png',
      ImageFetchService.PART_BYTES
    );
    Assert.areEqual(1200004, part.totalBytes);
    Assert.areEqual(
      'part',
      EncodingUtil.base64Decode(part.base64Data).toString()
    );
    Assert.areEqual(
      'bytes=1200000-2399999',
      site.requests[0].getHeader('Range')
    );
  }

  @IsTest
  static void copesWithoutATotal() {
    Site site = mockSite();
    site.status = 206;
    site.body = Blob.valueOf('part');
    site.headers.put('content-range', 'bytes 0-3/*');
    Assert.areEqual(
      4,
      ImageDownloaderController.fetchImagePart('https://example.com/a.png', 0)
        .totalBytes
    );
    // A full part may have more after it, so its size cannot be guessed.
    site.headers.clear();
    site.body = Blob.valueOf('x'.repeat(ImageFetchService.PART_BYTES));
    assertImageFails(0, 'how large');
  }

  @IsTest
  static void handlesSitesThatIgnoreParts() {
    Site site = mockSite();
    site.body = Blob.valueOf('whole');
    Assert.areEqual(
      5,
      ImageDownloaderController.fetchImagePart(
          'https://example.com/a.png',
          null
        )
        .totalBytes
    );
    assertImageFails(10, 'Too large');
    ImageFetchService.maxWholeBytes = 4;
    assertImageFails(0, 'Too large');
  }
}
