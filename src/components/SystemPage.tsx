import { FormEvent, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Activity,
  Bell,
  BookOpen,
  Castle,
  CheckCircle2,
  Clock,
  Compass,
  Eye,
  EyeOff,
  Fingerprint,
  LineChart,
  MessageSquare,
  Send,
  ShieldCheck,
  Swords,
  Target,
  TrendingUp,
  Trophy,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  ChallengeClaimRequest,
  ConfidenceLevel,
  DqrUser,
  DuelConfig,
  DuelMatch,
  DuelParticipantProgress,
  DuelQuestion,
  QuizRecord,
  RankDef,
  RivalRecord,
  SystemChallenge,
  SystemConfig,
  SystemGuidanceItem,
  SystemMessage,
  SystemPrediction,
  SystemPredictionCategory,
  SystemSubTab,
  Territory,
  UserWeeklyTracker,
  VerdictRecord,
} from '../types';
import { RivalPanel } from './RivalPanel';
import { DuelSystemPanel } from './DuelSystemPanel';
import { ScrollableTabStrip } from './ScrollableTabStrip';

interface SystemPageProps {
  currentUser: DqrUser;
  users: DqrUser[];
  ranks: RankDef[];
  config: SystemConfig;
  messages: SystemMessage[];
  predictions: SystemPrediction[];
  guidance: SystemGuidanceItem[];
  challenges: SystemChallenge[];
  challengeClaims: ChallengeClaimRequest[];
  verdict: VerdictRecord | undefined;
  quizzes: QuizRecord[];
  territories: Territory[];
  rivalries: RivalRecord[];
  weeklyTrackers?: Record<string, UserWeeklyTracker>;
  onSendMessage: (userId: string, text: string) => void;
  onMarkMessagesRead: (userId: string) => void;
  onClaimChallenge: (challengeId: string, userId: string, note?: string) => void;
  onSendRivalRequest: (
    requesterId: string,
    recipientId: string,
    wagerXp?: number
  ) => string | null;
  onRespondRivalRequest: (rivalryId: string, accept: boolean) => void;
  onCancelRivalRequest: (rivalryId: string) => void;
  onEndRivalry: (rivalryId: string, endedByUserId: string) => void;
  duelConfig: DuelConfig;
  duelQuestions: DuelQuestion[];
  duelMatches: DuelMatch[];
  onSendDuelRequest: (opponentId: string, topic: string) => string | null;
  onRespondDuelRequest: (matchId: string, accept: boolean) => void;
  onCancelDuelRequest: (matchId: string) => void;
  onUpdateDuelProgress: (
    matchId: string,
    userId: string,
    progress: DuelParticipantProgress
  ) => void;
  onFlagDuelQuestion: (questionId: string, reason: string) => void;
  onToggleOpenForDuel?: (open: boolean, note?: string) => void;
  onTimedSessionChange?: (active: boolean) => void;
}

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

const EASE_SMOOTH = [0.22, 1, 0.36, 1] as const;

function getCategoryStyle(category: SystemPredictionCategory) {
  switch (category) {
    case 'Rank Projection':
      return { color: '#E63946', icon: TrendingUp };
    case 'Leaderboard Forecast':
      return { color: '#FCA5A5', icon: Trophy };
    case 'Territorial Forecast':
      return { color: '#F87171', icon: Castle };
    case 'Performance Prediction':
      return { color: '#D4D4D8', icon: LineChart };
    case 'Competition Forecast':
      return { color: '#FB7185', icon: Swords };
    case 'Special Prediction':
      return { color: '#FDA4AF', icon: Eye };
  }
}

function getConfidenceWidth(conf: ConfidenceLevel): string {
  if (conf === 'HIGH CONFIDENCE') return '90%';
  if (conf === 'MODERATE CONFIDENCE') return '60%';
  return '32%';
}

