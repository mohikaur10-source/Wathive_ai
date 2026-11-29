import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  filterEventsByTags,
  matchesEventCategory,
  matchesEventFaculty,
  matchesLocationBucket,
  getEventMatchedCategories,
  getEventMatchedFaculties
} from '../src/utils/eventFilters.js';
import { mapToWatHiveEventItem, mapWusaCategoryToWatHive } from '../server/previewMapper.js';
import type { EventItem } from '../src/types/index.js';
import type { WusaStoredEvent } from '../server/types.js';

function makeEvent(overrides: Partial<EventItem>): EventItem {
  return {
    id: 'wusa_test_1',
    title: 'Sample Campus Event',
    coverImage: '',
    organizer: 'Waterloo Undergraduate Student Association',
    organizerType: 'WUSA',
    category: 'Social events',
    facultyAffiliation: 'All Faculties',
    description: '',
    date: '2026-12-05',
    startTime: '18:00',
    endTime: '20:00',
    isOnline: false,
    location: 'SLC Multi-Purpose Room',
    venueName: 'SLC Multi-Purpose Room',
    address: '200 University Ave W, Waterloo, ON N2L 3G1',
    isFree: true,
    price: 'Free',
    eligibility: 'Open to UW undergrads',
    registrationUrl: 'https://wusa.ca/events/',
    isResearchStudy: false,
    creatorId: 'system_wusa_collector',
    status: 'published',
    sourceVerification: 'wusa_official',
    moderationStatus: 'approved',
    createdAt: '2026-11-29T12:00:00.000Z',
    ...overrides
  };
}

function makeStoredWusa(overrides: Partial<WusaStoredEvent>): WusaStoredEvent {
  return {
    id: '999999',
    source: 'wusa',
    title: 'Sample WUSA Event',
    slug: 'sample-wusa-event',
    description: '',
    description_text: '',
    excerpt: null,
    start_date: '2026-12-05 18:00:00',
    end_date: '2026-12-05 20:00:00',
    start_iso: '2026-12-05T18:00:00-05:00',
    end_iso: '2026-12-05T20:00:00-05:00',
    start_utc: '2026-12-05T23:00:00.000Z',
    end_utc: '2026-12-06T01:00:00.000Z',
    timezone: 'America/Toronto',
    all_day: false,
    is_multi_day: false,
    is_recurring: false,
    series_id: null,
    recurrence_rule: null,
    venue: {
      id: 1,
      name: 'SLC Multi-Purpose Room',
      room: null,
      address: '200 University Ave W',
      city: 'Waterloo',
      province: 'ON',
      postal_code: 'N2L 3G1',
      country: 'Canada',
      latitude: null,
      longitude: null,
      website: null
    },
    organizer: {
      id: 1,
      name: 'Waterloo Undergraduate Student Association',
      email: null,
      website: null,
      phone: null,
      url: null
    },
    category: 'Campus Life',
    categories: ['Campus Life'],
    cost: 'Free',
    registration_url: null,
    registration_deadline: null,
    original_wusa_url: 'https://wusa.ca/event/sample/',
    source_image_url: null,
    temporal_status: 'upcoming',
    cancellation_status: 'scheduled',
    review_status: 'clean',
    review_flags: [],
    approval_status: 'approved',
    admin_notes: null,
    content_hash: 'abc',
    first_imported_at: '2026-11-29T12:00:00.000Z',
    last_checked_at: '2026-11-29T12:00:00.000Z',
    last_changed_at: '2026-11-29T12:00:00.000Z',
    raw_payload: '{}',
    ...overrides
  };
}

