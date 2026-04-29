// Original generic calendar host — week view. Intentionally NOT a copy of any branded calendar.
const { useState } = React;

const HOST_EVENTS = [
  { day: 1, start: 9, end: 9.5,  title: 'Standup',                     calendar: 'team',     attendees: 6 },
  { day: 1, start: 11, end: 12,  title: '1:1 with Maya',               calendar: 'personal', attendees: 2 },
  { day: 2, start: 10, end: 11,  title: 'Design review — onboarding',  calendar: 'team',     attendees: 4 },
  { day: 2, start: 14, end: 15,  title: 'Customer call: Northwind',    calendar: 'work',     attendees: 3 },
  { day: 3, start: 9, end: 9.5,  title: 'Standup',                     calendar: 'team',     attendees: 6 },
  // The active/selected event:
  { day: 3, start: 13, end: 14,  title: 'Q4 pricing model decision',   calendar: 'work',     attendees: 5, selected: true },
  { day: 3, start: 15.5, end: 16, title: 'Coffee — Jordan',            calendar: 'personal', attendees: 2 },
  { day: 4, start: 10.5, end: 12, title: 'Roadmap planning',           calendar: 'team',     attendees: 8 },
  { day: 4, start: 14, end: 14.5, title: 'Vendor sync',                calendar: 'work',     attendees: 3 },
  { day: 5, start: 9, end: 9.5,  title: 'Standup',                     calendar: 'team',     attendees: 6 },
  { day: 5, start: 11, end: 12.5, title: 'Town hall',                  calendar: 'team',     attendees: 42 },
];

const DAYS = ['Mon 4', 'Tue 5', 'Wed 6', 'Thu 7', 'Fri 8'];
const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];

const CAL_COLORS = {
  work:     { fill: 'oklch(0.94 0.03 258)', bar: 'oklch(0.55 0.14 258)', text: 'oklch(0.32 0.10 258)' },
  team:     { fill: 'oklch(0.95 0.025 180)', bar: 'oklch(0.55 0.10 200)', text: 'oklch(0.32 0.07 200)' },
  personal: { fill: 'oklch(0.95 0.03 35)',  bar: 'oklch(0.60 0.13 35)',  text: 'oklch(0.36 0.10 35)' },
};

