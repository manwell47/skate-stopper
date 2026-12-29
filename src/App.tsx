import React, { useState, useEffect, useRef } from "react";
import { Volume2, VolumeX } from "lucide-react";
import LZString from "lz-string";
import MobileSetup from "./components/MobileSetup";
import MobileEditor from "./components/MobileEditor";
import MobilePlayer from "./components/MobilePlayer";
import MobileMenu from "./components/MobileMenu";
import MobileHome from "./components/MobileHome";
import MobileRanking from "./components/MobileRanking";
import MobileStash from "./components/MobileStash";
import MobileLogin from "./components/MobileLogin";
import { LineData } from "./types";

const baseUrl = import.meta.env.BASE_URL;

const playlist = [
  `${baseUrl}1980s.mp3`,
  `${baseUrl}aaron kyro - sample.mp3`,
  `${baseUrl}Akita.mp3`,
  `${baseUrl}alegre v2.mp3`,
  `${baseUrl}Baby.mp3`,
  `${baseUrl}baseRap_sinNotoriousBIG.mp3`,
  `${baseUrl}Color.mp3`,
  `${baseUrl}crepitar instru.mp3`,
  `${baseUrl}Gameboy.mp3`,
  `${baseUrl}instru arcade soul 20251226.mp3`,
  `${baseUrl}Intro.mp3`,
  `${baseUrl}Life.mp3`,
  `${baseUrl}Mist.mp3`,
  `${baseUrl}Nightmares.mp3`,
  `${baseUrl}Omino.mp3`,
  `${baseUrl}Please don't go.mp3`,
  `${baseUrl}prueba high gain long v2 knockedloose denzelcurry-01.mp3`,
  `${baseUrl}sample 2 - japanese.mp3`,
  `${baseUrl}Schoolyard.mp3`,
  `${baseUrl}Stab.mp3`,
  `${baseUrl}Sus.mp3`,
  `${baseUrl}Tandem.mp3`,
  `${baseUrl}Ten.mp3`,
  `${baseUrl}The way it is.mp3`,
  `${baseUrl}Vivo.mp3`
];

