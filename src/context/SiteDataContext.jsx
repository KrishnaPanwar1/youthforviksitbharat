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
        registeredEmails: Array.isArray(parsed.voting?.registeredEmails)
          ? parsed.voting.registeredEmails
          : DEFAULT_DATA.voting.registeredEmails,
        polls: (parsed.voting?.polls || DEFAULT_DATA.voting.polls).map(normalizePoll),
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
  const [votedPolls, setVotedPolls] = useState(loadVotedMap);
  const [dbSynced, setDbSynced] = useState(false);

  const persistLocal = useCallback((next) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const syncConfigToSupabase = useCallback(async (nextData) => {
    if (!supabase) return;
    const { polls: _polls, registeredEmails: _emails, ...votingConfig } =
      nextData.voting || {};
    await supabase.from('site_state').upsert({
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
  }, []);

  const refreshFromSupabase = useCallback(async () => {
    if (!supabase) return;
    try {
      const [
        { data: stateRow },
        { data: pollRows },
        { data: optionRows },
        { data: voterRows },
        { data: emailVoteRows },
      ] = await Promise.all([
        supabase.from('site_state').select('*').eq('id', 'main').maybeSingle(),
        supabase
          .from('voting_polls')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase
          .from('voting_options')
          .select('*')
          .order('sort_order', { ascending: true }),
        supabase.from('registered_voters').select('email'),
        supabase.from('poll_email_votes').select('poll_id, email, option_id'),
      ]);

      // Seed initial defaults on first boot if site_state is empty
      if (!stateRow) {
        await syncConfigToSupabase(DEFAULT_DATA);
        for (const p of DEFAULT_DATA.voting.polls) {
          await supabase.from('voting_polls').upsert({
            id: p.id,
            event_id: p.eventId,
            event_name: p.eventName,
            question: p.question,
            status: p.status,
            allow_multiple_votes: p.allowMultipleVotes !== false,
            require_registered_email: Boolean(p.requireRegisteredEmail),
          });
          for (let i = 0; i < p.options.length; i++) {
            const opt = p.options[i];
            await supabase.from('voting_options').upsert({
              id: opt.id,
              poll_id: p.id,
              name: opt.name,
              subtitle: opt.subtitle || '',
              photo: opt.photo || null,
              votes: opt.votes || 0,
              sort_order: i,
            });
          }
        }
        setDbSynced(true);
        return;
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
    } catch {
      // Keep local fallback if Supabase request fails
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
        supabase.from('registered_voters').upsert(toInsert).then(() => {});
      }
      return addedCount;
    },
    [updateSection]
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
        supabase.from('registered_voters').delete().eq('email', target).then(() => {});
      }
    },
    [updateSection]
  );

  const clearRegisteredEmails = useCallback(() => {
    updateSection('voting', (prev) => ({
      ...prev,
      registeredEmails: [],
    }));
    if (supabase) {
      supabase.from('registered_voters').delete().neq('email', '').then(() => {});
    }
  }, [updateSection]);

  const castVote = useCallback(
    (pollId, optionId, voterEmail = '') => {
      if (!data.voting?.votingEnabled) return { ok: false, reason: 'disabled' };
      const targetPoll = data.voting?.polls?.find((p) => p.id === pollId);
      if (!targetPoll || targetPoll.status !== 'open') {
        return { ok: false, reason: 'closed' };
      }

      if (targetPoll.requireRegisteredEmail) {
        const cleanEmail = voterEmail.trim().toLowerCase();
        const registeredSet = new Set(data.voting?.registeredEmails || []);
        if (!cleanEmail || !registeredSet.has(cleanEmail)) {
          return { ok: false, reason: 'not_registered' };
        }
        if (targetPoll.votedEmails && targetPoll.votedEmails[cleanEmail]) {
          return { ok: false, reason: 'already_voted' };
        }

        setData((prev) => {
          const nextPolls = prev.voting.polls.map((poll) => {
            if (poll.id !== pollId || poll.status !== 'open') return poll;
            if (poll.votedEmails && poll.votedEmails[cleanEmail]) return poll;
            return {
              ...poll,
              votedEmails: {
                ...(poll.votedEmails || {}),
                [cleanEmail]: optionId,
              },
              options: poll.options.map((opt) =>
                opt.id === optionId ? { ...opt, votes: (opt.votes || 0) + 1 } : opt
              ),
            };
          });
          const next = { ...prev, voting: { ...prev.voting, polls: nextPolls } };
          persistLocal(next);
          return next;
        });

        if (supabase) {
          supabase
            .rpc('cast_poll_vote', {
              p_poll_id: pollId,
              p_option_id: optionId,
              p_voter_email: cleanEmail,
            })
            .then(() => refreshFromSupabase());
        }

        return { ok: true };
      }

      const existingEntry = votedPolls[pollId];
      if (!targetPoll.allowMultipleVotes && existingEntry) {
        return { ok: false, reason: 'already_voted' };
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

      if (supabase) {
        supabase
          .rpc('cast_poll_vote', {
            p_poll_id: pollId,
            p_option_id: optionId,
            p_voter_email: null,
          })
          .then(() => refreshFromSupabase());
      }

      return { ok: true };
    },
    [
      data.voting?.polls,
      data.voting?.registeredEmails,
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
      options,
    }) => {
      const id = `poll-${Date.now()}`;
      const newPoll = {
        id,
        eventId: eventId || 'custom-event',
        eventName,
        question,
        status: 'open',
        allowMultipleVotes: requireRegisteredEmail ? false : allowMultipleVotes,
        requireRegisteredEmail,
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
          })
          .then(() =>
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
      }

      return id;
    },
    [updateSection]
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
        supabase
          .from('voting_options')
          .insert({
            id: optId,
            poll_id: pollId,
            name,
            subtitle,
            photo,
            votes: 0,
            sort_order: 99,
          })
          .then(() => {});
      }
    },
    [updateSection]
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
        supabase.from('voting_options').delete().eq('id', optionId).then(() => {});
      }
    },
    [updateSection]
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
        supabase
          .from('voting_polls')
          .update({ allow_multiple_votes: nextVal })
          .eq('id', pollId)
          .then(() => {});
      }
    },
    [updateSection]
  );

  const toggleRequireRegisteredEmail = useCallback(
    (pollId) => {
      let nextVal = false;
      updateSection('voting', (prev) => ({
        ...prev,
        polls: prev.polls.map((poll) => {
          if (poll.id !== pollId) return poll;
          nextVal = !poll.requireRegisteredEmail;
          return { ...poll, requireRegisteredEmail: nextVal };
        }),
      }));

      if (supabase) {
        supabase
          .from('voting_polls')
          .update({ require_registered_email: nextVal })
          .eq('id', pollId)
          .then(() => {});
      }
    },
    [updateSection]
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
        supabase
          .from('voting_polls')
          .update({ status: nextStatus })
          .eq('id', pollId)
          .then(() => {});
      }
    },
    [updateSection]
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
        Promise.all([
          supabase.from('voting_options').update({ votes: 0 }).eq('poll_id', pollId),
          supabase.from('poll_email_votes').delete().eq('poll_id', pollId),
        ]);
      }
    },
    [updateSection]
  );

  const deletePoll = useCallback(
    (pollId) => {
      updateSection('voting', (prev) => ({
        ...prev,
        polls: prev.polls.filter((poll) => poll.id !== pollId),
      }));

      if (supabase) {
        supabase.from('voting_polls').delete().eq('id', pollId).then(() => {});
      }
    },
    [updateSection]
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
        isSupabaseConfigured,
        dbSynced,
        updateSection,
        updateVotingConfig,
        addRegisteredEmails,
        removeRegisteredEmail,
        clearRegisteredEmails,
        castVote,
        createPoll,
        addPollOption,
        removePollOption,
        toggleAllowMultiple,
        toggleRequireRegisteredEmail,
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
