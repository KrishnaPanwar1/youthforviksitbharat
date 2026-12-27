import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Calendar,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Image as ImageIcon,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  Plus,
  RotateCcw,
  Save,
  Settings,
  Trash2,
  Upload,
  Vote,
} from 'lucide-react';
import { PageTransition } from '../components/layout/PageTransition';
import { Button } from '../components/ui/Button';
import { PatternBackdrop } from '../components/ui/PatternBackdrop';
import { Toast } from '../components/ui/Toast';
import { useSiteData } from '../context/SiteDataContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { cn } from '../lib/cn';
import { supabase } from '../lib/supabase';

const TABS = [
  { id: 'voting', label: 'Voting & Results', icon: Vote },
  { id: 'events', label: 'Events', icon: Calendar },
  { id: 'pages', label: 'Home & About', icon: FileText },
  { id: 'initiatives', label: 'Initiatives & Gallery', icon: ImageIcon },
  { id: 'settings', label: 'Settings & Backup', icon: Settings },
];

export default function Admin() {
  usePageMeta({
    title: 'Admin Dashboard',
    description: 'Administrative control panel for Youth for Viksit Bharat.',
    path: '/admin',
  });

  const {
    data,
    isSupabaseConfigured,
    dbSynced,
    dbError,
    refreshFromSupabase,
    clearPrivateVotingData,
    votingIdVotesByPoll,
    updateSection,
    updateVotingConfig,
    addRegisteredEmails,
    removeRegisteredEmail,
    clearRegisteredEmails,
    registeredVotingIds,
    addRegisteredVotingIds,
    removeRegisteredVotingId,
    clearRegisteredVotingIds,
    createPoll,
    addPollOption,
    removePollOption,
    toggleAllowMultiple,
    setPollVerificationMode,
    togglePollStatus,
    resetPollVotes,
    deletePoll,
    resetAllToDefaults,
    importAllData,
  } = useSiteData();

  const [authed, setAuthed] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authError, setAuthError] = useState('');
  const [activeTab, setActiveTab] = useState('voting');
  const [toastMsg, setToastMsg] = useState('');

  useEffect(
    () => () => {
      if (supabase?.auth.isAdminSession) {
        supabase.auth.signOut();
        clearPrivateVotingData();
      }
    },
    [clearPrivateVotingData]
  );

  const notify = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3200);
  };

  // --- Draft States ---
  const [comingSoonDraft, setComingSoonDraft] = useState({
    comingSoonTitle: data.voting.comingSoonTitle || 'Voting Coming Soon',
    comingSoonMessage:
      data.voting.comingSoonMessage ||
      'Official event voting is currently closed and will open soon. Please check back for updates.',
  });

  const [pollForm, setPollForm] = useState({
    eventName: data.events.officialEvent.fullName,
    question: '',
    allowMultipleVotes: true,
    verificationMode: 'open',
    candidates: [
      { name: '', subtitle: '', photo: '' },
      { name: '', subtitle: '', photo: '' },
    ],
  });
  const [addCandidateMap, setAddCandidateMap] = useState({});
  const [emailBulkInput, setEmailBulkInput] = useState('');
  const [emailFilter, setEmailFilter] = useState('');
  const [votingIdBulkInput, setVotingIdBulkInput] = useState('');
  const [votingIdFilter, setVotingIdFilter] = useState('');

  const [officialEventForm, setOfficialEventForm] = useState({
    ...data.events.officialEvent,
    aboutText: data.events.officialEvent.aboutParagraphs.join('\n\n'),
  });
  const [newEventForm, setNewEventForm] = useState({
    fullName: '',
    dates: '',
    venueFull: '',
    statusBadge: 'REGISTRATION CLOSED',
    description: '',
    posterSrc: '',
  });
  const [homeAboutForm, setHomeAboutForm] = useState({
    heroKicker: data.home.hero.kicker,
    heroLine1: data.home.hero.headingLine1,
    heroLine2: data.home.hero.headingLine2,
    heroSubtitle: data.home.hero.subtitle,
    heroVisualSrc: data.home.hero.visual?.src || '',
    announcementEnabled: data.home.announcement?.enabled !== false,
    announcementNews: Array.isArray(data.home.announcement?.news)
      ? data.home.announcement.news.join('\n')
      : '',
    aboutHeading: data.home.about.heading,
    aboutDescription: data.home.about.description,
    aboutImage: data.home.about.image || '',
    visionStatement: data.about.vision.statement,
    missionStatement: data.about.mission.statement,
    ctaHeading: data.home.ctaBand.heading,
    ctaCopy: data.home.ctaBand.copy,
  });
  const [newPhotoForm, setNewPhotoForm] = useState({
    target: 'organizationGallery',
    src: '',
    caption: '',
    alt: '',
  });
  const [siteForm, setSiteForm] = useState(data.site);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!supabase) {
      setAuthError('Supabase must be configured before administrator sign-in is available.');
      return;
    }

    setIsLoggingIn(true);
    setAuthError('');
    try {
      const { data: authData, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });
      if (loginError || !authData?.user?.id) {
        setAuthError(
          loginError?.message || 'Sign-in failed. Check your email and password.'
        );
        return;
      }

      const { data: adminRow, error: permissionError } = await supabase
        .from('admin_users')
        .select('user_id')
        .eq('user_id', authData.user.id)
        .maybeSingle();
      if (permissionError || !adminRow) {
        await supabase.auth.signOut();
        setAuthError(
          permissionError
            ? 'Could not verify administrator access. Apply the secure Supabase schema and try again.'
            : 'This account is not authorized as an administrator.'
        );
        return;
      }

      supabase.auth.setAdminSession(true);
      if (!(await refreshFromSupabase())) {
        await supabase.auth.signOut();
        clearPrivateVotingData();
        setAuthError(
          dbError || 'Could not load protected website data. Check the Supabase schema and connection.'
        );
        return;
      }
      setAuthed(true);
      setPassword('');
    } catch (error) {
      await supabase.auth.signOut();
      setAuthError(error?.message || 'Sign-in failed. Please try again.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    setAuthed(false);
    clearPrivateVotingData();
    if (supabase) {
      const { error } = await supabase.auth.signOut();
      if (error) {
        setAuthError('Signed out locally, but Supabase could not revoke the session.');
      }
    }
  };

  const handleCandidateFileUpload = (index, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      notify('Please choose a portrait photo under 1.5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPollForm((prev) => ({
          ...prev,
          candidates: prev.candidates.map((c, i) =>
            i === index ? { ...c, photo: reader.result } : c
          ),
        }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleExistingPollCandidateUpload = (pollId, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      notify('Please choose a portrait photo under 1.5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAddCandidateMap((prev) => ({
          ...prev,
          [pollId]: { ...(prev[pollId] || {}), photo: reader.result },
        }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreatePoll = (e) => {
    e.preventDefault();
    if (
      pollForm.verificationMode === 'voting-id' &&
      registeredVotingIds.length === 0
    ) {
      notify('Add at least one voting ID before creating this restricted poll.');
      return;
    }

    const validCandidates = pollForm.candidates
      .map((c) => ({
        name: c.name.trim(),
        subtitle: c.subtitle.trim(),
        photo: c.photo.trim() || null,
      }))
      .filter((c) => c.name);

    if (!pollForm.question.trim() || validCandidates.length < 2) {
      notify('Please provide a question and at least 2 named candidates/options.');
      return;
    }

    const matchedAdditional = (data.events.additionalEvents || []).find(
      (ev) => ev.fullName === pollForm.eventName
    );
    const eventId =
      pollForm.eventName === data.events.officialEvent.fullName
        ? data.events.officialEvent.id
        : matchedAdditional?.id || 'custom-event';

    createPoll({
      eventId,
      eventName: pollForm.eventName.trim() || data.events.officialEvent.fullName,
      question: pollForm.question.trim(),
      allowMultipleVotes: pollForm.allowMultipleVotes,
      requireRegisteredEmail: pollForm.verificationMode === 'email',
      requireVotingId: pollForm.verificationMode === 'voting-id',
      options: validCandidates,
    });
    setPollForm((prev) => ({
      ...prev,
      question: '',
      verificationMode: 'open',
      allowMultipleVotes: true,
      candidates: [
        { name: '', subtitle: '', photo: '' },
        { name: '', subtitle: '', photo: '' },
      ],
    }));
    notify('New candidate/event voting poll created.');
  };

  const handleBulkAddEmails = (e) => {
    e.preventDefault();
    const tokens = emailBulkInput
      .split(/[\s,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const added = addRegisteredEmails(tokens);
    if (added > 0) {
      setEmailBulkInput('');
      notify(`Added ${added} registered email${added === 1 ? '' : 's'} to voter database.`);
    } else {
      notify('No new valid email addresses found.');
    }
  };

  const handleEmailCsvUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const matches = text.match(/[^\s,;<>"]+@[^\s,;<>"]+\.[^\s,;<>"]+/g) || [];
      const added = addRegisteredEmails(matches);
      notify(
        added > 0
          ? `Imported ${added} registered email${added === 1 ? '' : 's'}.`
          : 'No new valid emails found in file.'
      );
    };
    reader.readAsText(file);
  };

  const handleBulkAddVotingIds = async (e) => {
    e.preventDefault();
    const tokens = votingIdBulkInput
      .split(/[\s,;]+/)
      .map((value) => value.trim())
      .filter(Boolean);
    const result = await addRegisteredVotingIds(tokens);
    if (result.error) {
      notify(`Could not add voting IDs: ${result.error}`);
      return;
    }
    if (result.added > 0) setVotingIdBulkInput('');
    if (result.invalidCount > 0) {
      notify(
        `Added ${result.added} ID${result.added === 1 ? '' : 's'}; ${result.invalidCount} invalid ID${result.invalidCount === 1 ? '' : 's'} skipped.`
      );
    } else {
      notify(
        result.added > 0
          ? `Added ${result.added} voting ID${result.added === 1 ? '' : 's'}.`
          : 'No new valid voting IDs found.'
      );
    }
  };

  const handleVotingIdCsvUpload = (e) => {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const tokens = String(reader.result || '')
        .split(/[\s,;]+/)
        .map((value) => value.trim())
        .filter(Boolean);
      const result = await addRegisteredVotingIds(tokens);
      if (result.error) {
        notify(`Could not import voting IDs: ${result.error}`);
      } else {
        notify(
          result.added > 0
            ? `Imported ${result.added} voting ID${result.added === 1 ? '' : 's'}.`
            : 'No new valid voting IDs found in file.'
        );
      }
      input.value = '';
    };
    reader.readAsText(file);
  };

  const handleSaveOfficialEvent = (e) => {
    e.preventDefault();
    const paragraphs = officialEventForm.aboutText
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);

    updateSection('events', (prev) => ({
      ...prev,
      officialEvent: {
        ...prev.officialEvent,
        shortName: officialEventForm.shortName,
        fullName: officialEventForm.fullName,
        subtitle: officialEventForm.subtitle,
        dates: officialEventForm.dates,
        venueShort: officialEventForm.venueShort,
        venueFull: officialEventForm.venueFull,
        statusBadge: officialEventForm.statusBadge,
        registrationStatus:
          officialEventForm.statusBadge.toUpperCase().includes('CLOSED')
            ? 'CLOSED'
            : 'OPEN',
        poster: {
          ...prev.officialEvent.poster,
          src: officialEventForm.poster.src,
        },
        aboutParagraphs:
          paragraphs.length > 0 ? paragraphs : prev.officialEvent.aboutParagraphs,
        informationRows: [
          { label: 'Event', value: officialEventForm.fullName },
          { label: 'Date', value: officialEventForm.dates },
          { label: 'Venue', value: officialEventForm.venueFull },
          {
            label: 'Registration',
            value: officialEventForm.statusBadge.toUpperCase().includes('CLOSED')
              ? 'Closed'
              : officialEventForm.statusBadge,
          },
        ],
      },
    }));
    notify('Official event details saved.');
  };

  const handleAddEvent = (e) => {
    e.preventDefault();
    if (!newEventForm.fullName.trim()) {
      notify('Please enter an event name.');
      return;
    }
    const created = {
      id: `event-${Date.now()}`,
      ...newEventForm,
      fullName: newEventForm.fullName.trim(),
      dates: newEventForm.dates.trim() || 'Date to be announced',
      venueFull: newEventForm.venueFull.trim() || 'Venue to be announced',
    };
    updateSection('events', (prev) => ({
      ...prev,
      additionalEvents: [...(prev.additionalEvents || []), created],
    }));
    setNewEventForm({
      fullName: '',
      dates: '',
      venueFull: '',
      statusBadge: 'REGISTRATION CLOSED',
      description: '',
      posterSrc: '',
    });
    notify('Additional event added.');
  };

  const handleDeleteAdditionalEvent = (id) => {
    updateSection('events', (prev) => ({
      ...prev,
      additionalEvents: (prev.additionalEvents || []).filter(
        (ev) => ev.id !== id
      ),
    }));
    notify('Event removed.');
  };

  const handleSaveHomeAbout = (e) => {
    e.preventDefault();
    updateSection('home', (prev) => ({
      ...prev,
      hero: {
        ...prev.hero,
        kicker: homeAboutForm.heroKicker,
        headingLine1: homeAboutForm.heroLine1,
        headingLine2: homeAboutForm.heroLine2,
        subtitle: homeAboutForm.heroSubtitle,
        visual: {
          ...prev.hero.visual,
          src: homeAboutForm.heroVisualSrc,
        },
      },
      announcement: {
        ...prev.announcement,
        enabled: homeAboutForm.announcementEnabled,
        news: homeAboutForm.announcementNews
          .split(/\r?\n/)
          .map((item) => item.trim())
          .filter(Boolean),
      },
      about: {
        ...prev.about,
        heading: homeAboutForm.aboutHeading,
        description: homeAboutForm.aboutDescription,
        image: homeAboutForm.aboutImage || null,
      },
      ctaBand: {
        ...prev.ctaBand,
        heading: homeAboutForm.ctaHeading,
        copy: homeAboutForm.ctaCopy,
      },
    }));

    updateSection('about', (prev) => ({
      ...prev,
      vision: { ...prev.vision, statement: homeAboutForm.visionStatement },
      mission: { ...prev.mission, statement: homeAboutForm.missionStatement },
    }));

    notify('Home and About content updated.');
  };

  const handleUpdateInitiative = (idx, field, value) => {
    updateSection('initiatives', (prev) => ({
      ...prev,
      sections: prev.sections.map((sec, i) =>
        i === idx ? { ...sec, [field]: value } : sec
      ),
    }));
  };

  const handleImageFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.8 * 1024 * 1024) {
      notify('Please choose an image under 1.8 MB for browser storage.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setNewPhotoForm((prev) => ({ ...prev, src: reader.result }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddGalleryItem = (e) => {
    e.preventDefault();
    if (!newPhotoForm.src.trim()) {
      notify('Please enter an image path/URL or upload a file.');
      return;
    }
    const targetKey = newPhotoForm.target;
    const item = {
      id: `photo-${Date.now()}`,
      src: newPhotoForm.src.trim(),
      alt:
        newPhotoForm.alt.trim() ||
        newPhotoForm.caption.trim() ||
        'Organization photo',
      caption: newPhotoForm.caption.trim(),
    };
    updateSection('gallery', (prev) => ({
      ...prev,
      [targetKey]: {
        ...prev[targetKey],
        items: [item, ...(prev[targetKey]?.items || [])],
      },
    }));
    setNewPhotoForm((prev) => ({ ...prev, src: '', caption: '', alt: '' }));
    notify('Gallery image added.');
  };

  const handleDeleteGalleryItem = (targetKey, id) => {
    updateSection('gallery', (prev) => ({
      ...prev,
      [targetKey]: {
        ...prev[targetKey],
        items: (prev[targetKey]?.items || []).filter((item) => item.id !== id),
      },
    }));
    notify('Gallery image removed.');
  };

  const handleSaveSiteSettings = (e) => {
    e.preventDefault();
    updateSection('site', siteForm);
    notify('Site settings saved.');
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'yfvb-site-config.json';
    a.click();
    URL.revokeObjectURL(url);
    notify('Exported configuration JSON.');
  };

  const handleImportJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        importAllData(parsed);
        notify('Imported configuration JSON.');
      } catch {
        notify('Invalid JSON file.');
      }
    };
    reader.readAsText(file);
  };

  const inputClass =
    'mt-1.5 block w-full rounded-md border border-border-strong bg-white px-3.5 py-2.5 text-sm text-navy focus:border-navy focus:outline-none focus:ring-2 focus:ring-saffron/30';

  if (!authed) {
    return (
      <PageTransition>
        <section className="relative overflow-hidden border-b border-navy/15 bg-navy py-14 text-white">
          <PatternBackdrop className="text-white" opacityClass="opacity-[0.055]" />
          <div className="container-site relative z-10 text-center">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-saffron">
              Direct URL Access Only
            </p>
            <h1 className="mt-2 font-display text-3xl md:text-4xl font-bold text-white">
              Admin Login
            </h1>
          </div>
        </section>

        <section className="section-pad bg-cream">
          <div className="container-site">
            <div className="mx-auto max-w-md rounded-lg border border-border bg-ivory p-7 md:p-9 shadow-card">
              <div className="flex items-center gap-3 border-b border-border pb-4">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-navy text-saffron">
                  <Lock className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-display text-lg font-bold text-navy">
                    Website Control Panel
                  </h2>
                  <p className="text-xs text-slate-muted">
                    Manage voting status, vote tallies, results, events, and content
                  </p>
                </div>
              </div>

              <form onSubmit={handleLogin} className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="admin-email"
                    className="block text-sm font-semibold text-navy"
                  >
                    Administrator Email
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    autoComplete="username"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setAuthError('');
                    }}
                    placeholder="admin@example.com"
                    className={inputClass}
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-password"
                    className="block text-sm font-semibold text-navy"
                  >
                    Administrator Password
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      id="admin-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setAuthError('');
                      }}
                      placeholder="Enter your Supabase Auth password"
                      className={cn(inputClass, 'mt-0 pr-11')}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-muted hover:text-navy cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {authError && (
                  <p role="alert" className="text-xs font-medium text-red-700">
                    {authError}
                  </p>
                )}

                {!isSupabaseConfigured && (
                  <p className="rounded border border-border bg-cream px-3 py-2 text-xs text-slate-muted">
                    Configure the Supabase project URL and public key before signing in.
                  </p>
                )}

                <Button
                  type="submit"
                  variant="primary"
                  className="w-full"
                  disabled={!isSupabaseConfigured || isLoggingIn}
                >
                  {isLoggingIn ? 'Signing In…' : 'Sign In to Dashboard'}
                </Button>
                <p className="text-xs text-slate-muted">
                  Access is granted only to accounts added to the Supabase administrator allow-list.
                </p>
              </form>
            </div>
          </div>
        </section>
      </PageTransition>
    );
  }

  const votingEnabled = data.voting.votingEnabled !== false;
  const showResults = Boolean(data.voting.showResults);

  const allEventNames = [
    data.events.officialEvent.fullName,
    ...(data.events.additionalEvents || []).map((ev) => ev.fullName),
  ];

  return (
    <PageTransition>
      {/* Admin Top Banner */}
      <section className="relative overflow-hidden border-b border-navy/15 bg-navy py-10 text-white">
        <PatternBackdrop className="text-white" opacityClass="opacity-[0.05]" />
        <div className="container-site relative z-10 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-saffron">
              Administration
            </p>
            <h1 className="mt-1 font-display text-2xl md:text-3xl font-bold text-white">
              Website Control Dashboard
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md border px-3 py-2 text-xs font-semibold',
                isSupabaseConfigured && dbSynced
                  ? 'border-green/50 bg-green/20 text-white'
                  : 'border-white/25 bg-white/10 text-white/85'
              )}
            >
              <span>
                {isSupabaseConfigured
                  ? dbSynced
                    ? 'Database: Supabase Connected'
                    : 'Database: Connecting Supabase...'
                  : 'Storage: Browser LocalStorage'}
              </span>
            </span>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-md border border-white/30 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white hover:text-navy transition-colors"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>View Website</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-md bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </section>

      {dbError && (
        <div
          role="alert"
          className="container-site mt-4 rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          Supabase sync error: {dbError}
        </div>
      )}

      {/* Main Dashboard Layout */}
      <section className="section-pad bg-cream">
        <div className="container-site">
          {/* Tab Strip */}
          <div
            role="tablist"
            aria-label="Admin control sections"
            className="no-scrollbar mb-8 flex gap-2 overflow-x-auto border-b border-border pb-3"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'inline-flex shrink-0 items-center gap-2 rounded-md px-4 py-2 text-xs md:text-sm font-semibold transition-colors cursor-pointer',
                    isActive
                      ? 'bg-navy text-white'
                      : 'border border-border bg-ivory text-navy hover:bg-cream-deep/60'
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* TAB 1: VOTING MASTER CONTROLS, ADMIN-ONLY TALLIES & RESULTS */}
          {activeTab === 'voting' && (
            <div className="space-y-8">
              {/* Two Master Switches: Voting ON/OFF & Show Results ON/OFF */}
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {/* Master Switch 1: Voting ON / OFF */}
                <div className="rounded-lg border border-border bg-ivory p-6 shadow-subtle">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-muted">
                        Portal Control 01
                      </span>
                      <h2 className="mt-1 font-display text-lg font-bold text-navy">
                        Voting Portal Status
                      </h2>
                      <p className="mt-1 text-xs leading-relaxed text-slate-muted">
                        When switched OFF, the main Voting portal and Home
                        section display &ldquo;Voting Coming Soon&rdquo;.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        updateVotingConfig({ votingEnabled: !votingEnabled });
                        notify(
                          !votingEnabled
                            ? 'Voting Portal is now ON.'
                            : 'Voting Portal turned OFF — "Voting Coming Soon" is now displayed.'
                        );
                      }}
                      className={cn(
                        'shrink-0 rounded-md px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer',
                        votingEnabled
                          ? 'bg-green text-white hover:bg-green-dark'
                          : 'bg-navy text-white hover:bg-navy-light'
                      )}
                    >
                      {votingEnabled ? 'Voting: ON' : 'Voting: OFF'}
                    </button>
                  </div>

                  {/* Customizable Coming Soon Copy */}
                  <div className="mt-4 space-y-2 border-t border-border pt-4">
                    <input
                      type="text"
                      value={comingSoonDraft.comingSoonTitle}
                      onChange={(e) =>
                        setComingSoonDraft((p) => ({
                          ...p,
                          comingSoonTitle: e.target.value,
                        }))
                      }
                      placeholder="Voting Coming Soon"
                      className={cn(inputClass, 'mt-0 text-xs')}
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={comingSoonDraft.comingSoonMessage}
                        onChange={(e) =>
                          setComingSoonDraft((p) => ({
                            ...p,
                            comingSoonMessage: e.target.value,
                          }))
                        }
                        placeholder="Message when voting is OFF"
                        className={cn(inputClass, 'mt-0 flex-1 text-xs')}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          updateVotingConfig(comingSoonDraft);
                          notify('Coming Soon message saved.');
                        }}
                        className="shrink-0 rounded-md border border-border bg-white px-3 py-1.5 text-xs font-semibold text-navy hover:bg-cream cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                </div>

                {/* Master Switch 2: Show Results ON / OFF */}
                <div className="rounded-lg border border-border bg-ivory p-6 shadow-subtle">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-muted">
                        Portal Control 02
                      </span>
                      <h2 className="mt-1 font-display text-lg font-bold text-navy">
                        Show Results on Website
                      </h2>
                      <p className="mt-1 text-xs leading-relaxed text-slate-muted">
                        Vote counts are hidden from the public website and shown
                        only in this Admin Dashboard until you switch Results ON.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        updateVotingConfig({ showResults: !showResults });
                        notify(
                          !showResults
                            ? 'Voting Results are now visible on the public website.'
                            : 'Public Results hidden — vote counts are now Admin-only.'
                        );
                      }}
                      className={cn(
                        'shrink-0 rounded-md px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer',
                        showResults
                          ? 'bg-saffron text-navy hover:bg-saffron-hover'
                          : 'border border-border bg-white text-navy hover:bg-cream'
                      )}
                    >
                      {showResults ? 'Results: ON' : 'Results: OFF'}
                    </button>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-border pt-4 text-xs">
                    <label className="inline-flex items-center gap-2 font-medium text-navy cursor-pointer">
                      <input
                        type="checkbox"
                        checked={data.voting.showOnHome !== false}
                        onChange={(e) =>
                          updateVotingConfig({ showOnHome: e.target.checked })
                        }
                        className="h-4 w-4 accent-navy"
                      />
                      <span>Display Voting section on Home page</span>
                    </label>
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-muted">
                      <BarChart3 className="h-3.5 w-3.5 text-saffron" aria-hidden="true" />
                      <span>
                        {showResults ? 'Publicly Visible' : 'Admin-Only Tallies'}
                      </span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Registered Voter Email Database */}
              <div className="rounded-lg border border-border bg-ivory p-6 shadow-subtle">
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <form
                    onSubmit={handleBulkAddEmails}
                    className="lg:col-span-5 space-y-3"
                  >
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-saffron" aria-hidden="true" />
                      <h2 className="font-display text-lg font-bold text-navy">
                        Registered Voter Emails ({(data.voting.registeredEmails || []).length})
                      </h2>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-muted">
                      Feed Gmail or email addresses here. For any poll set to{' '}
                      <strong className="text-navy">Registered Email Only</strong>,
                      only emails in this database can vote (strictly 1 vote per email).
                    </p>

                    <textarea
                      rows={4}
                      value={emailBulkInput}
                      onChange={(e) => setEmailBulkInput(e.target.value)}
                      placeholder={'Paste one or more emails (comma or newline separated):\nstudent1@gmail.com\nstudent2@gmail.com'}
                      className={inputClass}
                    />

                    <div className="flex flex-wrap items-center gap-2">
                      <Button type="submit" variant="primary" size="sm">
                        Add Emails
                      </Button>
                      <label className="inline-flex items-center gap-1.5 rounded-md border border-border bg-white px-3 py-2 text-xs font-semibold text-navy hover:bg-cream cursor-pointer">
                        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Import CSV / TXT</span>
                        <input
                          type="file"
                          accept=".csv,.txt,text/csv,text/plain"
                          onChange={handleEmailCsvUpload}
                          className="sr-only"
                        />
                      </label>
                    </div>
                  </form>

                  <div className="lg:col-span-7 flex flex-col justify-between space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <input
                        type="search"
                        value={emailFilter}
                        onChange={(e) => setEmailFilter(e.target.value)}
                        placeholder="Search registered emails..."
                        className="w-full sm:w-64 rounded-md border border-border-strong bg-white px-3 py-1.5 text-xs text-navy"
                      />
                      {(data.voting.registeredEmails || []).length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            clearRegisteredEmails();
                            notify('Cleared registered email list.');
                          }}
                          className="rounded border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                        >
                          Clear All
                        </button>
                      )}
                    </div>

                    <div className="max-h-48 overflow-y-auto rounded-md border border-border bg-cream p-3">
                      {(data.voting.registeredEmails || []).length === 0 ? (
                        <p className="py-6 text-center text-xs text-slate-muted">
                          No registered emails added yet. Add emails on the left
                          before enabling &ldquo;Registered Email Only&rdquo; on a poll.
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {(data.voting.registeredEmails || [])
                            .filter((em) =>
                              em.includes(emailFilter.trim().toLowerCase())
                            )
                            .map((email) => (
                              <span
                                key={email}
                                className="inline-flex items-center gap-1.5 rounded border border-border bg-white px-2.5 py-1 text-xs font-medium text-navy"
                              >
                                <span>{email}</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    removeRegisteredEmail(email);
                                    notify(`Removed ${email}`);
                                  }}
                                  aria-label={`Remove ${email}`}
                                  className="text-red-700 hover:text-red-900 cursor-pointer"
                                >
                                  ×
                                </button>
                              </span>
                            ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Private Voting ID Database */}
              <div className="rounded-lg border border-border bg-ivory p-6 shadow-subtle">
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <form
                    onSubmit={handleBulkAddVotingIds}
                    className="space-y-3 lg:col-span-5"
                  >
                    <div className="flex items-center gap-2">
                      <KeyRound className="h-4 w-4 text-saffron" aria-hidden="true" />
                      <h2 className="font-display text-lg font-bold text-navy">
                        Registered Voting IDs ({registeredVotingIds.length})
                      </h2>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-muted">
                      Only IDs listed here can vote in polls set to{' '}
                      <strong className="text-navy">Voting ID Only</strong>.
                      No email or OTP is needed. Use unique, hard-to-guess IDs;
                      each ID can vote once per poll. Removing an ID does not
                      reset a vote already cast with it.
                    </p>
                    <textarea
                      rows={4}
                      value={votingIdBulkInput}
                      onChange={(e) => setVotingIdBulkInput(e.target.value)}
                      placeholder={'Paste IDs (comma or newline separated):\nYV-2026-AB12-CD34'}
                      className={inputClass}
                    />
                    <p className="text-[11px] text-slate-muted">
                      IDs must be 8–64 letters, numbers, hyphens, or underscores.
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button type="submit" variant="primary" size="sm">
                        Add Voting IDs
                      </Button>
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border bg-white px-3 py-2 text-xs font-semibold text-navy hover:bg-cream">
                        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Import CSV / TXT</span>
                        <input
                          type="file"
                          accept=".csv,.txt,text/csv,text/plain"
                          onChange={handleVotingIdCsvUpload}
                          className="sr-only"
                        />
                      </label>
                    </div>
                  </form>

                  <div className="flex flex-col justify-between space-y-3 lg:col-span-7">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <input
                        type="search"
                        value={votingIdFilter}
                        onChange={(e) => setVotingIdFilter(e.target.value)}
                        placeholder="Search voting IDs..."
                        className="w-full rounded-md border border-border-strong bg-white px-3 py-1.5 text-xs text-navy sm:w-64"
                      />
                      {registeredVotingIds.length > 0 && (
                        <button
                          type="button"
                          onClick={async () => {
                            if (!window.confirm('Remove all registered voting IDs?')) {
                              return;
                            }
                            const result = await clearRegisteredVotingIds();
                            notify(
                              result.ok
                                ? 'Cleared registered voting IDs.'
                                : `Could not clear voting IDs: ${result.error}`
                            );
                          }}
                          className="cursor-pointer rounded border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                        >
                          Clear All
                        </button>
                      )}
                    </div>
                    <div className="max-h-48 overflow-y-auto rounded-md border border-border bg-cream p-3">
                      {registeredVotingIds.length === 0 ? (
                        <p className="py-6 text-center text-xs text-slate-muted">
                          No voting IDs added yet. Add IDs before enabling
                          &ldquo;Voting ID Only&rdquo; on a poll.
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {registeredVotingIds
                            .filter((id) =>
                              id.includes(votingIdFilter.trim().toUpperCase())
                            )
                            .map((id) => (
                              <span
                                key={id}
                                className="inline-flex items-center gap-1.5 rounded border border-border bg-white px-2.5 py-1 text-xs font-medium text-navy"
                              >
                                <span>{id}</span>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const result = await removeRegisteredVotingId(id);
                                    notify(
                                      result.ok
                                        ? 'Removed voting ID.'
                                        : `Could not remove voting ID: ${result.error}`
                                    );
                                  }}
                                  aria-label={`Remove voting ID ${id}`}
                                  className="cursor-pointer text-red-700 hover:text-red-900"
                                >
                                  ×
                                </button>
                              </span>
                            ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Create Poll + Admin-Only Vote Tallies */}
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                <form
                  onSubmit={handleCreatePoll}
                  className="lg:col-span-5 space-y-4 rounded-lg border border-border bg-ivory p-6 shadow-subtle"
                >
                  <h2 className="font-display text-xl font-bold text-navy border-b border-border pb-3">
                    Create Voting Poll
                  </h2>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-muted">
                      Select Event
                    </label>
                    <select
                      value={pollForm.eventName}
                      onChange={(e) =>
                        setPollForm((prev) => ({
                          ...prev,
                          eventName: e.target.value,
                        }))
                      }
                      className={inputClass}
                    >
                      {allEventNames.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-muted">
                      Poll Title / Motion
                    </label>
                    <input
                      type="text"
                      required
                      value={pollForm.question}
                      onChange={(e) =>
                        setPollForm((prev) => ({
                          ...prev,
                          question: e.target.value,
                        }))
                      }
                      placeholder="e.g. Best Speaker — Youth Parliament Session"
                      className={inputClass}
                    />
                  </div>

                  <div className="space-y-2 border-t border-border pt-3">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-muted">
                      Voter Verification
                    </label>
                    <select
                      value={pollForm.verificationMode}
                      onChange={(e) =>
                        setPollForm((prev) => ({
                          ...prev,
                          verificationMode: e.target.value,
                          allowMultipleVotes:
                            e.target.value === 'open'
                              ? prev.allowMultipleVotes
                              : false,
                        }))
                      }
                      className={inputClass}
                    >
                      <option value="open">Open Public Voting</option>
                      <option value="email">Registered Email (OTP)</option>
                      <option
                        value="voting-id"
                        disabled={registeredVotingIds.length === 0}
                      >
                        Voting ID (No OTP)
                      </option>
                    </select>

                    {pollForm.verificationMode === 'email' && (
                      <p className="text-xs leading-relaxed text-slate-muted">
                        Only registered email addresses can vote after email verification.
                      </p>
                    )}
                    {pollForm.verificationMode === 'voting-id' && (
                      <p className="text-xs leading-relaxed text-slate-muted">
                        Only IDs in the registered voting ID list can vote. No email
                        or OTP is required; each ID gets one vote in this poll.
                      </p>
                    )}

                    {pollForm.verificationMode === 'open' && (
                      <label className="flex items-center gap-2.5 text-xs font-semibold text-navy cursor-pointer">
                        <input
                          type="checkbox"
                          checked={pollForm.allowMultipleVotes}
                          onChange={(e) =>
                            setPollForm((prev) => ({
                              ...prev,
                              allowMultipleVotes: e.target.checked,
                            }))
                          }
                          className="h-4 w-4 accent-navy"
                        />
                        <span>Allow visitors to add multiple votes</span>
                      </label>
                    )}
                  </div>

                  <div className="space-y-3 border-t border-border pt-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-muted">
                        Candidates / Options (Face + Name)
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setPollForm((prev) => ({
                            ...prev,
                            candidates: [
                              ...prev.candidates,
                              { name: '', subtitle: '', photo: '' },
                            ],
                          }))
                        }
                        className="inline-flex items-center gap-1 rounded border border-border bg-white px-2.5 py-1 text-xs font-semibold text-navy hover:bg-cream cursor-pointer"
                      >
                        <Plus className="h-3 w-3" aria-hidden="true" />
                        <span>Add Candidate</span>
                      </button>
                    </div>

                    {pollForm.candidates.map((cand, idx) => (
                      <div
                        key={idx}
                        className="space-y-2 rounded-md border border-border bg-cream p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-navy">
                            Candidate / Option {idx + 1}
                          </span>
                          {pollForm.candidates.length > 2 && (
                            <button
                              type="button"
                              onClick={() =>
                                setPollForm((prev) => ({
                                  ...prev,
                                  candidates: prev.candidates.filter(
                                    (_, i) => i !== idx
                                  ),
                                }))
                              }
                              className="text-xs font-semibold text-red-700 hover:underline cursor-pointer"
                            >
                              Remove
                            </button>
                          )}
                        </div>

                        <input
                          type="text"
                          required
                          value={cand.name}
                          onChange={(e) =>
                            setPollForm((prev) => ({
                              ...prev,
                              candidates: prev.candidates.map((c, i) =>
                                i === idx ? { ...c, name: e.target.value } : c
                              ),
                            }))
                          }
                          placeholder="Full name or option title"
                          className={cn(inputClass, 'mt-0')}
                        />

                        <input
                          type="text"
                          value={cand.subtitle}
                          onChange={(e) =>
                            setPollForm((prev) => ({
                              ...prev,
                              candidates: prev.candidates.map((c, i) =>
                                i === idx ? { ...c, subtitle: e.target.value } : c
                              ),
                            }))
                          }
                          placeholder="Role / constituency / description (optional)"
                          className={cn(inputClass, 'mt-0')}
                        />

                        <div className="flex flex-wrap items-center gap-2">
                          <label className="inline-flex items-center gap-1.5 rounded border border-border bg-white px-2.5 py-1.5 text-xs font-semibold text-navy hover:bg-lightgrey cursor-pointer">
                            <Upload className="h-3 w-3" aria-hidden="true" />
                            <span>Upload Face Photo</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleCandidateFileUpload(idx, e)}
                              className="sr-only"
                            />
                          </label>
                          <input
                            type="text"
                            value={cand.photo}
                            onChange={(e) =>
                              setPollForm((prev) => ({
                                ...prev,
                                candidates: prev.candidates.map((c, i) =>
                                  i === idx ? { ...c, photo: e.target.value } : c
                                ),
                              }))
                            }
                            placeholder="or paste photo URL"
                            className="min-w-0 flex-1 rounded border border-border-strong bg-white px-2.5 py-1 text-xs text-navy"
                          />
                          {cand.photo && (
                            <img
                              src={cand.photo}
                              alt=""
                              className="h-8 w-8 rounded-full border border-border object-cover object-top"
                            />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <Button type="submit" variant="primary" className="w-full">
                    <span className="inline-flex items-center gap-2">
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>Launch Voting Poll</span>
                    </span>
                  </Button>
                </form>

                <div className="lg:col-span-7 space-y-5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-xl font-bold text-navy">
                      Admin Vote Tallies ({data.voting.polls.length})
                    </h2>
                    <span className="text-xs font-medium text-slate-muted">
                      Admin-only voter ID-to-candidate details
                    </span>
                  </div>

                  {data.voting.polls.map((poll) => {
                    const total = poll.options.reduce(
                      (s, o) => s + (o.votes || 0),
                      0
                    );
                    const voterChoiceRows = votingIdVotesByPoll[poll.id] || [];
                    const optionNames = new Map(
                      poll.options.map((option) => [
                        option.id,
                        option.name || option.label || 'Unknown candidate',
                      ])
                    );
                    const draftCand = addCandidateMap[poll.id] || {
                      name: '',
                      subtitle: '',
                      photo: '',
                    };

                    return (
                      <div
                        key={poll.id}
                        className="rounded-lg border border-border bg-ivory p-5 shadow-subtle"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <span className="text-[11px] font-bold uppercase tracking-wider text-saffron">
                              {poll.eventName}
                            </span>
                            <h3 className="mt-1 font-display text-base font-bold text-navy">
                              {poll.question}
                            </h3>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <select
                              aria-label={`Voter verification for ${poll.question}`}
                              value={
                                poll.requireVotingId
                                  ? 'voting-id'
                                  : poll.requireRegisteredEmail
                                    ? 'email'
                                    : 'open'
                              }
                              onChange={async (e) => {
                                const mode = e.target.value;
                                if (
                                  mode === 'voting-id' &&
                                  registeredVotingIds.length === 0
                                ) {
                                  notify('Add voting IDs before selecting this mode.');
                                  return;
                                }
                                const result = await setPollVerificationMode(
                                  poll.id,
                                  mode
                                );
                                notify(
                                  result.ok
                                    ? 'Poll voter verification updated.'
                                    : `Could not update verification: ${result.error}`
                                );
                              }}
                              className="rounded border border-border bg-white px-2.5 py-1 text-[11px] font-bold text-navy"
                            >
                              <option value="open">Open Public</option>
                              <option value="email">Registered Email (OTP)</option>
                              <option
                                value="voting-id"
                                disabled={
                                  registeredVotingIds.length === 0 &&
                                  !poll.requireVotingId
                                }
                              >
                                Voting ID (No OTP)
                              </option>
                            </select>

                            {!poll.requireRegisteredEmail && !poll.requireVotingId && (
                              <button
                                type="button"
                                onClick={() => {
                                  toggleAllowMultiple(poll.id);
                                  notify('Multi-vote setting updated.');
                                }}
                                className="rounded border border-border bg-white px-2.5 py-0.5 text-[11px] font-bold text-navy hover:bg-cream cursor-pointer"
                              >
                                {poll.allowMultipleVotes !== false
                                  ? 'Multi-Vote: ON'
                                  : 'Single Vote'}
                              </button>
                            )}

                            <span
                              className={cn(
                                'rounded px-2.5 py-0.5 text-[11px] font-bold uppercase',
                                poll.status === 'open'
                                  ? 'bg-green/15 text-green'
                                  : 'bg-lightgrey text-charcoal'
                              )}
                            >
                              {poll.status}
                            </span>
                          </div>
                        </div>

                        <ul className="mt-4 space-y-2 text-xs text-charcoal">
                          {poll.options.map((opt) => {
                            const count = opt.votes || 0;
                            const pct =
                              total > 0 ? Math.round((count / total) * 100) : 0;
                            return (
                              <li
                                key={opt.id}
                                className="flex flex-wrap items-center justify-between gap-2 rounded border border-border bg-cream px-3 py-2"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  {opt.photo ? (
                                    <img
                                      src={opt.photo}
                                      alt={opt.name}
                                      className="h-9 w-9 shrink-0 rounded-full border border-border object-cover object-top"
                                    />
                                  ) : (
                                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-white font-bold text-navy">
                                      {(opt.name || '?').slice(0, 2).toUpperCase()}
                                    </span>
                                  )}
                                  <div className="min-w-0">
                                    <p className="font-semibold text-navy truncate">
                                      {opt.name || opt.label}
                                    </p>
                                    {opt.subtitle && (
                                      <p className="text-[11px] text-slate-muted truncate">
                                        {opt.subtitle}
                                      </p>
                                    )}
                                  </div>
                                </div>

                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-navy">
                                    {count} votes ({pct}%)
                                  </span>
                                  {poll.options.length > 2 && (
                                    <button
                                      type="button"
                                      onClick={() => removePollOption(poll.id, opt.id)}
                                      aria-label={`Remove ${opt.name}`}
                                      className="rounded p-1 text-red-700 hover:bg-red-50 cursor-pointer"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                    </button>
                                  )}
                                </div>
                              </li>
                            );
                          })}
                        </ul>

                        {poll.requireVotingId && (
                          <section className="mt-4 rounded border border-border bg-white p-3">
                            <h4 className="text-xs font-bold text-navy">
                              Voter ID choices
                              <span className="ml-2 font-medium text-slate-muted">
                                Admin only
                              </span>
                            </h4>
                            {voterChoiceRows.length > 0 ? (
                              <div className="mt-2 overflow-x-auto rounded border border-border">
                                <table className="w-full min-w-[24rem] text-left text-xs">
                                  <thead className="bg-cream text-navy">
                                    <tr>
                                      <th scope="col" className="px-3 py-2 font-semibold">
                                        Voter ID
                                      </th>
                                      <th scope="col" className="px-3 py-2 font-semibold">
                                        Candidate / Option
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-border">
                                    {voterChoiceRows.map((vote) => (
                                      <tr key={vote.votingId}>
                                        <td className="px-3 py-2 font-mono text-navy">
                                          {vote.votingId}
                                        </td>
                                        <td className="px-3 py-2 font-medium text-charcoal">
                                          {optionNames.get(vote.optionId) ||
                                            'Unknown candidate'}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            ) : (
                              <p className="mt-2 text-xs text-slate-muted">
                                No votes have been recorded with a voter ID yet.
                              </p>
                            )}
                          </section>
                        )}

                        {/* Inline Add Another Candidate/Option */}
                        <div className="mt-4 rounded border border-dashed border-border-strong bg-white p-3">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-muted">
                            Add Another Candidate / Option
                          </p>
                          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                            <input
                              type="text"
                              value={draftCand.name}
                              onChange={(e) =>
                                setAddCandidateMap((prev) => ({
                                  ...prev,
                                  [poll.id]: { ...draftCand, name: e.target.value },
                                }))
                              }
                              placeholder="Candidate / Option name"
                              className="rounded border border-border-strong px-2.5 py-1.5 text-xs text-navy"
                            />
                            <input
                              type="text"
                              value={draftCand.subtitle}
                              onChange={(e) =>
                                setAddCandidateMap((prev) => ({
                                  ...prev,
                                  [poll.id]: {
                                    ...draftCand,
                                    subtitle: e.target.value,
                                  },
                                }))
                              }
                              placeholder="Role / subtitle"
                              className="rounded border border-border-strong px-2.5 py-1.5 text-xs text-navy"
                            />
                            <div className="flex items-center gap-1.5">
                              <label className="inline-flex shrink-0 items-center gap-1 rounded border border-border bg-cream px-2.5 py-1.5 text-[11px] font-semibold text-navy cursor-pointer">
                                <Upload className="h-3 w-3" aria-hidden="true" />
                                <span>Face</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) =>
                                    handleExistingPollCandidateUpload(poll.id, e)
                                  }
                                  className="sr-only"
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() => {
                                  if (!draftCand.name.trim()) {
                                    notify('Enter a candidate/option name first.');
                                    return;
                                  }
                                  addPollOption(poll.id, {
                                    name: draftCand.name.trim(),
                                    subtitle: draftCand.subtitle.trim(),
                                    photo: draftCand.photo || null,
                                  });
                                  setAddCandidateMap((prev) => ({
                                    ...prev,
                                    [poll.id]: { name: '', subtitle: '', photo: '' },
                                  }));
                                  notify('Added candidate/option to poll.');
                                }}
                                className="flex-1 rounded bg-navy px-3 py-1.5 text-xs font-bold text-white hover:bg-navy-light cursor-pointer"
                              >
                                + Add
                              </button>
                            </div>
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                          <span className="text-xs font-semibold text-navy">
                            Total Votes Recorded: {total}
                          </span>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                togglePollStatus(poll.id);
                                notify('Poll status updated.');
                              }}
                              className="rounded border border-border bg-white px-3 py-1 text-xs font-semibold text-navy hover:bg-cream cursor-pointer"
                            >
                              {poll.status === 'open' ? 'Close Poll' : 'Reopen Poll'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                resetPollVotes(poll.id);
                                notify('Poll votes reset to zero.');
                              }}
                              className="inline-flex items-center gap-1 rounded border border-border bg-white px-3 py-1 text-xs font-semibold text-navy hover:bg-cream cursor-pointer"
                            >
                              <RotateCcw className="h-3 w-3" aria-hidden="true" />
                              <span>Reset</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                deletePoll(poll.id);
                                notify('Poll deleted.');
                              }}
                              className="inline-flex items-center gap-1 rounded border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" aria-hidden="true" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: EVENTS */}
          {activeTab === 'events' && (
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <form
                onSubmit={handleSaveOfficialEvent}
                className="lg:col-span-7 space-y-4 rounded-lg border border-border bg-ivory p-6 shadow-subtle"
              >
                <h2 className="font-display text-xl font-bold text-navy border-b border-border pb-3">
                  Flagship Event: {data.events.officialEvent.shortName}
                </h2>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-muted">
                      Short Heading
                    </label>
                    <input
                      type="text"
                      value={officialEventForm.shortName}
                      onChange={(e) =>
                        setOfficialEventForm((p) => ({
                          ...p,
                          shortName: e.target.value,
                        }))
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-muted">
                      Status Badge
                    </label>
                    <input
                      type="text"
                      value={officialEventForm.statusBadge}
                      onChange={(e) =>
                        setOfficialEventForm((p) => ({
                          ...p,
                          statusBadge: e.target.value,
                        }))
                      }
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-muted">
                    Full Event Title
                  </label>
                  <input
                    type="text"
                    value={officialEventForm.fullName}
                    onChange={(e) =>
                      setOfficialEventForm((p) => ({
                        ...p,
                        fullName: e.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-muted">
                      Dates
                    </label>
                    <input
                      type="text"
                      value={officialEventForm.dates}
                      onChange={(e) =>
                        setOfficialEventForm((p) => ({
                          ...p,
                          dates: e.target.value,
                        }))
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-muted">
                      Full Venue
                    </label>
                    <input
                      type="text"
                      value={officialEventForm.venueFull}
                      onChange={(e) =>
                        setOfficialEventForm((p) => ({
                          ...p,
                          venueFull: e.target.value,
                        }))
                      }
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-muted">
                    Poster Image URL / Path
                  </label>
                  <input
                    type="text"
                    value={officialEventForm.poster.src}
                    onChange={(e) =>
                      setOfficialEventForm((p) => ({
                        ...p,
                        poster: { ...p.poster, src: e.target.value },
                      }))
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-muted">
                    About the Event (separate paragraphs with blank line)
                  </label>
                  <textarea
                    rows={5}
                    value={officialEventForm.aboutText}
                    onChange={(e) =>
                      setOfficialEventForm((p) => ({
                        ...p,
                        aboutText: e.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                </div>

                <Button type="submit" variant="primary">
                  <span className="inline-flex items-center gap-2">
                    <Save className="h-4 w-4" aria-hidden="true" />
                    <span>Save Official Event</span>
                  </span>
                </Button>
              </form>

              <div className="lg:col-span-5 space-y-6">
                <form
                  onSubmit={handleAddEvent}
                  className="space-y-4 rounded-lg border border-border bg-ivory p-6 shadow-subtle"
                >
                  <h2 className="font-display text-lg font-bold text-navy border-b border-border pb-3">
                    Add Additional Event
                  </h2>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-muted">
                      Event Name
                    </label>
                    <input
                      type="text"
                      required
                      value={newEventForm.fullName}
                      onChange={(e) =>
                        setNewEventForm((p) => ({ ...p, fullName: e.target.value }))
                      }
                      className={inputClass}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-muted">
                        Dates
                      </label>
                      <input
                        type="text"
                        value={newEventForm.dates}
                        onChange={(e) =>
                          setNewEventForm((p) => ({ ...p, dates: e.target.value }))
                        }
                        placeholder="e.g. 15–16 Feb 2027"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-muted">
                        Status Badge
                      </label>
                      <input
                        type="text"
                        value={newEventForm.statusBadge}
                        onChange={(e) =>
                          setNewEventForm((p) => ({
                            ...p,
                            statusBadge: e.target.value,
                          }))
                        }
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-muted">
                      Venue
                    </label>
                    <input
                      type="text"
                      value={newEventForm.venueFull}
                      onChange={(e) =>
                        setNewEventForm((p) => ({
                          ...p,
                          venueFull: e.target.value,
                        }))
                      }
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-muted">
                      Description
                    </label>
                    <textarea
                      rows={3}
                      value={newEventForm.description}
                      onChange={(e) =>
                        setNewEventForm((p) => ({
                          ...p,
                          description: e.target.value,
                        }))
                      }
                      className={inputClass}
                    />
                  </div>

                  <Button type="submit" variant="primary" className="w-full">
                    <span className="inline-flex items-center gap-2">
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>Add Event</span>
                    </span>
                  </Button>
                </form>

                {(data.events.additionalEvents || []).length > 0 && (
                  <div className="space-y-3">
                    <h3 className="font-display text-sm font-bold uppercase tracking-wider text-slate-muted">
                      Additional Events
                    </h3>
                    {data.events.additionalEvents.map((ev) => (
                      <div
                        key={ev.id}
                        className="flex items-start justify-between gap-3 rounded-lg border border-border bg-ivory p-4"
                      >
                        <div>
                          <p className="font-display text-sm font-bold text-navy">
                            {ev.fullName}
                          </p>
                          <p className="text-xs text-slate-muted">
                            {ev.dates} · {ev.venueFull} · {ev.statusBadge}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteAdditionalEvent(ev.id)}
                          aria-label={`Remove ${ev.fullName}`}
                          className="rounded p-1.5 text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: HOME & ABOUT */}
          {activeTab === 'pages' && (
            <form
              onSubmit={handleSaveHomeAbout}
              className="space-y-6 rounded-lg border border-border bg-ivory p-6 md:p-8 shadow-subtle"
            >
              <h2 className="font-display text-xl font-bold text-navy border-b border-border pb-3">
                Home &amp; About Content
              </h2>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-muted">
                    Hero Line 1
                  </label>
                  <input
                    type="text"
                    value={homeAboutForm.heroLine1}
                    onChange={(e) =>
                      setHomeAboutForm((p) => ({ ...p, heroLine1: e.target.value }))
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-muted">
                    Hero Line 2
                  </label>
                  <input
                    type="text"
                    value={homeAboutForm.heroLine2}
                    onChange={(e) =>
                      setHomeAboutForm((p) => ({ ...p, heroLine2: e.target.value }))
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-muted">
                  Hero Supporting Text
                </label>
                <textarea
                  rows={2}
                  value={homeAboutForm.heroSubtitle}
                  onChange={(e) =>
                    setHomeAboutForm((p) => ({ ...p, heroSubtitle: e.target.value }))
                  }
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-muted">
                    Hero Image Path / URL
                  </label>
                  <input
                    type="text"
                    value={homeAboutForm.heroVisualSrc}
                    onChange={(e) =>
                      setHomeAboutForm((p) => ({
                        ...p,
                        heroVisualSrc: e.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-muted">
                    About Section Image Path / URL
                  </label>
                  <input
                    type="text"
                    value={homeAboutForm.aboutImage}
                    onChange={(e) =>
                      setHomeAboutForm((p) => ({ ...p, aboutImage: e.target.value }))
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="space-y-4 rounded-lg border border-border bg-cream p-5">
                <label className="inline-flex items-center gap-3 text-sm font-bold text-navy">
                  <input
                    type="checkbox"
                    checked={homeAboutForm.announcementEnabled}
                    onChange={(e) =>
                      setHomeAboutForm((p) => ({
                        ...p,
                        announcementEnabled: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-green"
                  />
                  Show homepage voting and news ticker
                </label>
                <p className="text-xs leading-relaxed text-slate-muted">
                  Voting status updates automatically from the voting controls. Add
                  one latest-news item per line; multiple items rotate on the homepage.
                </p>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-muted">
                    Latest News
                  </label>
                  <textarea
                    rows={3}
                    value={homeAboutForm.announcementNews}
                    onChange={(e) =>
                      setHomeAboutForm((p) => ({
                        ...p,
                        announcementNews: e.target.value,
                      }))
                    }
                    placeholder="Enter one news headline per line"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-muted">
                    Vision Statement
                  </label>
                  <textarea
                    rows={3}
                    value={homeAboutForm.visionStatement}
                    onChange={(e) =>
                      setHomeAboutForm((p) => ({
                        ...p,
                        visionStatement: e.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-muted">
                    Mission Statement
                  </label>
                  <textarea
                    rows={3}
                    value={homeAboutForm.missionStatement}
                    onChange={(e) =>
                      setHomeAboutForm((p) => ({
                        ...p,
                        missionStatement: e.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              <Button type="submit" variant="primary">
                <span className="inline-flex items-center gap-2">
                  <Save className="h-4 w-4" aria-hidden="true" />
                  <span>Save Page Content</span>
                </span>
              </Button>
            </form>
          )}

          {/* TAB 4: INITIATIVES & GALLERY */}
          {activeTab === 'initiatives' && (
            <div className="space-y-8">
              <div className="rounded-lg border border-border bg-ivory p-6 md:p-8 shadow-subtle">
                <h2 className="font-display text-xl font-bold text-navy border-b border-border pb-3">
                  Four Initiatives Editor
                </h2>
                <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
                  {data.initiatives.sections.map((sec, idx) => (
                    <div
                      key={sec.id}
                      className="space-y-3 rounded-md border border-border bg-cream p-5"
                    >
                      <input
                        type="text"
                        value={sec.title}
                        onChange={(e) =>
                          handleUpdateInitiative(idx, 'title', e.target.value)
                        }
                        className={cn(inputClass, 'font-bold')}
                        aria-label={`Title for ${sec.title}`}
                      />
                      <textarea
                        rows={2}
                        value={sec.shortDescription}
                        onChange={(e) =>
                          handleUpdateInitiative(
                            idx,
                            'shortDescription',
                            e.target.value
                          )
                        }
                        className={inputClass}
                        aria-label={`Short description for ${sec.title}`}
                      />
                      <input
                        type="text"
                        value={sec.image || ''}
                        onChange={(e) =>
                          handleUpdateInitiative(idx, 'image', e.target.value)
                        }
                        placeholder="Image URL or /images/..."
                        className={inputClass}
                        aria-label={`Image URL for ${sec.title}`}
                      />
                    </div>
                  ))}
                </div>
                <p className="mt-4 text-xs text-slate-muted">
                  Initiative changes update automatically as you edit.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                <form
                  onSubmit={handleAddGalleryItem}
                  className="lg:col-span-5 space-y-4 rounded-lg border border-border bg-ivory p-6 shadow-subtle"
                >
                  <h2 className="font-display text-lg font-bold text-navy border-b border-border pb-3">
                    Add Photo to Gallery
                  </h2>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-muted">
                      Target Gallery
                    </label>
                    <select
                      value={newPhotoForm.target}
                      onChange={(e) =>
                        setNewPhotoForm((p) => ({ ...p, target: e.target.value }))
                      }
                      className={inputClass}
                    >
                      <option value="organizationGallery">
                        Organization Gallery
                      </option>
                      <option value="eventGallery">Event Gallery</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-muted">
                      Image Path / URL
                    </label>
                    <input
                      type="text"
                      value={newPhotoForm.src}
                      onChange={(e) =>
                        setNewPhotoForm((p) => ({ ...p, src: e.target.value }))
                      }
                      placeholder="/images/organization/photo.jpg or https://..."
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="inline-flex items-center gap-2 rounded-md border border-border bg-white px-3.5 py-2 text-xs font-semibold text-navy hover:bg-cream cursor-pointer">
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Or Upload Image File</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageFileUpload}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-muted">
                      Caption
                    </label>
                    <input
                      type="text"
                      value={newPhotoForm.caption}
                      onChange={(e) =>
                        setNewPhotoForm((p) => ({ ...p, caption: e.target.value }))
                      }
                      placeholder="Caption shown beneath photo"
                      className={inputClass}
                    />
                  </div>

                  <Button type="submit" variant="primary" className="w-full">
                    <span className="inline-flex items-center gap-2">
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>Add to Gallery</span>
                    </span>
                  </Button>
                </form>

                <div className="lg:col-span-7 space-y-6">
                  {['organizationGallery', 'eventGallery'].map((gKey) => {
                    const gallery = data.gallery[gKey];
                    return (
                      <div
                        key={gKey}
                        className="rounded-lg border border-border bg-ivory p-5 shadow-subtle"
                      >
                        <h3 className="font-display text-base font-bold text-navy mb-4">
                          {gallery.kicker} ({gallery.items.length})
                        </h3>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          {gallery.items.map((item) => (
                            <div
                              key={item.id}
                              className="flex items-center justify-between gap-3 rounded border border-border bg-cream p-2.5"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <img
                                  src={item.src}
                                  alt={item.alt}
                                  className="h-12 w-16 shrink-0 rounded object-cover"
                                />
                                <p className="text-xs font-medium text-navy truncate">
                                  {item.caption || item.alt}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  handleDeleteGalleryItem(gKey, item.id)
                                }
                                aria-label="Delete photo"
                                className="shrink-0 rounded p-1.5 text-red-700 hover:bg-red-50 cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: SETTINGS & BACKUP */}
          {activeTab === 'settings' && (
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <form
                onSubmit={handleSaveSiteSettings}
                className="lg:col-span-7 space-y-4 rounded-lg border border-border bg-ivory p-6 md:p-8 shadow-subtle"
              >
                <h2 className="font-display text-xl font-bold text-navy border-b border-border pb-3">
                  Organization &amp; Footer Settings
                </h2>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-muted">
                    Organization Name
                  </label>
                  <input
                    type="text"
                    value={siteForm.name}
                    onChange={(e) =>
                      setSiteForm((p) => ({ ...p, name: e.target.value }))
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-muted">
                    Official Email
                  </label>
                  <input
                    type="email"
                    value={siteForm.email}
                    onChange={(e) =>
                      setSiteForm((p) => ({ ...p, email: e.target.value }))
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-muted">
                    Footer Short Introduction
                  </label>
                  <textarea
                    rows={3}
                    value={siteForm.shortDescription}
                    onChange={(e) =>
                      setSiteForm((p) => ({
                        ...p,
                        shortDescription: e.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-muted">
                    Copyright Line
                  </label>
                  <input
                    type="text"
                    value={siteForm.copyright}
                    onChange={(e) =>
                      setSiteForm((p) => ({ ...p, copyright: e.target.value }))
                    }
                    className={inputClass}
                  />
                </div>

                <Button type="submit" variant="primary">
                  <span className="inline-flex items-center gap-2">
                    <Save className="h-4 w-4" aria-hidden="true" />
                    <span>Save Site Settings</span>
                  </span>
                </Button>
              </form>

              <div className="lg:col-span-5 space-y-4 rounded-lg border border-border bg-ivory p-6 md:p-8 shadow-subtle">
                <h2 className="font-display text-lg font-bold text-navy border-b border-border pb-3">
                  Configuration Backup &amp; Reset
                </h2>
                <p className="text-xs leading-relaxed text-slate-muted">
                  All dashboard edits save immediately in your browser. Export a
                  JSON backup to archive your changes or commit them into{' '}
                  <code className="font-mono">src/data/</code>.
                </p>

                <div className="flex flex-col gap-3 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleExportJson}
                    className="w-full"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Download className="h-4 w-4" aria-hidden="true" />
                      <span>Export Configuration JSON</span>
                    </span>
                  </Button>

                  <label className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-navy/30 bg-white px-5 py-2.5 text-sm font-semibold text-navy hover:bg-lightgrey cursor-pointer">
                    <Upload className="h-4 w-4" aria-hidden="true" />
                    <span>Import Configuration JSON</span>
                    <input
                      type="file"
                      accept=".json,application/json"
                      onChange={handleImportJson}
                      className="sr-only"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      resetAllToDefaults();
                      notify('Restored all website data to repository defaults.');
                    }}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-red-200 bg-red-50 px-5 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>Reset All Data to Defaults</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      <Toast
        message={toastMsg}
        visible={Boolean(toastMsg)}
        onDismiss={() => setToastMsg('')}
      />
    </PageTransition>
  );
}
