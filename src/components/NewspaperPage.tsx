import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Archive, ArrowLeft, BookOpen, Check, CheckCircle2, Download, EyeOff, Flame, Lightbulb, Moon, Newspaper, Radio, Sun, ThumbsUp, Vote } from 'lucide-react';
import {
  ArchivedNewspaperEdition,
  NewspaperEdition,
  NewspaperReactionKey,
} from '../types';
import { downloadNewspaperEditionPng } from '../utils/cardExportHelpers';

interface NewspaperPageProps {
  edition: NewspaperEdition;
  archive?: ArchivedNewspaperEdition[];
  tickerItems?: string[];
  currentUserId?: string;
  onReactEdition?: (editionId: string | 'live', key: NewspaperReactionKey) => void;
  onVotePoll?: (editionId: string | 'live', optionIndex: number) => void;
}

const NEWSPAPER_REACTIONS: {
  key: NewspaperReactionKey;
  label: string;
  emoji: string;
}[] = [
  { key: 'applaud', label: 'Applaud', emoji: '👏' },
  { key: 'hype', label: 'Hype', emoji: '🔥' },
  { key: 'insightful', label: 'Insightful', emoji: '🧠' },
];

export function NewspaperPage({
  edition,
  archive = [],
  tickerItems = [],
  currentUserId = 'guest',
  onReactEdition,
  onVotePoll,
}: NewspaperPageProps) {
  const [selectedArchiveId, setSelectedArchiveId] = useState<string | null>(null);
  const [savingPng, setSavingPng] = useState(false);
  const [savedPng, setSavedPng] = useState(false);
  const [tickerPaused, setTickerPaused] = useState(false);
  const [zenMode, setZenMode] = useState(false);
  const [zenTone, setZenTone] = useState<'parchment' | 'night'>('parchment');

  const sortedArchive = useMemo(
    () => [...archive].sort((a, b) => b.archivedAt - a.archivedAt),
    [archive]
  );

  const activeArchived = selectedArchiveId
    ? sortedArchive.find((a) => a.id === selectedArchiveId) || null
    : null;
  const displayedEdition: NewspaperEdition = activeArchived || edition;

  const wireHeadlines = useMemo(() => {
    if (tickerItems.length > 0) return tickerItems;
    return [
      `${edition.volumeLabel || 'CHRONICLE'}: ${edition.headline}`,
      edition.subheadline,
    ].filter(Boolean);
  }, [tickerItems, edition.volumeLabel, edition.headline, edition.subheadline]);

  const handleSavePng = async () => {
    if (savingPng) return;
    setSavingPng(true);
    const ok = await downloadNewspaperEditionPng(displayedEdition);
    setSavingPng(false);
    if (ok) {
      setSavedPng(true);
      window.setTimeout(() => setSavedPng(false), 2200);
    }
  };

  const zenPaperBg =
    zenMode && zenTone === 'night'
      ? '#121116'
      : zenMode
        ? '#f7f1e3'
        : displayedEdition.paperBg;
  const zenInkColor =
    zenMode && zenTone === 'night'
      ? '#ebe5d8'
      : zenMode
        ? '#1d1812'
        : displayedEdition.inkColor;
  const zenAccentColor =
    zenMode && zenTone === 'night'
      ? '#e5b869'
      : displayedEdition.accentColor;

  return (
    <div
      className={`min-h-screen transition-colors duration-300 ${
        zenMode
          ? zenTone === 'night'
            ? 'bg-[#09090c] px-4 py-8 sm:px-8 sm:py-12'
            : 'bg-[#1c1813] px-4 py-8 sm:px-8 sm:py-12'
          : 'bg-[#15120e] px-4 py-10 sm:px-8 sm:py-14'
      }`}
    >
      {/* COMPACT ZEN FOCUS CONTROL BAR */}
      <div
        className={`mx-auto mb-5 flex flex-wrap items-center justify-between gap-3 transition-all ${
          zenMode ? 'max-w-3xl' : 'max-w-5xl'
        }`}
      >
        <div className="flex items-center gap-2 text-xs text-[#d6cec0]">
          <BookOpen className="h-3.5 w-3.5 text-[#d4af37]" />
          <span className="font-medium">
            {zenMode
              ? 'Zen Focus · Calm Editorial Column'
              : 'The DQR Chronicle'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {zenMode && (
            <div className="inline-flex items-center rounded-lg border border-white/15 bg-[#12100d] p-0.5">
              <button
                type="button"
                onClick={() => setZenTone('parchment')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  zenTone === 'parchment'
                    ? 'bg-[#f7f1e3] text-[#1d1812]'
                    : 'text-neutral-300 hover:text-white'
                }`}
              >
                <Sun className="h-3 w-3" />
                <span>Warm Paper</span>
              </button>
              <button
                type="button"
                onClick={() => setZenTone('night')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  zenTone === 'night'
                    ? 'bg-[#2a2634] text-[#fde68a]'
                    : 'text-neutral-300 hover:text-white'
                }`}
              >
                <Moon className="h-3 w-3" />
                <span>Night Ink</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setZenMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              zenMode
                ? 'border-[#d4af37]/60 bg-[#d4af37] text-[#0b0907] hover:bg-[#eab308]'
                : 'border-[#d4af37]/35 bg-[#1b1610] text-[#fde68a] hover:border-[#d4af37] hover:bg-[#261f16]'
            }`}
          >
            {zenMode ? (
              <>
                <EyeOff className="h-3.5 w-3.5" />
                <span>Exit Zen</span>
              </>
            ) : (
              <>
                <BookOpen className="h-3.5 w-3.5" />
                <span>Zen Focus</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* LIVE CHRONICLE DISPATCH TICKER (hidden in Zen Focus) */}
      {!zenMode && wireHeadlines.length > 0 && (
        <div
          onMouseEnter={() => setTickerPaused(true)}
          onMouseLeave={() => setTickerPaused(false)}
          className="mx-auto mb-6 max-w-5xl overflow-hidden rounded-xl border border-[#d4af37]/35 bg-[#0b0907] shadow-lg"
        >
          <div className="flex items-center">
            <div className="flex shrink-0 items-center gap-2 border-r border-[#d4af37]/30 bg-[#1c160b] px-3.5 py-2.5 font-mono text-[10px] font-bold tracking-widest text-[#fde68a] uppercase">
              <Radio className="h-3.5 w-3.5 text-[#E63946]" />
              <span className="whitespace-nowrap">DQR Wire</span>
            </div>
            <div className="relative flex-1 overflow-hidden py-2.5">
              <motion.div
                animate={tickerPaused ? undefined : { x: ['0%', '-50%'] }}
                transition={{
                  duration: Math.max(18, wireHeadlines.length * 7),
                  repeat: Infinity,
                  ease: 'linear',
                }}
                className="flex w-max items-center gap-8 px-4 font-mono text-xs text-[#f5efe2] whitespace-nowrap"
              >
                {[...wireHeadlines, ...wireHeadlines].map((item, idx) => (
                  <span
                    key={`${idx}-${item.slice(0, 16)}`}
                    className="inline-flex items-center gap-3"
                  >
                    <span className="text-[#d4af37]">◆</span>
                    <span>{item}</span>
                  </span>
                ))}
              </motion.div>
            </div>
          </div>
        </div>
      )}

      {!zenMode && sortedArchive.length > 0 && (
        <div className="mx-auto mb-6 max-w-5xl rounded-2xl border border-[#d4af37]/30 bg-[#0d0b08]/95 p-4 shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#f5dc82]">
              <Archive className="h-4 w-4 text-[#d4af37]" />
              <span>The DQR Chronicle Archive ({sortedArchive.length + 1} Issues)</span>
            </div>
            {activeArchived && (
              <button
                type="button"
                onClick={() => setSelectedArchiveId(null)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#d4af37] px-3 py-1.5 text-xs font-bold text-[#08080a] cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to Current Edition</span>
              </button>
            )}
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedArchiveId(null)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                selectedArchiveId === null
                  ? 'border-[#f5dc82] bg-[#d4af37]/20 text-[#fde68a]'
                  : 'border-white/15 bg-black/30 text-neutral-300 hover:border-white/30 hover:text-white'
              }`}
            >
              <Newspaper className="h-3.5 w-3.5" />
              <span>Current · {edition.volumeLabel}</span>
            </button>

            {sortedArchive.map((item) => {
              const isSelected = selectedArchiveId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedArchiveId(item.id)}
                  className={`rounded-xl border px-3 py-1.5 text-left text-xs transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#f5dc82] bg-[#d4af37]/20 font-semibold text-[#fde68a]'
                      : 'border-white/15 bg-black/30 text-neutral-300 hover:border-white/30 hover:text-white'
                  }`}
                >
                  <span className="font-mono">{item.volumeLabel}</span>
                  <span className="ml-1.5 text-neutral-400">· {item.dateLabel}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <AnimatePresence mode="wait">
        <motion.article
          key={`${activeArchived ? activeArchived.id : 'live-edition'}-${zenMode ? zenTone : 'classic'}`}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          style={{
            backgroundColor: zenPaperBg,
            color: zenInkColor,
          }}
          className={`mx-auto rounded-sm border transition-[max-width] duration-300 ${
            zenMode
              ? zenTone === 'night'
                ? 'max-w-3xl border-white/12 p-7 shadow-[0_24px_70px_rgba(0,0,0,0.75)] sm:p-14'
                : 'max-w-3xl border-black/15 p-7 shadow-[0_24px_70px_rgba(0,0,0,0.5)] sm:p-14'
              : 'max-w-5xl border-black/25 p-6 shadow-[0_30px_90px_rgba(0,0,0,0.65)] sm:p-12'
          }`}
        >
          {activeArchived && (
            <div
              style={{ borderColor: zenAccentColor }}
              className="mb-5 flex flex-wrap items-center justify-between gap-2 border border-dashed bg-black/[0.04] px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-wider"
            >
              <span>Archived Issue · {activeArchived.dateLabel}</span>
              <button
                type="button"
                onClick={() => setSelectedArchiveId(null)}
                style={{ color: displayedEdition.accentColor }}
                className="underline cursor-pointer"
              >
                Return to Live Issue
              </button>
            </div>
          )}

          {/* Top Masthead Rule */}
          <div
            style={{ borderColor: zenInkColor }}
            className={`border-b-4 pb-4 text-center ${
              zenMode ? 'border-b-2' : ''
            }`}
          >
            <div
              className={`flex flex-wrap items-center justify-between gap-2 border-b pb-2 font-mono text-[11px] tracking-widest uppercase ${
                zenMode && zenTone === 'night'
                  ? 'border-white/15'
                  : 'border-black/20'
              }`}
            >
              <span className="opacity-75">{displayedEdition.volumeLabel}</span>
              <div className="flex items-center gap-3">
                <span className="opacity-75">{displayedEdition.dateLabel}</span>
                <button
                  type="button"
                  onClick={handleSavePng}
                  style={{ borderColor: zenAccentColor, color: zenAccentColor }}
                  className="inline-flex items-center gap-1.5 rounded border px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider uppercase transition-colors hover:bg-black/5 cursor-pointer"
                >
                  {savedPng ? (
                    <Check className="h-3 w-3" />
                  ) : (
                    <Download className="h-3 w-3" />
                  )}
                  <span>
                    {savingPng
                      ? 'Saving...'
                      : savedPng
                        ? 'Saved PNG'
                        : 'Save Edition PNG'}
                  </span>
                </button>
              </div>
            </div>

            <motion.h1
              initial={{ opacity: 0, letterSpacing: '0.16em' }}
              animate={{ opacity: 1, letterSpacing: '0.06em' }}
              transition={{ duration: 0.6 }}
              className={`mt-4 font-display font-extrabold tracking-wide uppercase ${
                zenMode ? 'text-3xl sm:text-5xl' : 'text-4xl sm:text-6xl'
              }`}
            >
              {displayedEdition.masthead}
            </motion.h1>
          </div>

          {/* Double hairline divider */}
          <div
            style={{ borderColor: zenAccentColor }}
            className="mt-1 border-b-2"
          />

          {/* Lead Headline */}
          <div className="mt-7 text-center">
            <h2
              style={{ color: zenAccentColor }}
              className="mx-auto max-w-2xl font-display text-2xl leading-tight font-extrabold uppercase sm:text-4xl [text-wrap:balance]"
            >
              {displayedEdition.headline}
            </h2>
            <p className="mx-auto mt-3 max-w-2xl font-display text-base italic opacity-85 sm:text-lg">
              {displayedEdition.subheadline}
            </p>
          </div>

          {/* Editorial Grid (collapses into focused 65-72ch reading column in Zen Mode) */}
          <div
            className={`mt-8 grid gap-8 border-t pt-8 ${
              zenMode && zenTone === 'night'
                ? 'border-white/15'
                : 'border-black/20'
            } ${zenMode ? 'grid-cols-1' : 'lg:grid-cols-12'}`}
          >
            {/* Main Column */}
            <div
              className={`space-y-5 ${
                zenMode
                  ? 'mx-auto w-full max-w-[68ch]'
                  : 'lg:col-span-8 lg:border-r lg:border-black/20 lg:pr-8'
              }`}
            >
              {displayedEdition.featuredImageUrl && (
                <figure className="overflow-hidden border border-black/30 bg-black/5">
                  <img
                    src={displayedEdition.featuredImageUrl}
                    alt={displayedEdition.headline}
                    referrerPolicy="no-referrer"
                    className="aspect-[16/9] w-full object-cover"
                  />
                </figure>
              )}

              <p
                style={{ color: zenAccentColor }}
                className="font-mono text-xs font-bold tracking-wider uppercase"
              >
                {displayedEdition.leadAuthor}
              </p>

              <div
                className={`space-y-5 whitespace-pre-line ${
                  zenMode
                    ? 'text-[17px] leading-[1.85] first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:font-display first-letter:text-5xl first-letter:font-extrabold first-letter:leading-none'
                    : 'text-[15px] leading-relaxed'
                }`}
              >
                {displayedEdition.leadBody}
              </div>
            </div>

            {/* Sidebar Column (quiet inline editorial companion in Zen Focus) */}
            <aside
              className={`flex flex-col justify-between gap-6 ${
                zenMode ? 'mx-auto w-full max-w-[68ch] border-t pt-6' : 'lg:col-span-4'
              } ${
                zenMode && zenTone === 'night'
                  ? 'border-white/15'
                  : zenMode
                    ? 'border-black/15'
                    : ''
              }`}
            >
              <div
                className={`border p-5 ${
                  zenMode && zenTone === 'night'
                    ? 'border-white/15 bg-white/[0.03]'
                    : 'border-black/25 bg-black/[0.03]'
                }`}
              >
                <h3
                  style={{ color: zenAccentColor }}
                  className={`border-b pb-2 font-display text-lg font-bold uppercase ${
                    zenMode && zenTone === 'night'
                      ? 'border-white/15'
                      : 'border-black/20'
                  }`}
                >
                  {displayedEdition.sideTitle}
                </h3>
                <p
                  className={`mt-3 whitespace-pre-line ${
                    zenMode
                      ? 'text-[15px] leading-[1.75]'
                      : 'text-sm leading-relaxed'
                  }`}
                >
                  {displayedEdition.sideBody}
                </p>
              </div>

              <blockquote
                style={{ borderColor: zenAccentColor }}
                className="border-y-2 py-5 text-center"
              >
                <p className="font-display text-lg italic leading-snug sm:text-xl">
                  “{displayedEdition.quoteText}”
                </p>
                <footer className="mt-2 font-mono text-xs font-semibold uppercase opacity-75">
                  — {displayedEdition.quoteAuthor}
                </footer>
              </blockquote>
            </aside>
          </div>

          {/* Interactive Reader Reactions & Quick Poll */}
          {(() => {
            const targetId = activeArchived ? activeArchived.id : 'live';
            const myReacts =
              displayedEdition.reactedBy?.[currentUserId] || [];
            const poll = displayedEdition.poll;
            const hasPoll =
              Boolean(poll?.question?.trim()) &&
              Array.isArray(poll?.options) &&
              poll.options.length >= 2;
            const myVoteIdx =
              hasPoll && poll?.votedBy && currentUserId in poll.votedBy
                ? poll.votedBy[currentUserId]
                : null;
            const totalPollVotes = hasPoll && poll
              ? poll.options.reduce(
                  (sum, _, i) => sum + (poll.votes?.[String(i)] || 0),
                  0
                )
              : 0;

            return (
              <div className="mt-8 grid gap-6 border-t-2 border-black/25 pt-6 lg:grid-cols-12">
                {/* Reader Reactions */}
                <div
                  className={
                    hasPoll ? 'lg:col-span-5' : 'lg:col-span-12'
                  }
                >
                  <div className="flex items-center gap-2 font-mono text-[11px] font-bold tracking-wider uppercase opacity-75">
                    <ThumbsUp className="h-3.5 w-3.5" />
                    <span>Reader Reactions</span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {NEWSPAPER_REACTIONS.map((item) => {
                      const count =
                        displayedEdition.reactions?.[item.key] || 0;
                      const active = myReacts.includes(item.key);
                      const IconComp =
                        item.key === 'hype'
                          ? Flame
                          : item.key === 'insightful'
                            ? Lightbulb
                            : ThumbsUp;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => onReactEdition?.(targetId, item.key)}
                          style={
                            active
                              ? {
                                  borderColor: displayedEdition.accentColor,
                                  backgroundColor: `${displayedEdition.accentColor}1c`,
                                }
                              : undefined
                          }
                          className={`inline-flex items-center gap-2 rounded-sm border px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                            active
                              ? 'shadow-sm'
                              : 'border-black/25 bg-black/[0.03] hover:bg-black/[0.07]'
                          }`}
                        >
                          <IconComp className="h-3.5 w-3.5 opacity-80" />
                          <span>{item.emoji}</span>
                          <span>{item.label}</span>
                          <span className="font-mono font-bold tabular-nums opacity-80">
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Edition Quick Poll */}
                {hasPoll && poll && (
                  <div className="border border-black/25 bg-black/[0.03] p-5 lg:col-span-7">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/15 pb-2">
                      <span
                        style={{ color: displayedEdition.accentColor }}
                        className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold tracking-wider uppercase"
                      >
                        <Vote className="h-3.5 w-3.5" />
                        <span>Chronicle Reader Poll</span>
                      </span>
                      <span className="font-mono text-[11px] opacity-70 tabular-nums">
                        {totalPollVotes} {totalPollVotes === 1 ? 'vote' : 'votes'}
                      </span>
                    </div>

                    <p className="mt-3 font-display text-base font-bold sm:text-lg">
                      {poll.question}
                    </p>

                    <div className="mt-3 space-y-2">
                      {poll.options.map((opt, idx) => {
                        const count = poll.votes?.[String(idx)] || 0;
                        const pct =
                          totalPollVotes > 0
                            ? Math.round((count / totalPollVotes) * 100)
                            : 0;
                        const chosen = myVoteIdx === idx;
                        return (
                          <button
                            key={`${opt}-${idx}`}
                            type="button"
                            onClick={() => onVotePoll?.(targetId, idx)}
                            style={
                              chosen
                                ? { borderColor: displayedEdition.accentColor }
                                : undefined
                            }
                            className={`relative w-full overflow-hidden border px-3.5 py-2.5 text-left text-xs transition-all cursor-pointer ${
                              chosen
                                ? 'bg-black/[0.06] font-bold'
                                : 'border-black/20 bg-white/35 hover:bg-black/[0.04]'
                            }`}
                          >
                            <div
                              style={{
                                width: `${pct}%`,
                                backgroundColor: `${displayedEdition.accentColor}26`,
                              }}
                              className="pointer-events-none absolute inset-y-0 left-0 transition-[width] duration-300"
                            />
                            <div className="relative z-10 flex items-center justify-between gap-3">
                              <span className="inline-flex items-center gap-2">
                                {chosen && (
                                  <CheckCircle2
                                    style={{ color: displayedEdition.accentColor }}
                                    className="h-3.5 w-3.5 shrink-0"
                                  />
                                )}
                                <span>{opt}</span>
                              </span>
                              <span className="shrink-0 font-mono text-[11px] font-bold tabular-nums opacity-80">
                                {pct}% ({count})
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </motion.article>
      </AnimatePresence>
    </div>
  );
}
