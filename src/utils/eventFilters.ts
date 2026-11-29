import { EventCategory, EventFilterTag, EventItem, SavedFilterType, UWFaculty } from '../types';
import {
  hasOnlineAttendanceInDescription,
  inferEventCategories,
  inferEventFaculties
} from './eventClassification';

export type LocationBucket =
  | 'all'
  | 'slc'
  | 'eng'
  | 'mc_dc'
  | 'pac_cif'
  | 'other_campus'
  | 'online'
  | 'off_campus';

export const LOCATION_BUCKETS: { id: LocationBucket; label: string }[] = [
  { id: 'all', label: 'All Locations' },
  { id: 'slc', label: 'Student Life Centre (SLC)' },
  { id: 'eng', label: 'Engineering (E5 / E7)' },
  { id: 'mc_dc', label: 'Math & Davis (MC / DC)' },
  { id: 'pac_cif', label: 'Athletics (PAC / CIF)' },
  { id: 'other_campus', label: 'Other On-Campus' },
  { id: 'online', label: 'Online / Virtual' },
  { id: 'off_campus', label: 'Off-Campus & Uptown' }
];

export const SAVABLE_LOCATION_BUCKETS = LOCATION_BUCKETS.filter((b) => b.id !== 'all');

export const PRICE_FILTER_OPTIONS: { value: 'free' | 'paid'; label: string }[] = [
  { value: 'free', label: 'Free only' },
  { value: 'paid', label: 'Paid only' }
];

export interface TaggedActiveFilter extends EventFilterTag {
  key: string;
  isSaved: boolean;
}

export function getFilterTagKey(type: SavedFilterType, value: string): string {
  return `${type}:${value}`;
}

const DISTINCT_NON_SLC_BUILDINGS =
  /\b(?:federation\s+hall|fed\s*hall|hagey\s+hall|stc\b|b1\b|b2\b|mc\b|m3\b|dc\b|e[2357]\b|pac\b|cif\b|ev[123]\b|qnc\b|pas\b|cph\b|dwe\b|rch\b)\b/i;

const OTHER_MAIN_CAMPUS_VENUES =
  /\b(?:stc\b|science\s+teaching|b1\b|b2\b|biology\s+[12]|hh\b|hagey\s+hall|humanities|fed(?:eration)?\s*hall|pas\b|ev[123]\b|environment\s+[123]|qnc\b|quantum[\s-]nano|eit\b|esc\b|phy\b|physics\s+building|c2\b|rch\b|dwe\b|cph\b|al\b|arts\s+lecture|ml\b|modern\s+languages|nh\b|needles\s+hall|sch\b|south\s+campus\s+hall|opt\b|optometry|tc\b|tatham|m3\b|uwp\b|v1\b|rev\b|mk[vw]\b|cmh\b|clv\b|columbia\s+lake|ring\s+road|wusa\s+venue|university\s+of\s+waterloo\s+campus|waterloo\s+campus|main\s+campus|dana\s+porter|dp\s+library)\b/i;

const EXPLICIT_OFF_CAMPUS_CITIES_OR_VENUES =
  /\b(?:kitchener|cambridge|guelph|toronto|uptown\s+waterloo|king\s+st|victoria\s+st|golf\s+club|retirement\s+(?:residence|home)|bingemans?|screampark|princess\s+cinema|culinary\s+studio|530\s+columbia)\b/i;

function isOnMainCampus(ev: EventItem): boolean {
  const venuePrimary = `${ev.location || ''} ${ev.venueName || ''}`.trim();
  const addressText = (ev.address || '').trim();
  const combined = `${venuePrimary} ${addressText}`.trim();

  if (EXPLICIT_OFF_CAMPUS_CITIES_OR_VENUES.test(combined)) {
    return false;
  }

  if (
    matchesNamedCampusBucket(ev, 'slc') ||
    matchesNamedCampusBucket(ev, 'eng') ||
    matchesNamedCampusBucket(ev, 'mc_dc') ||
    matchesNamedCampusBucket(ev, 'pac_cif')
  ) {
    return true;
  }

  if (OTHER_MAIN_CAMPUS_VENUES.test(venuePrimary)) {
    return true;
  }

  if (/\b200\s+university\s+ave/i.test(addressText) || /\buniversity\s+of\s+waterloo\b/i.test(addressText)) {
    return true;
  }

  return false;
}

