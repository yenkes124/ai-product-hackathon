// Funnel v2 sidebar — adds meeting type, author inference, attendees stage.
const { useState, useEffect, useRef } = React;

// ---------- Demo data ----------
const DEFAULT_INPUTS = {
  about: "We need to lock the Q4 pricing model before sales kicks off the renewal cycle. Last quarter's data is in — we have to decide between the per-seat bump, the usage tier, or holding the current model.",
  outcome: "Leave the meeting with a single chosen pricing model and an owner for the rollout deck.",
  questions: `What did Q3 net revenue retention look like by tier?
What's the projected ARR impact of a 12% per-seat increase?
Which model does the sales team prefer, and why?
What's the timeline for legal to update MSAs?`,
};

const MEETING_TYPES = [
  { id: 'decision',   label: 'Decision',   helper: "Attendees come ready to align on a direction by the end of the meeting." },
  { id: 'signoff',    label: 'Sign-off',   helper: "Attendees come ready to approve or block. The work is done — they're checking it." },
  { id: 'brainstorm', label: 'Brainstorm', helper: "Attendees come with raw ideas, not polished proposals. Divergent first, convergent later." },
  { id: 'qa',         label: 'Q&A',        helper: "One person presents context, others ask questions. No decisions expected." },
  { id: 'playback',   label: 'Playback',   helper: "One-way information share. Attendees listen first; questions at the end." },
];

// Glyph for each meeting type — original simple shapes, no copyrighted iconography.
function TypeGlyph({ id, color = 'currentColor', size = 11 }) {
  const s = size;
  if (id === 'decision') return (
    <svg width={s} height={s} viewBox="0 0 12 12" fill="none">
      <path d="M6 1 L11 6 L6 11 L1 6 Z" stroke={color} strokeWidth="1.3" strokeLinejoin="round"/>
    </svg>
  );
  if (id === 'signoff') return (
    <svg width={s} height={s} viewBox="0 0 12 12" fill="none">
      <path d="M2 6.5 L5 9.5 L10 3" stroke={color} strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
  if (id === 'brainstorm') return (
    <svg width={s} height={s} viewBox="0 0 12 12" fill="none">
      <circle cx="6" cy="5.5" r="3" stroke={color} strokeWidth="1.3"/>
      <path d="M5 9.5 L7 9.5 M5.2 11 L6.8 11" stroke={color} strokeWidth="1.3" strokeLinecap="round"/>
    </svg>
  );
  if (id === 'qa') return (
    <svg width={s} height={s} viewBox="0 0 12 12" fill="none">
      <circle cx="6" cy="6" r="4.5" stroke={color} strokeWidth="1.3"/>
      <path d="M4.5 5 C4.5 3.7, 7.5 3.7, 7.5 5.2 C7.5 6.2, 6 6.4, 6 7.5" stroke={color} strokeWidth="1.3" fill="none" strokeLinecap="round"/>
      <circle cx="6" cy="9.2" r="0.6" fill={color}/>
    </svg>
  );
  if (id === 'playback') return (
    <svg width={s} height={s} viewBox="0 0 12 12" fill="none">
      <path d="M3 2 L10 6 L3 10 Z" stroke={color} strokeWidth="1.3" strokeLinejoin="round" fill="none"/>
    </svg>
  );
  return null;
}

const PEOPLE = {
  jane:   { id: 'jane',   name: 'Jane Wu',       initials: 'JW', tone: 'oklch(0.72 0.10 152)' },
  ravi:   { id: 'ravi',   name: 'Ravi Patel',    initials: 'RP', tone: 'oklch(0.72 0.12 258)' },
  carla:  { id: 'carla',  name: 'Carla Mendez',  initials: 'CM', tone: 'oklch(0.74 0.11 35)'  },
  marcus: { id: 'marcus', name: 'Marcus Lee',    initials: 'ML', tone: 'oklch(0.72 0.13 75)'  },
  priya:  { id: 'priya',  name: 'Priya Singh',   initials: 'PS', tone: 'oklch(0.72 0.14 320)' },
  alex:   { id: 'alex',   name: 'Alex Kim',      initials: 'AK', tone: 'oklch(0.72 0.13 0)'   },
};

const SAMPLE_RESULTS = [
  {
    question: "What did Q3 net revenue retention look like by tier?",
    answered: true,
    answer: "Q3 NRR was 118% on Enterprise, 104% on Growth, and 91% on Starter — Starter is the drag, driven by SMB churn in the back half.",
    sourceFile: "Q3 Revenue Review — finance.gdoc",
    sourceId: "1aBcDeFgH",
    author: 'jane',
    authorRole: 'wrote the doc that answered this',
    matchStrength: 0.94,
  },
  {
    question: "What's the projected ARR impact of a 12% per-seat increase?",
    answered: true,
    answer: "Modeled ARR lift of $4.2M over 12 months assuming 8% logo churn from the increase. Sensitivity table on page 4.",
    sourceFile: "Pricing scenarios — modeling v3.gdoc",
    sourceId: "2xYzAbCdE",
    author: 'ravi',
    authorRole: 'authored the modeling doc',
    matchStrength: 0.87,
  },
  { question: "Which model does the sales team prefer, and why?", answered: false },
  { question: "What's the timeline for legal to update MSAs?",     answered: false },
];

// ---------- Sidebar shell ----------
function Sidebar({ stage, setStage, meetingType, setMeetingType, eventTitle, onClose, invitees, setInvitees, suggestedInvited, setSuggestedInvited }) {
  return (
    <aside style={{
      position: 'absolute',
      top: 0, right: 0, bottom: 0,
      width: 408,
      background: 'var(--surface)',
      borderLeft: '1px solid var(--hair-strong)',
      boxShadow: '-12px 0 32px -16px rgba(0, 0, 0, 0.08)',
      display: 'grid',
      gridTemplateRows: '48px 1fr 44px',
      zIndex: 10,
    }}>
      <SidebarHeader onClose={onClose} />
      <div style={{ overflowY: 'auto', overflowX: 'hidden' }}>
        <EventContext title={eventTitle} meetingType={meetingType} stage={stage} />
        <StageRouter
          stage={stage} setStage={setStage}
          meetingType={meetingType} setMeetingType={setMeetingType}
          invitees={invitees} setInvitees={setInvitees}
          suggestedInvited={suggestedInvited} setSuggestedInvited={setSuggestedInvited}
        />
      </div>
      <SidebarFooter />
    </aside>
  );
}

function SidebarHeader({ onClose }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 10,
      padding: '0 14px',
      borderBottom: '1px solid var(--hair)',
      background: 'var(--surface)',
    }}>
      <div style={{
        width: 22, height: 22, borderRadius: 5,
        background: 'var(--accent)',
        display: 'grid', placeItems: 'center',
      }}>
        <FunnelGlyph />
      </div>
      <div style={{ fontWeight: 600, fontSize: 13.5, letterSpacing: '-0.01em' }}>Funnel</div>
      <div style={{
        fontSize: 10.5, fontWeight: 500,
        padding: '2px 6px', borderRadius: 4,
        background: 'var(--surface-2)', border: '1px solid var(--hair)',
        color: 'var(--muted)', letterSpacing: '0.02em',
      }} className="mono">v2</div>
      <div style={{ flex: 1 }} />
      <button title="Close" onClick={onClose} style={iconBtn}>×</button>
    </div>
  );
}

