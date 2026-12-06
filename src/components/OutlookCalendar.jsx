import { useCallback, useEffect, useState } from 'react';
import FullCalendar from '@fullcalendar/react';
import listPlugin from '@fullcalendar/list';
import interactionPlugin from '@fullcalendar/interaction';
import { parseIcsEvents } from '../utils/parseIcsEvents';

const REFRESH_INTERVAL = 60_000;

export default function OutlookCalendar({ room, onStatusChange }) {
  const [events, setEvents] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');

  const loadEvents = useCallback(async (signal) => {
    setStatus('loading');
    try {
      const response = await fetch(room.proxyPath, {
        headers: { Accept: 'text/calendar' },
        cache: 'no-store',
        signal,
      });
      if (!response.ok) throw new Error(`Calendar request failed (${response.status})`);
      const icsText = await response.text();
      const parsedEvents = parseIcsEvents(icsText);
      if (!signal.aborted) {
        setEvents(parsedEvents);
        setError('');
        setStatus('connected');
      }
    } catch (requestError) {
      if (signal.aborted || requestError.name === 'AbortError') return;
      setError('Unable to load this Outlook calendar right now.');
      setStatus('error');
    }
  }, [room.proxyPath]);

  useEffect(() => {
    onStatusChange?.(status);
  }, [onStatusChange, status]);

  useEffect(() => {
    const controller = new AbortController();
    loadEvents(controller.signal);
    const refresh = window.setInterval(() => loadEvents(controller.signal), REFRESH_INTERVAL);
    return () => {
      controller.abort();
      window.clearInterval(refresh);
    };
  }, [loadEvents]);

  return (
    <div className="outlook-calendar-wrap">
      {status === 'loading' && <div className="calendar-message">Loading Outlook calendar…</div>}
      {status === 'error' && <div className="calendar-message error-message">{error}</div>}
      {status === 'connected' && events.length === 0 && (
        <div className="calendar-message">No events scheduled for the selected period.</div>
      )}
      {status === 'connected' && (
        <FullCalendar
          plugins={[listPlugin, interactionPlugin]}
          initialView="listWeek"
          timeZone="Asia/Dubai"
          height="600px"
          headerToolbar={{ left: 'prev,next today', center: 'title', right: 'listDay,listWeek' }}
          buttonText={{ today: 'Today', listDay: 'Day', listWeek: 'Agenda' }}
          events={events}
          noEventsContent="No events to display"
          eventTimeFormat={{ hour: 'numeric', minute: '2-digit', meridiem: 'short' }}
          dayMaxEvents
        />
      )}
    </div>
  );
}