describe('Implicit Description-Based Category & Faculty Filtering', () => {
  test('does NOT misclassify "Entertainment" (substring "ai") or "Decoden" (substring "code") as Technology', () => {
    const triviaMapped = mapToWatHiveEventItem(
      makeStoredWusa({
        id: '249683',
        title: 'Trivia Night @ The Bomber',
        category: 'Entertainment',
        description_text:
          'Grab your friends for a night of laughs and friendly competition! Trivia topics include Pop Culture & Film, Music, TV, Snacks & More!'
      })
    );

    assert.equal(triviaMapped.category, 'Social events');
    assert.equal(matchesEventCategory(triviaMapped, 'Technology'), false);
    assert.equal(matchesEventCategory(triviaMapped, 'Social events'), true);

    const decodenMapped = mapToWatHiveEventItem(
      makeStoredWusa({
        id: '256858',
        title: 'Crafts4Charity – Decoden Event',
        category: 'Campus Life',
        organizer: { id: 2, name: 'Crafts 4 Charity', email: null, website: null, phone: null, url: null },
        description_text:
          'Crafts 4 Charity is hosting a decoden event where participants can pipe decoden cream to decorate toploaders (photocard holders).'
      })
    );

    assert.equal(matchesEventCategory(decodenMapped, 'Technology'), false);
    assert.equal(matchesEventCategory(decodenMapped, 'Arts and culture'), true);
    assert.equal(matchesEventCategory(decodenMapped, 'Volunteering'), true);
  });

  test('implicitly infers Technology, Academic workshops, and Mathematics/Engineering from description even under generic WUSA category', () => {
    const aiWorkshop = mapToWatHiveEventItem(
      makeStoredWusa({
        id: '500001',
        title: 'Build Your First LLM Agent',
        category: 'Clubs Events',
        organizer: { id: 3, name: 'UW CS Club', email: null, website: null, phone: null, url: null },
        description_text:
          'Join us for a hands-on workshop where you will code a Python AI assistant using open-source machine learning APIs. Bring your laptop!'
      })
    );

    assert.equal(aiWorkshop.category, 'Technology');
    assert.equal(matchesEventCategory(aiWorkshop, 'Technology'), true);
    assert.equal(matchesEventCategory(aiWorkshop, 'Academic workshops'), true);
    assert.equal(matchesEventCategory(aiWorkshop, 'Social events'), false);
    assert.equal(matchesEventFaculty(aiWorkshop, 'Mathematics'), true);
    assert.equal(matchesEventFaculty(aiWorkshop, 'Arts'), false);

    const roboticsNight = mapToWatHiveEventItem(
      makeStoredWusa({
        id: '500002',
        title: 'Autonomous Rover PCB & Firmware Night',
        category: 'Campus Life',
        organizer: { id: 4, name: 'Waterloo Robotics', email: null, website: null, phone: null, url: null },
        description_text:
          'Tinker with embedded systems, C++ firmware, and hardware microcontrollers in the Ideas Clinic.'
      })
    );

    assert.equal(matchesEventCategory(roboticsNight, 'Technology'), true);
    assert.equal(matchesEventFaculty(roboticsNight, 'Engineering'), true);
  });

  test('filtering by Technology returns ONLY genuine tech events', () => {
    const events: EventItem[] = [
      makeEvent({
        id: 'wusa_1',
        title: 'Trivia Night @ The Bomber',
        description: 'Pop Culture, Film, Music, TV trivia night with friends!'
      }),
      makeEvent({
        id: 'wusa_2',
        title: 'UW Cybersecurity CTF Night',
        organizer: 'UW Computer Science Club',
        description: 'Solve Capture the Flag challenges in Linux, web security, and Python.'
      }),
      makeEvent({
        id: 'wusa_3',
        title: 'MSA 5K Run',
        organizer: 'Muslim Student Association',
        description: 'A social 5K run around campus!'
      })
    ];

    const techOnly = filterEventsByTags(
      events,
      [{ type: 'category', value: 'Technology', label: 'Technology' }],
      ''
    );

    assert.deepEqual(
      techOnly.map((e) => e.id),
      ['wusa_2']
    );
  });

  test('faculty filter returns only faculty-relevant events and does not leak generic All Faculties events', () => {
    const prePa = makeEvent({
      id: 'wusa_prepa',
      title: 'UW Pre-PA Club X McMaster Physician Assistant Program Pathway Night',
      organizer: 'UW Pre-PA Club',
      description: 'Learn about pursuing a career as a Physician Assistant (PA) and the application process.'
    });
    const holidayDinner = makeEvent({
      id: 'wusa_dinner',
      title: 'WUSA Holiday Dinner',
      description: 'Join your friends for a festive dinner in SLC!'
    });
    const chessInE7 = makeEvent({
      id: 'wusa_chess',
      title: 'UW Chess – Canadian University Chess Championship',
      organizer: 'Chess Club',
      location: 'E7/PSE 2nd Floor Event Space',
      venueName: 'E7/PSE 2nd Floor Event Space',
      description: 'Five rounds of classical chess across university teams.'
    });

    assert.deepEqual(getEventMatchedFaculties(prePa).sort(), ['Health', 'Science']);
    assert.deepEqual(getEventMatchedFaculties(holidayDinner), []);
    // Chess hosted in E7 must NOT be inferred as Engineering
    assert.deepEqual(getEventMatchedFaculties(chessInE7), []);

    const healthOnly = filterEventsByTags(
      [prePa, holidayDinner, chessInE7],
      [{ type: 'faculty', value: 'Health', label: 'Health' }],
      ''
    );
    assert.deepEqual(
      healthOnly.map((e) => e.id),
      ['wusa_prepa']
    );

    const engOnly = filterEventsByTags(
      [prePa, holidayDinner, chessInE7],
      [{ type: 'faculty', value: 'Engineering', label: 'Engineering' }],
      ''
    );
    assert.deepEqual(engOnly, []);
  });

  test('explicit location filters accurately separate SLC, Other On-Campus, Off-Campus, and Online/Hybrid', () => {
    const bomber = makeEvent({
      id: 'wusa_bomber',
      location: 'The Bomber',
      venueName: 'The Bomber',
      address: 'Student Life Centre, 200 University Ave W'
    });
    const fedHall = makeEvent({
      id: 'wusa_fedhall',
      location: 'Federation Hall (Hall 200)',
      venueName: 'Federation Hall',
      address: '200 University Ave W, SLC 1116'
    });
    const hybridB1 = makeEvent({
      id: 'wusa_b1',
      location: 'B1 271',
      venueName: 'B1 271',
      address: '200 University Ave W, Waterloo, ON N2L 3G1',
      description: 'Attend in-person or online via Zoom to learn about the program!'
    });
    const cookiePoll = makeEvent({
      id: 'wusa_cookie',
      location: 'WUSA Venue',
      venueName: 'WUSA Venue',
      address: '200 University Ave W, Waterloo, ON N2L 3G1',
      description: 'Enter yourself into an online poll for best cookie decor!'
    });
    const whistleBear = makeEvent({
      id: 'wusa_wb',
      location: 'Whistle Bear Golf Club',
      venueName: 'Whistle Bear Golf Club',
      address: '1316 Dickie Settlement Road, Cambridge, ON'
    });

    assert.equal(matchesLocationBucket(bomber, 'slc'), true);
    assert.equal(matchesLocationBucket(bomber, 'off_campus'), false);

    assert.equal(matchesLocationBucket(fedHall, 'slc'), false);
    assert.equal(matchesLocationBucket(fedHall, 'other_campus'), true);
    assert.equal(matchesLocationBucket(fedHall, 'off_campus'), false);

    assert.equal(matchesLocationBucket(hybridB1, 'other_campus'), true);
    assert.equal(matchesLocationBucket(hybridB1, 'online'), true);
    assert.equal(matchesLocationBucket(hybridB1, 'off_campus'), false);

    // "online poll" must NOT mark an in-person event as Online / Virtual
    assert.equal(matchesLocationBucket(cookiePoll, 'online'), false);
    assert.equal(matchesLocationBucket(cookiePoll, 'other_campus'), true);

    assert.equal(matchesLocationBucket(whistleBear, 'off_campus'), true);
    assert.equal(matchesLocationBucket(whistleBear, 'other_campus'), false);
  });

  test('mapWusaCategoryToWatHive supports backwards-compatible single-arg calls safely', () => {
    const entertainment = mapWusaCategoryToWatHive('Entertainment');
    assert.equal(entertainment.category, 'Social events');
    assert.equal(entertainment.inferredCategories.includes('Technology'), false);

    const tech = mapWusaCategoryToWatHive('Technology');
    assert.equal(tech.category, 'Technology');
  });

  test('search query matches inferred categories and faculties too', () => {
    const glGals = makeEvent({
      id: 'wusa_gl',
      title: 'UW GlamourGals – Amica Clair Hills Retirement Visit',
      organizer: 'UW GlamourGals',
      description: 'Volunteers provide complimentary manicures to retirement home residents.'
    });

    assert.equal(getEventMatchedCategories(glGals).includes('Volunteering'), true);
    const res = filterEventsByTags([glGals], [], 'volunteering');
    assert.equal(res.length, 1);
  });
});