function FunnelGlyph() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
      <path d="M1.5 2 L10.5 2 L7 6.2 L7 10 L5 10 L5 6.2 Z" stroke="white" strokeWidth="1.3" strokeLinejoin="round" fill="none"/>
    </svg>
  );
}

function EventContext({ title, meetingType, stage }) {
  const t = MEETING_TYPES.find(m => m.id === meetingType);
  const showChip = stage !== 'input' && t;
  return (
    <div style={{
      padding: '14px 18px 12px',
      borderBottom: '1px solid var(--hair)',
      background: 'var(--surface-2)',
    }}>
      <div style={{ fontSize: 10.5, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 500 }}>
        Active event
      </div>
      <div style={{ fontSize: 14, fontWeight: 600, marginTop: 4, letterSpacing: '-0.01em' }}>
        {title}
      </div>
      <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 5, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <span style={{ whiteSpace: 'nowrap' }}>Wed, May 6 · 1:00–2:00pm</span>
        {showChip && (
          <>
            <span style={{ width: 3, height: 3, borderRadius: '50%', background: 'var(--muted-2)', flexShrink: 0 }} />
            <TypeChip type={t} variant="breadcrumb" />
          </>
        )}
      </div>
    </div>
  );
}

function TypeChip({ type, variant = 'breadcrumb', selected = false, onClick }) {
  const isSelected = variant === 'picker' ? selected : true; // breadcrumbs always show as set
  const isPicker = variant === 'picker';
  const bg = isSelected ? 'var(--accent)' : 'var(--surface)';
  const fg = isSelected ? 'white' : 'var(--ink-2)';
  const border = isSelected ? 'var(--accent)' : 'var(--hair-strong)';
  const padY = variant === 'breadcrumb' ? 2 : 6;
  const padX = variant === 'breadcrumb' ? 7 : 11;
  return (
    <button
      onClick={onClick}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 5,
        background: bg, color: fg,
        border: `1px solid ${border}`,
        borderRadius: 999,
        padding: `${padY}px ${padX}px`,
        fontSize: variant === 'breadcrumb' ? 11 : 12,
        fontWeight: 500,
        cursor: isPicker ? 'pointer' : 'default',
        letterSpacing: '-0.005em',
        whiteSpace: 'nowrap',
        transition: 'background 120ms, color 120ms, border-color 120ms',
      }}
    >
      <TypeGlyph id={type.id} color={fg} size={variant === 'breadcrumb' ? 9 : 11} />
      {type.label}
    </button>
  );
}

function SidebarFooter() {
  return (
    <div style={{
      borderTop: '1px solid var(--hair)',
      padding: '0 16px',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      fontSize: 11.5, color: 'var(--muted)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--success)' }} />
        <span>Connected · Drive, Calendar</span>
      </div>
      <button style={{
        background: 'transparent', border: 'none',
        color: 'var(--muted)', fontSize: 11.5,
        cursor: 'pointer', padding: 0, textDecoration: 'underline',
        textUnderlineOffset: 2, textDecorationColor: 'var(--hair-strong)',
      }}>Settings</button>
    </div>
  );
}

// ---------- Stage router ----------
function StageRouter(props) {
  const { stage } = props;
  if (stage === 'input')      return <StageInput {...props} />;
  if (stage === 'loading')    return <StageLoading onDone={() => props.setStage('results')} />;
  if (stage === 'results')    return <StageResults {...props} />;
  if (stage === 'attendees')  return <StageAttendees {...props} />;
  if (stage === 'updated')    return <StageUpdated {...props} />;
  return null;
}