export function SystemPage({
  currentUser,
  users,
  ranks,
  config,
  messages,
  predictions,
  guidance,
  challenges,
  challengeClaims,
  verdict,
  quizzes,
  territories,
  rivalries,
  weeklyTrackers = {},
  onSendMessage,
  onMarkMessagesRead,
  onClaimChallenge,
  onSendRivalRequest,
  onRespondRivalRequest,
  onCancelRivalRequest,
  onEndRivalry,
  duelConfig,
  duelQuestions,
  duelMatches,
  onSendDuelRequest,
  onRespondDuelRequest,
  onCancelDuelRequest,
  onUpdateDuelProgress,
  onFlagDuelQuestion,
  onToggleOpenForDuel,
  onTimedSessionChange,
}: SystemPageProps) {
  const [subTab, setSubTab] = useState<SystemSubTab>('overview');
  const [zenMode, setZenMode] = useState(false);
  const [messageInput, setMessageInput] = useState('');
  const [selectedPrediction, setSelectedPrediction] =
    useState<SystemPrediction | null>(null);
  const [selectedChallenge, setSelectedChallenge] =
    useState<SystemChallenge | null>(null);
  const [claimNoteInput, setClaimNoteInput] = useState('');
  const [challengeFilter, setChallengeFilter] = useState<
    'all' | 'open' | 'pending' | 'verified'
  >('all');

  const todayStr = new Date().toISOString().slice(0, 10);

  const userMessages = useMemo(() => {
    const cutoff = Date.now() - SEVEN_DAYS_MS;
    return messages
      .filter((m) => m.userId === currentUser.id && m.createdAt >= cutoff)
      .sort((a, b) => a.createdAt - b.createdAt);
  }, [messages, currentUser.id]);

  const unreadCount = useMemo(
    () =>
      userMessages.filter((m) => m.sender === 'system' && !m.readByUser).length,
    [userMessages]
  );

  const incomingRivalRequestCount = useMemo(
    () =>
      rivalries.filter(
        (r) => r.status === 'pending' && r.recipientId === currentUser.id
      ).length,
    [rivalries, currentUser.id]
  );

  const incomingDuelRequestCount = useMemo(
    () =>
      duelMatches.filter(
        (m) =>
          m.status === 'pending' &&
          m.opponentId === currentUser.id &&
          m.expiresAt > Date.now()
      ).length,
    [duelMatches, currentUser.id]
  );

  const visiblePredictions = useMemo(
    () =>
      predictions.filter(
        (p) =>
          p.published &&
          (p.targetUserId === 'all' || p.targetUserId === currentUser.id)
      ),
    [predictions, currentUser.id]
  );

  const activePredictions = visiblePredictions.filter(
    (p) => !p.expiresAt || p.expiresAt >= todayStr
  );
  const expiredPredictions = visiblePredictions.filter(
    (p) => p.expiresAt && p.expiresAt < todayStr
  );

  const userGuidanceProfile = config.perUserGuidance?.[currentUser.id] || {
    strategicAdvice:
      'Maintain daily preparation discipline and expand your territorial standing.',
    nextObjective:
      'Complete your next active System challenge and maintain your streak.',
  };

  const visibleGuidance = useMemo(
    () => guidance.filter((g) => g.targetUserId === currentUser.id),
    [guidance, currentUser.id]
  );

  const visibleChallenges = useMemo(
    () =>
      challenges.filter(
        (c) => c.targetUserId === 'all' || c.targetUserId === currentUser.id
      ),
    [challenges, currentUser.id]
  );

  const userClaimMap = useMemo(() => {
    const map = new Map<string, ChallengeClaimRequest>();
    const sorted = [...challengeClaims]
      .filter((cl) => cl.userId === currentUser.id)
      .sort((a, b) => b.submittedAt - a.submittedAt);
    for (const cl of sorted) {
      if (!map.has(cl.challengeId)) {
        map.set(cl.challengeId, cl);
      }
    }
    return map;
  }, [challengeClaims, currentUser.id]);

  const userPendingClaimCount = useMemo(
    () =>
      visibleChallenges.filter(
        (c) =>
          !c.completedByUserIds.includes(currentUser.id) &&
          userClaimMap.get(c.id)?.status === 'pending'
      ).length,
    [visibleChallenges, userClaimMap, currentUser.id]
  );

  const filteredChallenges = useMemo(() => {
    return visibleChallenges.filter((chl) => {
      const completed = chl.completedByUserIds.includes(currentUser.id);
      const claimStatus = userClaimMap.get(chl.id)?.status;
      if (challengeFilter === 'verified') return completed;
      if (challengeFilter === 'pending')
        return !completed && claimStatus === 'pending';
      if (challengeFilter === 'open')
        return (
          !completed && claimStatus !== 'pending' && chl.status !== 'EXPIRED'
        );
      return true;
    });
  }, [visibleChallenges, challengeFilter, currentUser.id, userClaimMap]);

  const userStats = useMemo(() => {
    const playerQuizzes = quizzes.filter((q) =>
      q.players.some(
        (p) => p.toLowerCase() === currentUser.fullName.toLowerCase()
      )
    );
    const goldWins = playerQuizzes.filter((q) => q.position === '1st').length;
    const heldTerritories = territories.filter(
      (t) => t.currentHolderUserId === currentUser.id
    );
    return {
      quizCount: playerQuizzes.length,
      goldWins,
      heldTerritoriesCount: heldTerritories.length,
      heldTerritoryNames: heldTerritories.map((t) => t.name),
    };
  }, [quizzes, territories, currentUser]);

  const handleOpenSubTab = (tab: SystemSubTab) => {
    setSubTab(tab);
    if (tab === 'communication' && unreadCount > 0) {
      onMarkMessagesRead(currentUser.id);
    }
  };

  const handleSendChat = (e: FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim()) return;
    onSendMessage(currentUser.id, messageInput.trim());
    setMessageInput('');
  };

  const navCards: {
    id: SystemSubTab;
    label: string;
    desc: string;
    icon: typeof MessageSquare;
  }[] = [
    {
      id: 'communication',
      label: 'Communication',
      desc: 'Direct System channel · Submit inquiries',
      icon: MessageSquare,
    },
    {
      id: 'predictions',
      label: 'Predictions',
      desc: 'Rank projections · Competitive forecasts',
      icon: Eye,
    },
    {
      id: 'guidance',
      label: 'Guidance',
      desc: 'Strength analysis & next direction',
      icon: Compass,
    },
    {
      id: 'challenges',
      label: 'Challenges',
      desc: 'Submit proof claims for XP verification',
      icon: Target,
    },
    {
      id: 'verdict',
      label: 'System Verdict',
      desc: 'Your current competitive classification',
      icon: Fingerprint,
    },
    {
      id: 'rival',
      label: 'Rival',
      desc: 'Head-to-head progress & live timeline',
      icon: Swords,
    },
    {
      id: 'duel',
      label: '1v1 Arena',
      desc: 'Topic-wise live duels · Elo & XP stakes',
      icon: Zap,
    },
  ];

  const tabOptions: { id: SystemSubTab; label: string; icon?: typeof Activity }[] = [
    { id: 'overview', label: 'Overview', icon: Activity },
    ...navCards.map((c) => ({ id: c.id, label: c.label, icon: c.icon })),
  ];

  const isOracleReadableTab =
    subTab === 'overview' ||
    subTab === 'predictions' ||
    subTab === 'guidance' ||
    subTab === 'verdict';
  const activeZenOracle = zenMode && isOracleReadableTab;

  return (
    <div
      className={`relative min-h-screen transition-colors duration-300 ${
        activeZenOracle
          ? 'bg-[#0b090e] text-[#e5e0dc]'
          : 'bg-[#100B10] text-[#D4D4D8]'
      }`}
    >
      {/* Subtle Crimson Atmospheric Radial Wash (softened away in Zen Focus) */}
      {!activeZenOracle && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_75%_65%_at_50%_0%,rgba(230,57,70,0.12),transparent_70%)]"
        />
      )}

      {/* SYSTEM COMMAND HEADER (condensed into calm floating reading strip in Zen Focus) */}
      {activeZenOracle ? (
        <div className="sticky top-16 z-30 border-b border-white/10 bg-[#0d0b11]/95 backdrop-blur-md">
          <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-8">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'overview', label: 'Overview' },
                  { id: 'predictions', label: 'Predictions' },
                  { id: 'guidance', label: 'Guidance' },
                  { id: 'verdict', label: 'Verdict' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleOpenSubTab(item.id)}
                  className={`rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    subTab === item.id
                      ? 'bg-[#f5dc82] text-[#0b090e] font-semibold'
                      : 'text-[#c8c2ba] hover:bg-white/8 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setZenMode(false)}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-[#f5dc82] whitespace-nowrap transition-colors hover:bg-white/10 cursor-pointer"
            >
              <EyeOff className="h-3.5 w-3.5" />
              <span>Exit Zen</span>
            </button>
          </div>
        </div>
      ) : (
        <header className="relative border-b border-[#FCA5A5]/15 bg-[#170D14]/90 backdrop-blur-md">
          <div className="mx-auto max-w-6xl px-5 py-6 sm:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E63946]/45 bg-[#21131C] text-[#FCA5A5] shadow-[0_0_24px_rgba(230,57,70,0.22)]">
                  <Activity className="h-5 w-5 text-[#E63946]" />
                </div>
                <div>
                  <div className="flex items-center gap-2.5">
                    <h1 className="font-display text-xl font-bold tracking-[0.06em] text-white sm:text-2xl">
                      DQR System
                    </h1>
                    <span className="text-xs font-medium text-[#FCA5A5]">
                      · {config.online ? 'Active' : 'Standby'}
                    </span>
                  </div>
                  <p className="text-xs text-[#D4D4D8]/80">
                    Personal Intelligence Interface ·{' '}
                    <span className="font-semibold text-white">
                      {currentUser.fullName}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#D4D4D8]">
                <span className="font-mono tabular-nums text-[#D4D4D8]/75">
                  {todayStr}
                </span>
                <span aria-hidden="true" className="text-[#FCA5A5]/40">
                  /
                </span>
                {isOracleReadableTab && (
                  <button
                    type="button"
                    onClick={() => setZenMode(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4af37]/35 bg-[#1d1510] px-3 py-1.5 font-medium text-[#fde68a] whitespace-nowrap transition-colors hover:border-[#d4af37] hover:text-white cursor-pointer"
                  >
                    <BookOpen className="h-3.5 w-3.5 text-[#d4af37]" />
                    <span>Zen Focus</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleOpenSubTab('communication')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#FCA5A5]/20 bg-[#21131C] px-3 py-1.5 font-medium text-[#FCA5A5] whitespace-nowrap transition-colors hover:border-[#E63946] hover:text-white cursor-pointer"
                >
                  <Bell className="h-3.5 w-3.5 text-[#E63946]" />
                  <span className="tabular-nums">{unreadCount} Unread</span>
                </button>
              </div>
            </div>

            {/* Animated Sub-Tab Segmented Bar with Scroll-Edge Fades */}
            <ScrollableTabStrip
              fadeFromClass="from-[#100B10]"
              className="mt-6 rounded-xl border border-[#FCA5A5]/12 bg-[#100B10]/85 p-1.5"
              innerClassName="flex flex-nowrap gap-1.5 md:flex-wrap"
              ariaLabel="The System Sections"
            >
              {tabOptions.map((tab) => {
                const Icon = tab.icon;
                const active = subTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleOpenSubTab(tab.id)}
                    className={`relative inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      active ? 'text-white' : 'text-[#D4D4D8]/80 hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="system-subtab-pill"
                        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                        className="absolute inset-0 rounded-lg bg-[#E63946] shadow-[0_6px_20px_rgba(230,57,70,0.35)]"
                      />
                    )}
                    <span className="relative z-10 inline-flex items-center gap-1.5">
                      {Icon && <Icon className="h-3.5 w-3.5" />}
                      <span>{tab.label}</span>
                      {tab.id === 'challenges' && userPendingClaimCount > 0 && (
                        <span
                          className={`font-mono text-[11px] font-bold tabular-nums ${
                            active ? 'text-white/95' : 'text-[#FCA5A5]'
                          }`}
                        >
                          ({userPendingClaimCount})
                        </span>
                      )}
                      {tab.id === 'rival' && incomingRivalRequestCount > 0 && (
                        <span
                          className={`font-mono text-[11px] font-bold tabular-nums ${
                            active ? 'text-white/95' : 'text-[#FCA5A5]'
                          }`}
                        >
                          ({incomingRivalRequestCount})
                        </span>
                      )}
                      {tab.id === 'duel' && incomingDuelRequestCount > 0 && (
                        <span
                          className={`font-mono text-[11px] font-bold tabular-nums ${
                            active ? 'text-white/95' : 'text-[#FCA5A5]'
                          }`}
                        >
                          ({incomingDuelRequestCount})
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </ScrollableTabStrip>
          </div>
        </header>
      )}

      <div
        className={`relative mx-auto px-5 py-9 transition-[max-width] duration-300 sm:px-8 ${
          activeZenOracle ? 'max-w-3xl py-12' : 'max-w-6xl'
        }`}
      >
        <AnimatePresence mode="wait">
          {/* ================= OVERVIEW LANDING ================= */}
          {subTab === 'overview' && (
            <motion.div
              key="overview"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.34, ease: EASE_SMOOTH }}
              className="space-y-8"
            >
              {/* Focal Welcome & Directive Panel */}
              <div
                className={`relative overflow-hidden transition-all ${
                  activeZenOracle
                    ? 'border-b border-white/12 pb-8'
                    : 'rounded-2xl border border-[#FCA5A5]/15 bg-gradient-to-br from-[#21131C] via-[#1c1018] to-[#150b12] p-7 shadow-[0_24px_60px_rgba(0,0,0,0.45)] sm:p-8'
                }`}
              >
                {!activeZenOracle && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#E63946]/12 blur-3xl"
                  />
                )}
                <div className="relative z-10">
                  <p className="text-xs font-semibold tracking-wide text-[#f5dc82]">
                    Identification Confirmed · Welcome Back
                  </p>
                  <h2
                    className={`mt-1.5 font-display font-bold tracking-tight text-white ${
                      activeZenOracle ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-3xl'
                    }`}
                  >
                    {currentUser.fullName}
                  </h2>
                  <p
                    className={`mt-3 max-w-[68ch] text-[#e5e0dc] ${
                      activeZenOracle
                        ? 'text-[16px] leading-[1.8]'
                        : 'text-sm leading-relaxed text-[#D4D4D8]'
                    }`}
                  >
                    {config.welcomeTemplate}
                  </p>

                  <div className="mt-6 border-t border-white/12 pt-5">
                    <p className="text-xs font-semibold text-[#FCA5A5]">
                      Latest System Directive
                    </p>
                    <p
                      className={`mt-1.5 max-w-[68ch] text-white/95 ${
                        activeZenOracle
                          ? 'text-[16px] leading-[1.8]'
                          : 'text-sm leading-relaxed'
                      }`}
                    >
                      {config.globalAnnouncement}
                    </p>
                  </div>
                </div>
              </div>

              {/* 7 Module Navigation Cards (hidden in Zen Focus to keep calm reading cadence) */}
              {!activeZenOracle && (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {navCards.map((card, idx) => {
                    const Icon = card.icon;
                    return (
                      <motion.button
                        key={card.id}
                        type="button"
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: 0.3,
                          delay: idx * 0.035,
                          ease: EASE_SMOOTH,
                        }}
                        whileHover={{ y: -3 }}
                        whileTap={{ scale: 0.99 }}
                        onClick={() => handleOpenSubTab(card.id)}
                        className="group flex items-start gap-4 rounded-2xl border border-[#FCA5A5]/12 bg-[#21131C] p-5 text-left transition-colors hover:border-[#E63946]/60 hover:bg-[#271621] cursor-pointer"
                      >
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#FCA5A5]/20 bg-[#150C12] text-[#FCA5A5] transition-colors group-hover:border-[#E63946] group-hover:bg-[#E63946] group-hover:text-white">
                          <Icon className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-display text-base font-bold text-white transition-colors group-hover:text-[#FCA5A5]">
                            {card.label}
                          </h3>
                          <p className="mt-1 text-xs leading-relaxed text-[#D4D4D8]/80">
                            {card.desc}
                          </p>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              )}

              {/* Overview Summary Strip */}
              <div
                className={`grid gap-4 ${
                  activeZenOracle ? 'grid-cols-1 divide-y divide-white/10' : 'md:grid-cols-2'
                }`}
              >
                <div
                  className={
                    activeZenOracle
                      ? 'py-4'
                      : 'rounded-2xl border border-[#FCA5A5]/12 bg-[#21131C] p-6'
                  }
                >
                  <p className="text-xs font-semibold text-[#FCA5A5]">
                    Latest Prediction
                  </p>
                  <p className="mt-2 font-display text-lg font-bold text-white">
                    {activePredictions[0]?.title || 'No active projections'}
                  </p>
                  <p
                    className={`mt-1.5 max-w-[68ch] text-[#D4D4D8]/85 ${
                      activeZenOracle ? 'text-[15px] leading-[1.75]' : 'text-xs leading-relaxed'
                    }`}
                  >
                    {activePredictions[0]?.preview ||
                      'Awaiting administrative forecast.'}
                  </p>
                </div>

                <div
                  className={
                    activeZenOracle
                      ? 'py-4'
                      : 'rounded-2xl border border-[#FCA5A5]/12 bg-[#21131C] p-6'
                  }
                >
                  <p className="text-xs font-semibold text-[#FCA5A5]">
                    Recommended Guidance
                  </p>
                  <p className="mt-2 font-display text-lg font-bold text-white">
                    {visibleGuidance[0]?.title || 'Maintain current discipline'}
                  </p>
                  <p
                    className={`mt-1.5 max-w-[68ch] text-[#D4D4D8]/85 ${
                      activeZenOracle ? 'text-[15px] leading-[1.75]' : 'text-xs leading-relaxed'
                    }`}
                  >
                    {visibleGuidance[0]?.recommendedAction ||
                      userGuidanceProfile.nextObjective}
                  </p>
                </div>

                <div
                  className={
                    activeZenOracle
                      ? 'py-4'
                      : 'rounded-2xl border border-[#FCA5A5]/12 bg-[#21131C] p-6'
                  }
                >
                  <p className="text-xs font-semibold text-[#FCA5A5]">
                    Active Challenge
                  </p>
                  <p className="mt-2 font-display text-lg font-bold text-white">
                    {visibleChallenges[0]?.title || 'No active test assigned'}
                  </p>
                  <p
                    className={`mt-1.5 max-w-[68ch] text-[#D4D4D8]/85 ${
                      activeZenOracle ? 'text-[15px] leading-[1.75]' : 'text-xs leading-relaxed'
                    }`}
                  >
                    {visibleChallenges[0]?.requirementText ||
                      'Check Challenges tab for updates.'}
                  </p>
                </div>

                <div
                  className={
                    activeZenOracle
                      ? 'py-4'
                      : 'rounded-2xl border border-[#FCA5A5]/12 bg-[#21131C] p-6'
                  }
                >
                  <p className="text-xs font-semibold text-[#FCA5A5]">
                    System Verdict &amp; Claims
                  </p>
                  <p className="mt-2 font-display text-lg font-bold text-white">
                    {verdict?.classification || 'Unassigned Competitive Verdict'}
                  </p>
                  <p
                    className={`mt-1.5 max-w-[68ch] text-[#D4D4D8]/85 ${
                      activeZenOracle ? 'text-[15px] leading-[1.75]' : 'text-xs leading-relaxed'
                    }`}
                  >
                    {userPendingClaimCount > 0
                      ? `${userPendingClaimCount} challenge XP claim${userPendingClaimCount === 1 ? '' : 's'} awaiting Admin verification.`
                      : verdict?.description ||
                        'Open System Verdict or submit Challenge XP claims for verification.'}
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          {/* ================= 1. COMMUNICATION ================= */}
          {subTab === 'communication' && (
            <motion.div
              key="comm"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.34, ease: EASE_SMOOTH }}
              className="overflow-hidden rounded-2xl border border-[#FCA5A5]/15 bg-[#21131C]"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#FCA5A5]/12 bg-[#1A0E16] px-6 py-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-white">
                    System Communication
                  </h2>
                  <p className="text-xs text-[#D4D4D8]/75">
                    Submit your inquiry · 7-day message retention active
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold text-[#FCA5A5]">
                  {config.online ? 'Channel Online' : 'Channel Offline'}
                </span>
              </div>

              <div className="max-h-[420px] space-y-4 overflow-y-auto p-6">
                {userMessages.length === 0 && (
                  <div className="max-w-lg rounded-xl border border-[#FCA5A5]/20 bg-[#160C13] p-4">
                    <p className="font-mono text-[11px] font-bold text-[#FCA5A5]">
                      System
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-line text-[#D4D4D8]">
                      Identification confirmed.{'\n'}What would you like to know,{' '}
                      {currentUser.fullName}? Submit your inquiry below.
                    </p>
                  </div>
                )}

                {userMessages.map((msg) => {
                  const isUser = msg.sender === 'user';
                  return (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25 }}
                      className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-lg rounded-xl border p-4 ${
                          isUser
                            ? 'border-[#E63946]/45 bg-[#2C1623] text-white'
                            : 'border-[#FCA5A5]/20 bg-[#160C13] text-[#D4D4D8]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-4 text-[11px]">
                          <span
                            className={`font-semibold ${
                              isUser ? 'text-[#FCA5A5]' : 'text-[#E63946]'
                            }`}
                          >
                            {isUser ? currentUser.fullName : 'System'}
                          </span>
                          <span className="font-mono text-[10px] text-[#D4D4D8]/65 tabular-nums">
                            {new Date(msg.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-line">
                          {msg.text}
                        </p>
                        {isUser && (
                          <p className="mt-1.5 text-right font-mono text-[10px] text-[#D4D4D8]/65">
                            {msg.readByAdmin ? 'Read by Admin' : 'Delivered'}
                          </p>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              <form
                onSubmit={handleSendChat}
                className="flex gap-3 border-t border-[#FCA5A5]/12 bg-[#160C13] p-4"
              >
                <input
                  type="text"
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  placeholder="Ask about ranks, quizzes, territories, or your progression..."
                  className="flex-1 rounded-xl border border-[#FCA5A5]/20 bg-[#100B10] px-4 py-2.5 text-sm text-white placeholder-[#D4D4D8]/45 focus:border-[#E63946] focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#E63946] px-5 py-2.5 text-xs font-bold text-white shadow-[0_8px_20px_rgba(230,57,70,0.3)] transition-colors hover:bg-[#f04956] cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                  <span>Send</span>
                </button>
              </form>
            </motion.div>
          )}

          {/* ================= 2. PREDICTIONS ================= */}
          {subTab === 'predictions' && (
            <motion.div
              key="pred"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.34, ease: EASE_SMOOTH }}
              className="space-y-8"
            >
              <div>
                <h2 className="font-display text-2xl font-bold text-white">
                  System Predictions
                </h2>
                <p className="mt-1 text-xs text-[#D4D4D8]/80">
                  Projected rank trajectories and upcoming competitive forecasts.
                </p>
              </div>

              <div
                className={
                  activeZenOracle
                    ? 'divide-y divide-white/10'
                    : 'grid gap-5 md:grid-cols-2 lg:grid-cols-3'
                }
              >
                {activePredictions.map((pred, idx) => {
                  const style = getCategoryStyle(pred.category);
                  const Icon = style.icon;
                  return (
                    <motion.button
                      key={pred.id}
                      type="button"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.3,
                        delay: idx * 0.04,
                        ease: EASE_SMOOTH,
                      }}
                      whileHover={activeZenOracle ? undefined : { y: -3 }}
                      onClick={() => setSelectedPrediction(pred)}
                      className={
                        activeZenOracle
                          ? 'flex w-full flex-col py-6 text-left transition-colors hover:bg-white/[0.02] cursor-pointer'
                          : 'flex flex-col justify-between rounded-2xl border border-[#FCA5A5]/15 bg-[#21131C] p-6 text-left transition-colors hover:border-[#E63946]/65 cursor-pointer'
                      }
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span
                            style={{ color: style.color }}
                            className="text-xs font-semibold"
                          >
                            {pred.category}
                          </span>
                          <Icon
                            style={{ color: style.color }}
                            className="h-4 w-4"
                          />
                        </div>
                        <h3
                          className={`mt-2.5 font-display font-bold text-white ${
                            activeZenOracle ? 'text-xl sm:text-2xl' : 'text-lg'
                          }`}
                        >
                          {pred.title}
                        </h3>
                        <p
                          className={`mt-2 max-w-[68ch] text-[#e5e0dc]/90 ${
                            activeZenOracle
                              ? 'text-[15.5px] leading-[1.8]'
                              : 'text-xs leading-relaxed text-[#D4D4D8]/85'
                          }`}
                        >
                          {activeZenOracle ? pred.fullText : pred.preview}
                        </p>
                      </div>

                      <div className="mt-5">
                        <div className="flex justify-between font-mono text-[11px] text-[#D4D4D8]/80 tabular-nums">
                          <span>{pred.confidence}</span>
                          <span>{pred.publishedAt}</span>
                        </div>
                        {!activeZenOracle && (
                          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#100B10]">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{
                                width: getConfidenceWidth(pred.confidence),
                              }}
                              transition={{ duration: 0.5, ease: EASE_SMOOTH }}
                              style={{ backgroundColor: style.color }}
                              className="h-full rounded-full"
                            />
                          </div>
                        )}
                      </div>
                    </motion.button>
                  );
                })}
              </div>

              {expiredPredictions.length > 0 && (
                <div className="border-t border-[#FCA5A5]/15 pt-6">
                  <h3 className="text-xs font-semibold text-[#D4D4D8]/75">
                    Prediction Archive ({expiredPredictions.length})
                  </h3>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {expiredPredictions.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSelectedPrediction(p)}
                        className="rounded-xl border border-[#FCA5A5]/12 bg-[#21131C]/70 p-4 text-left transition-colors hover:border-[#FCA5A5]/35 cursor-pointer"
                      >
                        <p className="font-mono text-[11px] text-[#D4D4D8]/70">
                          {p.category} · Expired {p.expiresAt}
                        </p>
                        <p className="mt-1 font-semibold text-white">
                          {p.title}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* ================= 3. GUIDANCE ================= */}
          {subTab === 'guidance' && (
            <motion.div
              key="guidance"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.34, ease: EASE_SMOOTH }}
              className="space-y-8"
            >
              <div>
                <h2 className="font-display text-2xl font-bold text-white">
                  Strategic Guidance
                </h2>
                <p className="mt-1 text-xs text-[#D4D4D8]/80">
                  Identify strengths, protect consistency, and refine your next move.
                </p>
              </div>

              <div
                className={
                  activeZenOracle
                    ? 'space-y-6 border-y border-white/10 py-6'
                    : 'grid gap-5 md:grid-cols-2'
                }
              >
                <div
                  className={
                    activeZenOracle
                      ? ''
                      : 'rounded-2xl border border-[#FCA5A5]/15 bg-[#21131C] p-6'
                  }
                >
                  <p className="text-xs font-semibold text-[#FCA5A5]">
                    A. Demonstrated Strengths
                  </p>
                  <ul
                    className={`mt-4 space-y-2.5 text-[#D4D4D8] ${
                      activeZenOracle ? 'text-[15.5px] leading-[1.8]' : 'text-sm'
                    }`}
                  >
                    <li>
                      • Favourite Subject Focus:{' '}
                      <span className="font-semibold text-white">
                        {currentUser.favouriteTopic}
                      </span>
                    </li>
                    <li>
                      • District Quiz Appearances:{' '}
                      <span className="font-mono font-bold text-[#FCA5A5] tabular-nums">
                        {userStats.quizCount}
                      </span>{' '}
                      ({userStats.goldWins} Gold finishes)
                    </li>
                    <li>
                      • Active Territories Held:{' '}
                      <span className="font-mono font-bold text-[#FCA5A5] tabular-nums">
                        {userStats.heldTerritoriesCount}
                      </span>
                      {userStats.heldTerritoryNames.length > 0
                        ? ` (${userStats.heldTerritoryNames.join(', ')})`
                        : ''}
                    </li>
                  </ul>
                </div>

                <div
                  className={
                    activeZenOracle
                      ? 'border-t border-white/10 pt-6'
                      : 'rounded-2xl border border-[#FCA5A5]/15 bg-[#21131C] p-6'
                  }
                >
                  <p className="text-xs font-semibold text-[#E63946]">
                    B. Areas Requiring Attention
                  </p>
                  <ul
                    className={`mt-4 space-y-2.5 text-[#D4D4D8] ${
                      activeZenOracle ? 'text-[15.5px] leading-[1.8]' : 'text-sm'
                    }`}
                  >
                    <li>
                      • Daily Streak Status:{' '}
                      <span className="font-mono font-bold text-[#FCA5A5] tabular-nums">
                        {currentUser.streak} days
                      </span>{' '}
                      (Protect continuity daily)
                    </li>
                    <li>
                      • Territory Expansion:{' '}
                      {userStats.heldTerritoriesCount === 0
                        ? 'Zero territories held. Enter Territory #03 to establish footing.'
                        : 'Defend current holdings against challengers preparing higher scores.'}
                    </li>
                    <li>
                      • Cross-Category Coverage: Strengthen weaker non-primary
                      rounds to avoid narrow tie-breaker losses.
                    </li>
                  </ul>
                </div>
              </div>

              <div
                className={
                  activeZenOracle
                    ? 'space-y-6 border-b border-white/10 pb-6'
                    : 'grid gap-5 md:grid-cols-12'
                }
              >
                <div
                  className={
                    activeZenOracle
                      ? ''
                      : 'rounded-2xl border border-[#FCA5A5]/20 bg-[#21131C] p-6 md:col-span-7'
                  }
                >
                  <p className="text-xs font-semibold text-[#FCA5A5]">
                    Personal Strategic Advice · {currentUser.fullName}
                  </p>
                  <p className="mt-3 font-display text-xl italic leading-relaxed text-white sm:text-2xl">
                    “{userGuidanceProfile.strategicAdvice}”
                  </p>
                </div>
                <div
                  className={
                    activeZenOracle
                      ? 'border-t border-white/10 pt-5'
                      : 'rounded-2xl border border-[#E63946]/30 bg-[#1B0F17] p-6 md:col-span-5'
                  }
                >
                  <p className="text-xs font-semibold text-[#E63946]">
                    Next Objective
                  </p>
                  <p
                    className={`mt-3 max-w-[68ch] text-[#D4D4D8] ${
                      activeZenOracle ? 'text-[15.5px] leading-[1.8]' : 'text-sm leading-relaxed'
                    }`}
                  >
                    {userGuidanceProfile.nextObjective}
                  </p>
                </div>
              </div>

              {visibleGuidance.length === 0 ? (
                <div className="rounded-2xl border border-[#FCA5A5]/12 bg-[#21131C] p-8 text-center text-xs text-[#D4D4D8]/75">
                  No individual guidance cards issued for {currentUser.fullName}{' '}
                  yet.
                </div>
              ) : (
                <div
                  className={
                    activeZenOracle
                      ? 'divide-y divide-white/10'
                      : 'grid gap-4 md:grid-cols-2'
                  }
                >
                  {visibleGuidance.map((g) => (
                    <div
                      key={g.id}
                      className={
                        activeZenOracle
                          ? 'py-5'
                          : 'rounded-2xl border border-[#FCA5A5]/12 bg-[#21131C] p-5'
                      }
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#FCA5A5]">
                          {g.category}
                        </span>
                        <span
                          className={`font-mono font-semibold ${
                            g.priority === 'HIGH'
                              ? 'text-[#E63946]'
                              : g.priority === 'MEDIUM'
                                ? 'text-[#FCA5A5]'
                                : 'text-[#D4D4D8]/70'
                          }`}
                        >
                          {g.priority} Priority
                        </span>
                      </div>
                      <h3 className="mt-2 font-display text-lg font-bold text-white sm:text-xl">
                        {g.title}
                      </h3>
                      <p
                        className={`mt-1.5 max-w-[68ch] text-[#D4D4D8]/85 ${
                          activeZenOracle ? 'text-[15.5px] leading-[1.8]' : 'text-xs leading-relaxed'
                        }`}
                      >
                        {g.explanation}
                      </p>
                      <p className="mt-3 rounded-lg border border-[#FCA5A5]/10 bg-[#160C13] p-3 text-xs font-medium text-white">
                        Action: {g.recommendedAction}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {/* ================= 4. CHALLENGES ================= */}
          {subTab === 'challenges' && (
            <motion.div
              key="challenges"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.34, ease: EASE_SMOOTH }}
              className="space-y-7"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <h2 className="font-display text-2xl font-bold text-white">
                    Your Next Test
                  </h2>
                  <p className="mt-1 text-xs text-[#D4D4D8]/80">
                    Submitted XP claims enter Admin verification before XP is granted.
                  </p>
                </div>

                <div className="flex flex-wrap gap-1 rounded-xl border border-[#FCA5A5]/15 bg-[#21131C] p-1">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'open', label: 'Open' },
                      {
                        id: 'pending',
                        label: `Pending (${userPendingClaimCount})`,
                      },
                      { id: 'verified', label: 'Verified' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setChallengeFilter(f.id)}
                      className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        challengeFilter === f.id
                          ? 'bg-[#E63946] text-white'
                          : 'text-[#D4D4D8]/80 hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredChallenges.length === 0 ? (
                <div className="rounded-2xl border border-[#FCA5A5]/12 bg-[#21131C] p-10 text-center text-sm text-[#D4D4D8]/80">
                  No challenges match this filter right now.
                </div>
              ) : (
                <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {filteredChallenges.map((chl, idx) => {
                    const completedByUser = chl.completedByUserIds.includes(
                      currentUser.id
                    );
                    const latestClaim = userClaimMap.get(chl.id);
                    const isPending =
                      !completedByUser && latestClaim?.status === 'pending';
                    const isRejected =
                      !completedByUser && latestClaim?.status === 'rejected';

                    const statusText = completedByUser
                      ? { label: 'Verified', cls: 'text-emerald-300' }
                      : isPending
                        ? { label: 'Pending Review', cls: 'text-[#FCA5A5]' }
                        : isRejected
                          ? { label: 'Needs Retry', cls: 'text-[#E63946]' }
                          : chl.status === 'EXPIRED'
                            ? { label: 'Expired', cls: 'text-[#D4D4D8]/50' }
                            : { label: 'Available', cls: 'text-[#FCA5A5]' };

                    return (
                      <motion.div
                        key={chl.id}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: 0.3,
                          delay: idx * 0.035,
                          ease: EASE_SMOOTH,
                        }}
                        whileHover={{ y: -3 }}
                        onClick={() => {
                          setClaimNoteInput('');
                          setSelectedChallenge(chl);
                        }}
                        className={`flex cursor-pointer flex-col justify-between rounded-2xl border p-5 transition-colors ${
                          isPending
                            ? 'border-[#FCA5A5]/40 bg-[#261420] hover:border-[#FCA5A5]'
                            : completedByUser
                              ? 'border-emerald-400/30 bg-[#1B171D] hover:border-emerald-300/60'
                              : 'border-[#FCA5A5]/15 bg-[#21131C] hover:border-[#E63946]/70'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="text-[#D4D4D8]/75">
                              {chl.category} · {chl.difficulty}
                            </span>
                            <span className={`font-semibold ${statusText.cls}`}>
                              {statusText.label}
                            </span>
                          </div>
                          <h3 className="mt-2.5 font-display text-lg font-bold text-white">
                            {chl.title}
                          </h3>
                          <p className="mt-2 text-xs leading-relaxed text-[#D4D4D8]/85">
                            {chl.description}
                          </p>
                          {isRejected && latestClaim?.adminNote && (
                            <p className="mt-2.5 rounded-lg border border-[#E63946]/35 bg-[#160C13] px-3 py-2 text-[11px] text-[#FCA5A5]">
                              Note: {latestClaim.adminNote}
                            </p>
                          )}
                        </div>

                        <div className="mt-5 flex items-center justify-between border-t border-[#FCA5A5]/12 pt-3 font-mono text-xs tabular-nums">
                          <span className="font-bold text-[#FCA5A5]">
                            +{chl.rewardXp} XP
                          </span>
                          <span className="text-[#D4D4D8]/70">
                            Due {chl.deadline}
                          </span>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          )}

          {/* ================= 5. SYSTEM VERDICT ================= */}
          {subTab === 'verdict' && (
            <motion.div
              key="verdict"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.34, ease: EASE_SMOOTH }}
              className="space-y-6"
            >
              <div>
                <h2 className="font-display text-2xl font-bold text-white">
                  Competitive Identity
                </h2>
                <p className="mt-1 text-xs text-[#D4D4D8]/80">
                  Your performance defines your standing, separate from official DQR Grades.
                </p>
              </div>

              {!verdict ? (
                <div className="rounded-2xl border border-[#FCA5A5]/15 bg-[#21131C] p-10 text-center text-sm text-[#D4D4D8]/80">
                  No System Verdict has been assigned to your profile yet.
                </div>
              ) : (
                <div className="space-y-6">
                  <div
                    className={
                      activeZenOracle
                        ? 'border-b border-white/12 pb-6'
                        : 'rounded-2xl border border-[#E63946]/35 bg-gradient-to-br from-[#21131C] via-[#1C0F18] to-[#130A10] p-8 shadow-[0_24px_60px_rgba(0,0,0,0.45)]'
                    }
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 font-mono text-xs">
                      <span className="font-semibold text-[#FCA5A5]">
                        Status: {verdict.status}
                      </span>
                      <span className="text-[#D4D4D8]/70 tabular-nums">
                        Assigned: {verdict.assignedDate}
                      </span>
                    </div>

                    <h3 className="mt-4 font-display text-3xl font-extrabold tracking-wide text-white sm:text-5xl">
                      {verdict.classification}
                    </h3>
                    <p
                      className={`mt-3 max-w-[68ch] text-[#D4D4D8] ${
                        activeZenOracle ? 'text-[16px] leading-[1.8]' : 'text-sm leading-relaxed'
                      }`}
                    >
                      {verdict.description}
                    </p>
                  </div>

                  <div
                    className={
                      activeZenOracle
                        ? 'divide-y divide-white/10'
                        : 'grid gap-4 md:grid-cols-2'
                    }
                  >
                    {[
                      {
                        label: 'A. Performance Characteristics',
                        val: verdict.performanceCharacteristics,
                      },
                      {
                        label: 'B. Strongest Attribute',
                        val: verdict.strongestAttribute,
                      },
                      {
                        label: 'C. Biggest Weakness',
                        val: verdict.biggestWeakness,
                      },
                      {
                        label: 'D. Competitive Tendencies',
                        val: verdict.competitiveTendencies,
                      },
                    ].map((block) => (
                      <div
                        key={block.label}
                        className={
                          activeZenOracle
                            ? 'py-4'
                            : 'rounded-2xl border border-[#FCA5A5]/12 bg-[#21131C] p-5'
                        }
                      >
                        <p className="text-xs font-semibold text-[#FCA5A5]">
                          {block.label}
                        </p>
                        <p
                          className={`mt-2 max-w-[68ch] text-[#D4D4D8] ${
                            activeZenOracle ? 'text-[15.5px] leading-[1.8]' : 'text-sm leading-relaxed'
                          }`}
                        >
                          {block.val}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-2xl border border-[#FCA5A5]/12 bg-[#21131C] p-5">
                    <p className="text-xs font-semibold text-[#FCA5A5]">
                      E. Classification History
                    </p>
                    <div className="mt-3 divide-y divide-[#FCA5A5]/10">
                      {verdict.history.map((h, i) => (
                        <div
                          key={`${h.classification}-${i}`}
                          className="flex justify-between py-2.5 font-mono text-xs"
                        >
                          <span className="font-bold text-white">
                            {h.classification}
                          </span>
                          <span className="text-[#D4D4D8]/75 tabular-nums">
                            {h.assignedDate}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* ================= 6. RIVAL ================= */}
          {subTab === 'rival' && (
            <motion.div
              key="rival"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.34, ease: EASE_SMOOTH }}
            >
              <RivalPanel
                currentUser={currentUser}
                users={users}
                ranks={ranks}
                territories={territories}
                challenges={challenges}
                rivalries={rivalries}
                duelMatches={duelMatches}
                weeklyTrackers={weeklyTrackers}
                onSendRivalRequest={onSendRivalRequest}
                onRespondRivalRequest={onRespondRivalRequest}
                onCancelRivalRequest={onCancelRivalRequest}
                onEndRivalry={onEndRivalry}
              />
            </motion.div>
          )}

          {/* ================= 7. 1V1 DUEL ARENA ================= */}
          {subTab === 'duel' && (
            <motion.div
              key="duel"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.34, ease: EASE_SMOOTH }}
            >
              <DuelSystemPanel
                currentUser={currentUser}
                users={users}
                ranks={ranks}
                duelConfig={duelConfig}
                duelQuestions={duelQuestions}
                duelMatches={duelMatches}
                onSendDuelRequest={onSendDuelRequest}
                onRespondDuelRequest={onRespondDuelRequest}
                onCancelDuelRequest={onCancelDuelRequest}
                onUpdateDuelProgress={onUpdateDuelProgress}
                onFlagDuelQuestion={onFlagDuelQuestion}
                onToggleOpenForDuel={onToggleOpenForDuel}
                onTimedSessionChange={onTimedSessionChange}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* System Closing Motto */}
        <p className="mt-14 border-t border-[#FCA5A5]/12 pt-6 text-center font-mono text-xs tracking-[0.18em] text-[#D4D4D8]/60">
          THE SYSTEM OBSERVES · THE SYSTEM EVALUATES · THE USER PROVES
        </p>
      </div>

      {/* PREDICTION DETAIL MODAL */}
      <AnimatePresence>
        {selectedPrediction && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedPrediction(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ duration: 0.25, ease: EASE_SMOOTH }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-2xl border border-[#FCA5A5]/25 bg-[#21131C] p-6 text-white shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#FCA5A5]">
                    {selectedPrediction.category} ·{' '}
                    {selectedPrediction.confidence}
                  </p>
                  <h3 className="mt-1 font-display text-2xl font-bold">
                    {selectedPrediction.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedPrediction(null)}
                  className="rounded-lg p-1 text-[#D4D4D8]/70 hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-[#D4D4D8]">
                {selectedPrediction.fullText}
              </p>
              <p className="mt-4 font-mono text-xs text-[#D4D4D8]/65 tabular-nums">
                Published: {selectedPrediction.publishedAt}
                {selectedPrediction.expiresAt
                  ? ` · Expires: ${selectedPrediction.expiresAt}`
                  : ''}
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CHALLENGE DETAIL MODAL */}
      <AnimatePresence>
        {selectedChallenge &&
          (() => {
            const isCompleted = selectedChallenge.completedByUserIds.includes(
              currentUser.id
            );
            const latestClaim = userClaimMap.get(selectedChallenge.id);
            const isPending = !isCompleted && latestClaim?.status === 'pending';
            const isRejected =
              !isCompleted && latestClaim?.status === 'rejected';

            return (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
                onClick={() => setSelectedChallenge(null)}
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 10 }}
                  transition={{ duration: 0.25, ease: EASE_SMOOTH }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-lg rounded-2xl border border-[#FCA5A5]/25 bg-[#21131C] p-6 text-white shadow-2xl"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold text-[#FCA5A5]">
                        {selectedChallenge.category} ·{' '}
                        {selectedChallenge.difficulty}
                      </p>
                      <h3 className="mt-1 font-display text-2xl font-bold">
                        {selectedChallenge.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedChallenge(null)}
                      className="rounded-lg p-1 text-[#D4D4D8]/70 hover:text-white cursor-pointer"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  <p className="mt-3 text-sm text-[#D4D4D8]">
                    {selectedChallenge.description}
                  </p>

                  <div className="mt-4 space-y-1.5 rounded-xl border border-[#FCA5A5]/12 bg-[#100B10] p-4 font-mono text-xs">
                    <p className="text-[#D4D4D8]">
                      Requirement: {selectedChallenge.requirementText}
                    </p>
                    <p className="font-bold text-[#FCA5A5] tabular-nums">
                      Reward: +{selectedChallenge.rewardXp} XP
                    </p>
                    <p className="text-[#D4D4D8]/70 tabular-nums">
                      Deadline: {selectedChallenge.deadline}
                    </p>
                  </div>

                  {isCompleted && (
                    <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-emerald-400/35 bg-emerald-500/10 p-3.5 text-xs text-emerald-200">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
                      <span>
                        Verified by Admin · +{selectedChallenge.rewardXp} XP has
                        been credited to your account.
                      </span>
                    </div>
                  )}

                  {isPending && latestClaim && (
                    <div className="mt-5 space-y-1.5 rounded-xl border border-[#FCA5A5]/30 bg-[#160C13] p-4 text-xs text-[#FCA5A5]">
                      <div className="flex items-center gap-2 font-semibold">
                        <Clock className="h-4 w-4" />
                        <span>Pending Admin Verification</span>
                      </div>
                      <p className="text-[#D4D4D8]">
                        Submitted{' '}
                        {new Date(latestClaim.submittedAt).toLocaleString()}. XP
                        will be awarded once an Administrator verifies your claim.
                      </p>
                      {latestClaim.note && (
                        <p className="rounded-lg bg-[#100B10] px-2.5 py-1.5 text-[11px] text-white">
                          Your note: {latestClaim.note}
                        </p>
                      )}
                    </div>
                  )}

                  {!isCompleted &&
                    !isPending &&
                    selectedChallenge.status !== 'EXPIRED' && (
                      <div className="mt-5 space-y-3">
                        {isRejected && latestClaim && (
                          <div className="flex items-start gap-2 rounded-xl border border-[#E63946]/40 bg-[#E63946]/10 p-3 text-xs text-[#FCA5A5]">
                            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E63946]" />
                            <div>
                              <p className="font-semibold">
                                Previous Claim Not Approved
                              </p>
                              {latestClaim.adminNote && (
                                <p className="mt-0.5 text-[#D4D4D8]">
                                  {latestClaim.adminNote}
                                </p>
                              )}
                            </div>
                          </div>
                        )}

                        <div>
                          <label className="mb-1 block text-xs text-[#D4D4D8]/80">
                            Verification Note / Proof (optional)
                          </label>
                          <input
                            type="text"
                            value={claimNoteInput}
                            onChange={(e) => setClaimNoteInput(e.target.value)}
                            placeholder="e.g. Held Shadow Citadel today / reached 14-day streak..."
                            className="w-full rounded-xl border border-[#FCA5A5]/20 bg-[#100B10] px-3.5 py-2 text-xs text-white placeholder-[#D4D4D8]/45 focus:border-[#E63946] focus:outline-none"
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            onClaimChallenge(
                              selectedChallenge.id,
                              currentUser.id,
                              claimNoteInput
                            );
                            setClaimNoteInput('');
                            setSelectedChallenge(null);
                          }}
                          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#E63946] py-2.5 text-xs font-bold text-white shadow-[0_8px_24px_rgba(230,57,70,0.3)] transition-colors hover:bg-[#f04956] cursor-pointer"
                        >
                          <ShieldCheck className="h-4 w-4" />
                          <span>
                            {isRejected
                              ? 'Resubmit Claim for Verification'
                              : 'Claim XP (Submit for Admin Verification)'}
                          </span>
                        </button>
                      </div>
                    )}
                </motion.div>
              </motion.div>
            );
          })()}
      </AnimatePresence>
    </div>
  );
}
