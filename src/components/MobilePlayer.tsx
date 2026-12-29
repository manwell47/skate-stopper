import React, { useState, useRef, useEffect } from "react";
import YouTube, { YouTubePlayer, YouTubeProps } from "react-youtube";
import { LineData, TrickMarker } from "../types";
import { ChevronLeft, ExternalLink, Play, RotateCcw, Trash2, Volume2 } from "lucide-react";

const VOTE_MEMES = [
  "WHAT THE HELL IS HE TRYING?",
  "SHIT, LOOK AT THOSE SHOULDERS",
  "WAIT, IS HE REGULAR OR GOOFY?",
  "I BET HE BAILS",
  "WATCH THE BACK FOOT",
  "IS THIS A NBD?",
  "HOMIE IS ABOUT TO SEND IT",
  "AINT NO WAY HE LANDS THIS",
  "THAT RUN-UP IS SUS",
  "HE'S BEEN TRYING THIS FOR 3 HOURS",
  "STEEZY INCOMING",
  "RIP HIS ANKLES",
  "BRO THINKS HE'S MULLEN"
];

// https://developers.google.com/youtube/iframe_api_reference#onError
const API_LOAD_ERROR = 0; // Ours: the YouTube script itself failed to load
const YOUTUBE_NOT_LOADING = "YouTube isn't loading. Check your connection or your ad blocker.";
const getVideoErrorMessage = (code: number) => {
  if (code === API_LOAD_ERROR) return YOUTUBE_NOT_LOADING;
  if (code === 2) return "This clip has a broken YouTube link.";
  if (code === 100) return "This video was deleted or made private.";
  if (code === 101 || code === 150) return "The owner doesn't allow this video outside YouTube.";
  return "YouTube couldn't play this video.";
};

// If the YouTube API script failed to load, react-youtube never asks for it again.
// Its ready callback is still registered, so requesting the script again is enough.
const reloadYouTubeApiIfMissing = () => {
  const w = window as any;
  if (w.YT?.Player) return;
  delete w.YT;
  const script = document.createElement("script");
  script.src = "https://www.youtube.com/iframe_api";
  document.head.appendChild(script);
};

interface Props {
  lineData: LineData;
  onBack: () => void;
}

