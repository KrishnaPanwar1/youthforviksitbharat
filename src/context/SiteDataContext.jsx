import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { SITE_CONFIG } from '../config/site';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import homeDefaults from '../data/home.json';
import aboutDefaults from '../data/about.json';
import initiativesDefaults from '../data/initiatives.json';
import eventsDefaults from '../data/events.json';
import galleryDefaults from '../data/gallery.json';
import contactDefaults from '../data/contact.json';
import votingDefaults from '../data/voting.json';

const STORAGE_KEY = 'yfvb_site_data_v3';
const VOTED_KEY = 'yfvb_voted_polls_v3';

const DEFAULT_DATA = {
  site: {
    name: SITE_CONFIG.name,
    email: SITE_CONFIG.email,
    shortDescription: SITE_CONFIG.shortDescription,
    copyright: SITE_CONFIG.copyright,
  },
  home: homeDefaults,
  about: aboutDefaults,
  initiatives: initiativesDefaults,
  events: {
    ...eventsDefaults,
    additionalEvents: [],
  },
  gallery: galleryDefaults,
  contact: contactDefaults,
  voting: {
    registeredEmails: [],
    ...votingDefaults,
  },
};

function normalizePoll(poll) {
  return {
    allowMultipleVotes: true,
    requireRegisteredEmail: false,
    requireVotingId: false,
    votedEmails: {},
    ...poll,
    options: (poll.options || []).map((opt) => ({
      subtitle: '',
      photo: null,
      votes: 0,
      ...opt,
      name: opt.name || opt.label || 'Option',
    })),
  };
}

function normalizeVotingId(value) {
  return String(value).trim().toUpperCase();
}

function getErrorMessage(error) {
  if (typeof error === 'string') return error;
  return error?.message || error?.details || 'Supabase request failed.';
}

function loadInitialData() {
  if (typeof window === 'undefined') return DEFAULT_DATA;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_DATA;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_DATA,
      ...parsed,
      site: { ...DEFAULT_DATA.site, ...(parsed.site || {}) },
      home: { ...DEFAULT_DATA.home, ...(parsed.home || {}) },
      about: { ...DEFAULT_DATA.about, ...(parsed.about || {}) },
      initiatives: { ...DEFAULT_DATA.initiatives, ...(parsed.initiatives || {}) },
      events: {
        ...DEFAULT_DATA.events,
        ...(parsed.events || {}),
        officialEvent: {
          ...DEFAULT_DATA.events.officialEvent,
          ...(parsed.events?.officialEvent || {}),
        },
        additionalEvents: parsed.events?.additionalEvents || [],
      },
      gallery: { ...DEFAULT_DATA.gallery, ...(parsed.gallery || {}) },
      contact: { ...DEFAULT_DATA.contact, ...(parsed.contact || {}) },
      voting: {
        ...DEFAULT_DATA.voting,
        ...(parsed.voting || {}),
        registeredEmails: [],
        polls: (parsed.voting?.polls || DEFAULT_DATA.voting.polls).map((poll) =>
          normalizePoll({
            ...poll,
            votedEmails: {},
            options: (poll.options || []).map((option) => ({
              ...option,
              votes: parsed.voting?.showResults ? option.votes : 0,
            })),
          })
        ),
      },
    };
  } catch {
    return DEFAULT_DATA;
  }
}