function CalendarHost({ dimmed }) {
  return (
    <div style={{
      position: 'absolute', inset: 0,
      display: 'grid', gridTemplateRows: '52px 1fr',
      background: 'var(--surface)',
      filter: dimmed ? 'saturate(0.7) opacity(0.55)' : 'none',
      transition: 'filter 200ms ease',
      pointerEvents: dimmed ? 'none' : 'auto',
    }}>
      {/* Top chrome */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 16,
        padding: '0 20px',
        borderBottom: '1px solid var(--hair)',
        background: 'var(--surface)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 22, height: 22, borderRadius: 6,
            background: 'var(--ink)',
            display: 'grid', placeItems: 'center',
            color: 'white', fontSize: 11, fontWeight: 700, letterSpacing: '-0.02em',
          }}>K</div>
          <div style={{ fontWeight: 600, fontSize: 14, letterSpacing: '-0.01em' }}>Kairos</div>
          <div style={{ width: 1, height: 16, background: 'var(--hair)', margin: '0 4px' }} />
          <div style={{ display: 'flex', gap: 2 }}>
            {['Day', 'Week', 'Month'].map((v, i) => (
              <button key={v} style={{
                padding: '5px 10px', fontSize: 12.5,
                background: i === 1 ? 'var(--surface-2)' : 'transparent',
                border: '1px solid ' + (i === 1 ? 'var(--hair)' : 'transparent'),
                borderRadius: 6, color: 'var(--ink-2)', cursor: 'pointer',
                fontWeight: i === 1 ? 500 : 400,
              }}>{v}</button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 8 }}>
          <button style={chevBtn}>‹</button>
          <button style={chevBtn}>›</button>
          <div style={{ fontSize: 13.5, fontWeight: 500, marginLeft: 4 }}>May 2026</div>
        </div>

        <div style={{ flex: 1 }} />

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '5px 10px', borderRadius: 6,
            background: 'var(--surface-2)', border: '1px solid var(--hair)',
            fontSize: 12.5, color: 'var(--muted)',
          }}>
            <span className="mono" style={{ fontSize: 11 }}>⌘K</span>
            <span>Search or jump…</span>
          </div>
          <button style={{
            padding: '6px 12px', fontSize: 12.5, fontWeight: 500,
            background: 'var(--ink)', color: 'white',
            border: 'none', borderRadius: 6, cursor: 'pointer',
          }}>+ New event</button>
          <div style={{
            width: 26, height: 26, borderRadius: '50%',
            background: 'oklch(0.7 0.13 35)',
            display: 'grid', placeItems: 'center',
            color: 'white', fontSize: 11, fontWeight: 600,
          }}>AB</div>
        </div>
      </div>

      {/* Week grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '56px 1fr', overflow: 'hidden' }}>
        {/* Hours gutter */}
        <div style={{ borderRight: '1px solid var(--hair)', background: 'var(--surface-2)' }}>
          <div style={{ height: 36, borderBottom: '1px solid var(--hair)' }} />
          {HOURS.map(h => (
            <div key={h} style={{
              height: 60, padding: '4px 8px',
              fontSize: 10.5, color: 'var(--muted-2)',
              fontFeatureSettings: '"tnum"',
              textAlign: 'right',
            }}>{h}:00</div>
          ))}
        </div>

        {/* Days */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', position: 'relative' }}>
          {DAYS.map((d, di) => {
            const dayIdx = di + 1;
            const isToday = dayIdx === 3;
            return (
              <div key={d} style={{
                borderRight: di < 4 ? '1px solid var(--hair)' : 'none',
                position: 'relative',
              }}>
                <div style={{
                  height: 36,
                  borderBottom: '1px solid var(--hair)',
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '0 12px',
                  background: 'var(--surface)',
                  fontSize: 12,
                  color: isToday ? 'var(--ink)' : 'var(--muted)',
                  fontWeight: isToday ? 600 : 500,
                }}>
                  <span>{d.split(' ')[0]}</span>
                  <span style={{
                    display: 'inline-grid', placeItems: 'center',
                    width: 18, height: 18, borderRadius: '50%',
                    background: isToday ? 'var(--accent)' : 'transparent',
                    color: isToday ? 'white' : 'inherit',
                    fontSize: 11, fontWeight: 600,
                  }}>{d.split(' ')[1]}</span>
                </div>
                {/* Hour grid lines */}
                {HOURS.map((h, i) => (
                  <div key={h} style={{
                    height: 60,
                    borderBottom: i < HOURS.length - 1 ? '1px solid var(--hair)' : 'none',
                  }} />
                ))}
                {/* Events */}
                {HOST_EVENTS.filter(e => e.day === dayIdx).map((e, i) => {
                  const c = CAL_COLORS[e.calendar];
                  const top = 36 + (e.start - 8) * 60;
                  const height = (e.end - e.start) * 60 - 2;
                  return (
                    <div key={i} style={{
                      position: 'absolute',
                      top, height,
                      left: 4, right: 4,
                      background: c.fill,
                      borderLeft: `2px solid ${c.bar}`,
                      borderRadius: 4,
                      padding: '4px 6px',
                      fontSize: 11.5, color: c.text,
                      lineHeight: 1.25,
                      overflow: 'hidden',
                      outline: e.selected ? '1.5px solid var(--ink)' : 'none',
                      outlineOffset: e.selected ? '1px' : 0,
                      boxShadow: e.selected ? '0 4px 12px rgba(0,0,0,0.08)' : 'none',
                    }}>
                      <div style={{ fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {e.title}
                      </div>
                      {height > 28 && (
                        <div style={{ fontSize: 10.5, opacity: 0.75, marginTop: 1 }}>
                          {fmtHour(e.start)}–{fmtHour(e.end)} · {e.attendees}
                        </div>
                      )}
                    </div>
                  );
                })}
                {/* "Now" line on Wed */}
                {isToday && (
                  <div style={{
                    position: 'absolute', left: 0, right: 0,
                    top: 36 + (13.4 - 8) * 60,
                    height: 1, background: 'oklch(0.6 0.18 25)',
                    zIndex: 5,
                  }}>
                    <div style={{
                      position: 'absolute', left: -3, top: -3,
                      width: 7, height: 7, borderRadius: '50%',
                      background: 'oklch(0.6 0.18 25)',
                    }} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const chevBtn = {
  width: 26, height: 26,
  display: 'grid', placeItems: 'center',
  background: 'transparent',
  border: '1px solid var(--hair)',
  borderRadius: 6,
  color: 'var(--ink-2)',
  cursor: 'pointer',
  fontSize: 14,
  lineHeight: 1,
};

function fmtHour(h) {
  const hr = Math.floor(h);
  const m = Math.round((h - hr) * 60);
  const ampm = hr >= 12 ? 'p' : 'a';
  const display = hr > 12 ? hr - 12 : hr;
  return `${display}:${m.toString().padStart(2, '0')}${ampm}`;
}

window.CalendarHost = CalendarHost;