function matchesNamedCampusBucket(
  ev: EventItem,
  bucket: 'slc' | 'eng' | 'mc_dc' | 'pac_cif'
): boolean {
  const venuePrimary = `${ev.location || ''} ${ev.venueName || ''}`.trim();
  const addressText = (ev.address || '').trim();

  if (bucket === 'slc') {
    if (
      /\b(?:slc|student\s+life|great\s+hall|black\s*(?:&|and)\s*gold|multi-?purpose|mpr|bomber|turnkey)\b/i.test(
        venuePrimary
      )
    ) {
      return true;
    }
    // Check address only when the venue itself isn't another distinct campus building (e.g. Federation Hall lists WUSA's SLC 1116 office address)
    if (
      !DISTINCT_NON_SLC_BUILDINGS.test(venuePrimary) &&
      /\b(?:slc|student\s+life\s+centre)\b/i.test(addressText)
    ) {
      return true;
    }
    return false;
  }

  if (bucket === 'eng') {
    return /\b(?:e[2357]|engineering\s*[2357]?|cph|carl\s+pollock|dwe|rch|ideas\s+clinic|robohub|pse)\b/i.test(
      venuePrimary
    );
  }

  if (bucket === 'mc_dc') {
    return /\b(?:mc|m3|dc|davis\s+centre|davis\s+center|math(?:ematics)?\s*(?:&|and)\s*computer)\b/i.test(
      venuePrimary
    );
  }

  if (bucket === 'pac_cif') {
    return /\b(?:pac|cif|columbia\s+icefield|icefield|physical\s+activities|warrior\s+(?:gym|field|arena)|main\s+gym|gym\s+[123])\b/i.test(
      venuePrimary
    );
  }

  return false;
}

/**
 * Matches explicit location buckets using venue, location, address, and explicit virtual attendance cues.
 */
export function matchesLocationBucket(ev: EventItem, bucket: LocationBucket): boolean {
  if (bucket === 'all') return true;
  const venuePrimary = `${ev.location || ''} ${ev.venueName || ''}`.trim();

  if (bucket === 'online') {
    return (
      ev.isOnline ||
      /\b(?:online|virtual|zoom|microsoft\s+teams|ms\s+teams|google\s+meet|discord|webinar|livestream)\b/i.test(
        venuePrimary
      ) ||
      hasOnlineAttendanceInDescription(ev.description)
    );
  }

  if (bucket === 'slc' || bucket === 'eng' || bucket === 'mc_dc' || bucket === 'pac_cif') {
    return matchesNamedCampusBucket(ev, bucket);
  }

  if (bucket === 'other_campus') {
    if (ev.isOnline) return false;
    if (
      matchesNamedCampusBucket(ev, 'slc') ||
      matchesNamedCampusBucket(ev, 'eng') ||
      matchesNamedCampusBucket(ev, 'mc_dc') ||
      matchesNamedCampusBucket(ev, 'pac_cif')
    ) {
      return false;
    }
    return isOnMainCampus(ev);
  }

  if (bucket === 'off_campus') {
    if (ev.isOnline) return false;
    return !isOnMainCampus(ev);
  }

  return true;
}

/**
 * Resolves all WatHive categories an event genuinely belongs to by reading its title,
 * description, organizer, and explicit category metadata.
 */
export function getEventMatchedCategories(ev: EventItem): EventCategory[] {
  const isWusaOfficial =
    ev.sourceVerification === 'wusa_official' || ev.id.startsWith('wusa_');

  if (Array.isArray(ev.inferredCategories) && ev.inferredCategories.length > 0) {
    return ev.inferredCategories;
  }

  // For non-WUSA events (community partners or user-created), honor their explicit category as well
  // as implicitly inferred categories from the description/title/organizer.
  const explicitCategory = !isWusaOfficial ? ev.category : undefined;
  const { categories } = inferEventCategories({
    title: ev.title,
    description: ev.description,
    organizer: ev.organizer,
    rawCategory: isWusaOfficial ? undefined : ev.category,
    explicitCategory,
    isResearchStudy: ev.isResearchStudy
  });

  return categories;
}

/**
 * Checks whether an event matches a given WatHive category filter (implicitly via description/title/organizer
 * and/or explicit category).
 */
export function matchesEventCategory(ev: EventItem, category: string): boolean {
  return getEventMatchedCategories(ev).includes(category as EventCategory);
}