// ---------- Stage 1: input + meeting type ----------
function StageInput({ setStage, meetingType, setMeetingType }) {
  const [about, setAbout] = useState(DEFAULT_INPUTS.about);
  const [outcome, setOutcome] = useState(DEFAULT_INPUTS.outcome);
  const [questions, setQuestions] = useState(DEFAULT_INPUTS.questions);
  const ready = about.trim() && outcome.trim() && questions.trim() && meetingType;
  const selectedType = MEETING_TYPES.find(m => m.id === meetingType);

  return (
    <div style={{ padding: '18px 18px 16px' }}>
      <div style={{ fontSize: 13, fontWeight: 600, letterSpacing: '-0.01em' }}>
        Before you send this invite
      </div>
      <p style={{ fontSize: 12.5, color: 'var(--muted)', margin: '4px 0 16px', lineHeight: 1.5 }}>
        We'll check your Drive first, then help you build a tight invite list.
      </p>

      {/* Meeting type picker — first decision */}
      <div style={{ marginBottom: 16 }}>
        <label style={{ fontSize: 12, fontWeight: 500, color: 'var(--ink-2)', display: 'block', marginBottom: 8 }}>
          What kind of meeting is this?
        </label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {MEETING_TYPES.map(t => (
            <TypeChip
              key={t.id}
              type={t}
              variant="picker"
              selected={t.id === meetingType}
              onClick={() => setMeetingType(t.id)}
            />
          ))}
        </div>
        <div style={{
          minHeight: 32, marginTop: 8,
          padding: '7px 10px',
          background: selectedType ? 'var(--accent-tint)' : 'var(--surface-2)',
          border: '1px solid ' + (selectedType ? 'oklch(0.88 0.045 258)' : 'var(--hair)'),
          borderRadius: 5,
          fontSize: 11.5,
          fontStyle: 'italic',
          color: selectedType ? 'oklch(0.36 0.10 258)' : 'var(--muted-2)',
          lineHeight: 1.5,
        }}>
          {selectedType
            ? `Attendees see: "${selectedType.helper}"`
            : 'Pick a type to set the mindset attendees walk in with.'}
        </div>
      </div>

      <Field label="What's the meeting about?" hint="The blocker or decision you're trying to resolve.">
        <Textarea value={about} onChange={setAbout} rows={3} />
      </Field>

      <Field label="What outcome do you need?" hint="What will be true after the meeting that isn't true now.">
        <Textarea value={outcome} onChange={setOutcome} rows={2} />
      </Field>

      <Field label="What questions need answering?" hint="One per line. Aim for 1–6.">
        <Textarea value={questions} onChange={setQuestions} rows={5} mono />
      </Field>

      <button
        onClick={ready ? () => setStage('loading') : null}
        disabled={!ready}
        style={{
          width: '100%',
          marginTop: 4,
          padding: '10px 14px',
          background: ready ? 'var(--accent)' : 'var(--hair)',
          color: ready ? 'white' : 'var(--muted-2)',
          border: 'none', borderRadius: 6,
          fontSize: 13, fontWeight: 500, letterSpacing: '-0.005em',
          cursor: ready ? 'pointer' : 'not-allowed',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
        }}
      >
        Run funnel
        <span className="mono" style={{
          fontSize: 10, opacity: 0.7,
          padding: '1px 5px', borderRadius: 3,
          background: 'rgba(255,255,255,0.18)',
        }}>⌘ ⏎</span>
      </button>

      <div style={{
        marginTop: 14, paddingTop: 14,
        borderTop: '1px dashed var(--hair-strong)',
        fontSize: 11.5, color: 'var(--muted-2)', lineHeight: 1.5,
      }}>
        Funnel reads only Google Docs you can access.
        Nothing is written until you confirm.
      </div>
    </div>
  );
}

function Field({ label, hint, children }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{ fontSize: 12, fontWeight: 500, color: 'var(--ink-2)', display: 'block' }}>
        {label}
      </label>
      {hint && <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 1, marginBottom: 6 }}>{hint}</div>}
      {children}
    </div>
  );
}

function Textarea({ value, onChange, rows = 3, mono }) {
  return (
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      rows={rows}
      className={mono ? 'mono' : ''}
      style={{
        width: '100%',
        padding: '8px 10px',
        fontSize: mono ? 12 : 12.5,
        fontFamily: mono ? "'JetBrains Mono', monospace" : 'inherit',
        lineHeight: 1.5,
        color: 'var(--ink)',
        background: 'var(--surface)',
        border: '1px solid var(--hair-strong)',
        borderRadius: 5,
        outline: 'none',
        resize: 'vertical',
      }}
      onFocus={(e) => e.target.style.borderColor = 'var(--accent)'}
      onBlur={(e) => e.target.style.borderColor = 'var(--hair-strong)'}
    />
  );
}

// ---------- Stage 2: loading ----------
const LOADING_STEPS = [
  { label: 'Extracting questions',         detail: 'Parsing intent with claude-haiku-4-5' },
  { label: 'Searching Drive',              detail: '4 questions · Google Docs only' },
  { label: 'Reading matched documents',    detail: '7 docs · trimmed to 5,000 chars each' },
  { label: 'Identifying authors',          detail: 'Linking docs to who actually owns them' },
];

function StageLoading({ onDone }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const timers = [
      setTimeout(() => setStep(1), 700),
      setTimeout(() => setStep(2), 1500),
      setTimeout(() => setStep(3), 2400),
      setTimeout(() => setStep(4), 3300),
      setTimeout(() => onDone(), 3900),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);
  return (
    <div style={{ padding: '20px 18px' }}>
      <div style={{ fontSize: 13, fontWeight: 600, letterSpacing: '-0.01em' }}>Running funnel</div>
      <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 3 }}>Usually 6–10 seconds.</div>
      <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 2 }}>
        {LOADING_STEPS.map((s, i) => {
          const state = i < step ? 'done' : i === step ? 'active' : 'pending';
          return (
            <div key={s.label} style={{
              display: 'grid', gridTemplateColumns: '20px 1fr',
              gap: 10, padding: '8px 0',
              borderBottom: i < LOADING_STEPS.length - 1 ? '1px solid var(--hair)' : 'none',
            }}>
              <StepIcon state={state} />
              <div>
                <div style={{ fontSize: 12.5, fontWeight: 500, color: state === 'pending' ? 'var(--muted-2)' : 'var(--ink)' }}>{s.label}</div>
                <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 1 }}>{s.detail}</div>
              </div>
            </div>
          );
        })}
      </div>
      <div style={{
        marginTop: 18, padding: '10px 12px',
        background: 'var(--surface-2)', border: '1px solid var(--hair)',
        borderRadius: 5, fontSize: 11.5, color: 'var(--muted)', lineHeight: 1.5,
      }}>
        <span className="mono" style={{ color: 'var(--ink-2)' }}>tip ·</span> Funnel is conservative — it only marks a question answered when the doc says so explicitly.
      </div>
    </div>
  );
}

