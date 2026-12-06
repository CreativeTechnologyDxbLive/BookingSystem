import React, { useCallback, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import meetingRooms from './data/meetingInfo';
import tdraLogo from './Assets/logo.png';
import OutlookCalendar from './components/OutlookCalendar';
import './QuestionsPage.css';

function Home() {
  const initialRoom = useMemo(() => meetingRooms?.[0] ?? null, []);
  const [activeRoom, setActiveRoom] = useState(initialRoom);
  const [outlookConnected, setOutlookConnected] = useState(false);
  const handleOutlookStatus = useCallback((status) => {
    setOutlookConnected(status === 'connected');
  }, []);

  const handleRoomSelect = (room) => {
    setActiveRoom(room);
    setOutlookConnected(false);
  };

  return (
    <main className="home-container">
      <header className="topbar">
        <div className="brand" aria-label="Booking System home">
          <img className="brand-logo" src={tdraLogo} alt="TDRA bilingual logo" />
          <div>
            <p className="eyebrow">ENS Workspace</p>
            <h1>Meeting Room Booking</h1>
          </div>
        </div>
        <div className="today-badge">
          <span className="status-dot" aria-hidden="true" />
          Dubai · Available calendars
        </div>
      </header>

      <section className="intro" aria-labelledby="page-title">
        <div>
          <p className="eyebrow accent">Workspace calendar</p>
          <h2 id="page-title">Find the right room for your next meeting.</h2>
          <p className="intro-copy">Select a room below to check its live schedule and availability.</p>
        </div>
        <div className="room-count" aria-label={`${meetingRooms.length} rooms available`}>
          <strong>{meetingRooms.length}</strong>
          <span>rooms connected</span>
        </div>
      </section>

      <nav className="room-nav" aria-label="Meeting rooms">
        {meetingRooms.map((room) => (
          <button
            key={room.name}
            type="button"
            className={`room-tab ${activeRoom?.name === room.name ? 'active' : ''}`}
            onClick={() => handleRoomSelect(room)}
            aria-pressed={activeRoom?.name === room.name}
          >
            <span className="room-icon" aria-hidden="true">▦</span>
            <span>
              <strong>{room.name}</strong>
              <small>{room.provider}</small>
            </span>
          </button>
        ))}
      </nav>

      <section className="calendar-card" aria-label={`${activeRoom?.name ?? 'Meeting room'} calendar`}>
        <div className="calendar-header">
          <div>
            <p className="eyebrow">Live schedule</p>
            <h3>{activeRoom?.name ?? 'No room selected'}</h3>
          </div>
          {(activeRoom?.provider === 'Google Calendar' || outlookConnected) && <span className="connected-label"><span className="status-dot" /> Connected</span>}
        </div>
        {activeRoom ? (
          activeRoom.provider === 'Outlook Calendar' ? (
            <OutlookCalendar room={activeRoom} onStatusChange={handleOutlookStatus} />
          ) : (
            <div className="iframe-wrap">
              <iframe
                src={activeRoom.src}
                width={activeRoom.width}
                height={activeRoom.height}
                style={{ borderWidth: 0 }}
                frameBorder="0"
                scrolling="no"
                title={activeRoom.name}
              />
            </div>
          )
        ) : <p className="empty-state">Select a meeting room to view its calendar.</p>}
      </section>

      <footer>Calendar times are shown in Asia/Dubai · Keep this page open for live availability.</footer>
    </main>
  );
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode><Home /></React.StrictMode>,
);
