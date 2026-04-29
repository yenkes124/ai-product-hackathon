// App shell v2 — meeting type, invitees, multi-stage flow.
const { useState, useEffect } = React;

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "showHostCalendar": true,
  "startStage": "input",
  "meetingType": "decision"
}/*EDITMODE-END*/;

const INITIAL_INVITEES = [
  { personId: 'carla',  rationale: "to confirm sales is okay with the timeline" },
  { personId: 'marcus', rationale: "engineering lead for v2" },
  { personId: 'priya',  rationale: "" },
];

function App() {
  const [tweaks, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const [stage, setStage] = useState(tweaks.startStage || 'input');
  const [meetingType, setMeetingType] = useState(tweaks.meetingType || 'decision');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [invitees, setInvitees] = useState(INITIAL_INVITEES);
  const [suggestedInvited, setSuggestedInvited] = useState([]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && stage === 'input') {
        setStage('loading');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stage]);

  useEffect(() => {
    if (tweaks.startStage && tweaks.startStage !== stage) setStage(tweaks.startStage);
    // eslint-disable-next-line
  }, [tweaks.startStage]);

  useEffect(() => {
    if (tweaks.meetingType && tweaks.meetingType !== meetingType) setMeetingType(tweaks.meetingType);
    // eslint-disable-next-line
  }, [tweaks.meetingType]);

  const updateMeetingType = (id) => {
    setMeetingType(id);
    setTweak('meetingType', id);
  };

  const updateStage = (s) => {
    setStage(s);
    setTweak('startStage', s);
  };

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
      {tweaks.showHostCalendar ? <CalendarHost dimmed={false} /> : <NeutralBackdrop />}

      {sidebarOpen && (
        <Sidebar
          stage={stage}
          setStage={updateStage}
          meetingType={meetingType}
          setMeetingType={updateMeetingType}
          eventTitle="Q4 pricing model decision"
          onClose={() => setSidebarOpen(false)}
          invitees={invitees}
          setInvitees={setInvitees}
          suggestedInvited={suggestedInvited}
          setSuggestedInvited={setSuggestedInvited}
        />
      )}

      {!sidebarOpen && (
        <button
          onClick={() => setSidebarOpen(true)}
          style={{
            position: 'absolute', top: 70, right: 20,
            padding: '8px 12px',
            background: 'var(--ink)', color: 'white',
            border: 'none', borderRadius: 6,
            fontSize: 12.5, fontWeight: 500,
            cursor: 'pointer', zIndex: 12,
            boxShadow: '0 4px 14px rgba(0,0,0,0.12)',
          }}
        >Reopen Funnel</button>
      )}

      <TweaksPanel title="Tweaks">
        <TweakSection title="Demo">
          <TweakSelect
            label="Stage"
            value={stage}
            onChange={updateStage}
            options={[
              { value: 'input',     label: '1 · Input + meeting type' },
              { value: 'loading',   label: '2 · Loading' },
              { value: 'results',   label: '3 · Results + author chips' },
              { value: 'attendees', label: '4 · Attendees & justification' },
              { value: 'updated',   label: '5 · Sent confirmation' },
            ]}
          />
          <TweakSelect
            label="Meeting type"
            value={meetingType}
            onChange={updateMeetingType}
            options={MEETING_TYPES.map(m => ({ value: m.id, label: m.label }))}
          />
          <TweakToggle
            label="Show host calendar"
            value={tweaks.showHostCalendar}
            onChange={(v) => setTweak('showHostCalendar', v)}
          />
          <TweakButton
            label="Reset invitees"
            onClick={() => { setInvitees(INITIAL_INVITEES); setSuggestedInvited([]); }}
          />
          <div style={{ fontSize: 11, color: '#888', marginTop: 4, lineHeight: 1.45 }}>
            Tip: on the Attendees stage, click "Add a 5th person" to see the friction state.
          </div>
        </TweakSection>
      </TweaksPanel>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg) } to { transform: rotate(360deg) } }
      `}</style>
    </div>
  );
}

function NeutralBackdrop() {
  return (
    <div style={{
      position: 'absolute', inset: 0,
      background: 'repeating-linear-gradient(135deg, var(--surface-2) 0 18px, var(--bg) 18px 36px)',
    }}>
      <div style={{
        position: 'absolute', top: 24, left: 24,
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: 11, color: 'var(--muted)',
        padding: '6px 10px',
        background: 'var(--surface)',
        border: '1px solid var(--hair)',
        borderRadius: 4,
      }}>host calendar hidden — see Tweaks</div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
