/**
 * Service layer for the Trailhead Tracker: copies the running user's public
 * Trailhead profile into Salesforce. One way only: nothing is sent back.
 */
public with sharing class TrailheadSyncService {
  private static final Integer MAX_TEXT = 255;
  private static TrailheadSelector selector = new TrailheadSelector();

  /** The saved copy, or null when no profile is connected yet. No callout. */
  public static TrailheadProfileData getProfile() {
    Trailhead_Profile__c profile = selector.selectMyProfile();
    return profile == null
      ? null
      : new TrailheadProfileData(profile, selector.selectAwards(profile.Id));
  }

  /**
   * Connects a profile, or switches to another one, and syncs it. Nothing is
   * saved when Trailhead cannot be read.
   */
  public static TrailheadProfileData connect(String profileLink) {
    String slug = slugFrom(profileLink);
    TrailheadApi.Snapshot snapshot = TrailheadApi.fetch(slug);
    save(selector.selectMyProfile(), slug, snapshot);
    return getProfile();
  }

  /**
   * Syncs the connected profile. When Trailhead cannot be read, the earlier
   * data stays and the reason is saved with it.
   */
  public static TrailheadProfileData sync() {
    Trailhead_Profile__c profile = selector.selectMyProfile();
    if (profile == null) {
      return null;
    }
    try {
      save(profile, profile.Name, TrailheadApi.fetch(profile.Name));
    } catch (TrailheadApi.TrailheadException e) {
      update as user new Trailhead_Profile__c(
        Id = profile.Id,
        Last_Sync_Error__c = e.getMessage().left(MAX_TEXT)
      );
    }
    return getProfile();
  }

  /** Accepts a full profile link or just its last part. */
  @TestVisible
  private static String slugFrom(String profileLink) {
    String slug = (profileLink ?? '')
      .trim()
      .replaceFirst('[?#].*$', '')
      .replaceFirst('/+$', '');
    if (slug.contains('/')) {
      slug = slug.substringAfterLast('/');
    }
    if (!Pattern.matches('[A-Za-z0-9_.\\-]{1,80}', slug)) {
      throw new TrailheadApi.TrailheadException(
        'Enter your Trailhead profile link, e.g. https://www.salesforce.com/trailblazer/your-name'
      );
    }
    return slug;
  }

  private static void save(
    Trailhead_Profile__c existing,
    String slug,
    TrailheadApi.Snapshot snapshot
  ) {
    TrailheadApi.Stats stats = snapshot.profile.trailheadStats;
    Trailhead_Profile__c profile = new Trailhead_Profile__c(
      Id = existing?.Id,
      Name = slug,
      Points__c = stats.earnedPointsSum,
      Badges__c = stats.earnedBadgesCount,
      Superbadges__c = stats.superbadgeCount,
      Trails__c = stats.completedTrailCount,
      Rank__c = stats.rank?.title?.left(80),
      Rank_Image_URL__c = httpsUrl(stats.rank?.imageUrl),
      Next_Rank__c = stats.nextRank?.title?.left(80),
      Next_Rank_Points__c = stats.nextRank?.requiredPointsSum,
      Next_Rank_Badges__c = stats.nextRank?.requiredBadgesCount,
      Skills__c = skillsJson(snapshot.profile.earnedSkills),
      Last_Synced__c = System.now(),
      Last_Sync_Error__c = null
    );
    // Saved before the awards are read: this locks the profile, so two syncs
    // at the same time cannot both add the same badge.
    upsert as user profile;

    Map<String, Trailhead_Award__c> savedByKey = new Map<String, Trailhead_Award__c>();
    for (Trailhead_Award__c award : selector.selectAwards(profile.Id)) {
      savedByKey.put(award.Award_Key__c, award);
    }
    if (existing != null && existing.Name != slug) {
      delete as user savedByKey.values();
      savedByKey.clear();
    }

    Map<String, Trailhead_Award__c> syncedByKey = new Map<String, Trailhead_Award__c>();
    Set<String> keysToKeep = new Set<String>();
    Integer position = 0;
    for (TrailheadApi.EarnedAward earned : snapshot.awards) {
      position++;
      String key = keyOf(profile.Id, earned.id);
      if (String.isBlank(earned.award?.title)) {
        // Earned, but Trailhead left the details out: keep what we have.
        keysToKeep.add(key);
        continue;
      }
      syncedByKey.put(
        key,
        new Trailhead_Award__c(
          Name = earned.award.title.left(80),
          Type__c = earned.award.type?.left(40),
          Image_URL__c = httpsUrl(earned.award.icon),
          Web_URL__c = httpsUrl(earned.award.content?.webUrl),
          Description__c = earned.award.content?.description?.left(MAX_TEXT),
          Sort_Order__c = position
        )
      );
    }
    List<TrailheadApi.Certification> certifications = snapshot.profile
      .credential
      ?.certifications;
    if (certifications != null) {
      for (TrailheadApi.Certification certification : certifications) {
        if (String.isBlank(certification.title)) {
          continue;
        }
        position++;
        // Trailhead gives certifications no Id, but a title appears only once.
        syncedByKey.put(
          keyOf(profile.Id, certification.title),
          new Trailhead_Award__c(
            Name = certification.title.left(80),
            Type__c = TrailheadAwardData.CERTIFICATION,
            Image_URL__c = httpsUrl(certification.logoUrl),
            Web_URL__c = httpsUrl(certification.infoUrl),
            Description__c = certification.publicDescription?.left(MAX_TEXT),
            Sort_Order__c = position,
            Earned_On__c = toDate(certification.dateCompleted),
            Maintenance_Due_On__c = toDate(certification.maintenanceDueDate),
            Status__c = certification.status?.title?.left(80),
            Product__c = certification.product?.left(80)
          )
        );
      }
    }

    List<Trailhead_Award__c> toInsert = new List<Trailhead_Award__c>();
    List<Trailhead_Award__c> toUpdate = new List<Trailhead_Award__c>();
    for (String key : syncedByKey.keySet()) {
      Trailhead_Award__c award = syncedByKey.get(key);
      Trailhead_Award__c saved = savedByKey.get(key);
      if (saved == null) {
        award.Award_Key__c = key;
        award.Trailhead_Profile__c = profile.Id;
        toInsert.add(award);
      } else {
        award.Id = saved.Id;
        toUpdate.add(award);
      }
    }
    List<Trailhead_Award__c> toDelete = new List<Trailhead_Award__c>();
    for (String key : savedByKey.keySet()) {
      Boolean unknown =
        keysToKeep.contains(key) ||
        (certifications == null &&
        savedByKey.get(key).Type__c == TrailheadAwardData.CERTIFICATION);
      if (!syncedByKey.containsKey(key) && !unknown) {
        toDelete.add(savedByKey.get(key));
      }
    }
    insert as user toInsert;
    update as user toUpdate;
    delete as user toDelete;
  }

  private static String keyOf(Id profileId, String awardId) {
    return (profileId + ':' + awardId).left(MAX_TEXT);
  }

  private static String skillsJson(List<TrailheadApi.EarnedSkill> earned) {
    List<TrailheadProfileData.Skill> skills = new List<TrailheadProfileData.Skill>();
    if (earned != null) {
      for (TrailheadApi.EarnedSkill item : earned) {
        if (item.skill?.name != null) {
          skills.add(
            new TrailheadProfileData.Skill(
              item.skill.name,
              item.earnedPointsSum
            )
          );
        }
      }
    }
    return JSON.serialize(skills);
  }

  /** Null unless it is an https link that fits a Url field. */
  private static String httpsUrl(String url) {
    return url != null &&
      url.startsWithIgnoreCase('https://') &&
      url.length() <= MAX_TEXT
      ? url
      : null;
  }

  /** "2026-7-4" (not zero-padded) to a Date; null for anything else. */
  private static Date toDate(String value) {
    if (value == null || !Pattern.matches('\\d{4}-\\d{1,2}-\\d{1,2}', value)) {
      return null;
    }
    List<String> parts = value.split('-');
    return Date.newInstance(
      Integer.valueOf(parts[0]),
      Integer.valueOf(parts[1]),
      Integer.valueOf(parts[2])
    );
  }
}