const DEFAULT_LINES: LineData[] = [
  {
    "videoId": "_QEykN3Uj3o",
    "skater": "P ROD",
    "videoPart": "Paul Rodriguez 2008 VX Raw Files",
    "lineName": "LEDGE 1",
    "title": "P ROD - Paul Rodriguez 2008 VX Raw Files - LEDGE 1",
    "videoType": "Single",
    "trickCount": 1,
    "clipStartTime": 1.0011750019073486,
    "clipEndTime": 5.381980977111817,
    "markers": [
      {
        "id": "1786804499881",
        "pauseTime": 2.4768559389648437,
        "correctTrick": "Fakie 5-0 to Fakie Kickflip out",
        "falseTricks": [
          "Fakie Kickflip to 5-0",
          "Fakie Tailslide to Fakie Kickflip out",
          "Fakie 5-0 to Fakie Bigspin out"
        ],
        "isCustomText": false
      }
    ]
  },
  {
    "videoId": "fJhqj5fo35Y",
    "skater": "yuto puto horigome",
    "videoPart": "New Balance Numeric | Southerly",
    "lineName": "3 piece",
    "title": "yuto puto horigome - New Balance Numeric | Southerly - 3 piece",
    "videoType": "Ronda",
    "trickCount": 3,
    "clipStartTime": 46.71387408964538,
    "clipEndTime": 61.09999193896484,
    "markers": [
      {
        "id": "1784646742552",
        "pauseTime": 47.14743408964538,
        "correctTrick": "Slappy FS Crooked out Nollie BS 180",
        "falseTricks": ["slappy nose to bs 180 out", "slappy 5-0  shoe-it", "slappy noseblunt"],
        "isCustomText": false
      },
      {
        "id": "1784646952968",
        "pauseTime": 52.68495897138977,
        "correctTrick": "Fakie BS Crooked",
        "falseTricks": ["fakie tailslide", "fakie heelflip tailslide", "fakie ollie bs noseblunt"],
        "isCustomText": false
      },
      {
        "id": "1784647017296",
        "pauseTime": 58.0836670629425,
        "correctTrick": "Fakie Heelflip FS Tailslide",
        "falseTricks": ["half cab heelflip nose", "fakie heelflip sw fs crooked", "fakie fs shove-it to switch 5-0"],
        "isCustomText": false
      }
    ]
  },
  {
    "videoId": "CztI5CLgb7k",
    "skater": "dan murphy",
    "videoPart": "Mystery Skateboards 2026",
    "lineName": "fast feet",
    "title": "dan murphy - Mystery Skateboards 2026 - fast feet",
    "videoType": "Ronda",
    "trickCount": 2,
    "clipStartTime": 35.36857609536742,
    "clipEndTime": 40.90067292561341,
    "markers": [
      {
        "id": "1784648789321",
        "pauseTime": 35.604931045776375,
        "correctTrick": "Ollie Manual",
        "falseTricks": ["Noseslide", "Ollie BS", "kickflip"],
        "isCustomText": false
      },
      {
        "id": "1784648945120",
        "pauseTime": 38.6043310457764,
        "correctTrick": "Nollie BS Tailslide out BS Bigspin to Fakie",
        "falseTricks": ["BS Tailslide out BS Bigspin to Fakie", "Nollie FS Tailslide out BS Bigspin to Fakie", "Nollie BS Crooked out BS Bigspin to Fakie"],
        "isCustomText": false
      }
    ]
  },
  {
    "videoId": "6XzLF39Q55I",
    "skater": "Pj ladd",
    "videoPart": "Classics: PJ Ladd's \"Wonderful, Horrible, Life\" part",
    "lineName": "Start",
    "title": "Pj ladd - Classics: PJ Ladd's \"Wonderful, Horrible, Life\" part - Start",
    "videoType": "Ronda",
    "trickCount": 7,
    "clipStartTime": 82.05230200190735,
    "clipEndTime": 103.28700900000001,
    "markers": [
      {
        "id": "1784727226979",
        "pauseTime": 83.757433,
        "correctTrick": "Nollie BS Shifty Heelflip",
        "falseTricks": [
          "Nollie BS Shifty Bigspin Heelflip",
          "Nollie Heelflip",
          "Nollie BS Shifty BS Bigspin"
        ],
        "isCustomText": false
      },
      {
        "id": "1784727476371",
        "pauseTime": 85.873853,
        "correctTrick": "Tre Flip",
        "falseTricks": [
          "Kickflip",
          "Heelflip",
          "Shove-it"
        ],
        "isCustomText": false
      },
      {
        "id": "1784727533971",
        "pauseTime": 90.01226710108948,
        "correctTrick": "Nollie Kickflip",
        "falseTricks": [
          "Nollie Heelflip",
          "Nollie Tre Flip",
          "Nollie Shove-it"
        ],
        "isCustomText": false
      },
      {
        "id": "1784727549256",
        "pauseTime": 94.479214,
        "correctTrick": "FS 180 Kickflip",
        "falseTricks": [
          "FS 180 Heelflip",
          "FS 180 Tre Flip",
          "FS 180 Shove-it"
        ],
        "isCustomText": false
      },
      {
        "id": "1784727582742",
        "pauseTime": 96.33084107629395,
        "correctTrick": "Half Cab Kickflip",
        "falseTricks": [
          "Half Cab Heelflip",
          "Half Cab Hardflip",
          "Fakie Kickflip"
        ],
        "isCustomText": false
      },
      {
        "id": "1784727628570",
        "pauseTime": 98.47123003814697,
        "correctTrick": "Nollie FS 360 Kickflip",
        "falseTricks": [
          "Nollie FS 360 Heelflip",
          "Nollie FS 360 Tre Flip",
          "Nollie FS 360 Shove-it"
        ],
        "isCustomText": false
      },
      {
        "id": "1784727652410",
        "pauseTime": 101.93674700190735,
        "correctTrick": "Crooked",
        "falseTricks": [
          "Noseblunt",
          "FS Impossible Crooked",
          "FS Bigspin Crooked"
        ],
        "isCustomText": false
      }
    ]
  }
];

