/**
 * Decides which websites can be called. Salesforce only allows callouts to
 * registered sites, so ten named credentials ("slots") are deployed and
 * pointed at a site when the user allows it. When all are taken, the one
 * changed longest ago is reused.
 *
 * Slots are updated, never created: a named credential created from Apex
 * starts with callouts disabled, and Apex cannot enable it.
 */
public with sharing class ImageSiteAccess {
  private static final String EXTERNAL_CREDENTIAL = 'Image_Downloader_Public';
  // The site is stored in the slot's label.
  private static final Integer MAX_LABEL = 80;
  // A public domain name: no IP address, port or single-word host.
  private static final Pattern PUBLIC_HOST = Pattern.compile(
    '([a-z0-9]([a-z0-9-]*[a-z0-9])?\\.)+(xn--[a-z0-9-]+|[a-z]{2,})'
  );

  public class SiteException extends Exception {
  }

  /** Slot name by host. */
  @TestVisible
  private static Map<String, String> slotsByHost {
    get {
      if (slotsByHost == null) {
        slotsByHost = new Map<String, String>();
        for (NamedCredential slot : ImageSiteSelector.slots()) {
          slotsByHost.put(slot.MasterLabel, slot.DeveloperName);
        }
      }
      return slotsByHost;
    }
    set;
  }

  /** The callout address for a URL, or null when its site is not allowed. */
  public static String endpointFor(Url address) {
    String slot = slotsByHost.get(address.getHost().toLowerCase());
    if (slot == null) {
      return null;
    }
    return 'callout:' + slot + address.getFile();
  }

  /** Needs permission to manage named credentials; Salesforce checks it. */
  public static void allow(List<String> sites) {
    Set<String> hosts = new Set<String>();
    for (String site : sites) {
      hosts.add(requirePublicHost(site));
    }
    List<NamedCredential> reusable = new List<NamedCredential>();
    for (NamedCredential slot : ImageSiteSelector.slots()) {
      // Already allowed, or listed in this request: leave that slot alone.
      if (!hosts.remove(slot.MasterLabel)) {
        reusable.add(slot);
      }
    }
    if (hosts.size() > reusable.size()) {
      throw new SiteException(
        'Too many sites at once. Allow at most ' + reusable.size() + '.'
      );
    }
    Integer next = 0;
    for (String host : hosts) {
      point(reusable[next++], host);
    }
    slotsByHost = null;
  }

  public static String requirePublicHost(String host) {
    String cleaned = host?.trim().toLowerCase();
    if (
      String.isBlank(cleaned) ||
      cleaned.length() > MAX_LABEL ||
      !PUBLIC_HOST.matcher(cleaned).matches()
    ) {
      throw new SiteException('Enter the address of a public website.');
    }
    return cleaned;
  }

  private static void point(NamedCredential slot, String host) {
    ConnectApi.NamedCredentialCalloutOptionsInput options = new ConnectApi.NamedCredentialCalloutOptionsInput();
    options.allowMergeFieldsInBody = false;
    options.allowMergeFieldsInHeader = false;
    options.generateAuthorizationHeader = false;

    ConnectApi.ExternalCredentialInput credential = new ConnectApi.ExternalCredentialInput();
    credential.developerName = EXTERNAL_CREDENTIAL;

    ConnectApi.NamedCredentialInput input = new ConnectApi.NamedCredentialInput();
    input.developerName = slot.DeveloperName;
    input.masterLabel = host;
    input.type = ConnectApi.NamedCredentialType.SecuredEndpoint;
    input.calloutUrl = 'https://' + host;
    input.calloutOptions = options;
    input.externalCredentials = new List<ConnectApi.ExternalCredentialInput>{
      credential
    };
    ConnectApi.NamedCredentials.updateNamedCredential(
      slot.DeveloperName,
      input
    );
  }
}
