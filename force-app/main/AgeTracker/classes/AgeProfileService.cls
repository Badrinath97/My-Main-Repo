/**
 * Service layer for the Age Tracker: reads, validates and saves people.
 * No SOQL (see AgeProfileSelector) and nothing UI-specific.
 *
 * The age and the relation name are worked out in the LWC (see
 * AgeProfileData for why). This class owns the family links instead:
 *  - every link must point to one of the user's own people, never to the
 *    person themselves, and never make someone their own ancestor;
 *  - a father must not be saved as female, a mother not as male;
 *  - the spouse link is kept on both records;
 *  - childIds (when sent) become exactly the people whose father / mother
 *    is this person, so a grandparent can be added by ticking their children.
 */
public with sharing class AgeProfileService {
  @TestVisible
  private static AgeProfileSelector selector = new AgeProfileSelector();

  private static final String MALE = 'Male';
  private static final String FEMALE = 'Female';
  // Stands in for the Id of a person being created, in the ancestor check.
  private static final String NEW_KEY = 'new';

  /** Business-rule failures; the message is shown to the user as is. */
  public class AgeProfileException extends Exception {
  }

  /** The running user's people, by name. */
  public static List<AgeProfileData> getProfiles() {
    List<AgeProfileData> result = new List<AgeProfileData>();
    for (Age_Profile__c rec : selector.selectMine()) {
      result.add(new AgeProfileData(rec));
    }
    return result;
  }

  /**
   * Relationship__c values offered in the form, in picklist order. Read from
   * the field so adding a value in Setup needs no code change.
   */
  public static List<RelationshipOption> getRelationships() {
    List<RelationshipOption> result = new List<RelationshipOption>();
    for (
      Schema.PicklistEntry entry : Age_Profile__c.Relationship__c.getDescribe()
        .getPicklistValues()
    ) {
      if (entry.isActive()) {
        result.add(new RelationshipOption(entry.getLabel(), entry.getValue()));
      }
    }
    return result;
  }

  /**
   * Creates or updates a person, then keeps the other side of their family
   * links in step. Checked here (as well as by the required fields and
   * validation rules) so the user gets one clear message instead of a
   * generic DML error.
   */
  public static AgeProfileData saveProfile(AgeProfileData profile) {
    validateFields(profile);
    Map<Id, Age_Profile__c> mine = new Map<Id, Age_Profile__c>(
      selector.selectMine()
    );
    Age_Profile__c previous = null;
    if (profile.id != null) {
      previous = mine.get(profile.id);
      if (previous == null) {
        throw new AgeProfileException(
          'Person not found or you do not have access to them.'
        );
      }
    }
    validateLinks(profile, mine);

    Age_Profile__c rec = profile.toRecord();
    upsert as user rec;

    Map<Id, Age_Profile__c> updates = new Map<Id, Age_Profile__c>();
    syncSpouse(rec, previous, mine, updates);
    if (profile.childIds != null) {
      syncChildren(rec, new Set<Id>(profile.childIds), mine, updates);
    }
    if (!updates.isEmpty()) {
      update as user updates.values();
    }
    return new AgeProfileData(requireProfile(rec.Id));
  }

  /** Deletes one of the running user's people; links to them clear themselves (SetNull). */
  public static void deleteProfile(Id recordId) {
    delete as user requireProfile(recordId);
  }

  // ------------------------------------------------------------ validation

  private static void validateFields(AgeProfileData profile) {
    if (profile == null) {
      throw new AgeProfileException('No person was provided.');
    }
    if (String.isBlank(profile.name)) {
      throw new AgeProfileException('Enter whose birthday this is.');
    }
    // The date of birth is optional: family can be added before it is known.
    // Date.today() is in the user's time zone, like the validation rule.
    if (profile.birthDate != null && profile.birthDate > Date.today()) {
      throw new AgeProfileException('Date of birth cannot be in the future.');
    }
    // The date of death is optional too, and ignored unless deceased.
    if (profile.deceased == true && profile.deathDate != null) {
      if (profile.deathDate > Date.today()) {
        throw new AgeProfileException('Date of death cannot be in the future.');
      }
      if (profile.birthDate != null && profile.deathDate < profile.birthDate) {
        throw new AgeProfileException(
          'Date of death cannot be before the date of birth.'
        );
      }
    }
    if (!isRelationship(profile.relationship)) {
      throw new AgeProfileException(
        'Choose how this person is related to you.'
      );
    }
    if (
      String.isNotBlank(profile.gender) &&
      profile.gender != MALE &&
      profile.gender != FEMALE
    ) {
      throw new AgeProfileException('Choose Male or Female.');
    }
  }

  private static void validateLinks(
    AgeProfileData profile,
    Map<Id, Age_Profile__c> mine
  ) {
    Age_Profile__c father = requireLinked(profile, profile.fatherId, mine);
    Age_Profile__c mother = requireLinked(profile, profile.motherId, mine);
    requireLinked(profile, profile.spouseId, mine);

    if (father != null && father.Id == profile.motherId) {
      throw new AgeProfileException(
        'Father and mother must be different people.'
      );
    }
    if (father != null && father.Gender__c == FEMALE) {
      throw new AgeProfileException(
        father.Name + ' is saved as female, so cannot be the father.'
      );
    }
    if (mother != null && mother.Gender__c == MALE) {
      throw new AgeProfileException(
        mother.Name + ' is saved as male, so cannot be the mother.'
      );
    }

    if (profile.childIds != null && !profile.childIds.isEmpty()) {
      if (profile.gender != MALE && profile.gender != FEMALE) {
        throw new AgeProfileException(
          'Choose Male or Female to link children.'
        );
      }
      for (Id childId : profile.childIds) {
        Age_Profile__c child = requireLinked(profile, childId, mine);
        if (
          childId == profile.fatherId ||
          childId == profile.motherId ||
          childId == profile.spouseId
        ) {
          throw new AgeProfileException(
            child.Name + ' cannot be both a child and a parent or spouse.'
          );
        }
      }
    }
    if (hasAncestorLoop(profile, mine)) {
      throw new AgeProfileException(
        'These links would make someone their own ancestor. Check the father, mother and children.'
      );
    }
  }

  /** The linked person, null for no link, or an exception if it is not usable. */
  private static Age_Profile__c requireLinked(
    AgeProfileData profile,
    Id linkedId,
    Map<Id, Age_Profile__c> mine
  ) {
    if (linkedId == null) {
      return null;
    }
    if (linkedId == profile.id) {
      throw new AgeProfileException('A person cannot be linked to themselves.');
    }
    Age_Profile__c linked = mine.get(linkedId);
    if (linked == null) {
      throw new AgeProfileException(
        'A linked person was not found or you do not have access to them.'
      );
    }
    return linked;
  }

  /**
   * True when, after this save, someone would be their own ancestor. The
   * parent links are rebuilt in memory with this person's new father,
   * mother and children applied, then each person's ancestors are walked.
   */
  private static Boolean hasAncestorLoop(
    AgeProfileData profile,
    Map<Id, Age_Profile__c> mine
  ) {
    String self = profile.id != null ? (String) profile.id : NEW_KEY;
    Map<String, Set<String>> parentsOf = new Map<String, Set<String>>();
    for (Age_Profile__c p : mine.values()) {
      Set<String> parents = new Set<String>();
      for (Id parentId : new List<Id>{ p.Father__c, p.Mother__c }) {
        if (parentId != null && (String) parentId != self) {
          parents.add(parentId);
        }
      }
      parentsOf.put(p.Id, parents);
    }
    Set<String> ownParents = new Set<String>();
    for (Id parentId : new List<Id>{ profile.fatherId, profile.motherId }) {
      if (parentId != null) {
        ownParents.add(parentId);
      }
    }
    parentsOf.put(self, ownParents);
    // Children: links to this person are kept only for the ticked ones.
    if (profile.childIds != null) {
      for (Id childId : profile.childIds) {
        parentsOf.get(childId)?.add(self);
      }
    } else if (profile.id != null) {
      // Existing person: their current children stay (a new one has none;
      // matching on a null Id would wrongly pick everyone without a parent).
      for (Age_Profile__c p : mine.values()) {
        if (p.Father__c == profile.id || p.Mother__c == profile.id) {
          parentsOf.get(p.Id).add(self);
        }
      }
    }
    // Walk up from this person: reaching them again is a loop. Every new
    // link involves this person, so a loop must pass through them.
    Set<String> seen = new Set<String>();
    List<String> stack = new List<String>(parentsOf.get(self));
    while (!stack.isEmpty()) {
      String current = stack.remove(stack.size() - 1);
      if (current == self) {
        return true;
      }
      if (seen.add(current) && parentsOf.containsKey(current)) {
        stack.addAll(parentsOf.get(current));
      }
    }
    return false;
  }

  // ----------------------------------------------------------------- sync

  /**
   * Mirrors the spouse link: the new spouse points back to this person; a
   * previous spouse, and the new spouse's previous partner, are released.
   */
  private static void syncSpouse(
    Age_Profile__c rec,
    Age_Profile__c previous,
    Map<Id, Age_Profile__c> mine,
    Map<Id, Age_Profile__c> updates
  ) {
    Id oldSpouseId = previous?.Spouse__c;
    if (oldSpouseId != null && oldSpouseId != rec.Spouse__c) {
      Age_Profile__c oldSpouse = mine.get(oldSpouseId);
      if (oldSpouse != null && oldSpouse.Spouse__c == rec.Id) {
        stage(updates, oldSpouseId).Spouse__c = null;
      }
    }
    if (rec.Spouse__c != null) {
      Age_Profile__c spouse = mine.get(rec.Spouse__c);
      Id theirOldPartner = spouse.Spouse__c;
      if (theirOldPartner != null && theirOldPartner != rec.Id) {
        Age_Profile__c partner = mine.get(theirOldPartner);
        if (partner != null && partner.Spouse__c == spouse.Id) {
          stage(updates, theirOldPartner).Spouse__c = null;
        }
      }
      if (theirOldPartner != rec.Id) {
        stage(updates, spouse.Id).Spouse__c = rec.Id;
      }
    }
  }

  /**
   * Makes the ticked people this person's children (as father or mother, by
   * gender) and removes this person as parent from everyone else.
   */
  private static void syncChildren(
    Age_Profile__c rec,
    Set<Id> childIds,
    Map<Id, Age_Profile__c> mine,
    Map<Id, Age_Profile__c> updates
  ) {
    Boolean isFather = rec.Gender__c == MALE;
    for (Age_Profile__c p : mine.values()) {
      if (p.Id == rec.Id) {
        continue;
      }
      Boolean ticked = childIds.contains(p.Id);
      if (p.Father__c == rec.Id && !(ticked && isFather)) {
        stage(updates, p.Id).Father__c = null;
      }
      if (p.Mother__c == rec.Id && !(ticked && !isFather)) {
        stage(updates, p.Id).Mother__c = null;
      }
      if (ticked && isFather && p.Father__c != rec.Id) {
        stage(updates, p.Id).Father__c = rec.Id;
      }
      if (ticked && !isFather && p.Mother__c != rec.Id) {
        stage(updates, p.Id).Mother__c = rec.Id;
      }
    }
  }

  /** One pending update per record, so several changes to it are combined. */
  private static Age_Profile__c stage(
    Map<Id, Age_Profile__c> updates,
    Id recordId
  ) {
    if (!updates.containsKey(recordId)) {
      updates.put(recordId, new Age_Profile__c(Id = recordId));
    }
    return updates.get(recordId);
  }

  // -------------------------------------------------------------- helpers

  /** The running user's record, or an exception; another user's Id reads as "not found". */
  @TestVisible
  private static Age_Profile__c requireProfile(Id recordId) {
    Age_Profile__c rec = selector.selectById(recordId);
    if (rec == null) {
      throw new AgeProfileException(
        'Person not found or you do not have access to them.'
      );
    }
    return rec;
  }

  private static Boolean isRelationship(String value) {
    if (String.isBlank(value)) {
      return false;
    }
    for (RelationshipOption option : getRelationships()) {
      if (option.value == value) {
        return true;
      }
    }
    return false;
  }

  /** A label/value pair, shaped for lightning-combobox. */
  public class RelationshipOption {
    @AuraEnabled
    public String label;
    @AuraEnabled
    public String value;

    public RelationshipOption(String label, String value) {
      this.label = label;
      this.value = value;
    }
  }
}