function StepIcon({ state }) {
  if (state === 'done') {
    return (
      <div style={{ width: 16, height: 16, borderRadius: '50%', background: 'var(--success)', display: 'grid', placeItems: 'center', marginTop: 1 }}>
        <svg width="9" height="9" viewBox="0 0 9 9"><path d="M1.5 4.5 L3.7 6.6 L7.5 2.4" stroke="white" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>
      </div>
    );
  }
  if (state === 'active') {
    return (
      <div style={{ width: 16, height: 16, marginTop: 1, display: 'grid', placeItems: 'center' }}>
        <div style={{ width: 12, height: 12, border: '1.5px solid var(--hair-strong)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
      </div>
    );
  }
  return (
    <div style={{ width: 16, height: 16, marginTop: 1, display: 'grid', placeItems: 'center' }}>
      <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--hair-strong)' }} />
    </div>
  );
}

// ---------- Avatars ----------
function Avatar({ person, size = 24 }) {
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%',
      background: person.tone,
      display: 'grid', placeItems: 'center',
      color: 'white',
      fontSize: size * 0.42,
      fontWeight: 600,
      letterSpacing: '-0.01em',
      flexShrink: 0,
    }}>{person.initials}</div>
  );
}

// ---------- Stage 3: results ----------
function StageResults({ setStage, invitees, setInvitees, suggestedInvited, setSuggestedInvited }) {
  const answered = SAMPLE_RESULTS.filter(r => r.answered);
  const surviving = SAMPLE_RESULTS.filter(r => !r.answered);

  const inviteAuthor = (personId) => {
    if (suggestedInvited.includes(personId)) return;
    setSuggestedInvited([...suggestedInvited, personId]);
    if (!invitees.find(i => i.personId === personId)) {
      setInvitees([...invitees, { personId, rationale: `wrote the doc that answered "${SAMPLE_RESULTS.find(r => r.author === personId)?.question.slice(0, 40)}…"` }]);
    }
  };

  return (
    <div>
      <ResultsSummary answered={answered.length} total={SAMPLE_RESULTS.length} />

      <Section kind="answered" title="Already answered" count={answered.length} subtitle="Found in your Drive.">
        {answered.map((r, i) => (
          <AnsweredCard
            key={i}
            result={r}
            invited={suggestedInvited.includes(r.author)}
            onInvite={() => inviteAuthor(r.author)}
          />
        ))}
      </Section>

      <Section
        kind="surviving"
        title="Meeting required for"
        count={surviving.length}
        subtitle={surviving.length ? 'No clear answer in your docs.' : 'Nothing left.'}
      >
        {surviving.map((r, i) => <SurvivingCard key={i} result={r} />)}
      </Section>

      <ActionStrip onNext={() => setStage('attendees')} />
    </div>
  );
}

