import { useState } from 'react';
import {
  Award,
  BarChart3,
  CheckCircle2,
  Clock,
  KeyRound,
  Lock,
  Mail,
  Plus,
  ShieldCheck,
  Trophy,
  User,
  Vote,
} from 'lucide-react';
import { useSiteData } from '../../context/SiteDataContext';
import { cn } from '../../lib/cn';
import { supabase } from '../../lib/supabase';

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'YV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function EventVotingSection({ eventFilter = null }) {
  const { data } = useSiteData();
  const [viewMode, setViewMode] = useState('results');
  const voting = data.voting || {};
  const votingEnabled = voting.votingEnabled !== false;
  const showResults = Boolean(voting.showResults);
  const allPolls = voting.polls || [];
  const polls = eventFilter
    ? allPolls.filter(
        (p) => p.eventId === eventFilter || p.eventName === eventFilter
      )
    : allPolls;

  // State 1: Voting OFF and Results OFF -> "Voting Coming Soon"
  if (!votingEnabled && !showResults) {
    return (
      <div className="rounded-lg border border-border bg-ivory px-6 py-12 text-center shadow-card">
        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full border border-saffron/40 bg-saffron/12 text-navy">
          <Clock className="h-6 w-6 text-saffron" aria-hidden="true" />
        </span>
        <h3 className="mt-4 font-display text-2xl font-bold text-navy">
          {voting.comingSoonTitle || 'Voting Coming Soon'}
        </h3>
        <p className="mx-auto mt-2.5 max-w-lg text-sm md:text-base leading-relaxed text-charcoal/85">
          {voting.comingSoonMessage ||
            'Official event voting is currently closed and will open soon. Please check back for updates.'}
        </p>
      </div>
    );
  }

  if (polls.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-ivory p-8 text-center">
        <p className="text-sm text-slate-muted">
          No voting polls are currently published.
        </p>
      </div>
    );
  }

  // State 2: Official Results Showcase
  if (showResults && (!votingEnabled || viewMode === 'results')) {
    return (
      <div className="space-y-6">
        {votingEnabled && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-navy/15 bg-navy px-5 py-3.5 text-white">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-saffron">
              <BarChart3 className="h-4 w-4" aria-hidden="true" />
              <span>Viewing Official Results</span>
            </span>
            <button
              type="button"
              onClick={() => setViewMode('ballot')}
              className="rounded-md bg-saffron px-4 py-1.5 text-xs font-bold text-navy hover:bg-saffron-hover cursor-pointer"
            >
              Switch to Voting Ballot
            </button>
          </div>
        )}

        <PublishedResultsView polls={polls} />
      </div>
    );
  }

  // State 3: Active Voting Ballot Section
  return (
    <div className="space-y-8">
      {showResults && votingEnabled && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-ivory px-5 py-3.5 shadow-subtle">
          <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-navy">
            <Vote className="h-4 w-4 text-saffron" aria-hidden="true" />
            <span>Voting Ballot Active</span>
          </span>
          <button
            type="button"
            onClick={() => setViewMode('results')}
            className="inline-flex items-center gap-1.5 rounded-md bg-navy px-4 py-1.5 text-xs font-bold text-white hover:bg-navy-light cursor-pointer"
          >
            <BarChart3 className="h-3.5 w-3.5 text-saffron" aria-hidden="true" />
            <span>View Official Results</span>
          </button>
        </div>
      )}

      {polls.map((poll) => (
        <PollBallotCard key={poll.id} poll={poll} />
      ))}
    </div>
  );
}

