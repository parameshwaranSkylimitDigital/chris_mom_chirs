import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { Award, ChevronDown, ChevronUp, Search, Sparkles } from "lucide-react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { LocationBadge } from "./LocationBadge";
import { formatErrorMessage } from "../lib/errors";
import { ImageLightbox } from "./ImageLightbox";
import { SearchableSelect } from "./SearchableSelect";

interface RevealTabProps {
  sessionToken: string;
  myId: Id<"members">;
  myName: string;
  locations: string[];
  guessedMomId: Id<"members"> | null;
  revealUnlocked: boolean;
}

export function RevealTab({
  sessionToken,
  myName,
  locations,
  guessedMomId,
  revealUnlocked,
}: RevealTabProps) {
  const candidates = useQuery(api.reveal.getGuessCandidates, { sessionToken });
  const revealBoard = useQuery(api.reveal.getRevealBoard, { sessionToken });
  const submitGuess = useMutation(api.reveal.submitGuess);

  const [selectedGuess, setSelectedGuess] = useState<string>(
    guessedMomId ?? ""
  );
  const [boardOpen, setBoardOpen] = useState(true);
  const [boardSearch, setBoardSearch] = useState("");
  const [boardLimit, setBoardLimit] = useState(25);
  const [lightbox, setLightbox] = useState<{
    url: string;
    caption: string;
  } | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (guessedMomId) {
      setSelectedGuess(guessedMomId);
    }
  }, [guessedMomId]);

  async function handleGuess(e: FormEvent) {
    e.preventDefault();
    if (!selectedGuess) return;
    setError(null);
    setSavedMsg(null);
    try {
      await submitGuess({
        sessionToken,
        guessedMomId: selectedGuess as Id<"members">,
      });
      setSavedMsg("Your Guess Who pick is locked in! 🕵️");
    } catch (err) {
      setError(formatErrorMessage(err, "Could not save guess"));
    }
  }

  return (
    <div className="space-y-6">
      <div className="festive-card rounded-3xl border p-5 shadow-sm">
        <h2 className="text-theme-primary flex items-center gap-2 text-base font-bold">
          <Search className="h-5 w-5 text-red-500" />
          Guess Who Your Chris Mom Is!
        </h2>
        <form
          onSubmit={handleGuess}
          className="mt-3 flex flex-col gap-2 sm:flex-row"
        >
          <div className="flex-1">
            <SearchableSelect
              value={selectedGuess}
              onChange={setSelectedGuess}
              placeholder="Who is your secret Chris Mom?"
              searchPlaceholder="Search teammate or office..."
              options={(candidates ?? []).map((c) => ({
                value: c._id,
                label: c.name,
                sublabel: locations[c.locationIndex] ?? "Office",
              }))}
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-red-700 px-5 py-2 text-sm font-semibold text-white hover:bg-red-800"
          >
            {guessedMomId ? "Update Guess" : "Submit Guess"}
          </button>
        </form>
        {savedMsg && (
          <p className="badge-emerald mt-2 rounded-xl border px-3 py-1.5 text-xs font-medium">
            {savedMsg}
          </p>
        )}
        {error && (
          <p className="badge-red mt-2 rounded-xl border px-3 py-1.5 text-xs font-medium">
            {error}
          </p>
        )}
      </div>

      {!revealUnlocked || !revealBoard ? (
        <div className="festive-card rounded-3xl border p-6 text-center text-sm">
          <p className="text-theme-secondary">
            Waiting for the Admin to unlock the Party-Day Reveal Board! 🎉
          </p>
        </div>
      ) : (
        <>
          {/* Santa's Nice List & Party-Day Awards */}
          <div className="festive-card rounded-3xl border border-amber-400/50 p-5 shadow-sm">
            <h3 className="text-theme-primary flex items-center gap-2 text-base font-bold">
              <Award className="h-5 w-5 text-amber-400" />
              Santa&apos;s Nice List &amp; Party-Day Awards
            </h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="festive-subcard rounded-2xl border p-4">
                <p className="text-xs font-semibold text-red-400">
                  🌟 Most Tasks Completed
                </p>
                <p className="text-theme-primary mt-1 text-base font-bold">
                  {revealBoard.awards.mostTasksCompleted
                    ? `${revealBoard.awards.mostTasksCompleted.memberName} (${revealBoard.awards.mostTasksCompleted.count})`
                    : "—"}
                </p>
              </div>
              <div className="festive-subcard rounded-2xl border p-4">
                <p className="text-xs font-semibold text-emerald-400">
                  📸 Best Photo Proof
                </p>
                {revealBoard.awards.bestPhotoProof ? (
                  <div className="mt-1 space-y-2">
                    <p className="text-theme-primary text-sm font-bold">
                      {revealBoard.awards.bestPhotoProof.memberName} (
                      {revealBoard.awards.bestPhotoProof.reactionCount}{" "}
                      reactions)
                    </p>
                    <img
                      src={revealBoard.awards.bestPhotoProof.proofUrl}
                      alt={revealBoard.awards.bestPhotoProof.taskTitle}
                      onClick={() =>
                        setLightbox({
                          url: revealBoard.awards.bestPhotoProof!.proofUrl,
                          caption: `${revealBoard.awards.bestPhotoProof!.memberName}: ${revealBoard.awards.bestPhotoProof!.taskTitle}`,
                        })
                      }
                      className="h-24 w-full cursor-zoom-in rounded-xl object-cover"
                    />
                  </div>
                ) : (
                  <p className="text-theme-primary mt-1 text-base font-bold">
                    —
                  </p>
                )}
              </div>
              <div className="festive-subcard rounded-2xl border p-4">
                <p className="text-xs font-semibold text-amber-400">
                  🕵️ Sharpest Detectives
                </p>
                <p className="text-theme-primary mt-1 text-sm font-bold">
                  {revealBoard.awards.sharpestDetectives.length > 0
                    ? revealBoard.awards.sharpestDetectives.join(", ")
                    : "No exact guesses yet!"}
                </p>
              </div>
            </div>
          </div>

          {/* Full Pairing Reveal Board (Collapsible & Searchable for 100+ users) */}
          <div className="festive-card rounded-3xl border p-5 shadow-sm">
            <button
              type="button"
              onClick={() => setBoardOpen((v) => !v)}
              className="flex w-full items-center justify-between gap-2 text-left"
            >
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-theme-primary flex items-center gap-2 text-base font-bold">
                  <Sparkles className="h-5 w-5 text-red-500" />
                  Full Pairing Reveal Board ({revealBoard.pairings.length})
                </h3>
                <span className="badge-emerald rounded-full border px-2.5 py-0.5 text-xs font-semibold">
                  {revealBoard.awards.sharpestDetectives.length} /{" "}
                  {revealBoard.pairings.length} guessed right!
                </span>
              </div>
              {boardOpen ? (
                <ChevronUp className="text-theme-muted h-4 w-4 shrink-0" />
              ) : (
                <ChevronDown className="text-theme-muted h-4 w-4 shrink-0" />
              )}
            </button>

            {boardOpen && (
              <div className="mt-3 space-y-3">
                <div className="relative">
                  <Search className="text-theme-muted pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5" />
                  <input
                    type="text"
                    value={boardSearch}
                    onChange={(e) => {
                      setBoardSearch(e.target.value);
                      setBoardLimit(25);
                    }}
                    placeholder="Search Mom or Child name..."
                    className="theme-input h-8 w-full rounded-xl border pl-8 pr-3 text-xs"
                  />
                </div>

                {(() => {
                  const filtered = revealBoard.pairings.filter(
                    (p) =>
                      !boardSearch.trim() ||
                      p.momName
                        .toLowerCase()
                        .includes(boardSearch.trim().toLowerCase()) ||
                      p.childName
                        .toLowerCase()
                        .includes(boardSearch.trim().toLowerCase())
                  );
                  const visible = filtered.slice(0, boardLimit);
                  return (
                    <>
                      <div className="divide-y divide-[var(--subcard-border)]">
                        {visible.map((p, idx) => {
                          const isMyPair =
                            p.momName === myName || p.childName === myName;
                          return (
                            <div
                              key={idx}
                              className={`flex flex-wrap items-center justify-between gap-2 rounded-xl px-2 py-2.5 text-sm ${
                                isMyPair ? "bg-amber-500/10" : ""
                              }`}
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-bold text-red-400">
                                  {p.momName}
                                </span>
                                <LocationBadge
                                  locationIndex={p.momLocationIndex}
                                  locations={locations}
                                />
                                <span className="text-theme-muted">→</span>
                                <span className="font-bold text-emerald-400">
                                  {p.childName}
                                </span>
                                <LocationBadge
                                  locationIndex={p.childLocationIndex}
                                  locations={locations}
                                />
                                {isMyPair && (
                                  <span className="badge-amber rounded-full border px-2 py-0.5 text-[10px] font-bold">
                                    Your Match
                                  </span>
                                )}
                              </div>
                              <span
                                className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                                  p.guessedRight
                                    ? "badge-emerald"
                                    : "theme-pill border-[var(--subcard-border)]"
                                }`}
                              >
                                {p.guessedRight
                                  ? "Guessed Right! ✓"
                                  : p.guessedMomName
                                    ? `Guessed: ${p.guessedMomName}`
                                    : "No guess"}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                      {filtered.length > visible.length && (
                        <div className="text-center">
                          <button
                            type="button"
                            onClick={() => setBoardLimit((v) => v + 25)}
                            className="theme-pill rounded-xl border border-[var(--subcard-border)] px-4 py-2 text-xs font-semibold"
                          >
                            Show More ({filtered.length - visible.length}{" "}
                            remaining)
                          </button>
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            )}
          </div>

          {/* Christmas Memory Reel */}
          {revealBoard.memoryReel.length > 0 && (
            <div className="festive-card rounded-3xl border p-5 shadow-sm">
              <h3 className="text-theme-primary mb-3 text-base font-bold">
                🎞️ Christmas Memory Reel
              </h3>
              <div className="grid gap-3 sm:grid-cols-3">
                {revealBoard.memoryReel.map((item, idx) => (
                  <div
                    key={idx}
                    className="festive-subcard overflow-hidden rounded-2xl border"
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.caption}
                      onClick={() =>
                        setLightbox({
                          url: item.imageUrl,
                          caption: `${item.authorName}: ${item.caption}`,
                        })
                      }
                      className="h-40 w-full cursor-zoom-in object-cover"
                    />
                    <div className="p-2.5 text-xs">
                      <p className="text-theme-primary font-semibold">
                        {item.authorName}
                      </p>
                      <p className="text-theme-secondary">{item.caption}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      <ImageLightbox
        imageUrl={lightbox?.url ?? null}
        caption={lightbox?.caption}
        onClose={() => setLightbox(null)}
      />
    </div>
  );
}
