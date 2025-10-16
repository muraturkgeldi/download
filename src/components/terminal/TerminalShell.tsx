'use client';
import { useEffect, useRef, useState } from 'react';
import { runCommand, type CommandResult } from './commands';

export default function TerminalShell() {
  const [lines, setLines] = useState<string[]>([
    "Yuzuak WMS Terminal'e hoş geldin. 'help' yazıp ENTER'a bas.",
  ]);
  const [input, setInput] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [lines]);

  const exec = async (raw: string) => {
    const cmd = raw.trim();
    if (!cmd) return;

    const newLines = [...lines, `> ${cmd}`];
    setLines(newLines);
    setInput('');

    try {
      const res: CommandResult = await runCommand(cmd);
      if (res.output?.length) {
        if (res.output[0] === '\u001bc') { // Clear screen command
             setLines([
                "Yuzuak WMS Terminal'e hoş geldin. 'help' yazıp ENTER'a bas.",
             ]);
        } else {
             setLines((s) => [...s, ...res.output]);
        }
      }
    } catch (e: any) {
      setLines((s) => [...s, `Hata: ${e?.message ?? 'bilinmiyor'}`]);
    }
  };

  return (
    <div className="mx-auto max-w-xl px-3 py-4" onClick={() => inputRef.current?.focus()}>
      <div className="rounded-lg border border-green-600/30 bg-black/60 p-3">
        <div ref={scrollRef} className="h-[calc(100dvh-10rem)] overflow-auto font-mono text-sm space-y-1">
          {lines.map((l, i) => (
            <div key={i} className="whitespace-pre-wrap">
              {l}
            </div>
          ))}
        </div>
        <div className="mt-2 flex items-center gap-2">
          <span className="text-green-500">#</span>
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && exec(input)}
            className="w-full bg-transparent outline-none placeholder-green-700"
            placeholder="komut yaz..."
            autoCapitalize="none"
            autoCorrect="off"
          />
        </div>
      </div>
    </div>
  );
}