function PollBallotCard({ poll }) {
  const { votedPolls, castVote, isSupabaseConfigured } = useSiteData();
  const [emailInput, setEmailInput] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [verifiedEmail, setVerifiedEmail] = useState('');
  const [votingIdInput, setVotingIdInput] = useState('');
  const [verifiedVotingId, setVerifiedVotingId] = useState('');
  const [votedOptionId, setVotedOptionId] = useState('');
  const [emailError, setEmailError] = useState('');
  const [votingIdError, setVotingIdError] = useState('');
  const [voteError, setVoteError] = useState('');
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [isVerifyingVotingId, setIsVerifyingVotingId] = useState(false);
  const [isVoting, setIsVoting] = useState(false);

  const isEmailRestricted = Boolean(poll.requireRegisteredEmail);
  const isVotingIdRestricted = Boolean(poll.requireVotingId);
  const isRestricted = isEmailRestricted || isVotingIdRestricted;
  const isOpen = poll.status === 'open';
  const multiVote = !isRestricted && poll.allowMultipleVotes !== false;

  const userPollVotes = votedPolls[poll.id] || {};
  const hasAnyPublicVote = Object.keys(userPollVotes).length > 0;

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    const clean = emailInput.trim().toLowerCase();
    if (!clean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setEmailError('Please enter a valid email address.');
      return;
    }
    if (!isSupabaseConfigured || !supabase) {
      setEmailError('Secure voter verification is unavailable until Supabase is configured.');
      return;
    }

    setIsSendingOtp(true);
    setEmailError('');
    try {
      const { error } = await supabase.auth.signInWithOtp({ email: clean });
      if (error) {
        setEmailError(error.message || 'Could not send the verification code.');
        return;
      }
      setEmailInput(clean);
      setOtpSent(true);
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const clean = emailInput.trim().toLowerCase();
    const code = otpInput.trim();
    if (!code) {
      setEmailError('Enter the verification code sent to your email.');
      return;
    }

    setIsVerifyingOtp(true);
    setEmailError('');
    try {
      const { data: authData, error } = await supabase.auth.verifyOtp({
        email: clean,
        token: code,
      });
      if (error || !authData?.user) {
        setEmailError(error?.message || 'Email verification failed.');
        return;
      }

      const { data: existingVote, error: voteLookupError } = await supabase.rpc(
        'get_my_poll_vote',
        { p_poll_id: poll.id }
      );
      if (voteLookupError) {
        await supabase.auth.signOut();
        setEmailError('Could not check your ballot. Please try again later.');
        return;
      }

      setVerifiedEmail((authData.user.email || clean).toLowerCase());
      setVotedOptionId(existingVote || '');
      setOtpInput('');
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  const handleVerifyVotingId = async (e) => {
    e.preventDefault();
    const clean = votingIdInput.trim().toUpperCase();
    if (!clean) {
      setVotingIdError('Enter your voting ID.');
      return;
    }
    if (!isSupabaseConfigured || !supabase) {
      setVotingIdError('Secure voting ID verification is unavailable until Supabase is configured.');
      return;
    }

    setIsVerifyingVotingId(true);
    setVotingIdError('');
    try {
      const { data: result, error } = await supabase.rpc(
        'check_poll_voting_id',
        {
          p_poll_id: poll.id,
          p_voting_id: clean,
        }
      );
      if (error) {
        setVotingIdError(
          ['PGRST202', '42883'].includes(error.code)
            ? 'Voting ID verification is not set up on this database yet. Ask the administrator to apply the latest supabase/schema.sql.'
            : error.message || 'Could not verify this voting ID.'
        );
        return;
      }
      if (!result?.ok) {
        const messages = {
          closed: 'This poll is closed.',
          invalid_voting_id: 'This voting ID is not registered for voting.',
          invalid_poll_configuration: 'This poll is not configured for voting IDs.',
          not_found: 'This poll could not be found.',
        };
        setVotingIdError(
          messages[result?.reason] || 'Could not verify this voting ID.'
        );
        return;
      }
      setVerifiedVotingId(clean);
      setVotedOptionId(result.already_voted ? 'already-voted' : '');
    } catch (error) {
      setVotingIdError(error?.message || 'Could not verify this voting ID.');
    } finally {
      setIsVerifyingVotingId(false);
    }
  };

  const handleResetVotingId = () => {
    setVotingIdInput('');
    setVerifiedVotingId('');
    setVotedOptionId('');
    setVotingIdError('');
    setVoteError('');
  };

  const handleResetEmail = async () => {
    if (supabase) await supabase.auth.signOut();
    setVerifiedEmail('');
    setEmailInput('');
    setOtpInput('');
    setOtpSent(false);
    setVotedOptionId('');
    setEmailError('');
    setVoteError('');
  };

  const handleCast = async (optionId) => {
    setIsVoting(true);
    setVoteError('');
    if (isVotingIdRestricted) setVotingIdError('');
    if (isEmailRestricted) setEmailError('');
    try {
      const result = await castVote(
        poll.id,
        optionId,
        isVotingIdRestricted ? verifiedVotingId : ''
      );
      if (!result?.ok) {
        const messages = {
          already_voted: isVotingIdRestricted
            ? 'This voting ID has already cast its vote in this poll.'
            : 'This account has already cast its allowed vote in this poll.',
          auth_required: 'Verify your email before voting in this restricted poll.',
          backend_required: 'Secure voting requires the configured Supabase service.',
          closed: 'This poll is closed.',
          disabled: 'Voting is currently disabled.',
          email_unverified: 'Verify your email address before voting.',
          invalid_option: 'That voting option is no longer available.',
          invalid_voting_id: 'This voting ID is not registered for voting.',
          not_registered: 'This verified email is not on the registered voter list.',
          voting_id_required: 'Enter your voting ID before casting a vote.',
        };
        const message = messages[result?.reason] || result?.message || 'Your vote could not be recorded.';
        if (isVotingIdRestricted) setVotingIdError(message);
        else if (isEmailRestricted) setEmailError(message);
        else setVoteError(message);
        return;
      }
      if (isRestricted) setVotedOptionId(optionId);
    } finally {
      setIsVoting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-ivory p-6 shadow-card md:p-8">
      {/* Poll Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.15em] text-slate-muted">
            <Vote className="h-3.5 w-3.5 text-saffron" aria-hidden="true" />
            <span>{poll.eventName}</span>
          </span>

          {isEmailRestricted ? (
            <span className="inline-flex items-center gap-1 rounded border border-navy/25 bg-navy/8 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-navy">
              <ShieldCheck className="h-3 w-3 text-saffron" aria-hidden="true" />
              <span>Registered Email Only · 1 Vote</span>
            </span>
          ) : isVotingIdRestricted ? (
            <span className="inline-flex items-center gap-1 rounded border border-navy/25 bg-navy/8 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-navy">
              <KeyRound className="h-3 w-3 text-saffron" aria-hidden="true" />
              <span>Voting ID Only · No OTP</span>
            </span>
          ) : (
            multiVote &&
            isOpen && (
              <span className="rounded border border-saffron/40 bg-saffron/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-navy">
                Open Voting · Multiple Votes Allowed
              </span>
            )
          )}
        </div>

        {isOpen ? (
          <span className="inline-flex items-center gap-1.5 rounded bg-green/12 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-green">
            <span
              className="h-1.5 w-1.5 rounded-full bg-green animate-pulse"
              aria-hidden="true"
            />
            <span>Voting Open</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded bg-lightgrey px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-charcoal">
            <Lock className="h-3 w-3" aria-hidden="true" />
            <span>Voting Closed</span>
          </span>
        )}
      </div>

      <h3 className="mt-4 font-display text-lg md:text-xl font-bold text-navy leading-snug">
        {poll.question}
      </h3>

      {/* Registered Email Verification Gate (only shown when Admin turns Registered Email ON for this poll) */}
      {isEmailRestricted && isOpen && (
        <div className="mt-5 rounded-md border border-navy/20 bg-cream p-4">
          {!verifiedEmail ? (
            <form
              onSubmit={otpSent ? handleVerifyOtp : handleRequestOtp}
              className="space-y-3"
            >
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-navy">
                <Mail className="h-3.5 w-3.5 text-saffron" aria-hidden="true" />
                <span>Registered Voter Verification Required</span>
              </div>
              <p className="text-xs text-charcoal/85">
                Verify ownership of your registered email. Only emails added by
                the administration can cast one vote.
              </p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="email"
                  required
                  value={emailInput}
                  disabled={otpSent || isSendingOtp || isVerifyingOtp}
                  onChange={(e) => {
                    setEmailInput(e.target.value);
                    setEmailError('');
                  }}
                  placeholder="Enter your registered email (e.g. name@gmail.com)"
                  className="flex-1 rounded-md border border-border-strong bg-white px-3.5 py-2 text-sm text-navy focus:border-navy focus:outline-none focus:ring-2 focus:ring-saffron/30"
                />
                <button
                  type="submit"
                  disabled={isSendingOtp || isVerifyingOtp}
                  className="shrink-0 rounded-md bg-navy px-4 py-2 text-xs font-bold text-white hover:bg-navy-light disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                >
                  {otpSent
                    ? isVerifyingOtp
                      ? 'Verifying…'
                      : 'Verify Code'
                    : isSendingOtp
                      ? 'Sending…'
                      : 'Send Verification Code'}
                </button>
              </div>
              {otpSent && (
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    required
                    value={otpInput}
                    onChange={(e) => {
                      setOtpInput(e.target.value);
                      setEmailError('');
                    }}
                    placeholder="Enter the code sent to your email"
                    className="flex-1 rounded-md border border-border-strong bg-white px-3.5 py-2 text-sm text-navy focus:border-navy focus:outline-none focus:ring-2 focus:ring-saffron/30"
                  />
                </div>
              )}
              {emailError && (
                <p role="alert" className="text-xs font-medium text-red-700">
                  {emailError}
                </p>
              )}
            </form>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2
                  className="h-4 w-4 shrink-0 text-green"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <div className="text-xs">
                    <span className="font-bold text-navy">{verifiedEmail}</span>{' '}
                    {votedOptionId ? (
                      <span className="font-semibold text-charcoal">
                        — Vote recorded (1 of 1 allowed vote used).
                      </span>
                    ) : (
                      <span className="font-semibold text-green">
                        — Verified! Select a candidate below to cast your 1 vote.
                      </span>
                    )}
                  </div>
                  {emailError && (
                    <p role="alert" className="text-xs font-medium text-red-700">
                      {emailError}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={handleResetEmail}
                className="text-xs font-semibold text-navy underline underline-offset-2 hover:text-saffron cursor-pointer"
              >
                Use another email
              </button>
            </div>
          )}
        </div>
      )}

      {isVotingIdRestricted && isOpen && (
        <div className="mt-6 overflow-hidden rounded-xl border border-navy/15 bg-white shadow-subtle">
          {!verifiedVotingId ? (
            <>
              <div className="flex items-start gap-3 bg-navy px-5 py-4 text-white sm:items-center">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-saffron">
                  <KeyRound className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <h4 className="font-display text-sm font-bold text-white">
                    Verify your voter ID
                  </h4>
                  <p className="mt-0.5 text-xs text-white/75">
                    No email address or OTP required
                  </p>
                </div>
                <span className="hidden items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-semibold text-white/90 sm:inline-flex">
                  <ShieldCheck className="h-3.5 w-3.5 text-saffron" aria-hidden="true" />
                  One vote per ID
                </span>
              </div>
              <form
                onSubmit={handleVerifyVotingId}
                className="space-y-4 p-5 md:p-6"
              >
                <div>
                  <label
                    htmlFor={`voting-id-${poll.id}`}
                    className="text-xs font-semibold text-navy"
                  >
                    Enter the ID provided by the event administrator
                  </label>
                  <p className="mt-1 text-xs leading-relaxed text-slate-muted">
                    Your ID is checked against the registered voter list. Each ID
                    can vote once in this poll.
                  </p>
                </div>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <input
                    id={`voting-id-${poll.id}`}
                    type="text"
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    maxLength={64}
                    required
                    value={votingIdInput}
                    onChange={(e) => {
                      setVotingIdInput(e.target.value);
                      setVotingIdError('');
                    }}
                    placeholder="e.g. YV-2026-AB12-CD34"
                    className="min-h-12 flex-1 rounded-lg border border-border-strong bg-cream/60 px-4 py-3 text-sm font-medium uppercase tracking-wide text-navy placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-muted focus:border-navy focus:outline-none focus:ring-2 focus:ring-saffron/30"
                  />
                  <button
                    type="submit"
                    disabled={isVerifyingVotingId}
                    className="min-h-12 shrink-0 cursor-pointer rounded-lg bg-navy px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-navy-light disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isVerifyingVotingId ? 'Checking ID…' : 'Verify ID'}
                  </button>
                </div>
                {votingIdError && (
                  <p
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-xs font-medium leading-relaxed text-red-800"
                  >
                    {votingIdError}
                  </p>
                )}
              </form>
            </>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-4 bg-green/5 p-5 md:p-6">
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-green"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-bold text-navy">Voting ID verified</p>
                  <p className="mt-1 text-xs leading-relaxed text-charcoal/80">
                    {votedOptionId
                      ? 'Your vote is recorded. This ID has used its one vote for this poll.'
                      : 'Choose one option below to cast your vote.'}
                  </p>
                  {votingIdError && (
                    <p role="alert" className="mt-2 text-xs font-medium text-red-700">
                      {votingIdError}
                    </p>
                  )}
                </div>
              </div>
              {!votedOptionId && (
                <span className="rounded-full border border-green/20 bg-white px-3 py-1 text-[11px] font-semibold text-green">
                  Ready to vote
                </span>
              )}
              <button
                type="button"
                onClick={handleResetVotingId}
                className="cursor-pointer text-xs font-semibold text-navy underline underline-offset-2 hover:text-saffron"
              >
                Use another ID
              </button>
            </div>
          )}
        </div>
      )}

      {/* Candidate / Option Cards */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {poll.options.map((option) => {
          const displayName = option.name || option.label;
          const userCountForOption = isRestricted
            ? votedOptionId === option.id
              ? 1
              : 0
            : userPollVotes[option.id] || 0;
          const isSelected = userCountForOption > 0;

          const canVote = isRestricted
            ? isOpen &&
              Boolean(isVotingIdRestricted ? verifiedVotingId : verifiedEmail) &&
              !votedOptionId &&
              !isVoting
            : isOpen && (multiVote || !hasAnyPublicVote) && !isVoting;

          return (
            <div
              key={option.id}
              className={cn(
                'relative flex flex-col justify-between overflow-hidden rounded-lg border bg-white p-4 transition-all duration-150',
                isSelected
                  ? 'border-navy ring-1 ring-navy shadow-subtle'
                  : 'border-border hover:border-navy/35'
              )}
            >
              <div className="flex items-center gap-3.5">
                {option.photo ? (
                  <img
                    src={option.photo}
                    alt={displayName}
                    className="h-14 w-14 shrink-0 rounded-full border border-border object-cover object-top"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-border bg-cream font-display text-sm font-bold text-navy"
                  >
                    {displayName ? (
                      getInitials(displayName)
                    ) : (
                      <User className="h-5 w-5 text-navy" />
                    )}
                  </span>
                )}

                <div className="min-w-0 flex-1">
                  <p className="font-display text-base font-bold text-navy leading-snug">
                    {displayName}
                  </p>
                  {option.subtitle && (
                    <p className="mt-0.5 text-xs font-medium text-slate-muted">
                      {option.subtitle}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3">
                <span className="text-[11px] font-medium text-slate-muted">
                  {isSelected ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-green">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        Voted{' '}
                        {userCountForOption > 1
                          ? `(${userCountForOption}×)`
                          : ''}
                      </span>
                    </span>
                  ) : isRestricted &&
                    !(isVotingIdRestricted ? verifiedVotingId : verifiedEmail) ? (
                    isVotingIdRestricted ? 'Verify voting ID above' : 'Verify email above'
                  ) : (
                    'Select to vote'
                  )}
                </span>

                <button
                  type="button"
                  disabled={!canVote || isVoting}
                  onClick={() => handleCast(option.id)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-bold transition-colors',
                    canVote
                      ? 'bg-navy text-white hover:bg-navy-light cursor-pointer'
                      : 'bg-lightgrey text-slate-muted cursor-not-allowed'
                  )}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isSelected && multiVote ? 'Add Vote' : 'Vote'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {voteError && (
        <p role="alert" className="mt-3 text-xs font-medium text-red-700">
          {voteError}
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3.5 text-xs text-slate-muted">
        <span>Results are shown publicly only when published by administration</span>
        <span>
          {!isOpen
            ? 'Voting is closed'
            : isEmailRestricted
              ? 'Registered email required · 1 vote per email'
              : isVotingIdRestricted
                ? 'Registered voting ID required · 1 vote per ID'
              : multiVote
                ? 'Open voting · Click "Vote" or "+ Add Vote"'
                : hasAnyPublicVote
                  ? 'Your vote has been recorded'
                  : 'Open voting · No login required'}
        </span>
      </div>
    </div>
  );
}

/**
 * Distinct Midnight Navy & Cream Official Results Leaderboard Interface.
 */
function PublishedResultsView({ polls }) {
  return (
    <div className="space-y-8">
      {polls.map((poll) => {
        const sorted = [...poll.options].sort(
          (a, b) => (b.votes || 0) - (a.votes || 0)
        );
        const totalVotes = sorted.reduce((s, o) => s + (o.votes || 0), 0);
        const leader = sorted[0];
        const leaderVotes = leader?.votes || 0;
        const leaderPct =
          totalVotes > 0 ? Math.round((leaderVotes / totalVotes) * 100) : 0;

        return (
          <div
            key={poll.id}
            className="overflow-hidden rounded-lg border border-navy/20 bg-navy text-white shadow-card"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/15 bg-navy-deep px-6 py-5">
              <div>
                <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-saffron">
                  <Trophy className="h-4 w-4" aria-hidden="true" />
                  <span>Official Voting Results — {poll.eventName}</span>
                </div>
                <h3 className="mt-1.5 font-display text-xl md:text-2xl font-bold text-white">
                  {poll.question}
                </h3>
              </div>

              <div className="rounded-md border border-white/20 bg-white/8 px-4 py-2 text-right">
                <p className="text-[10px] font-bold uppercase tracking-widest text-saffron">
                  Total Ballots
                </p>
                <p className="font-display text-xl font-extrabold text-white">
                  {totalVotes}
                </p>
              </div>
            </div>

            <div className="p-6 md:p-8 space-y-6">
              {leader && totalVotes > 0 && (
                <div className="flex flex-col gap-4 rounded-lg border border-saffron/60 bg-white/8 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-4">
                    <div className="relative shrink-0">
                      {leader.photo ? (
                        <img
                          src={leader.photo}
                          alt={leader.name}
                          className="h-16 w-16 rounded-full border-2 border-saffron object-cover object-top"
                        />
                      ) : (
                        <span className="inline-flex h-16 w-16 items-center justify-center rounded-full border-2 border-saffron bg-ivory font-display text-lg font-extrabold text-navy">
                          {getInitials(leader.name)}
                        </span>
                      )}
                      <span
                        className="absolute -bottom-1 -right-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-saffron text-navy shadow"
                        title="Leading"
                      >
                        <Award className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </div>

                    <div>
                      <span className="inline-block rounded bg-saffron px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-navy">
                        Leading · Rank #1
                      </span>
                      <p className="mt-1.5 font-display text-lg md:text-xl font-bold text-white">
                        {leader.name}
                      </p>
                      {leader.subtitle && (
                        <p className="text-xs text-white/75">{leader.subtitle}</p>
                      )}
                    </div>
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="font-display text-2xl md:text-3xl font-extrabold text-saffron">
                      {leaderPct}%
                    </p>
                    <p className="text-xs font-semibold text-white/85">
                      {leaderVotes} {leaderVotes === 1 ? 'vote' : 'votes'}
                    </p>
                  </div>
                </div>
              )}

              <div className="space-y-3">
                {sorted.map((option, idx) => {
                  const count = option.votes || 0;
                  const pct =
                    totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
                  const isFirst = idx === 0 && count > 0;

                  return (
                    <div
                      key={option.id}
                      className="rounded-md border border-white/12 bg-white/5 p-4"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={cn(
                              'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded font-display text-xs font-extrabold',
                              isFirst
                                ? 'bg-saffron text-navy'
                                : 'bg-white/12 text-white/85'
                            )}
                          >
                            #{idx + 1}
                          </span>
                          {option.photo ? (
                            <img
                              src={option.photo}
                              alt={option.name}
                              className="h-10 w-10 shrink-0 rounded-full border border-white/25 object-cover object-top"
                            />
                          ) : (
                            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/10 font-display text-xs font-bold text-white">
                              {getInitials(option.name)}
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="font-display text-sm md:text-base font-bold text-white truncate">
                              {option.name}
                            </p>
                            {option.subtitle && (
                              <p className="text-xs text-white/70 truncate">
                                {option.subtitle}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="shrink-0 text-right">
                          <p className="font-display text-sm md:text-base font-bold text-white">
                            {pct}%
                          </p>
                          <p className="text-xs text-white/75">
                            {count} {count === 1 ? 'vote' : 'votes'}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/12">
                        <div
                          className={cn(
                            'h-full rounded-full transition-all duration-500',
                            isFirst ? 'bg-saffron' : 'bg-green'
                          )}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
