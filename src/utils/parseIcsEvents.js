import ICAL from 'ical.js';

const EXPANSION_START_DAYS = 90;
const EXPANSION_END_DAYS = 365;
const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;

function hideEmails(value = '') {
  return value.replace(EMAIL_PATTERN, '').replace(/\s{2,}/g, ' ').trim();
}

function toDate(icalTime) {
  return icalTime?.toJSDate?.() ?? null;
}

function eventDetails(component) {
  const event = new ICAL.Event(component);
  const start = event.startDate;
  const end = event.endDate ?? start;
  const allDay = Boolean(start?.isDate);
  const durationSeconds = Math.max(0, end?.subtract?.(start)?.toSeconds?.() ?? 0);

  return {
    event,
    title: hideEmails(event.summary || 'Untitled event'),
    description: hideEmails(event.description || ''),
    location: hideEmails(event.location || ''),
    start,
    end,
    allDay,
    durationSeconds,
    uid: component.getFirstPropertyValue('uid') || `${event.summary}-${start?.toString()}`,
  };
}

function makeEvent(details, start, end, recurrenceId = '') {
  const startDate = toDate(start);
  const endDate = toDate(end);
  if (!startDate || !endDate) return null;

  return {
    id: `${details.uid}${recurrenceId ? `-${recurrenceId}` : ''}`,
    title: details.title,
    start: startDate,
    end: endDate,
    allDay: details.allDay,
    extendedProps: {
      description: details.description,
      location: details.location,
    },
  };
}

function expandRecurringEvent(component, details, rangeStart, rangeEnd) {
  const occurrences = [];
  const iterator = new ICAL.RecurExpansion({ component, dtstart: details.start });

  for (let occurrence = iterator.next(); occurrence; occurrence = iterator.next()) {
    if (occurrence.compare(rangeEnd) > 0) break;
    const occurrenceEnd = occurrence.clone();
    occurrenceEnd.addDuration(ICAL.Duration.fromSeconds(details.durationSeconds));
    if (occurrenceEnd.compare(rangeStart) >= 0) {
      const parsed = makeEvent(details, occurrence, occurrenceEnd, occurrence.toString());
      if (parsed) occurrences.push(parsed);
    }
  }

  return occurrences;
}

export function parseIcsEvents(icsText) {
  const calendar = new ICAL.Component(ICAL.parse(icsText));
  const rangeStart = ICAL.Time.now();
  rangeStart.addDuration(ICAL.Duration.fromSeconds(-EXPANSION_START_DAYS * 24 * 60 * 60));
  const rangeEnd = ICAL.Time.now();
  rangeEnd.addDuration(ICAL.Duration.fromSeconds(EXPANSION_END_DAYS * 24 * 60 * 60));
  const events = [];

  for (const component of calendar.getAllSubcomponents('vevent')) {
    const details = eventDetails(component);
    if (!details.start) continue;

    const hasRecurrence = component.hasProperty('rrule') || component.hasProperty('rdate');
    if (hasRecurrence) {
      events.push(...expandRecurringEvent(component, details, rangeStart, rangeEnd));
    } else {
      const parsed = makeEvent(details, details.start, details.end);
      if (parsed) events.push(parsed);
    }
  }

  return events.sort((a, b) => new Date(a.start) - new Date(b.start));
}