function ResultsSummary({ answered, total }) {
  const pct = Math.round((answered / total) * 100);
  return (
    <div style={{ padding: '16px 18px 14px', borderBottom: '1px solid var(--hair)' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
        <div style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-0.02em', whiteSpace: 'nowrap' }}>{answered} of {total}</div>
        <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>questions already answered</div>
      </div>
      <div style={{ marginTop: 10, height: 6, background: 'var(--hair)', borderRadius: 3, overflow: 'hidden', display: 'flex' }}>
        <div style={{ width: `${pct}%`, background: 'var(--success)', transition: 'width 600ms ease' }} />
      </div>
      <div style={{ marginTop: 8, fontSize: 11.5, color: 'var(--muted)', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
        <span style={{ minWidth: 0 }}>Saved an estimated <span style={{ color: 'var(--ink-2)', fontWeight: 500, whiteSpace: 'nowrap' }}>2.5 person-hours</span></span>
        <span className="mono" style={{ flexShrink: 0 }}>{pct}%</span>
      </div>
    </div>
  );
}

function Section({ kind, title, count, subtitle, children }) {
  return (
    <div style={{ borderBottom: '1px solid var(--hair)' }}>
      <div style={{ padding: '14px 18px 8px', display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink)', letterSpacing: '-0.005em', whiteSpace: 'nowrap' }}>{title}</div>
        <div style={{
          fontSize: 11, fontWeight: 500, padding: '1px 6px', borderRadius: 8,
          background: kind === 'answered' ? 'var(--success-tint)' : 'var(--warn-tint)',
          color: kind === 'answered' ? 'var(--success)' : 'var(--warn)',
          flexShrink: 0,
        }}>{count}</div>
        <div style={{ fontSize: 11.5, color: 'var(--muted)', marginLeft: 'auto', textAlign: 'right' }}>{subtitle}</div>
      </div>
      <div style={{ padding: '0 18px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        {children}
      </div>
    </div>
  );
}

function AnsweredCard({ result, invited, onInvite }) {
  const [open, setOpen] = useState(true);
  const author = PEOPLE[result.author];
  return (
    <div style={{ border: '1px solid var(--hair)', borderRadius: 6, background: 'var(--surface)', overflow: 'hidden' }}>
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          width: '100%', padding: '10px 12px',
          background: 'transparent', border: 'none',
          textAlign: 'left', cursor: 'pointer',
          display: 'grid', gridTemplateColumns: '14px 1fr 14px',
          gap: 10, alignItems: 'flex-start',
        }}
      >
        <div style={{ width: 14, height: 14, marginTop: 2, borderRadius: 3, background: 'var(--success-tint)', display: 'grid', placeItems: 'center' }}>
          <svg width="8" height="8" viewBox="0 0 9 9"><path d="M1.5 4.5 L3.7 6.6 L7.5 2.4" stroke="oklch(0.45 0.13 152)" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--ink)', lineHeight: 1.4 }}>{result.question}</div>
          {!open && (
            <div style={{
              fontSize: 12, color: 'var(--muted)', marginTop: 4, lineHeight: 1.45,
              display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
            }}>{result.answer}</div>
          )}
        </div>
        <div style={{ marginTop: 4, color: 'var(--muted-2)', fontSize: 10, transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 150ms' }}>▾</div>
      </button>
      {open && (
        <div style={{ padding: '0 12px 12px 36px', fontSize: 12, color: 'var(--ink-2)', lineHeight: 1.5 }}>
          <div>{result.answer}</div>

          {/* Source + Author row */}
          <div style={{
            marginTop: 10,
            padding: '8px 10px',
            background: 'var(--surface-2)',
            border: '1px solid var(--hair)',
            borderRadius: 5,
            display: 'flex', flexDirection: 'column', gap: 8,
          }}>
            <a
              href="#"
              onClick={(e) => e.preventDefault()}
              style={{
                fontSize: 11.5, color: 'var(--ink-2)',
                textDecoration: 'none',
                display: 'inline-flex', alignItems: 'center', gap: 6,
                minWidth: 0,
              }}
            >
              <DocGlyph />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>{result.sourceFile}</span>
              <span style={{ color: 'var(--muted-2)', flexShrink: 0 }}>↗</span>
            </a>

            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              paddingTop: 8, borderTop: '1px dashed var(--hair-strong)',
            }}>
              <Avatar person={author} size={22} />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--ink)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  by {author.name}
                </div>
                <div style={{ fontSize: 10.5, color: 'var(--muted)' }}>{result.authorRole}</div>
              </div>
              {invited ? (
                <span style={{
                  fontSize: 11, fontWeight: 500,
                  padding: '3px 8px', borderRadius: 4,
                  background: 'var(--success-tint)', color: 'var(--success)',
                  display: 'inline-flex', alignItems: 'center', gap: 4,
                  flexShrink: 0,
                }}>
                  <svg width="8" height="8" viewBox="0 0 9 9"><path d="M1.5 4.5 L3.7 6.6 L7.5 2.4" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  Invited
                </span>
              ) : (
                <button onClick={onInvite} style={{
                  fontSize: 11, fontWeight: 500,
                  padding: '4px 9px', borderRadius: 4,
                  background: 'var(--surface)', color: 'var(--accent)',
                  border: '1px solid oklch(0.85 0.06 258)',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}>+ Invite {author.name.split(' ')[0]}</button>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, marginTop: 8, alignItems: 'center' }}>
            <span className="mono" style={{ fontSize: 10.5, color: 'var(--muted-2)' }}>match · {result.matchStrength.toFixed(2)}</span>
          </div>
        </div>
      )}
    </div>
  );
}

function DocGlyph() {
  return (
    <svg width="10" height="12" viewBox="0 0 10 12" fill="none">
      <path d="M1 1 L6 1 L9 4 L9 11 L1 11 Z" stroke="var(--muted)" strokeWidth="1" fill="none"/>
      <path d="M6 1 L6 4 L9 4" stroke="var(--muted)" strokeWidth="1" fill="none"/>
      <path d="M3 6.5 L7 6.5 M3 8.5 L6 8.5" stroke="var(--muted)" strokeWidth="0.8"/>
    </svg>
  );
}

function SurvivingCard({ result }) {
  return (
    <div style={{
      border: '1px solid var(--hair)', borderRadius: 6, padding: '10px 12px',
      display: 'grid', gridTemplateColumns: '14px 1fr', gap: 10, alignItems: 'flex-start',
      background: 'var(--surface)',
    }}>
      <div style={{ width: 14, height: 14, marginTop: 2, borderRadius: 3, background: 'var(--warn-tint)', display: 'grid', placeItems: 'center' }}>
        <div style={{ width: 4, height: 4, borderRadius: '50%', background: 'var(--warn)' }} />
      </div>
      <div>
        <div style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--ink)', lineHeight: 1.4 }}>{result.question}</div>
        <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 3 }}>No clear answer in your Drive · keep for the meeting</div>
      </div>
    </div>
  );
}

function ActionStrip({ onNext }) {
  return (
    <div style={{ padding: '14px 18px 24px', display: 'flex', flexDirection: 'column', gap: 8 }}>
      <button
        onClick={onNext}
        style={{
          padding: '10px 14px',
          background: 'var(--accent)', color: 'white',
          border: 'none', borderRadius: 6,
          fontSize: 13, fontWeight: 500,
          cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
        }}
      >
        Choose attendees
        <span style={{ fontSize: 13 }}>→</span>
      </button>
      <div style={{ fontSize: 11.5, color: 'var(--muted-2)', textAlign: 'center', lineHeight: 1.5 }}>
        Next: who's coming, and why each of them.
      </div>
    </div>
  );
}

// ---------- Stage 4: attendees ----------
function StageAttendees({ setStage, invitees, setInvitees, suggestedInvited, setSuggestedInvited, meetingType }) {
  const t = MEETING_TYPES.find(m => m.id === meetingType);
  const [pendingFifth, setPendingFifth] = useState(null); // {personId} – the 5th person being added
  const [fifthRationale, setFifthRationale] = useState('');

  const updateRationale = (idx, value) => {
    const next = [...invitees];
    next[idx] = { ...next[idx], rationale: value };
    setInvitees(next);
  };
  const removeInvitee = (idx) => {
    const removed = invitees[idx];
    if (suggestedInvited.includes(removed.personId)) {
      setSuggestedInvited(suggestedInvited.filter(p => p !== removed.personId));
    }
    setInvitees(invitees.filter((_, i) => i !== idx));
  };

  // Suggested authors not yet invited
  const suggestedAuthors = SAMPLE_RESULTS
    .filter(r => r.answered && !invitees.find(i => i.personId === r.author))
    .map(r => ({ person: PEOPLE[r.author], reason: r.authorRole, question: r.question }));

  const freeSlots = 4;
  const usedFree = Math.min(invitees.length, freeSlots);
  const overflow = Math.max(0, invitees.length - freeSlots);

  const allRationalesFilled = invitees.every(i => i.rationale.trim().length > 0);
  // Fifth attendee adds a friction box not yet filled (Alex)
  const fifthBlocked = pendingFifth !== null && fifthRationale.trim().length < 12;
  const canSend = allRationalesFilled && !fifthBlocked && pendingFifth === null;

  const tryAdd5th = () => {
    setPendingFifth('alex');
    setFifthRationale('');
  };
  const confirm5th = () => {
    if (fifthRationale.trim().length < 12) return;
    setInvitees([...invitees, { personId: 'alex', rationale: fifthRationale.trim() }]);
    setPendingFifth(null);
    setFifthRationale('');
  };

  return (
    <div>
      {/* Mode banner */}
      <div style={{
        padding: '10px 18px',
        background: 'var(--accent-tint)',
        borderBottom: '1px solid oklch(0.92 0.04 258)',
        fontSize: 11.5, color: 'oklch(0.36 0.10 258)',
        fontStyle: 'italic', lineHeight: 1.5,
      }}>
        Each invitee will see this is a <strong style={{ fontStyle: 'normal', fontWeight: 600 }}>{t.label}</strong> meeting — they'll {t.id === 'decision' ? 'come ready to align, not brainstorm' : 'come prepared accordingly'}.
      </div>

      {/* Suggested */}
      {suggestedAuthors.length > 0 && (
        <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--hair)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
            <SparkleGlyph />
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink)', letterSpacing: '-0.005em' }}>
              Suggested from your Drive
            </div>
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--muted)', marginBottom: 10, lineHeight: 1.5 }}>
            People who wrote the docs that answered your questions — they probably own the next conversation too.
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {suggestedAuthors.map(({ person, reason }) => (
              <div key={person.id} style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '8px 10px',
                border: '1px dashed oklch(0.85 0.06 258)',
                borderRadius: 6,
                background: 'oklch(0.985 0.012 258)',
              }}>
                <Avatar person={person} size={26} />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--ink)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {person.name}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--muted)' }}>{reason}</div>
                </div>
                <button
                  onClick={() => {
                    setSuggestedInvited([...suggestedInvited, person.id]);
                    setInvitees([...invitees, { personId: person.id, rationale: reason }]);
                  }}
                  style={{
                    fontSize: 11, fontWeight: 500,
                    padding: '5px 9px', borderRadius: 4,
                    background: 'var(--accent)', color: 'white',
                    border: 'none', cursor: 'pointer',
                    whiteSpace: 'nowrap', flexShrink: 0,
                  }}
                >+ Invite</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Invitees */}
      <div style={{ padding: '14px 18px 6px' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 10 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink)', letterSpacing: '-0.005em' }}>Invitees</div>
          <div style={{ flex: 1 }} />
          <div style={{ fontSize: 11, color: 'var(--muted)' }} className="mono">
            {usedFree} / {freeSlots} free slots
            {overflow > 0 && <span style={{ color: 'var(--warn)' }}> · +{overflow} extra</span>}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {invitees.map((inv, idx) => {
            const person = PEOPLE[inv.personId];
            const isExtra = idx >= freeSlots;
            return (
              <InviteeRow
                key={idx + inv.personId}
                person={person}
                rationale={inv.rationale}
                onChange={(v) => updateRationale(idx, v)}
                onRemove={() => removeInvitee(idx)}
                extra={isExtra}
              />
            );
          })}

          {/* Fifth-person friction box */}
          {pendingFifth && (
            <FifthPersonFriction
              person={PEOPLE[pendingFifth]}
              value={fifthRationale}
              onChange={setFifthRationale}
              onCancel={() => { setPendingFifth(null); setFifthRationale(''); }}
              onConfirm={confirm5th}
            />
          )}

          {/* Add 5th button */}
          {!pendingFifth && invitees.length === 4 && (
            <button
              onClick={tryAdd5th}
              style={{
                marginTop: 4,
                padding: '9px 12px',
                background: 'var(--surface)',
                border: '1px dashed var(--hair-strong)',
                borderRadius: 6,
                fontSize: 12, color: 'var(--muted)',
                cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              }}
            >
              <span style={{ fontSize: 14, lineHeight: 1 }}>+</span>
              Add a 5th person
              <span style={{ fontSize: 10.5, color: 'var(--muted-2)' }}>(needs justification)</span>
            </button>
          )}
        </div>
      </div>

      {/* Actions */}
      <div style={{ padding: '14px 18px 24px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <button
          onClick={canSend ? () => setStage('updated') : null}
          disabled={!canSend}
          style={{
            padding: '10px 14px',
            background: canSend ? 'var(--accent)' : 'var(--hair)',
            color: canSend ? 'white' : 'var(--muted-2)',
            border: 'none', borderRadius: 6,
            fontSize: 13, fontWeight: 500,
            cursor: canSend ? 'pointer' : 'not-allowed',
          }}
        >
          Send invites & update event
        </button>
        {!canSend && pendingFifth && (
          <div style={{ fontSize: 11.5, color: 'oklch(0.45 0.18 25)', textAlign: 'center', lineHeight: 1.5 }}>
            Justify {PEOPLE[pendingFifth].name.split(' ')[0]}'s attendance to send.
          </div>
        )}
        <button
          onClick={() => setStage('results')}
          style={{
            padding: '8px 12px',
            background: 'var(--surface)',
            color: 'var(--muted)',
            border: '1px solid var(--hair)',
            borderRadius: 6,
            fontSize: 12, fontWeight: 500, cursor: 'pointer',
          }}
        >← Back to results</button>
      </div>
    </div>
  );
}

function SparkleGlyph() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
      <path d="M6 1 L7 5 L11 6 L7 7 L6 11 L5 7 L1 6 L5 5 Z" fill="var(--accent)" stroke="var(--accent)" strokeWidth="0.5" strokeLinejoin="round"/>
    </svg>
  );
}