export default function MobilePlayer({ lineData, onBack }: Props) {
  const [numPlayers, setNumPlayers] = useState(1);
  const [playerNames, setPlayerNames] = useState<string[]>([localStorage.getItem("skate_stopper_alias") || ""]);
  const [players, setPlayers] = useState<{ name: string, score: number }[]>([]);
  const [aliasConfirmed, setAliasConfirmed] = useState(false);

  const [currentPlayerGuessingIndex, setCurrentPlayerGuessingIndex] = useState(0);
  const [currentTrickGuesses, setCurrentTrickGuesses] = useState<Record<number, string>>({});
  const [currentMeme, setCurrentMeme] = useState(VOTE_MEMES[0]);

  const [currentMarkerIndex, setCurrentMarkerIndex] = useState(0);
  const [gameState, setGameState] = useState<"ready" | "starting" | "playing_to_pause" | "guessing" | "playing_feedback" | "feedback_paused" | "replaying_trick" | "replaying_whole" | "playing_to_end" | "jury" | "finished">("ready");

  const [shuffledOptions, setShuffledOptions] = useState<string[]>([]);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [textGuess, setTextGuess] = useState("");
  const [loopSpeed, setLoopSpeed] = useState<number>(0);

  interface Challenge {
    playerIndex: number;
    playerName: string;
    trickIndex: number;
    guessedTrick: string;
    correctTrick: string;
    status?: "pending" | "accepted" | "rejected";
  }
  const [challenges, setChallenges] = useState<Challenge[]>([]);

  const playerRef = useRef<YouTubePlayer | null>(null);
  const intervalRef = useRef<number | null>(null);
  const leaderboardUpdatedRef = useRef(false);
  const [leaderboard, setLeaderboard] = useState<{ name: string, score: number }[]>([]);

  const clipStart = lineData.clipStartTime || 0;
  const [playerKey, setPlayerKey] = useState(0);
  const [playerReady, setPlayerReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [videoError, setVideoError] = useState<number | null>(null);
  const [isVideoMuted, setIsVideoMuted] = useState(false);
  const [needsTap, setNeedsTap] = useState(false);
  const [waitLevel, setWaitLevel] = useState<0 | 1 | 2>(0);
  const playWhenReadyRef = useRef(false);
  const wantsSoundRef = useRef(false);
  const resumeTimeRef = useRef(clipStart);

  // The game wants the video running, but YouTube may be showing an ad, buffering or blocking autoplay.
  // Meanwhile the video must accept taps, so the ad can be skipped or playback started by hand.
  const expectsPlayback = ["starting", "playing_to_pause", "playing_feedback", "replaying_trick", "replaying_whole", "playing_to_end"].includes(gameState)
    || (gameState === "guessing" && loopSpeed > 0);
  const isWaiting = expectsPlayback && !isPlaying && videoError === null;
  const showTapHint = isWaiting && needsTap;

  useEffect(() => {
    setWaitLevel(0);
    if (!isWaiting) return;
    const hintTimer = setTimeout(() => setWaitLevel(1), 2000);
    const helpTimer = setTimeout(() => setWaitLevel(2), 10000);
    return () => {
      clearTimeout(hintTimer);
      clearTimeout(helpTimer);
    };
  }, [isWaiting, playerKey]);


  useEffect(() => {
    if (gameState === "finished" && !leaderboardUpdatedRef.current) {
      leaderboardUpdatedRef.current = true;
      const key = `skate_stopper_ranking_${lineData.videoId}_${lineData.clipStartTime}`;
      const saved = localStorage.getItem(key);
      let currentRanking: { name: string, score: number }[] = saved ? JSON.parse(saved) : [];

      players.forEach(p => {
        currentRanking.push(p);
      });

      currentRanking.sort((a, b) => b.score - a.score);

      localStorage.setItem(key, JSON.stringify(currentRanking));
      setLeaderboard(currentRanking);

      const globalSaved = localStorage.getItem("skate_stopper_global_ranking");
      let globalRanking: { name: string, score: number }[] = globalSaved ? JSON.parse(globalSaved) : [];

      players.forEach(p => {
        const existingPlayer = globalRanking.find(g => g.name === p.name);
        if (existingPlayer) {
          existingPlayer.score += p.score;
        } else {
          globalRanking.push({ ...p });
        }
      });

      globalRanking.sort((a, b) => b.score - a.score);
      localStorage.setItem("skate_stopper_global_ranking", JSON.stringify(globalRanking));
    }
  }, [gameState, players, lineData]);

  const marker = lineData.markers[currentMarkerIndex];

  const stateRef = useRef({ gameState, marker, clipEndTime: lineData.clipEndTime, trickStartTime: lineData.clipStartTime, loopSpeed, challenges });
  useEffect(() => {
    const trickStartTime = marker ? Math.max(lineData.clipStartTime || 0, marker.pauseTime - 0.6) : lineData.clipStartTime || 0;
    stateRef.current = { gameState, marker, clipEndTime: lineData.clipEndTime, trickStartTime, loopSpeed, challenges };
  }, [gameState, marker, lineData.clipEndTime, currentMarkerIndex, lineData, loopSpeed, challenges]);

  useEffect(() => {
    if (marker && (gameState === "playing_to_pause" || gameState === "ready")) {
      const options = [marker.correctTrick, ...marker.falseTricks];
      for (let i = options.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [options[i], options[j]] = [options[j], options[i]];
      }
      setShuffledOptions(options);
      setSelectedOption(null);
    }
  }, [currentMarkerIndex, marker, gameState, lineData]);

  const startPlayback = (player: YouTubePlayer) => {
    player.seekTo(resumeTimeRef.current, true);
    player.playVideo();
  };

  const handleAutoplayBlocked = (player: YouTubePlayer) => {
    if (wantsSoundRef.current) {
      setNeedsTap(true);
      return;
    }
    // Browsers allow muted playback without a tap on the video itself
    player.mute();
    player.playVideo();
    setIsVideoMuted(true);
  };

  const onReady: YouTubeProps['onReady'] = (event) => {
    const player = event.target;
    playerRef.current = player;
    setPlayerReady(true);
    // react-youtube doesn't expose this event
    (player as any).addEventListener("onAutoplayBlocked", () => handleAutoplayBlocked(player));
    if (playWhenReadyRef.current) {
      playWhenReadyRef.current = false;
      startPlayback(player);
    }
  };

  const onError: YouTubeProps['onError'] = (event) => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setIsPlaying(false);
    setVideoError(event.data ?? API_LOAD_ERROR);
  };

  const onStateChange: YouTubeProps['onStateChange'] = (event) => {
    setIsPlaying(event.data === 1);
    if (event.data === 1) {
      setNeedsTap(false);
      const { gameState: currentState, marker: currentMarker } = stateRef.current;
      if (currentState === "ready" || currentState === "starting") {
        // An ad can make YouTube forget the requested start position
        const time = event.target.getCurrentTime() as unknown as number;
        const startTime = resumeTimeRef.current;
        if (time < startTime - 1.5 || (currentMarker && time > currentMarker.pauseTime)) {
          event.target.seekTo(startTime, true);
        }
        setGameState("playing_to_pause");
      }

      if (intervalRef.current) clearInterval(intervalRef.current);
      intervalRef.current = window.setInterval(() => {
        if (!playerRef.current) return;
        const time = playerRef.current.getCurrentTime();
        const currentRef = stateRef.current;
        if (time > clipStart) resumeTimeRef.current = time;

        if (currentRef.gameState === "playing_to_pause" && currentRef.marker && time >= currentRef.marker.pauseTime) {
          setGameState("guessing");
          setCurrentMeme(VOTE_MEMES[Math.floor(Math.random() * VOTE_MEMES.length)]);
          if (currentRef.loopSpeed > 0) {
            playerRef.current.setPlaybackRate(currentRef.loopSpeed);
            playerRef.current.seekTo(currentRef.trickStartTime, true);
          } else {
            playerRef.current.pauseVideo();
            playerRef.current.seekTo(currentRef.marker.pauseTime, true);
          }
        }

        if (currentRef.gameState === "guessing" && currentRef.marker && currentRef.loopSpeed > 0) {
          if (time >= currentRef.marker.pauseTime || time < currentRef.trickStartTime - 0.5) {
            playerRef.current.seekTo(currentRef.trickStartTime, true);
          }
        }

        const isSingleTrick = lineData.videoType === "Single" || lineData.markers.length <= 1;
        const targetEndTime = isSingleTrick && currentRef.clipEndTime 
          ? currentRef.clipEndTime 
          : (currentRef.marker ? currentRef.marker.pauseTime + 1.4 : 9999);

        if ((currentRef.gameState === "playing_feedback" || currentRef.gameState === "replaying_trick" || currentRef.gameState === "replaying_whole") && time >= targetEndTime) {
          playerRef.current.pauseVideo();
          setGameState("feedback_paused");
        }

        if (currentRef.gameState === "playing_to_end" && time >= currentRef.clipEndTime) {
          playerRef.current.pauseVideo();
          if (currentRef.challenges.length > 0) {
            setGameState("jury");
          } else {
            setGameState("finished");
          }
        }
      }, 50);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
  };

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const handleNextMarker = () => {
    setSelectedOption(null);
    setTextGuess("");
    setCurrentTrickGuesses({});
    setCurrentPlayerGuessingIndex(0);
    setCurrentMeme(VOTE_MEMES[Math.floor(Math.random() * VOTE_MEMES.length)]);
    if (currentMarkerIndex + 1 < lineData.markers.length) {
      setCurrentMarkerIndex(currentMarkerIndex + 1);
      setGameState("playing_to_pause");
      if (playerRef.current) {
        playerRef.current.setPlaybackRate(1.0);
        playerRef.current.setVolume(100);
        playerRef.current.playVideo();
      }
    } else {
      setGameState("playing_to_end");
      if (playerRef.current) {
        playerRef.current.setPlaybackRate(1.0);
        playerRef.current.setVolume(100);
        playerRef.current.playVideo();
      }
    }
  };

  const handleReplayTrick = () => {
    setGameState("replaying_trick");
    if (playerRef.current) {
      playerRef.current.seekTo(stateRef.current.trickStartTime, true);
      playerRef.current.playVideo();
    }
  };

  const handleReplayWhole = () => {
    setGameState("replaying_whole");
    if (playerRef.current) {
      playerRef.current.seekTo(lineData.clipStartTime, true);
      playerRef.current.playVideo();
    }
  };

  const handleChallenge = (playerIndex: number) => {
    if (!marker) return;
    const guess = currentTrickGuesses[playerIndex] || "NO ANSWER";
    setChallenges(prev => [
      ...prev,
      {
        playerIndex,
        playerName: players[playerIndex].name,
        trickIndex: currentMarkerIndex,
        guessedTrick: guess,
        correctTrick: marker.correctTrick,
        status: "pending"
      }
    ]);
  };

  const resolveChallenge = (challengeIndex: number, accept: boolean) => {
    setChallenges(prev => {
      const next = [...prev];
      next[challengeIndex].status = accept ? "accepted" : "rejected";
      return next;
    });

    if (accept) {
      const c = challenges[challengeIndex];
      setPlayers(prev => {
        const next = [...prev];
        next[c.playerIndex].score += 100;
        return next;
      });
    }
  };

  const finishJury = () => {
    setGameState("finished");
  };

  const checkTrickMatch = (input: string, target: string) => {
    if (!input || !target) return false;

    const standardize = (str: string) => str.toLowerCase().replace(/frontside/g, "fs").replace(/backside/g, "bs");
    const sInput = standardize(input);
    const sTarget = standardize(target);

    const nInput = sInput.replace(/[^a-z0-9]/g, '');
    const nTarget = sTarget.replace(/[^a-z0-9]/g, '');
    if (nInput === nTarget) return true;

    const wordsInput = sInput.replace(/[^a-z0-9\s]/g, '').split(/\s+/).sort().join('');
    const wordsTarget = sTarget.replace(/[^a-z0-9\s]/g, '').split(/\s+/).sort().join('');
    if (wordsInput === wordsTarget) return true;

    const aliases = [
      ["treflip", "360flip", "3flip", "tre"],
      ["laserflip", "360heelflip", "360heel"],
      ["rickflip", "fakiefsbigspinheelflip"],
      ["hardflip", "fsshuvitkickflip", "fspopshuvitkickflip"],
      ["inwardheelflip", "inwardheel", "bsshuvitheelflip", "bspopshuvitheelflip"],
      ["varialkickflip", "varialflip", "shuvitkickflip", "popshuvitkickflip"],
      ["varialheelflip", "varialheel", "fsshuvitheelflip", "fspopshuvitheelflip"],
      ["caballerial", "fullcab", "fakiefs360", "fakie360", "fakiefs360ollie", "fakie360ollie"],
      ["halfcab", "fakiefs180", "fakie180", "fakiefs180ollie", "fakie180ollie"],
      ["bigspin", "360shuvit180", "360popshuvit180"],
      ["biggerspin", "540shuvit180", "540popshuvit180"]
    ];

    for (const group of aliases) {
      if (group.includes(nTarget) && group.includes(nInput)) return true;
    }
    return false;
  };

  const handleGuess = (option: string) => {
    if (gameState !== "guessing") return;

    const nextGuesses = { ...currentTrickGuesses, [currentPlayerGuessingIndex]: option };
    setCurrentTrickGuesses(nextGuesses);
    setTextGuess(""); // clear for the next player

    if (currentPlayerGuessingIndex < players.length - 1) {
      setCurrentPlayerGuessingIndex(prev => prev + 1);
    } else {
      setSelectedOption(marker?.correctTrick || "");

      setPlayers(prevPlayers => {
        return prevPlayers.map((p, i) => {
          if (marker && checkTrickMatch(nextGuesses[i], marker.correctTrick)) {
            return { ...p, score: p.score + 100 };
          }
          return p;
        });
      });

      setGameState("playing_feedback");
      setTimeout(() => {
        if (playerRef.current) {
          playerRef.current.setPlaybackRate(1.0);
          playerRef.current.setVolume(100);
          playerRef.current.playVideo();
        }
      }, 1000);
    }
  };

  const handleStartGame = () => {
    // The round starts in onStateChange, once YouTube confirms the video is running
    setGameState("starting");
    if (playerRef.current) {
      startPlayback(playerRef.current);
    } else {
      playWhenReadyRef.current = true;
    }
  };

  const handleRetryVideo = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    playerRef.current = null;
    playWhenReadyRef.current = gameState !== "ready";
    setPlayerReady(false);
    setIsPlaying(false);
    setIsVideoMuted(false);
    setNeedsTap(false);
    setVideoError(null);
    setPlayerKey(prev => prev + 1);
    reloadYouTubeApiIfMissing();
  };

  const handleEnableSound = () => {
    // Some browsers pause the video here. If so, a tap on the video resumes it with sound.
    wantsSoundRef.current = true;
    setIsVideoMuted(false);
    setNeedsTap(true); // Only shown if the video stops; cleared as soon as it plays
    if (playerRef.current) {
      playerRef.current.unMute();
      playerRef.current.setVolume(100);
    }
  };

  const opts: YouTubeProps['opts'] = {
    height: '100%',
    width: '100%',
    playerVars: {
      autoplay: 0,
      controls: 0,
      modestbranding: 1,
      rel: 0,
      disablekb: 1,
      playsinline: 1,
      enablejsapi: 1,
      start: Math.floor(clipStart),
      origin: typeof window !== 'undefined' && window.location.origin && window.location.origin !== 'null' ? window.location.origin : undefined,
    },
  };

  const handleConfirmAlias = (e: React.FormEvent) => {
    e.preventDefault();
    const validNames = playerNames.slice(0, numPlayers).map((n, i) => n.trim() || `Homie ${i + 1}`);
    localStorage.setItem("skate_stopper_alias", validNames[0]);
    setPlayers(validNames.map(name => ({ name, score: 0 })));
    setAliasConfirmed(true);
  };

  const videoHelpButtons = (
    <div className="flex gap-2 w-full max-w-sm">
      <button type="button" onClick={handleRetryVideo} className="flex-1 sticker-button p-0.5 bg-white torn-edge group">
        <div className="bg-black text-white font-sans font-bold text-xs py-2.5 flex items-center justify-center gap-1 group-hover:bg-red-600 transition-colors uppercase">
          <RotateCcw className="w-3.5 h-3.5" /> RETRY
        </div>
      </button>
      <a
        href={`https://www.youtube.com/watch?v=${encodeURIComponent(lineData.videoId)}&t=${Math.floor(clipStart)}s`}
        target="_blank"
        rel="noopener noreferrer"
        className="flex-1 sticker-button p-0.5 bg-white torn-edge group"
      >
        <div className="bg-black text-white font-sans font-bold text-xs py-2.5 flex items-center justify-center gap-1 group-hover:bg-red-600 transition-colors uppercase">
          <ExternalLink className="w-3.5 h-3.5" /> OPEN IN YOUTUBE
        </div>
      </a>
    </div>
  );

  if (!aliasConfirmed) {
    return (
      <div className="flex-1 flex flex-col p-6 items-center justify-start space-y-6 bg-zinc-950 relative overflow-y-auto pt-16 font-sans">
        <div className="absolute inset-0 vhs-overlay z-0" />
        <button 
          onClick={onBack} 
          className="absolute top-3 left-3 z-50 p-2 bg-black/90 border-2 border-white text-white hover:bg-white hover:text-black transition-transform active:scale-95 shadow-[3px_3px_0px_#000] flex items-center justify-center cursor-pointer"
          title="Go back"
        >
          <ChevronLeft className="w-6 h-6" strokeWidth={3} />
        </button>
        <div className="text-center space-y-2 relative z-10">
          <h2 className="text-5xl font-display text-white drop-shadow-[2px_2px_0_rgba(255,0,0,0.8)] glitch-text" data-text="CREW">CREW</h2>
          <p className="text-xl text-green-400 font-bold uppercase tracking-widest">ADD HOMIES (MAX 10)</p>
        </div>

        <form onSubmit={handleConfirmAlias} className="w-full space-y-8 relative z-10 mt-8">
          <div className="flex flex-col items-center">
            <div className="flex items-center gap-6 p-2 border-b-2 border-white/30">
              <button type="button" onClick={() => setNumPlayers(Math.max(1, numPlayers - 1))} className="text-white hover:text-red-500 text-4xl font-display">-</button>
              <span className="text-4xl font-display text-white w-8 text-center">{numPlayers}</span>
              <button type="button" onClick={() => setNumPlayers(Math.min(10, numPlayers + 1))} className="text-white hover:text-red-500 text-4xl font-display">+</button>
            </div>
          </div>

          <div className="space-y-4">
            {Array.from({ length: numPlayers }).map((_, i) => (
              <div key={i}>
                <input
                  type="text"
                  value={playerNames[i] || ""}
                  onChange={e => {
                    const next = [...playerNames];
                    next[i] = e.target.value;
                    setPlayerNames(next);
                  }}
                  placeholder={`SKATER ${i + 1}`}
                  maxLength={15}
                  className="w-full bg-transparent border-b-2 border-white/50 p-2 text-2xl text-center text-white focus:outline-none focus:border-red-500 font-sans tracking-widest uppercase placeholder:text-white/20"
                />
              </div>
            ))}
          </div>

          <button
            type="submit"
            className="w-full sticker-button px-4 py-4 mt-8 bg-white torn-edge group"
          >
            <div className="bg-black text-white font-display text-3xl px-4 py-2 flex items-center justify-center gap-2 group-hover:bg-red-600 transition-colors">
              <Play className="w-6 h-6 fill-white" />
              INSERT TAPE
            </div>
          </button>
        </form>
      </div>
    );
  }

  if (gameState === "finished") {
    return (
      <div className="flex-1 flex flex-col p-4 items-center justify-start space-y-4 bg-zinc-950 overflow-y-auto relative font-sans">
        <div className="absolute inset-0 vhs-overlay z-0" />
        <div className="text-center space-y-1 mt-4 relative z-10">
          <h2 className="text-4xl font-display text-white drop-shadow-[2px_2px_0_rgba(255,0,0,0.8)] glitch-text" data-text="TAPE EJECTED">TAPE EJECTED</h2>
          <p className="text-lg text-green-400 font-bold uppercase tracking-widest">{lineData.skater}</p>
        </div>

        <div className="w-full relative z-10 mt-4">
          <p className="text-xl text-white font-display text-center mb-4 tracking-widest">RESULTS</p>
          <div className="space-y-2">
            {leaderboard.map((entry, index) => {
              const isCurrentSession = players.some(p => p.name === entry.name && p.score === entry.score);
              return (
                <div key={index} className={`flex flex-col p-2 border-b-2 border-white/20 last:border-b-0 ${isCurrentSession ? 'bg-red-600/20' : ''}`}>
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-3">
                      <span className="font-display text-2xl text-red-500 w-6">{index + 1}.</span>
                      <span className="font-sans text-lg text-white uppercase tracking-wider">{entry.name}</span>
                    </div>
                    <span className="font-sans text-lg text-green-400">{entry.score} PTS</span>
                  </div>
                  <div className="text-xs font-display tracking-widest text-white/50 ml-9 mt-1">
                    {index === 0 ? "🏆 PRO STATUS" : index === 1 ? "🥈 AM BASTARD" : index === 2 ? "🥉 SHOP SPONSOR" : index === leaderboard.length - 1 ? "🤡 MALL GRABBER" : "🛹 FLOW TRASH"}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <button
          onClick={onBack}
          className="w-full sticker-button px-4 py-4 mt-8 bg-white torn-edge group relative z-10"
        >
          <div className="bg-black text-white font-display text-3xl px-4 py-2 flex items-center justify-center gap-2 group-hover:bg-red-600 transition-colors">
            <RotateCcw className="w-6 h-6" strokeWidth={3} />
            REWIND
          </div>
        </button>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col landscape:flex-row overflow-hidden bg-zinc-950 font-sans relative">
      <div className="absolute inset-0 vhs-overlay z-40 pointer-events-none" />

      {/* Video & Header Column (Top in Portrait, Left in Landscape) */}
      <div className="w-full landscape:w-1/2 flex flex-col shrink-0 relative z-40 border-b-2 landscape:border-b-0 landscape:border-r-2 border-white/20">
        {/* Dedicated Top Header Bar (100% Reliable Back Arrow) */}
        <div className="p-2.5 sm:p-3 bg-black flex items-center justify-between shrink-0 relative z-50 border-b border-white/20">
          <button
            onClick={onBack}
            className="p-2 bg-black/90 border-2 border-white text-white hover:bg-white hover:text-black transition-transform active:scale-95 shadow-[3px_3px_0px_#000] flex items-center justify-center cursor-pointer"
            title="Go back"
          >
            <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={3} />
          </button>
          <div className="text-center">
            <h2 className="text-lg sm:text-xl font-display text-white tracking-widest uppercase truncate max-w-[180px]">{lineData.skater}</h2>
          </div>
          <div className="flex gap-1 items-center">
            <div className="w-1.5 h-2.5 border border-white" />
            <div className="w-4 h-2.5 border border-white bg-white" />
          </div>
        </div>

        {/* Video Container (Proportional 16:9 Aspect Video) */}
        <div className={`relative aspect-video w-full bg-black shrink-0 z-40 flex-1 ${waitLevel > 0 || showTapHint || videoError !== null ? '' : 'fisheye-container'}`}>
          <div className={`w-full h-full transition-all duration-300 relative ${isWaiting ? 'pointer-events-auto' : 'pointer-events-none'} ${gameState === 'guessing' && loopSpeed > 0 ? 'filter contrast-150 saturate-50 sepia-[.3] blur-[0.5px]' : ''}`}>
            <YouTube
              key={playerKey}
              videoId={lineData.videoId}
              opts={opts}
              onReady={onReady}
              onStateChange={onStateChange}
              onError={onError}
              className="w-full h-full"
              iframeClassName="w-full h-full"
            />
            {gameState === 'guessing' && loopSpeed > 0 && <div className="absolute inset-0 crt-static z-20 pointer-events-none" />}
            {gameState === 'ready' && videoError === null && (
              <button
                type="button"
                onClick={handleStartGame}
                className="pointer-events-auto absolute inset-0 z-50 bg-black/40 flex items-center justify-center cursor-pointer group active:scale-98 transition-transform"
                title="Tap to play video"
              >
                <div className="bg-red-600/90 text-white px-6 py-3 border-2 border-white shadow-[4px_4px_0_0_#000] group-hover:scale-105 transition-transform flex items-center gap-3">
                  <Play className="w-8 h-8 fill-white animate-pulse" />
                  <span className="font-display text-2xl tracking-widest uppercase">ROLL TAPE</span>
                </div>
              </button>
            )}
          </div>

          {/* Status REC / PAUSE Badge */}
          <div className="absolute bottom-2 left-2 z-30 pointer-events-none">
            {gameState === "playing_to_pause" && waitLevel === 0 && (
              <div className="bg-black/80 border border-red-600 px-2 py-0.5 text-red-500 font-bold text-xs flex items-center gap-1.5">
                <div className="w-2 h-2 bg-red-500 rounded-full animate-rec-blink" />
                REC
              </div>
            )}
            {(gameState === "guessing" || gameState === "feedback_paused") && (
              <div className="bg-black/80 border border-white/40 px-2 py-0.5 text-white font-bold text-xs flex items-center gap-1.5">
                PAUSE
              </div>
            )}
          </div>

          {isVideoMuted && isPlaying && (
            <button
              type="button"
              onClick={handleEnableSound}
              className="no-skid absolute top-2 right-2 z-50 bg-black/90 border-2 border-white text-white px-2 py-1 font-sans font-bold text-xs uppercase flex items-center gap-1.5 cursor-pointer"
            >
              <Volume2 className="w-4 h-4" /> SOUND ON
            </button>
          )}

          {/* Progress Bar */}
          <div className="absolute bottom-0 left-0 h-1 bg-white/20 w-full z-20">
            <div
              className="h-full bg-red-600 transition-all duration-300 relative"
              style={{ width: `${((currentMarkerIndex) / lineData.markers.length) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Controls Column (Bottom in Portrait, Right in Landscape) */}
      <div className="flex-1 w-full landscape:w-1/2 flex flex-col p-3 sm:p-4 overflow-y-auto relative z-30 justify-around">
        {lineData.markers.length > 1 && (
          <div className="text-center mb-1">
            <span className="text-xs font-sans font-bold text-white/50 tracking-widest uppercase">
              TRICK {currentMarkerIndex + 1} / {lineData.markers.length}
            </span>
          </div>
        )}

        {videoError !== null ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-4 p-4" role="alert">
            <p className="text-3xl font-display text-red-500 tracking-widest uppercase">TAPE JAMMED</p>
            <p className="text-sm font-sans font-bold text-white/80">{getVideoErrorMessage(videoError)}</p>
            {videoHelpButtons}
          </div>
        ) : gameState === "ready" ? (
          <div className="flex-1 flex flex-col items-center justify-center relative p-4">
            <button
              type="button"
              onClick={handleStartGame}
              className="sticker-button px-6 py-5 bg-white torn-edge active:scale-95 transition-transform group cursor-pointer"
            >
              <div className="bg-red-600 text-white font-display text-3xl sm:text-4xl px-6 py-3 flex items-center justify-center gap-3 group-hover:bg-red-700 transition-colors">
                <Play className="w-8 h-8 fill-white" />
                PRESS TO ROLL
              </div>
            </button>
          </div>
        ) : gameState === "guessing" ? (
          <div className="flex-1 overflow-y-auto overflow-x-hidden bg-[#12100e] custom-scrollbar flex flex-col items-center justify-start p-2">

            {/* The container that holds the skateboard SVG */}
            <div className="relative w-full max-w-[650px] mx-auto drop-shadow-2xl @container">

              {/* Skateboard Background Graphic */}
              <svg viewBox="0 0 1696 2528" className="w-full h-auto block pointer-events-auto">
                <defs>
                  {/* Constrained curves that stay strictly inside the deck boundaries */}
                  <path id="noseCurve" d="M 380,640 Q 848,470 1316,640" fill="transparent" />
                  <path id="memeCurve" d="M 380,860 Q 848,730 1316,860" fill="transparent" />
                </defs>

                <image href={`${import.meta.env.BASE_URL}tabla.webp`} x="0" y="0" width="1696" height="2528" />

                {(() => {
                  const rawName = players[currentPlayerGuessingIndex].name.toUpperCase();
                  const nameLen = Math.max(1, rawName.length);
                  // Dynamic font size for pastel bubble graffiti model (DynaPuff)
                  const autoFontSize = Math.min(135, Math.max(48, Math.floor(950 / (nameLen * 0.85))));

                  return (
                    <>
                      {/* Player Name Soft Drop Shadow Layer */}
                      <text fill="#000" opacity="0.2" transform="translate(4, 6)" fontSize={autoFontSize} fontWeight="700" fontFamily="'DynaPuff', cursive" letterSpacing="1">
                        <textPath href="#noseCurve" startOffset="50%" textAnchor="middle">
                          {rawName}
                        </textPath>
                      </text>

                      {/* Main Player Name in Pastel Bubble Graffiti Style */}
                      <text fill="#2a221d" stroke="#2a221d" strokeWidth="2" strokeLinejoin="round" fontSize={autoFontSize} fontWeight="700" fontFamily="'DynaPuff', cursive" letterSpacing="1" opacity="0.95">
                        <textPath href="#noseCurve" startOffset="50%" textAnchor="middle">
                          {rawName}
                        </textPath>
                      </text>
                    </>
                  );
                })()}

                {/* Meme Quote Written on the Nose Wood (Auto-scaled so it never touches edges) */}
                {(() => {
                  const memeLen = Math.max(1, currentMeme.length);
                  const memeFontSize = Math.min(60, Math.max(34, Math.floor(900 / (memeLen * 0.6))));
                  return (
                    <text fill="#2a2520" fontSize={memeFontSize} fontFamily="'Permanent Marker', cursive" opacity="0.85" fontStyle="italic">
                      <textPath href="#memeCurve" startOffset="50%" textAnchor="middle">
                        "{currentMeme}"
                      </textPath>
                    </text>
                  );
                })()}

                {/* Hitboxes inside SVG: Shortened to end 3px past the 0.5x and 0.25x inscriptions with NO red contours */}
                {/* x0.5 Speed - LEFT SIDE (Left wheel + Left Hanger Inscription up to x=730) */}
                <rect
                  x="220" y="1140" width="510" height="210"
                  fill={loopSpeed === 0.5 ? "rgba(255,255,255,0.25)" : "rgba(255,255,255,0.01)"}
                  stroke="transparent" strokeWidth="0"
                  rx="15" ry="15"
                  className="cursor-pointer transition-colors hover:fill-white/10"
                  onClick={() => {
                    const speed = 0.5;
                    const nextSpeed = loopSpeed === speed ? 0 : speed;
                    setLoopSpeed(nextSpeed);
                    if (nextSpeed > 0 && playerRef.current) {
                      playerRef.current.setPlaybackRate(nextSpeed);
                      playerRef.current.setVolume(5);
                      playerRef.current.seekTo(stateRef.current.trickStartTime, true);
                      playerRef.current.playVideo();
                    } else if (nextSpeed === 0 && playerRef.current) {
                      playerRef.current.setPlaybackRate(1.0);
                      playerRef.current.setVolume(100);
                      playerRef.current.seekTo(stateRef.current.marker.pauseTime, true);
                      playerRef.current.pauseVideo();
                    }
                  }}
                >
                  <title>Replay x0.5</title>
                </rect>

                {/* x0.25 Speed - RIGHT SIDE (Right Hanger Inscription from x=966 + Right Wheel) */}
                <rect
                  x="966" y="1140" width="510" height="210"
                  fill={loopSpeed === 0.25 ? "rgba(255,255,255,0.25)" : "rgba(255,255,255,0.01)"}
                  stroke="transparent" strokeWidth="0"
                  rx="15" ry="15"
                  className="cursor-pointer transition-colors hover:fill-white/10"
                  onClick={() => {
                    const speed = 0.25;
                    const nextSpeed = loopSpeed === speed ? 0 : speed;
                    setLoopSpeed(nextSpeed);
                    if (nextSpeed > 0 && playerRef.current) {
                      playerRef.current.setPlaybackRate(nextSpeed);
                      playerRef.current.setVolume(5);
                      playerRef.current.seekTo(stateRef.current.trickStartTime, true);
                      playerRef.current.playVideo();
                    } else if (nextSpeed === 0 && playerRef.current) {
                      playerRef.current.setPlaybackRate(1.0);
                      playerRef.current.setVolume(100);
                      playerRef.current.seekTo(stateRef.current.marker.pauseTime, true);
                      playerRef.current.pauseVideo();
                    }
                  }}
                >
                  <title>Replay x0.25</title>
                </rect>

              </svg>

              {/* Trick Options Sticker Layer - Responsive CQW overlay for iOS Safari compatibility */}
              <div className="absolute top-[65.27%] left-[1.77%] w-[96.46%] h-[33.62%] pointer-events-auto flex flex-col justify-start items-center p-[1.1cqw] overflow-visible z-50">
                {marker.isCustomText ? (
                  <div className="flex flex-col w-full space-y-[4.7cqw] pt-[4.7cqw]">
                    <input
                      type="text"
                      value={textGuess}
                      onChange={(e) => setTextGuess(e.target.value)}
                      placeholder="Escribe el truco..."
                      className="zine-input text-[4.1cqw] sm:text-[4.2cqw] font-marker text-center py-[1.8cqw] rotate-[-1deg] shadow-[0.9cqw_0.9cqw_2.3cqw_rgba(0,0,0,0.6)] w-full text-black bg-zinc-100 border-none"
                    />
                    <button
                      disabled={!textGuess.trim()}
                      onClick={() => handleGuess(textGuess)}
                      className="w-full sticker-button bg-black p-[0.9cqw] torn-edge group disabled:opacity-50 rotate-[1deg] hover:rotate-0 transition-transform shadow-[0.9cqw_0.9cqw_2.3cqw_rgba(0,0,0,0.6)]"
                    >
                      <div className="bg-red-600 text-white font-rock text-[4.1cqw] sm:text-[4.2cqw] py-[1.8cqw] tracking-widest group-hover:bg-red-500 transition-colors uppercase text-center border-[0.2cqw] border-dashed border-white/50">
                        COMPROBAR
                      </div>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-x-[1.8cqw] gap-y-[1.4cqw] w-full px-[0.9cqw] overflow-visible">
                    {shuffledOptions.map((opt, i) => {
                      const rowShiftClass = i < 2 ? "mt-[1.1cqw]" : "mt-[6.1cqw]";

                      const stickerConfigs = [
                        {
                          outer: "bg-white text-black border-[0.35cqw] border-zinc-900 shadow-[0.8cqw_0.8cqw_1.7cqw_rgba(0,0,0,0.85)] rounded-md rotate-[-2deg] hover:rotate-[1deg] p-[0.9cqw] w-full flex flex-col items-center justify-between min-h-[13.2cqw] relative overflow-hidden",
                          header: <div className="w-full bg-red-600 text-white font-sans text-[0.7cqw] sm:text-[0.8cqw] font-black uppercase tracking-widest py-[0.1cqw] px-[0.2cqw] rounded-t text-center shadow-inner">HELLO MY NAME IS</div>,
                          footer: null,
                          inner: "font-marker text-[3cqw] sm:text-[3.5cqw] md:text-[4cqw] text-zinc-950 text-center leading-[1.12] tracking-wide break-words w-full my-auto"
                        },
                        {
                          outer: "bg-yellow-400 text-black border-[0.35cqw] border-black shadow-[0.8cqw_0.8cqw_1.7cqw_rgba(0,0,0,0.85)] rounded-xl rotate-[2deg] hover:rotate-[-1deg] p-[0.9cqw] w-full flex flex-col items-center justify-between min-h-[13.2cqw] relative overflow-hidden",
                          header: <div className="w-full bg-black text-yellow-400 font-sans text-[0.6cqw] sm:text-[0.7cqw] font-black uppercase tracking-widest py-[0.1cqw] px-[0.2cqw] text-center border-b-[0.1cqw] border-yellow-400 flex justify-between items-center"><span className="text-red-500">⚠</span><span>SKATE HAZARD</span><span className="text-red-500">⚠</span></div>,
                          footer: null,
                          inner: "font-graffiti text-[3.1cqw] sm:text-[3.6cqw] md:text-[4.1cqw] text-black text-center leading-[1.12] tracking-tight break-words w-full my-auto"
                        },
                        {
                          outer: "bg-red-600 text-white border-[0.35cqw] border-white shadow-[0.8cqw_0.8cqw_1.7cqw_rgba(0,0,0,0.85)] torn-edge rotate-[-3deg] hover:rotate-[2deg] p-[0.9cqw] w-full flex flex-col items-center justify-between min-h-[13.2cqw] relative overflow-hidden",
                          header: <div className="w-full text-white/90 font-sans text-[0.6cqw] sm:text-[0.7cqw] font-black uppercase tracking-widest text-center border-b border-dashed border-white/40 pb-[0.1cqw]">★ SKATE OR DIE ★</div>,
                          footer: null,
                          inner: "font-rock text-[2.5cqw] sm:text-[3cqw] md:text-[3.5cqw] text-white text-center leading-[1.12] tracking-normal break-words w-full my-auto"
                        },
                        {
                          outer: "bg-zinc-950 text-white border-[0.35cqw] border-zinc-300 shadow-[0.8cqw_0.8cqw_1.7cqw_rgba(0,0,0,0.85)] rounded-lg rotate-[2deg] hover:rotate-[-2deg] p-[0.9cqw] w-full flex flex-col items-center justify-between min-h-[13.2cqw] relative overflow-hidden",
                          header: null,
                          footer: <div className="w-full text-yellow-400/80 font-mono text-[0.6cqw] sm:text-[0.7cqw] font-bold tracking-[0.3em] text-center border-t border-zinc-800 pt-[0.1cqw]">|||||| |||| | |||||| ||</div>,
                          inner: "font-marker text-[3cqw] sm:text-[3.5cqw] md:text-[4cqw] text-yellow-300 text-center leading-[1.12] tracking-wide break-words w-full my-auto"
                        }
                      ];

                      const cfg = stickerConfigs[i % stickerConfigs.length];

                      return (
                        <div key={i} className={`w-full overflow-visible ${rowShiftClass}`}>
                          <button
                            disabled={!!selectedOption && currentPlayerGuessingIndex >= players.length - 1}
                            onClick={() => handleGuess(opt)}
                            className={`
                              group transition-transform cursor-pointer block text-center
                              ${cfg.outer}
                              ${selectedOption && opt === marker.correctTrick ? 'ring-[0.7cqw] ring-green-500 scale-105 !z-30' : ''}
                              ${selectedOption && opt === currentTrickGuesses[currentPlayerGuessingIndex] && opt !== marker.correctTrick ? 'ring-[0.7cqw] ring-red-500 opacity-60' : ''}
                              ${!!selectedOption ? 'opacity-90' : ''}
                            `}
                          >
                            {cfg.header}
                            <div className={`
                              flex items-center justify-center text-center uppercase transition-colors
                              ${cfg.inner}
                              ${!selectedOption ? 'group-hover:brightness-110' : ''}
                              ${selectedOption && opt === marker.correctTrick ? '!text-green-400' : ''}
                              ${selectedOption && opt === currentTrickGuesses[currentPlayerGuessingIndex] && opt !== marker.correctTrick ? '!text-red-300' : ''}
                            `}>
                              {opt}
                            </div>
                            {cfg.footer}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : gameState === "feedback_paused" ? (
          <div className="space-y-2 flex-1 flex flex-col justify-start">
            <div className="text-center">
              <p className="text-[10px] font-sans font-bold text-white/50 mb-0.5 uppercase tracking-widest">IT WAS A...</p>
              <p className="text-2xl sm:text-3xl font-display text-white glitch-text tracking-widest uppercase" data-text={marker.correctTrick.toUpperCase()}>{marker.correctTrick.toUpperCase()}</p>
            </div>

            <div className="space-y-1.5 max-h-36 overflow-y-auto">
              {players.map((p, i) => {
                const guess = currentTrickGuesses[i];
                const isCorrect = marker && checkTrickMatch(guess, marker.correctTrick);
                const hasChallenged = challenges.some(c => c.playerIndex === i && c.trickIndex === currentMarkerIndex);
                return (
                  <div key={i} className={`p-1.5 flex justify-between items-center border-l-4 ${isCorrect ? 'border-green-400 bg-green-400/10' : hasChallenged ? 'border-yellow-400 bg-yellow-400/10' : 'border-red-500 bg-red-500/10'}`}>
                    <div className="flex flex-col">
                      <span className="font-display text-base text-white tracking-widest uppercase truncate max-w-[130px]">{p.name}</span>
                      {!isCorrect && !hasChallenged && players.length > 1 && (
                        <button onClick={() => handleChallenge(i)} className="text-[10px] font-sans text-red-400 font-bold uppercase underline text-left hover:text-red-300">
                          REBATIR VOTO
                        </button>
                      )}
                      {hasChallenged && (
                        <span className="text-[10px] font-sans text-yellow-400 font-bold uppercase">EN DISPUTA ⚖️</span>
                      )}
                    </div>
                    <div className="flex flex-col items-end">
                      <span className="font-sans font-bold text-xs text-white/80 uppercase truncate max-w-[110px]">{guess || "NO ANSWER"}</span>
                      <span className="font-sans text-[10px] text-white/50">{p.score} PTS</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col gap-1.5">
              {/* Replay Controls Row */}
              <div className="flex gap-2 w-full">
                <button
                  onClick={handleReplayTrick}
                  className="flex-1 sticker-button p-0.5 bg-white torn-edge group"
                >
                  <div className="bg-black text-white font-sans font-bold text-xs py-1.5 flex items-center justify-center gap-1 group-hover:bg-red-600 transition-colors uppercase">
                    <RotateCcw className="w-3.5 h-3.5" /> REPLAY TRICK
                  </div>
                </button>
                {lineData.markers.length > 1 && (
                  <button
                    onClick={handleReplayWhole}
                    className="flex-1 sticker-button p-0.5 bg-white torn-edge group"
                  >
                    <div className="bg-black text-white font-sans font-bold text-xs py-1.5 flex items-center justify-center gap-1 group-hover:bg-red-600 transition-colors uppercase">
                      <RotateCcw className="w-3.5 h-3.5" /> REPLAY WHOLE
                    </div>
                  </button>
                )}
              </div>

              {/* Next Trick / Results Button */}
              <button
                onClick={handleNextMarker}
                className="w-full sticker-button p-1 bg-white torn-edge group"
              >
                <div className="bg-black text-white font-display text-xl py-2 flex items-center justify-center gap-2 group-hover:bg-red-600 transition-colors uppercase">
                  {currentMarkerIndex === lineData.markers.length - 1 ? "VER RESULTADOS" : <><Play className="w-5 h-5 fill-white" /> NEXT TRICK</>}
                </div>
              </button>
            </div>
          </div>
        ) : gameState === "jury" ? (
          <div className="flex-1 flex flex-col p-2 space-y-4 overflow-y-auto">
            <div className="text-center mb-2">
              <h3 className="text-3xl font-display text-white glitch-text tracking-widest" data-text="EL JURADO">EL JURADO</h3>
              <p className="text-sm font-sans text-white/70 mt-1 uppercase">Dispute Resolution</p>
            </div>
            <div className="space-y-4 flex-1">
              {challenges.map((c, i) => (
                <div key={i} className={`p-3 border-2 ${c.status === 'accepted' ? 'border-green-500 bg-green-500/10' : c.status === 'rejected' ? 'border-red-500 bg-red-500/10' : 'border-yellow-400 bg-yellow-400/10'}`}>
                  <div className="mb-2">
                    <span className="font-display text-xl text-white uppercase">{c.playerName}</span>
                    <span className="font-sans text-xs text-white/50 ml-2 uppercase">SPOT {c.trickIndex + 1}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm font-sans mb-3">
                    <div>
                      <div className="text-white/50 text-xs uppercase">Dijo:</div>
                      <div className="text-white font-bold">{c.guessedTrick}</div>
                    </div>
                    <div>
                      <div className="text-white/50 text-xs uppercase">Era:</div>
                      <div className="text-white font-bold">{c.correctTrick}</div>
                    </div>
                  </div>

                  {c.status === "pending" ? (
                    <div className="flex gap-2">
                      <button onClick={() => resolveChallenge(i, true)} className="flex-1 bg-green-600 hover:bg-green-500 text-white font-display text-lg py-2 transition-colors uppercase">
                        DAR POR BUENO
                      </button>
                      <button onClick={() => resolveChallenge(i, false)} className="flex-1 bg-red-600 hover:bg-red-500 text-white font-display text-lg py-2 transition-colors uppercase">
                        RECHAZAR
                      </button>
                    </div>
                  ) : (
                    <div className={`text-center font-display text-2xl uppercase tracking-widest ${c.status === 'accepted' ? 'text-green-400' : 'text-red-500'}`}>
                      {c.status === 'accepted' ? 'ACEPTADO (+100 PTS)' : 'RECHAZADO'}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {challenges.every(c => c.status !== "pending") && (
              <button
                onClick={finishJury}
                className="w-full sticker-button px-4 py-4 mt-4 bg-white torn-edge group"
              >
                <div className="bg-black text-white font-display text-3xl px-4 py-2 flex items-center justify-center gap-2 group-hover:bg-red-600 transition-colors uppercase">
                  VER RESULTADOS
                </div>
              </button>
            )}
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-4 p-4">
            <p className="text-3xl font-display text-white/50 tracking-widest animate-pulse">
              {showTapHint ? "TAP THE VIDEO" : gameState === "starting" || waitLevel > 0 ? "LOADING TAPE..." : gameState === "playing_feedback" ? "JUDGING..." : "PLAYING..."}
            </p>
            {(waitLevel > 0 || showTapHint) && (
              <p className="text-sm font-sans font-bold text-white/80 max-w-sm" role="status">
                {!playerReady && waitLevel === 2
                  ? YOUTUBE_NOT_LOADING
                  : "If there's an ad, skip it on the video. If the video is stopped, tap it. The game continues on its own."}
              </p>
            )}
            {waitLevel === 2 && videoHelpButtons}
          </div>
        )}
      </div>
    </div>
  );
}