function loadVotedMap() {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(VOTED_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

const SiteDataContext = createContext(null);

export function SiteDataProvider({ children }) {
  const [data, setData] = useState(loadInitialData);
  const [registeredVotingIds, setRegisteredVotingIds] = useState([]);
  const [votingIdVotesByPoll, setVotingIdVotesByPoll] = useState({});
  const [votedPolls, setVotedPolls] = useState(loadVotedMap);
  const [dbSynced, setDbSynced] = useState(false);
  const [dbError, setDbError] = useState('');

  const persistLocal = useCallback((next) => {
    try {
      const safeData = {
        ...next,
        voting: {
          ...next.voting,
          registeredEmails: [],
          polls: (next.voting?.polls || []).map((poll) => ({
            ...poll,
            votedEmails: {},
            options: (poll.options || []).map((option) => ({
              ...option,
              votes: next.voting?.showResults ? option.votes : 0,
            })),
          })),
        },
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(safeData));
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const trackWrite = useCallback(async (request) => {
    try {
      const { error } = await request;
      setDbError(error ? getErrorMessage(error) : '');
      return !error;
    } catch (error) {
      setDbError(getErrorMessage(error));
      return false;
    }
  }, []);

  const syncConfigToSupabase = useCallback(async (nextData) => {
    if (!supabase) return;
    const { polls: _polls, registeredEmails: _emails, ...votingConfig } =
      nextData.voting || {};
    const { error } = await supabase.from('site_state').upsert({
      id: 'main',
      config: {
        site: nextData.site,
        home: nextData.home,
        about: nextData.about,
        initiatives: nextData.initiatives,
        events: nextData.events,
        gallery: nextData.gallery,
        contact: nextData.contact,
        votingConfig,
      },
      updated_at: new Date().toISOString(),
    });
    setDbError(error ? getErrorMessage(error) : '');
    return !error;
  }, []);

  const refreshFromSupabase = useCallback(async () => {
    if (!supabase) return false;
    setDbError('');
    try {
      const isAdmin = supabase.auth.isAdminSession;
      const publicResults = await Promise.all([
        supabase.from('site_state').select('*').eq('id', 'main').maybeSingle(),
        supabase
          .from('voting_polls')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase
          .from(isAdmin ? 'voting_options' : 'voting_options_public')
          .select('*')
          .order('sort_order', { ascending: true }),
      ]);

      const publicError = publicResults.find((result) => result.error)?.error;
      if (publicError) throw new Error(getErrorMessage(publicError));

      const [stateResult, pollsResult, optionsResult] = publicResults;
      const privateResults = isAdmin
        ? await Promise.all([
            supabase.from('registered_voters').select('email'),
            supabase.from('poll_email_votes').select('poll_id, email, option_id'),
            supabase.from('registered_voting_ids').select('voting_id'),
            supabase
              .from('poll_voting_id_votes')
              .select('poll_id, voting_id, option_id')
              .order('voting_id', { ascending: true }),
          ])
        : [{ data: [] }, { data: [] }, { data: [] }, { data: [] }];
      const privateError = privateResults.find((result) => result.error)?.error;
      if (privateError) throw new Error(getErrorMessage(privateError));

      const stateRow = stateResult.data;
      const pollRows = pollsResult.data;
      const optionRows = optionsResult.data;
      const voterRows = privateResults[0].data;
      const emailVoteRows = privateResults[1].data;
      const votingIdRows = privateResults[2].data;
      const votingIdVoteRows = privateResults[3].data;
      const votingIdVotes = {};
      (votingIdVoteRows || []).forEach((row) => {
        if (!votingIdVotes[row.poll_id]) votingIdVotes[row.poll_id] = [];
        votingIdVotes[row.poll_id].push({
          votingId: row.voting_id,
          optionId: row.option_id,
        });
      });
      setRegisteredVotingIds(
        isAdmin ? (votingIdRows || []).map((row) => row.voting_id) : []
      );
      if (isAdmin) setVotingIdVotesByPoll(votingIdVotes);

      // Seed initial defaults on first boot if site_state is empty
      if (!stateRow) {
        if (isAdmin) {
          if (!(await syncConfigToSupabase(DEFAULT_DATA))) {
            throw new Error(
              'Could not initialize the website configuration in Supabase.'
            );
          }
          for (const poll of DEFAULT_DATA.voting.polls) {
            const { error: pollError } = await supabase.from('voting_polls').upsert({
              id: poll.id,
              event_id: poll.eventId,
              event_name: poll.eventName,
              question: poll.question,
              status: poll.status,
              allow_multiple_votes: poll.allowMultipleVotes !== false,
              require_registered_email: Boolean(poll.requireRegisteredEmail),
              require_voting_id: Boolean(poll.requireVotingId),
            });
            if (pollError) throw new Error(getErrorMessage(pollError));
            for (let index = 0; index < poll.options.length; index += 1) {
              const option = poll.options[index];
              const { error: optionError } = await supabase
                .from('voting_options')
                .upsert({
                  id: option.id,
                  poll_id: poll.id,
                  name: option.name,
                  subtitle: option.subtitle || '',
                  photo: option.photo || null,
                  votes: option.votes || 0,
                  sort_order: index,
                });
              if (optionError) throw new Error(getErrorMessage(optionError));
            }
          }
        }
        setDbSynced(true);
        return true;
      }

      const cfg = stateRow.config || {};
      const emailVotesByPoll = {};
      (emailVoteRows || []).forEach((row) => {
        if (!emailVotesByPoll[row.poll_id]) emailVotesByPoll[row.poll_id] = {};
        emailVotesByPoll[row.poll_id][row.email] = row.option_id;
      });

      const polls = (pollRows || []).map((p) =>
        normalizePoll({
          id: p.id,
          eventId: p.event_id,
          eventName: p.event_name,
          question: p.question,
          status: p.status,
          allowMultipleVotes: p.allow_multiple_votes,
          requireRegisteredEmail: p.require_registered_email,
          requireVotingId: p.require_voting_id,
          votedEmails: emailVotesByPoll[p.id] || {},
          options: (optionRows || [])
            .filter((o) => o.poll_id === p.id)
            .map((o) => ({
              id: o.id,
              name: o.name,
              subtitle: o.subtitle,
              photo: o.photo,
              votes: o.votes,
            })),
        })
      );

      setData((prev) => {
        const next = {
          ...prev,
          site: cfg.site || prev.site,
          home: cfg.home || prev.home,
          about: cfg.about || prev.about,
          initiatives: cfg.initiatives || prev.initiatives,
          events: cfg.events || prev.events,
          gallery: cfg.gallery || prev.gallery,
          contact: cfg.contact || prev.contact,
          voting: {
            ...prev.voting,
            ...(cfg.votingConfig || {}),
            registeredEmails: (voterRows || []).map((v) => v.email),
            polls: polls.length > 0 ? polls : prev.voting.polls,
          },
        };
        persistLocal(next);
        return next;
      });
      setDbSynced(true);
      return true;
    } catch (error) {
      setDbError(getErrorMessage(error));
      setDbSynced(false);
      return false;
    }
  }, [persistLocal, syncConfigToSupabase]);

  useEffect(() => {
    if (isSupabaseConfigured) {
      refreshFromSupabase();
    }
  }, [refreshFromSupabase]);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === STORAGE_KEY) {
        setData(loadInitialData());
      } else if (e.key === VOTED_KEY) {
        setVotedPolls(loadVotedMap());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const updateSection = useCallback(
    (sectionKey, updater) => {
      setData((prev) => {
        const nextSection =
          typeof updater === 'function' ? updater(prev[sectionKey]) : updater;
        const next = { ...prev, [sectionKey]: nextSection };
        persistLocal(next);
        if (sectionKey !== 'voting') {
          syncConfigToSupabase(next);
        }
        return next;
      });
    },
    [persistLocal, syncConfigToSupabase]
  );

  const updateVotingConfig = useCallback(
    (partial) => {
      setData((prev) => {
        const next = {
          ...prev,
          voting: { ...prev.voting, ...partial },
        };
        persistLocal(next);
        syncConfigToSupabase(next);
        return next;
      });
    },
    [persistLocal, syncConfigToSupabase]
  );

  const addRegisteredEmails = useCallback(
    (rawList) => {
      const normalized = rawList
        .map((e) => e.trim().toLowerCase())
        .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
      if (normalized.length === 0) return 0;

      let addedCount = 0;
      const toInsert = [];
      updateSection('voting', (prev) => {
        const existing = new Set(prev.registeredEmails || []);
        normalized.forEach((email) => {
          if (!existing.has(email)) {
            existing.add(email);
            toInsert.push({ email });
            addedCount += 1;
          }
        });
        return {
          ...prev,
          registeredEmails: Array.from(existing),
        };
      });

      if (supabase && toInsert.length > 0) {
        trackWrite(supabase.from('registered_voters').upsert(toInsert));
      }
      return addedCount;
    },
    [trackWrite, updateSection]
  );

  const removeRegisteredEmail = useCallback(
    (emailToRemove) => {
      const target = emailToRemove.trim().toLowerCase();
      updateSection('voting', (prev) => ({
        ...prev,
        registeredEmails: (prev.registeredEmails || []).filter(
          (e) => e !== target
        ),
      }));
      if (supabase) {
        trackWrite(supabase.from('registered_voters').delete().eq('email', target));
      }
    },
    [trackWrite, updateSection]
  );

  const clearRegisteredEmails = useCallback(() => {
    updateSection('voting', (prev) => ({
      ...prev,
      registeredEmails: [],
    }));
    if (supabase) {
      trackWrite(supabase.from('registered_voters').delete().neq('email', ''));
    }
  }, [trackWrite, updateSection]);

  const addRegisteredVotingIds = useCallback(
    async (rawList) => {
      if (!supabase || !supabase.auth.isAdminSession) {
        return { added: 0, error: 'Administrator access is required.' };
      }

      const normalized = Array.from(
        new Set(rawList.map(normalizeVotingId).filter(Boolean))
      );
      const validIds = normalized.filter((id) =>
        /^[A-Z0-9][A-Z0-9_-]{7,63}$/.test(id)
      );
      const invalidCount = normalized.length - validIds.length;
      const existing = new Set(registeredVotingIds);
      const newIds = validIds.filter((id) => !existing.has(id));

      if (newIds.length > 0) {
        const { error } = await supabase
          .from('registered_voting_ids')
          .upsert(newIds.map((voting_id) => ({ voting_id })));
        if (error) {
          setDbError(getErrorMessage(error));
          return { added: 0, invalidCount, error: getErrorMessage(error) };
        }
        setRegisteredVotingIds((prev) =>
          Array.from(new Set([...prev, ...newIds])).sort()
        );
      }

      setDbError('');
      return { added: newIds.length, invalidCount, error: '' };
    },
    [registeredVotingIds]
  );

  const removeRegisteredVotingId = useCallback(
    async (votingId) => {
      const target = normalizeVotingId(votingId);
      if (!supabase || !supabase.auth.isAdminSession) {
        return { ok: false, error: 'Administrator access is required.' };
      }
      const { error } = await supabase
        .from('registered_voting_ids')
        .delete()
        .eq('voting_id', target);
      if (error) {
        setDbError(getErrorMessage(error));
        return { ok: false, error: getErrorMessage(error) };
      }
      setRegisteredVotingIds((prev) => prev.filter((id) => id !== target));
      setDbError('');
      return { ok: true, error: '' };
    },
    []
  );

  const clearRegisteredVotingIds = useCallback(async () => {
    if (!supabase || !supabase.auth.isAdminSession) {
      return { ok: false, error: 'Administrator access is required.' };
    }
    const { error } = await supabase
      .from('registered_voting_ids')
      .delete()
      .neq('voting_id', '');
    if (error) {
      setDbError(getErrorMessage(error));
      return { ok: false, error: getErrorMessage(error) };
    }
    setRegisteredVotingIds([]);
    setDbError('');
    return { ok: true, error: '' };
  }, []);

  const clearPrivateVotingData = useCallback(() => {
    setRegisteredVotingIds([]);
    setVotingIdVotesByPoll({});
    setData((prev) => {
      const next = {
        ...prev,
        voting: {
          ...prev.voting,
          registeredEmails: [],
          polls: (prev.voting.polls || []).map((poll) => ({
            ...poll,
            votedEmails: {},
            options: (poll.options || []).map((option) => ({
              ...option,
              votes: prev.voting.showResults ? option.votes : 0,
            })),
          })),
        },
      };
      persistLocal(next);
      return next;
    });
  }, [persistLocal]);

  const castVote = useCallback(
    async (pollId, optionId, votingId = '') => {
      if (!data.voting?.votingEnabled) return { ok: false, reason: 'disabled' };
      const targetPoll = data.voting?.polls?.find((p) => p.id === pollId);
      if (!targetPoll || targetPoll.status !== 'open') {
        return { ok: false, reason: 'closed' };
      }

      const isRestricted =
        targetPoll.requireRegisteredEmail || targetPoll.requireVotingId;
      if (isRestricted && !supabase) {
        return { ok: false, reason: 'backend_required' };
      }

      const existingEntry = votedPolls[pollId];
      if (
        !isRestricted &&
        !targetPoll.allowMultipleVotes &&
        existingEntry
      ) {
        return { ok: false, reason: 'already_voted' };
      }

      if (supabase) {
        const { data: result, error } = await supabase.rpc('cast_poll_vote', {
          p_poll_id: pollId,
          p_option_id: optionId,
          p_voting_id: votingId ? normalizeVotingId(votingId) : null,
        });
        if (error) {
          return {
            ok: false,
            reason: 'server_error',
            message: getErrorMessage(error),
          };
        }
        if (!result?.ok) return result || { ok: false, reason: 'server_error' };
      }

      setData((prev) => {
        const nextPolls = prev.voting.polls.map((poll) => {
          if (poll.id !== pollId || poll.status !== 'open') return poll;
          return {
            ...poll,
            options: poll.options.map((opt) =>
              opt.id === optionId ? { ...opt, votes: (opt.votes || 0) + 1 } : opt
            ),
          };
        });
        const next = { ...prev, voting: { ...prev.voting, polls: nextPolls } };
        persistLocal(next);
        return next;
      });

      if (!isRestricted) {
        setVotedPolls((prev) => {
          const prevPollCounts =
            typeof prev[pollId] === 'object' && prev[pollId] !== null
              ? prev[pollId]
              : {};
          const next = {
            ...prev,
            [pollId]: {
              ...prevPollCounts,
              [optionId]: (prevPollCounts[optionId] || 0) + 1,
            },
          };
          try {
            localStorage.setItem(VOTED_KEY, JSON.stringify(next));
          } catch {
            // ignore
          }
          return next;
        });
      }

      if (supabase) await refreshFromSupabase();
      return { ok: true };
    },
    [
      data.voting?.polls,
      data.voting?.votingEnabled,
      persistLocal,
      refreshFromSupabase,
      votedPolls,
    ]
  );

  const createPoll = useCallback(
    ({
      eventId,
      eventName,
      question,
      allowMultipleVotes = true,
      requireRegisteredEmail = false,
      requireVotingId = false,
      options,
    }) => {
      const id = `poll-${Date.now()}`;
      const newPoll = {
        id,
        eventId: eventId || 'custom-event',
        eventName,
        question,
        status: 'open',
        allowMultipleVotes:
          requireRegisteredEmail || requireVotingId ? false : allowMultipleVotes,
        requireRegisteredEmail,
        requireVotingId,
        votedEmails: {},
        options: options.map((opt, idx) =>
          typeof opt === 'string'
            ? {
                id: `${id}-opt-${idx + 1}`,
                name: opt,
                subtitle: '',
                photo: null,
                votes: 0,
              }
            : {
                id: `${id}-opt-${idx + 1}`,
                name: opt.name,
                subtitle: opt.subtitle || '',
                photo: opt.photo || null,
                votes: 0,
              }
        ),
      };

      updateSection('voting', (prev) => ({
        ...prev,
        polls: [newPoll, ...(prev.polls || [])],
      }));

      if (supabase) {
        supabase
          .from('voting_polls')
          .insert({
            id: newPoll.id,
            event_id: newPoll.eventId,
            event_name: newPoll.eventName,
            question: newPoll.question,
            status: newPoll.status,
            allow_multiple_votes: newPoll.allowMultipleVotes,
            require_registered_email: newPoll.requireRegisteredEmail,
            require_voting_id: newPoll.requireVotingId,
          })
          .then(async (result) => {
            if (result.error) {
              setDbError(getErrorMessage(result.error));
              return;
            }
            await trackWrite(
              supabase.from('voting_options').insert(
                newPoll.options.map((opt, idx) => ({
                  id: opt.id,
                  poll_id: newPoll.id,
                  name: opt.name,
                  subtitle: opt.subtitle || '',
                  photo: opt.photo || null,
                  votes: 0,
                  sort_order: idx,
                }))
              )
            );
          });
      }

      return id;
    },
    [trackWrite, updateSection]
  );

  const addPollOption = useCallback(
    (pollId, { name, subtitle = '', photo = null }) => {
      const optId = `opt-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      updateSection('voting', (prev) => ({
        ...prev,
        polls: prev.polls.map((poll) =>
          poll.id === pollId
            ? {
                ...poll,
                options: [
                  ...poll.options,
                  { id: optId, name, subtitle, photo, votes: 0 },
                ],
              }
            : poll
        ),
      }));

      if (supabase) {
        trackWrite(
          supabase.from('voting_options').insert({
            id: optId,
            poll_id: pollId,
            name,
            subtitle,
            photo,
            votes: 0,
            sort_order: 99,
          })
        );
      }
    },
    [trackWrite, updateSection]
  );

  const removePollOption = useCallback(
    (pollId, optionId) => {
      updateSection('voting', (prev) => ({
        ...prev,
        polls: prev.polls.map((poll) =>
          poll.id === pollId
            ? {
                ...poll,
                options: poll.options.filter((opt) => opt.id !== optionId),
              }
            : poll
        ),
      }));

      if (supabase) {
        trackWrite(supabase.from('voting_options').delete().eq('id', optionId));
      }
    },
    [trackWrite, updateSection]
  );

  const toggleAllowMultiple = useCallback(
    (pollId) => {
      let nextVal = true;
      updateSection('voting', (prev) => ({
        ...prev,
        polls: prev.polls.map((poll) => {
          if (poll.id !== pollId) return poll;
          nextVal = !poll.allowMultipleVotes;
          return { ...poll, allowMultipleVotes: nextVal };
        }),
      }));

      if (supabase) {
        trackWrite(
          supabase
            .from('voting_polls')
            .update({ allow_multiple_votes: nextVal })
            .eq('id', pollId)
        );
      }
    },
    [trackWrite, updateSection]
  );

  const setPollVerificationMode = useCallback(
    async (pollId, mode) => {
      const requireRegisteredEmail = mode === 'email';
      const requireVotingId = mode === 'voting-id';
      const restricted = requireRegisteredEmail || requireVotingId;

      if (supabase) {
        const updates = {
          require_registered_email: requireRegisteredEmail,
          require_voting_id: requireVotingId,
        };
        if (restricted) updates.allow_multiple_votes = false;
        const saved = await trackWrite(
          supabase
            .from('voting_polls')
            .update(updates)
            .eq('id', pollId)
        );
        if (!saved) {
          return { ok: false, error: 'Supabase could not save the poll settings.' };
        }
      }

      updateSection('voting', (prev) => ({
        ...prev,
        polls: prev.polls.map((poll) => {
          if (poll.id !== pollId) return poll;
          return {
            ...poll,
            requireRegisteredEmail,
            requireVotingId,
            allowMultipleVotes: restricted ? false : poll.allowMultipleVotes,
          };
        }),
      }));
      return { ok: true, error: '' };
    },
    [trackWrite, updateSection]
  );

  const togglePollStatus = useCallback(
    (pollId) => {
      let nextStatus = 'open';
      updateSection('voting', (prev) => ({
        ...prev,
        polls: prev.polls.map((poll) => {
          if (poll.id !== pollId) return poll;
          nextStatus = poll.status === 'open' ? 'closed' : 'open';
          return { ...poll, status: nextStatus };
        }),
      }));

      if (supabase) {
        trackWrite(
          supabase
            .from('voting_polls')
            .update({ status: nextStatus })
            .eq('id', pollId)
        );
      }
    },
    [trackWrite, updateSection]
  );

  const resetPollVotes = useCallback(
    (pollId) => {
      updateSection('voting', (prev) => ({
        ...prev,
        polls: prev.polls.map((poll) =>
          poll.id === pollId
            ? {
                ...poll,
                votedEmails: {},
                options: poll.options.map((opt) => ({ ...opt, votes: 0 })),
              }
            : poll
        ),
      }));
      setVotingIdVotesByPoll((prev) => {
        const next = { ...prev };
        delete next[pollId];
        return next;
      });
      setVotedPolls((prev) => {
        const next = { ...prev };
        delete next[pollId];
        try {
          localStorage.setItem(VOTED_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });

      if (supabase) {
        trackWrite(
          Promise.all([
            supabase.from('voting_options').update({ votes: 0 }).eq('poll_id', pollId),
            supabase.from('poll_email_votes').delete().eq('poll_id', pollId),
            supabase.from('poll_voting_id_votes').delete().eq('poll_id', pollId),
          ]).then((results) => ({
            error: results.find((result) => result.error)?.error || null,
          }))
        );
      }
    },
    [trackWrite, updateSection]
  );

  const deletePoll = useCallback(
    (pollId) => {
      updateSection('voting', (prev) => ({
        ...prev,
        polls: prev.polls.filter((poll) => poll.id !== pollId),
      }));
      setVotingIdVotesByPoll((prev) => {
        const next = { ...prev };
        delete next[pollId];
        return next;
      });

      if (supabase) {
        trackWrite(supabase.from('voting_polls').delete().eq('id', pollId));
      }
    },
    [trackWrite, updateSection]
  );

  const resetAllToDefaults = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(VOTED_KEY);
    } catch {
      // ignore
    }
    setData(DEFAULT_DATA);
    setVotedPolls({});
    if (supabase) {
      syncConfigToSupabase(DEFAULT_DATA);
    }
  }, [syncConfigToSupabase]);

  const importAllData = useCallback(
    (parsed) => {
      const merged = {
        ...DEFAULT_DATA,
        ...parsed,
      };
      persistLocal(merged);
      setData(merged);
      syncConfigToSupabase(merged);
    },
    [persistLocal, syncConfigToSupabase]
  );

  return (
    <SiteDataContext.Provider
      value={{
        data,
        votedPolls,
        votingIdVotesByPoll,
        isSupabaseConfigured,
        dbSynced,
        dbError,
        refreshFromSupabase,
        clearPrivateVotingData,
        updateSection,
        updateVotingConfig,
        addRegisteredEmails,
        removeRegisteredEmail,
        clearRegisteredEmails,
        registeredVotingIds,
        addRegisteredVotingIds,
        removeRegisteredVotingId,
        clearRegisteredVotingIds,
        castVote,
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
      }}
    >
      {children}
    </SiteDataContext.Provider>
  );
}

export function useSiteData() {
  const ctx = useContext(SiteDataContext);
  if (!ctx) {
    throw new Error('useSiteData must be used inside SiteDataProvider');
  }
  return ctx;
}