function InviteeRow({ person, rationale, onChange, onRemove, extra }) {
  return (
    <div style={{
      display: 'grid', gridTemplateColumns: '26px 1fr 18px',
      gap: 10, alignItems: 'flex-start',
      padding: '8px 10px',
      border: '1px solid ' + (extra ? 'oklch(0.86 0.10 25)' : 'var(--hair)'),
      borderRadius: 6,
      background: extra ? 'oklch(0.99 0.015 25)' : 'var(--surface)',
    }}>
      <Avatar person={person} size={26} />
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--ink)', display: 'flex', gap: 6, alignItems: 'baseline' }}>
          <span style={{ whiteSpace: 'nowrap' }}>{person.name}</span>
          {extra && <span style={{ fontSize: 10, color: 'oklch(0.5 0.15 25)', fontWeight: 500 }}>extra</span>}
        </div>
        <input
          value={rationale}
          onChange={(e) => onChange(e.target.value)}
          placeholder="why this person? (e.g. signs off on rollout)"
          style={{
            width: '100%',
            marginTop: 4,
            padding: '5px 8px',
            fontSize: 11.5,
            border: '1px solid ' + (rationale.trim() ? 'var(--hair)' : 'var(--hair-strong)'),
            borderRadius: 4,
            background: rationale.trim() ? 'var(--surface-2)' : 'var(--surface)',
            color: 'var(--ink-2)',
            outline: 'none',
          }}
          onFocus={(e) => e.target.style.borderColor = 'var(--accent)'}
          onBlur={(e) => e.target.style.borderColor = rationale.trim() ? 'var(--hair)' : 'var(--hair-strong)'}
        />
      </div>
      <button
        onClick={onRemove}
        title="Remove"
        style={{
          width: 18, height: 18, marginTop: 4,
          background: 'transparent', border: 'none',
          color: 'var(--muted-2)', cursor: 'pointer',
          fontSize: 14, lineHeight: 1, padding: 0,
        }}
      >×</button>
    </div>
  );
}