/**
 * Resolves all UW faculties relevant to an event via explicit facultyAffiliation and implicit
 * inference from title, organizer, and description.
 */
export function getEventMatchedFaculties(ev: EventItem): UWFaculty[] {
  if (Array.isArray(ev.inferredFaculties)) {
    const combined = new Set<UWFaculty>(ev.inferredFaculties);
    if (ev.facultyAffiliation && ev.facultyAffiliation !== 'All Faculties') {
      combined.add(ev.facultyAffiliation as UWFaculty);
    }
    return Array.from(combined);
  }

  return inferEventFaculties({
    title: ev.title,
    description: ev.description,
    organizer: ev.organizer,
    facultyAffiliation: ev.facultyAffiliation
  });
}

/**
 * Checks whether an event specifically matches a selected UW faculty filter.
 * General "All Faculties" events without relevance to that faculty do NOT match a specific faculty filter
 * (they remain visible when "All Faculties" is selected).
 */
export function matchesEventFaculty(ev: EventItem, faculty: string): boolean {
  if (!faculty || faculty === 'All Faculties') return true;
  return getEventMatchedFaculties(ev).includes(faculty as UWFaculty);
}

export function matchesEventPrice(ev: EventItem, price: 'free' | 'paid'): boolean {
  return price === 'free' ? ev.isFree : !ev.isFree;
}

/**
 * Derives the deduplicated union of savedFilters and temporaryFilters.
 * Saved filters always take precedence and appear first so there are never duplicate pills.
 */
export function mergeSavedAndTemporaryFilters(
  savedFilters: EventFilterTag[],
  temporaryFilters: EventFilterTag[]
): TaggedActiveFilter[] {
  const seen = new Set<string>();
  const result: TaggedActiveFilter[] = [];

  for (const tag of savedFilters) {
    const key = getFilterTagKey(tag.type, tag.value);
    if (!seen.has(key)) {
      seen.add(key);
      result.push({ ...tag, key, isSaved: true });
    }
  }

  for (const tag of temporaryFilters) {
    const key = getFilterTagKey(tag.type, tag.value);
    if (!seen.has(key)) {
      seen.add(key);
      result.push({ ...tag, key, isSaved: false });
    }
  }

  return result;
}

/**
 * Filters events using the combined set of saved + temporary filters.
 * Multiple selections within the same facet (e.g. 2 categories) match via OR;
 * selections across different facets (e.g. category + price) match via AND.
 */
export function filterEventsByTags(
  events: EventItem[],
  activeFilters: EventFilterTag[],
  searchQuery: string
): EventItem[] {
  let filtered = [...events];

  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase().trim();
    filtered = filtered.filter((e) => {
      const matchedCats = getEventMatchedCategories(e);
      const matchedFacs = getEventMatchedFaculties(e);
      return (
        e.title.toLowerCase().includes(q) ||
        e.organizer.toLowerCase().includes(q) ||
        e.description.toLowerCase().includes(q) ||
        e.location.toLowerCase().includes(q) ||
        (e.venueName || '').toLowerCase().includes(q) ||
        (e.address || '').toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q) ||
        matchedCats.some((c) => c.toLowerCase().includes(q)) ||
        matchedFacs.some((f) => f.toLowerCase().includes(q))
      );
    });
  }

  const categories = activeFilters.filter((f) => f.type === 'category').map((f) => f.value);
  const faculties = activeFilters.filter((f) => f.type === 'faculty').map((f) => f.value);
  const locations = activeFilters
    .filter((f) => f.type === 'location')
    .map((f) => f.value as LocationBucket);
  const prices = activeFilters.filter((f) => f.type === 'price').map((f) => f.value);

  if (categories.length > 0) {
    filtered = filtered.filter((e) => categories.some((cat) => matchesEventCategory(e, cat)));
  }

  if (faculties.length > 0) {
    filtered = filtered.filter((e) => faculties.some((fac) => matchesEventFaculty(e, fac)));
  }

  if (locations.length > 0) {
    filtered = filtered.filter((e) => locations.some((loc) => matchesLocationBucket(e, loc)));
  }

  if (prices.length > 0) {
    const wantFree = prices.includes('free');
    const wantPaid = prices.includes('paid');
    if (wantFree && !wantPaid) {
      filtered = filtered.filter((e) => e.isFree);
    } else if (wantPaid && !wantFree) {
      filtered = filtered.filter((e) => !e.isFree);
    }
  }

  return filtered;
}
