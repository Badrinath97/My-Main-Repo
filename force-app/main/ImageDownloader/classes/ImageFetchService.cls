/**
 * Fetches a web page, or one part of an image, from an allowed site. Images
 * come in parts because Apex can hold only 6 MB at a time.
 */
public with sharing class ImageFetchService {
  @TestVisible
  private static final Integer PART_BYTES = 1200000;
  // For sites that ignore the request for a part and send the whole image.
  @TestVisible
  private static Integer maxWholeBytes = 2000000;
  private static final Integer MAX_PAGE_CHARS = 2500000;
  private static final Integer MAX_REDIRECTS = 5;
  private static final Integer TIMEOUT_MS = 20000;
  private static final Set<Integer> REDIRECTS = new Set<Integer>{
    301,
    302,
    303,
    307,
    308
  };

  // Browsers accept these in an address; Apex does not. Encoding the braces
  // also means that an address cannot contain a merge field.
  private static final Map<String, String> ENCODED = new Map<String, String>{
    ' ' => '%20',
    '"' => '%22',
    '<' => '%3C',
    '>' => '%3E',
    '[' => '%5B',
    '\\' => '%5C',
    ']' => '%5D',
    '^' => '%5E',
    '`' => '%60',
    '{' => '%7B',
    '|' => '%7C',
    '}' => '%7D'
  };

  /** The site could not be used; the message is shown to the user. */
  public class FetchException extends Exception {
  }

  public static ImageFetchData fetchPage(String address) {
    Reply reply = send(
      address,
      new Map<String, String>{ 'Accept' => 'text/html,image/*;q=0.9,*/*;q=0.8' }
    );
    if (reply.response == null) {
      return reply.data;
    }
    requireStatus(reply, new Set<Integer>{ 200 });
    String contentType = headerOf(reply.response, 'Content-Type');
    reply.data.isImage =
      contentType?.toLowerCase().startsWith('image/') == true;
    if (!reply.data.isImage) {
      String html = reply.response.getBody();
      if (html != null && html.length() > MAX_PAGE_CHARS) {
        throw new FetchException('This page is too large to read.');
      }
      reply.data.html = html;
    }
    return reply.data;
  }

  public static ImageFetchData fetchImagePart(String address, Integer offset) {
    Integer start = offset == null ? 0 : offset;
    Reply reply = send(
      address,
      new Map<String, String>{
        'Accept' => 'image/*,*/*;q=0.8',
        'Range' => 'bytes=' +
        start +
        '-' +
        (start +
        PART_BYTES -
        1)
      }
    );
    if (reply.response == null) {
      return reply.data;
    }
    requireStatus(reply, new Set<Integer>{ 200, 206 });
    Blob part = reply.response.getBodyAsBlob();
    Boolean isWhole = reply.response.getStatusCode() == 200;
    if (isWhole && (start > 0 || part.size() > maxWholeBytes)) {
      throw new FetchException(
        'Too large: this site does not send images in parts.'
      );
    }
    reply.data.totalBytes = isWhole
      ? part.size()
      : totalOf(headerOf(reply.response, 'Content-Range'), start, part.size());
    reply.data.base64Data = EncodingUtil.base64Encode(part);
    return reply.data;
  }

  private class Reply {
    ImageFetchData data = new ImageFetchData();
    /** Null when the site is not allowed yet. */
    HttpResponse response;
  }

  /** Follows redirects itself, since each may lead to a site not allowed. */
  private static Reply send(String address, Map<String, String> headers) {
    Reply reply = new Reply();
    Url current = parse(null, address);
    for (Integer i = 0; i <= MAX_REDIRECTS; i++) {
      String host = ImageSiteAccess.requirePublicHost(current.getHost());
      String endpoint = ImageSiteAccess.endpointFor(current);
      if (endpoint == null) {
        reply.data.blockedSite = host;
        return reply;
      }
      HttpRequest request = new HttpRequest();
      request.setMethod('GET');
      request.setEndpoint(endpoint);
      request.setTimeout(TIMEOUT_MS);
      request.setHeader(
        'User-Agent',
        'Mozilla/5.0 (compatible; ImageDownloader/1.0)'
      );
      for (String name : headers.keySet()) {
        request.setHeader(name, headers.get(name));
      }
      HttpResponse response;
      try {
        response = new Http().send(request);
      } catch (CalloutException e) {
        throw new FetchException(
          'Could not reach ' + host + '. ' + e.getMessage()
        );
      }
      String location = headerOf(response, 'Location');
      if (
        !REDIRECTS.contains(response.getStatusCode()) ||
        String.isBlank(location)
      ) {
        reply.response = response;
        reply.data.url = current.toExternalForm();
        return reply;
      }
      current = parse(current, location);
    }
    throw new FetchException('This address redirects too many times.');
  }

  /** Always HTTPS, on the standard port and without a user name. */
  private static Url parse(Url base, String address) {
    String cleaned = address?.trim();
    for (String character : ENCODED.keySet()) {
      cleaned = cleaned?.replace(character, ENCODED.get(character));
    }
    Url parsed;
    try {
      parsed = base == null ? new Url(cleaned) : new Url(base, cleaned);
      if (parsed.getProtocol() == 'http') {
        parsed = new Url(
          parsed.toExternalForm().replaceFirst('(?i)^http:', 'https:')
        );
      }
    } catch (Exception e) {
      throw new FetchException('This is not a valid web address.');
    }
    if (
      parsed.getProtocol() != 'https' ||
      parsed.getUserInfo() != null ||
      !new Set<Integer>{ -1, 80, 443 }.contains(parsed.getPort())
    ) {
      throw new FetchException('This is not a valid web address.');
    }
    return parsed;
  }

  private static void requireStatus(Reply reply, Set<Integer> accepted) {
    Integer status = reply.response.getStatusCode();
    if (!accepted.contains(status)) {
      throw new FetchException(
        new Url(reply.data.url).getHost() +
          (status == 401 ||
            status == 403 ||
            status == 429
            ? ' refused the request (status '
            : ' did not send this address (status ') +
          status +
          ').'
      );
    }
  }

  /** getHeader() misses names a site sends in another letter case. */
  private static String headerOf(HttpResponse response, String name) {
    for (String key : response.getHeaderKeys()) {
      if (name.equalsIgnoreCase(key)) {
        return response.getHeader(key);
      }
    }
    return null;
  }

  /**
   * The total in "bytes 0-1199999/3400000". When it is missing, a part shorter
   * than requested must be the last one.
   */
  private static Integer totalOf(
    String contentRange,
    Integer start,
    Integer size
  ) {
    String total = contentRange?.substringAfterLast('/').trim();
    if (String.isBlank(total) || !total.isNumeric() || total.length() > 9) {
      if (size < PART_BYTES) {
        return start + size;
      }
      throw new FetchException('The site did not say how large the image is.');
    }
    return Integer.valueOf(total);
  }
}