function FifthPersonFriction({ person, value, onChange, onCancel, onConfirm }) {
  const ok = value.trim().length >= 12;
  return (
    <div style={{
      border: '1.5px solid oklch(0.65 0.18 25)',
      borderRadius: 6,
      background: 'oklch(0.985 0.025 25)',
      padding: '10px 12px',
      position: 'relative',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <Avatar person={person} size={26} />
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--ink)' }}>{person.name}</div>
          <div style={{ fontSize: 11, color: 'oklch(0.5 0.15 25)' }}>5th invitee · justification required</div>
        </div>
        <span style={{
          fontSize: 10, fontWeight: 600,
          padding: '2px 6px', borderRadius: 3,
          background: 'oklch(0.65 0.18 25)', color: 'white',
          letterSpacing: '0.04em',
        }}>REQUIRED</span>
      </div>

      <div style={{ fontSize: 11.5, color: 'oklch(0.4 0.12 25)', marginTop: 8, lineHeight: 1.5 }}>
        Five people in a 1-hour meeting is 5 person-hours. What unique thing does {person.name.split(' ')[0]} bring that the others don't?
      </div>

      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={3}
        placeholder={`Why does ${person.name.split(' ')[0]} specifically need to be in the room?`}
        style={{
          width: '100%',
          marginTop: 8,
          padding: '8px 10px',
          fontSize: 12,
          lineHeight: 1.5,
          border: '1px solid oklch(0.7 0.16 25)',
          borderRadius: 4,
          background: 'var(--surface)',
          color: 'var(--ink)',
          outline: 'none',
          resize: 'vertical',
          fontFamily: 'inherit',
        }}
      />

      <div style={{ display: 'flex', gap: 8, marginTop: 8, alignItems: 'center' }}>
        <button
          onClick={onCancel}
          style={{
            padding: '6px 10px',
            background: 'transparent', color: 'var(--muted)',
            border: '1px solid var(--hair)', borderRadius: 4,
            fontSize: 11.5, cursor: 'pointer',
          }}
        >Skip — keep it to 4</button>
        <div style={{ flex: 1 }} />
        <span className="mono" style={{ fontSize: 10, color: ok ? 'var(--success)' : 'oklch(0.55 0.15 25)' }}>
          {value.trim().length}/12+ chars
        </span>
        <button
          onClick={ok ? onConfirm : null}
          disabled={!ok}
          style={{
            padding: '6px 10px',
            background: ok ? 'var(--accent)' : 'var(--hair)',
            color: ok ? 'white' : 'var(--muted-2)',
            border: 'none', borderRadius: 4,
            fontSize: 11.5, fontWeight: 500,
            cursor: ok ? 'pointer' : 'not-allowed',
          }}
        >Add {person.name.split(' ')[0]}</button>
      </div>
    </div>
  );
}

// ---------- Stage 5: updated ----------
function StageUpdated({ setStage, meetingType, invitees }) {
  const t = MEETING_TYPES.find(m => m.id === meetingType);
  return (
    <div style={{ padding: '20px 18px' }}>
      <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--success-tint)', display: 'grid', placeItems: 'center' }}>
        <svg width="18" height="18" viewBox="0 0 18 18">
          <path d="M4 9 L7.5 12.5 L14 5.5" stroke="var(--success)" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </div>
      <div style={{ fontSize: 15, fontWeight: 600, marginTop: 14, letterSpacing: '-0.01em' }}>Invites sent · event updated</div>
      <p style={{ fontSize: 12.5, color: 'var(--muted)', margin: '4px 0 16px', lineHeight: 1.5 }}>
        Each attendee got a personalized "why you" line. The event description has the pre-read and surviving questions.
      </p>

      <DescriptionPreview meetingType={t} invitees={invitees} />

      <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
        <button onClick={() => setStage('input')} style={ghostBtn}>Run again</button>
        <button style={ghostBtn}>View in calendar →</button>
      </div>

      <div style={{
        marginTop: 18, padding: '12px 14px',
        border: '1px solid var(--hair)', borderRadius: 6,
        background: 'var(--surface-2)',
        fontSize: 11.5, color: 'var(--muted)', lineHeight: 1.5,
      }}>
        <div style={{ fontSize: 12, color: 'var(--ink-2)', fontWeight: 500, marginBottom: 4 }}>Tip · keep this meeting tight</div>
        With 2 questions left and {invitees.length} {invitees.length === 1 ? 'attendee' : 'attendees'}, this could be 25 minutes instead of 60.
        <button style={{
          display: 'block', marginTop: 8, padding: 0,
          background: 'transparent', border: 'none',
          color: 'var(--accent)', fontSize: 11.5,
          cursor: 'pointer', textDecoration: 'underline', textUnderlineOffset: 2,
        }}>Shorten event to 25 min</button>
      </div>
    </div>
  );
}

