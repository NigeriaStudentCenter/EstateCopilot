// Spoken help in Hausa, Yoruba and Igbo: what the screen is for and which buttons to press.
// The words are in guide.json; the sound files in public/audio/<language>/<screen>.mp3 are made from them, so change both together.
import React from 'react';
import guide from './guide.json';
import { LANGS, lang } from './core';

export type GuideScreen = keyof typeof guide;
type Spoken = 'ha' | 'yo' | 'ig';
const SPOKEN = LANGS.filter(([code]) => code !== '') as unknown as [Spoken, string][];

// `screen` picks the help. In English (no language chosen) nothing shows, except on sign-in (`offer`), where someone
// who cannot read the screen yet can press their language and hear how to get in.
export default function Listen({ screen, offer = false }: { screen: GuideScreen; offer?: boolean }) {
  const [playing, setPlaying] = React.useState<Spoken | null>(null);
  const [failed, setFailed] = React.useState(false);
  const audio = React.useRef<HTMLAudioElement | null>(null);

  const stop = React.useCallback(() => {
    audio.current?.pause();
    audio.current = null;
    setPlaying(null);
  }, []);
  // another screen, or leaving this one, ends the sound
  React.useEffect(() => { setFailed(false); return stop; }, [screen, stop]);

  function play(code: Spoken) {
    const same = playing === code;
    stop();
    setFailed(false);
    if (same) return;
    const a = new Audio(`/audio/${code}/${screen}.mp3`);
    audio.current = a;
    const fail = () => { if (audio.current === a) { stop(); setFailed(true); } };
    a.onended = () => { if (audio.current === a) stop(); };
    a.onerror = fail;
    setPlaying(code);
    a.play().catch(fail);
  }

  if (!lang && !offer) return null;
  const choices: [Spoken, string][] = lang ? [[lang as Spoken, 'Listen']] : SPOKEN;
  return (
    <div className="mx-4 mb-3">
      <div className="flex gap-2">
        {choices.map(([code, label]) => (
          <button key={code} type="button" aria-pressed={playing === code} onClick={() => play(code)} className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border border-ochre-500/40 bg-ochre-50 text-sm font-semibold text-ochre-700">
            <span aria-hidden="true" className="text-xl">{playing === code ? '⏹' : '🔊'}</span>
            <span>{playing === code && lang ? 'Stop the sound' : label}</span>
          </button>
        ))}
      </div>
      {playing && <p translate="no" lang={playing} className="mt-2 rounded-xl bg-black/5 p-3 text-sm text-[#42504a]">{guide[screen][playing]}</p>}
      {failed && <p role="alert" className="mt-2 text-xs text-ochre-700">The sound did not play. Check your signal.</p>}
    </div>
  );
}