export default function App() {
  const [appState, setAppState] = useState<"LOGIN" | "HOME" | "MENU" | "SETUP" | "EDITOR" | "PLAYER" | "RANKING" | "STASH">("LOGIN");
  const [justLoggedIn, setJustLoggedIn] = useState(false);
  
  const [currentSongIndex, setCurrentSongIndex] = useState(() => Math.floor(Math.random() * playlist.length));

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const tictacRef = useRef<HTMLAudioElement | null>(null);
  const pitchAnimRef = useRef<number | null>(null);

  const [lines, setLines] = useState<LineData[]>(() => {
    const saved = localStorage.getItem("skate_stopper_lines_v4");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) {
        // fallback
      }
    }
    return DEFAULT_LINES;
  });

  const [currentLineData, setCurrentLineData] = useState<LineData | null>(null);
  const [editingLineIndex, setEditingLineIndex] = useState<number | null>(null);

  useEffect(() => {
    localStorage.setItem("skate_stopper_lines_v4", JSON.stringify(lines));
  }, [lines]);

  const [isMuted, setIsMuted] = useState(false);

  const toggleMute = () => {
    setIsMuted((prev) => {
      const next = !prev;
      if (audioRef.current) {
        audioRef.current.muted = next;
      }
      if (tictacRef.current) {
        tictacRef.current.muted = next;
      }
      return next;
    });
  };

  useEffect(() => {
    if (audioRef.current) {
      // Set preservesPitch for the turntable effect
      (audioRef.current as any).preservesPitch = false;
      (audioRef.current as any).mozPreservesPitch = false;
      (audioRef.current as any).webkitPreservesPitch = false;
      audioRef.current.muted = isMuted;
      
      const musicStates = ["LOGIN", "HOME", "MENU", "RANKING", "SETUP", "EDITOR", "STASH"];
      if (musicStates.includes(appState) && !isMuted) {
        audioRef.current.volume = 0.1;
        audioRef.current.play().catch(() => {});
      } else {
        audioRef.current.pause();
      }
    }

    if (tictacRef.current) {
      if (appState === "PLAYER") {
        tictacRef.current.volume = 0.5;
        tictacRef.current.play().catch(() => {});
      } else {
        tictacRef.current.pause();
      }
    }
  }, [appState, currentSongIndex, isMuted]);

  const pitchDownMusic = () => {
    if (!audioRef.current) return;
    if (pitchAnimRef.current) cancelAnimationFrame(pitchAnimRef.current);
    
    let rate = audioRef.current.playbackRate;
    const animate = () => {
      rate -= 0.03;
      if (rate <= 0.1) {
        if (audioRef.current) {
          audioRef.current.playbackRate = 0.1;
          audioRef.current.pause();
        }
      } else {
        if (audioRef.current) {
          audioRef.current.playbackRate = rate;
          pitchAnimRef.current = requestAnimationFrame(animate);
        }
      }
    };
    animate();
  };

  const pitchUpMusic = () => {
    if (!audioRef.current) return;
    if (pitchAnimRef.current) cancelAnimationFrame(pitchAnimRef.current);
    
    audioRef.current.play().catch(() => {});
    let rate = audioRef.current.playbackRate;
    if (rate >= 1.0) rate = 0.1; // reset if it wasn't pitched down properly

    const animate = () => {
      rate += 0.03;
      if (rate >= 1.0) {
        if (audioRef.current) {
          audioRef.current.playbackRate = 1.0;
        }
      } else {
        if (audioRef.current) {
          audioRef.current.playbackRate = rate;
          pitchAnimRef.current = requestAnimationFrame(animate);
        }
      }
    };
    animate();
  };



  useEffect(() => {
    const unlockAudio = () => {
      if (audioRef.current && audioRef.current.paused) {
        audioRef.current.volume = 0.1;
        audioRef.current.play().catch(() => {});
      }
      if (tictacRef.current && tictacRef.current.paused) {
        tictacRef.current.load();
      }
    };

    window.addEventListener("pointerdown", unlockAudio, { once: true });
    window.addEventListener("touchstart", unlockAudio, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlockAudio);
      window.removeEventListener("touchstart", unlockAudio);
    };
  }, []);

  const handleLogin = (alias: string) => {
    setJustLoggedIn(true);
    setAppState("HOME");
    if (audioRef.current) {
      audioRef.current.volume = 0.1;
      audioRef.current.play().catch(() => {});
    }
  };

  const handleGlobalClick = (e: React.MouseEvent) => {
    const musicStates = ["LOGIN", "HOME", "MENU", "RANKING", "SETUP", "EDITOR", "STASH"];
    if (audioRef.current && audioRef.current.paused && musicStates.includes(appState)) {
      audioRef.current.volume = 0.1;
      audioRef.current.play().catch(() => {});
    }
    
    if (tictacRef.current && tictacRef.current.paused && appState === "PLAYER") {
      tictacRef.current.volume = 0.5;
      tictacRef.current.play().catch(() => {});
    }

    const target = e.target as HTMLElement;
    const btn = target.closest('button');
    if (btn && !btn.classList.contains('no-skid')) {
      try {
        const audio = new Audio(`${baseUrl}skid.mp3`);
        audio.volume = 0.35;
        if ('preservesPitch' in audio) (audio as any).preservesPitch = false;
        if ('webkitPreservesPitch' in audio) (audio as any).webkitPreservesPitch = false;
        audio.playbackRate = 0.8 + Math.random() * 0.4;
        audio.play().catch(() => {});
      } catch (err) {
        // Safe catch for WebKit audio policy
      }
    }
  };

  const handleExportStash = async () => {
    try {
      const dataStr = JSON.stringify(lines);
      const compressed = LZString.compressToBase64(dataStr);
      if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(compressed);
        alert("Tape Stash copied to clipboard. Paste it to share it!");
      } else {
        throw new Error("Clipboard API unavailable");
      }
    } catch (e) {
      const dataStr = JSON.stringify(lines);
      const compressed = LZString.compressToBase64(dataStr);
      prompt("Copy this Stash code:", compressed);
    }
  };

  const handleImportStash = () => {
    const text = prompt("Paste the Tape Stash or clip code you want to import here:");
    if (!text) return;
    try {
      // Check if it's compressed or legacy uncompressed JSON
      let dataStr = text;
      if (!text.trim().startsWith("[") && !text.trim().startsWith("{")) {
        const decompressed = LZString.decompressFromBase64(text.trim());
        if (decompressed) dataStr = decompressed;
      }
      let raw = JSON.parse(dataStr);
      if (!Array.isArray(raw)) raw = [raw];
      const importedLines = raw as LineData[];
      if (importedLines.length > 0 && importedLines[0].videoId) {
        setLines((prev) => {
          const newUnique = importedLines.filter(
            imp => !prev.some(p => p.videoId === imp.videoId && p.clipStartTime === imp.clipStartTime)
          );
          if (newUnique.length === 0) {
            alert("Imported clips already exist in your stash.");
            return prev;
          }
          alert(`${newUnique.length} clip(s) successfully added to your stash!`);
          return [...prev, ...newUnique];
        });
      } else {
        throw new Error("Invalid format");
      }
    } catch (e) {
      alert("Failed to import. Make sure you pasted a valid clip code.");
    }
  };

  const handleSongEnded = () => {
    setCurrentSongIndex((prevIndex) => (prevIndex + 1) % playlist.length);
  };

  return (
    <div 
      className="w-full h-[100dvh] pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] box-border bg-black flex justify-center items-start overflow-hidden font-sans selection:bg-orange-500 selection:text-black relative"
      onClick={handleGlobalClick}
    >
      <div className="absolute top-4 left-4 z-0 hidden lg:flex flex-col items-start select-none pointer-events-none opacity-40">
        <span className="text-[12px] text-black font-bold tracking-widest bg-white px-2 py-0.5 uppercase">EST. 1989</span>
        <span className="text-white font-sans font-bold text-[10px] tracking-[0.3em] uppercase mt-1">THE PURE SKATEBOARDING GAME</span>
      </div>
      <audio 
        ref={audioRef} 
        src={playlist[currentSongIndex]} 
        autoPlay
        preload="auto"
        onEnded={handleSongEnded}
      />
      <audio 
        ref={tictacRef} 
        src={`${baseUrl}tictac.mp3`} 
        loop
        preload="auto"
      />
      
      {/* Mobile Frame Container (Supports Portrait & Landscape Tablet View) */}
      <div className="w-full h-full max-w-md landscape:max-w-4xl bg-[#050505] shadow-2xl border-x border-zinc-900 flex flex-col relative overflow-hidden transition-all duration-300">
        
        {/* Global Mute Toggle */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            toggleMute();
          }}
          className="absolute top-3 right-3 z-50 p-2 bg-black/90 border-2 border-white text-white hover:bg-white hover:text-black transition-transform active:scale-95 shadow-[3px_3px_0px_#000] flex items-center justify-center gap-1.5 text-xs font-sans font-bold uppercase tracking-wider cursor-pointer"
          title={isMuted ? "Enable music" : "Disable music"}
        >
          {isMuted ? <VolumeX className="w-4 h-4 text-red-500" /> : <Volume2 className="w-4 h-4 text-green-400" />}
          <span className="hidden sm:inline">{isMuted ? "MUTED" : "MUSIC"}</span>
        </button>
        
        {appState === "LOGIN" && (
          <MobileLogin onLogin={handleLogin} />
        )}

        {appState === "HOME" && (
          <MobileHome 
            showWelcomePopup={justLoggedIn}
            onPopupComplete={() => setJustLoggedIn(false)}
            onPlayClips={() => setAppState("MENU")}
            onCreateClip={() => {
              if (editingLineIndex !== null) {
                // If they were editing an existing stash item, creating a new one clears it
                setEditingLineIndex(null);
                setCurrentLineData(null);
              }
              setAppState("SETUP");
            }}
            onRanking={() => setAppState("RANKING")}
            onStash={() => setAppState("STASH")}
            isMuted={isMuted}
            onToggleMute={toggleMute}
          />
        )}

        {appState === "RANKING" && (
          <MobileRanking
            onBack={() => setAppState("HOME")}
          />
        )}

        {appState === "STASH" && (
          <MobileStash
            lines={lines}
            onEdit={(index) => {
              setEditingLineIndex(index);
              setCurrentLineData(lines[index]);
              setAppState("EDITOR");
            }}
            onDelete={(index) => {
              if (confirm("Are you sure you want to delete this clip?")) {
                const newLines = [...lines];
                newLines.splice(index, 1);
                setLines(newLines);
              }
            }}
            onExportStash={handleExportStash}
            onImportStash={handleImportStash}
            onBack={() => setAppState("HOME")}
          />
        )}

        {appState === "MENU" && (
          <MobileMenu 
            lines={lines}
            onPlay={(line) => {
              setCurrentLineData(line);
              setAppState("PLAYER");
            }}
            onBack={() => setAppState("HOME")}
          />
        )}

        {appState === "SETUP" && (
          <MobileSetup 
            initialData={currentLineData || undefined}
            onVideoPlay={pitchDownMusic}
            onVideoPause={pitchUpMusic}
            onSetupComplete={(data) => {
              setCurrentLineData(data);
              setAppState("EDITOR");
            }} 
            onBack={(data) => {
              setCurrentLineData(data);
              setAppState("HOME");
            }}
          />
        )}

        {appState === "EDITOR" && currentLineData && (
          <MobileEditor 
            lineData={currentLineData} 
            onVideoPlay={pitchDownMusic}
            onVideoPause={pitchUpMusic}
            onFinish={(data) => {
              const newLines = [...lines];
              if (editingLineIndex !== null) {
                newLines[editingLineIndex] = data;
              } else {
                newLines.push(data);
              }
              setLines(newLines);
              setCurrentLineData(null);
              setEditingLineIndex(null);
              setAppState("STASH");
            }}
            onBack={(data) => {
              setCurrentLineData(data);
              setAppState("SETUP");
            }}
          />
        )}

        {appState === "PLAYER" && currentLineData && (
          <MobilePlayer 
            lineData={currentLineData}
            onBack={() => setAppState("MENU")}
          />
        )}
      </div>
    </div>
  );
}