function DescriptionPreview({ meetingType, invitees }) {
  return (
    <div style={{ border: '1px solid var(--hair)', borderRadius: 6, overflow: 'hidden' }}>
      <div style={{
        padding: '6px 10px', background: 'var(--surface-2)',
        borderBottom: '1px solid var(--hair)',
        fontSize: 10.5, color: 'var(--muted)',
        display: 'flex', justifyContent: 'space-between',
        textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 500,
      }}>
        <span>Event description</span>
        <span className="mono" style={{ textTransform: 'none', letterSpacing: 0 }}>Markdown</span>
      </div>
      <div style={{
        padding: '12px 14px',
        fontSize: 11.5, lineHeight: 1.55,
        fontFamily: "'JetBrains Mono', monospace",
        color: 'var(--ink-2)', background: 'var(--surface)',
        maxHeight: 280, overflowY: 'auto',
      }}>
        <div style={{ color: 'var(--accent)' }}>## Mode</div>
        <div>{meetingType.label} — {meetingType.helper.toLowerCase()}</div>
        <div style={{ height: 8 }} />
        <div style={{ color: 'var(--accent)' }}>## Outcome</div>
        <div>Leave the meeting with a single chosen pricing model and an owner for the rollout deck.</div>
        <div style={{ height: 8 }} />
        <div style={{ color: 'var(--accent)' }}>## Pre-read (answered from your own Drive)</div>
        <div style={{ color: 'var(--muted)' }}>
          - <span style={{ color: 'var(--ink-2)' }}>Q3 NRR by tier:</span> 118% Enterprise, 104% Growth, 91% Starter.
        </div>
        <div style={{ color: 'var(--muted)' }}>
          - <span style={{ color: 'var(--ink-2)' }}>12% per-seat ARR impact:</span> +$4.2M over 12 months @ 8% churn.
        </div>
        <div style={{ height: 8 }} />
        <div style={{ color: 'var(--accent)' }}>## Questions for this meeting</div>
        <div>- Which model does the sales team prefer, and why?</div>
        <div>- What's the timeline for legal to update MSAs?</div>
        <div style={{ height: 8 }} />
        <div style={{ color: 'var(--accent)' }}>## Attendees</div>
        {invitees.map((inv, i) => {
          const p = PEOPLE[inv.personId];
          return (
            <div key={i} style={{ color: 'var(--muted)' }}>
              - <span style={{ color: 'var(--ink-2)' }}>{p.name}:</span> {inv.rationale || '—'}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------- shared ----------
const iconBtn = {
  width: 26, height: 26,
  display: 'grid', placeItems: 'center',
  background: 'transparent', border: '1px solid transparent',
  borderRadius: 5, color: 'var(--muted)',
  cursor: 'pointer', fontSize: 18, lineHeight: 1,
};

const ghostBtn = {
  flex: 1, padding: '8px 12px',
  background: 'var(--surface)',
  color: 'var(--ink-2)',
  border: '1px solid var(--hair-strong)',
  borderRadius: 6,
  fontSize: 12.5, fontWeight: 500, cursor: 'pointer',
};

window.Sidebar = Sidebar;
window.MEETING_TYPES = MEETING_TYPES;
