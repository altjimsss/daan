import React, { useState } from 'react';
import { Check, Copy, Radio, Share2, ShieldCheck, StopCircle, Users, X } from 'lucide-react';
import { DaanMap } from '@/components/DaanMap';
import { Button } from '@/components/ui/button';
import type { GpsState, LiveShareSession, Place } from '@/types/daan';

interface LiveShareSheetProps {
  isOpen: boolean;
  places: Place[];
  gps: GpsState;
  session: LiveShareSession;
  onClose: () => void;
  onStartShare: (durationMinutes: number, recipients: string[]) => void;
  onStopShare: () => void;
}

const SAMPLE_CONTACTS = ['Nanay (Family)', 'Ate Bea', 'Kuya Marco', 'Dive Group Chat'];
const DURATIONS = [15, 30, 60];

export const LiveShareSheet: React.FC<LiveShareSheetProps> = ({
  isOpen,
  places,
  gps,
  session,
  onClose,
  onStartShare,
  onStopShare,
}) => {
  const [duration, setDuration] = useState(30);
  const [selectedRecipients, setSelectedRecipients] = useState<string[]>(['Nanay (Family)']);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const currentCoords = gps.coordinates ?? places[0].coordinates;

  const toggleRecipient = (name: string) => {
    setSelectedRecipients((prev) =>
      prev.includes(name) ? prev.filter((r) => r !== name) : [...prev, name]
    );
  };

  const handleCopy = async () => {
    if (!session.shareUrl) return;
    try {
      await navigator.clipboard.writeText(session.shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleNativeShare = async () => {
    if (!session.shareUrl) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'My DAAN Commute Location',
          text: 'Follow my commute location in Mabini, Batangas:',
          url: session.shareUrl,
        });
      } catch {
        // User cancelled native share
      }
    } else {
      handleCopy();
    }
  };

  return (
    <div className="fixed inset-0 z-[700] bg-black/60 backdrop-blur-[2px] flex items-end justify-center animate-backdrop-enter">
      <div className="w-full max-w-[460px] bg-white rounded-t-[28px] max-h-[90dvh] overflow-y-auto pb-[max(1.25rem,env(safe-area-inset-bottom))] animate-sheet-enter">
        {/* iOS Grabber Handle */}
        <div className="pt-2.5 pb-1">
          <div className="w-9 h-[5px] bg-[#D1D1D6] rounded-full mx-auto" />
        </div>
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-2 pb-3 border-b border-[#F0F0F0]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-[#B6FF00] flex items-center justify-center">
              <Radio className="w-4 h-4 text-[#101010]" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#101010]">Live Location Sharing</h2>
              <p className="text-[11px] text-[#858585]">
                {gps.status === 'active'
                  ? 'Using your live browser GPS'
                  : 'Using demo coordinates (Mabini Poblacion)'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sharing sheet"
            className="w-8 h-8 rounded-full bg-[#F5F5F5] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mini Map Preview */}
        <div className="h-[170px] w-full bg-[#EAECE8] relative">
          <DaanMap
            places={places.slice(0, 3)}
            userLocation={currentCoords}
            isGpsLive={gps.status === 'active'}
            showControls={false}
          />
          {session.isActive && (
            <div className="absolute bottom-3 left-3 z-[450] rounded-full bg-[#101010] text-[#B6FF00] px-3 py-1 text-xs font-extrabold flex items-center gap-1.5 shadow-md">
              <span className="w-2 h-2 rounded-full bg-[#B6FF00] animate-pulse" />
              <span>Sharing Active · {session.durationMinutes} min</span>
            </div>
          )}
        </div>

        <div className="px-5 pt-4 space-y-4">
          {!session.isActive ? (
            <>
              {/* Duration Selector */}
              <div>
                <p className="text-xs font-extrabold text-[#101010] mb-2">Sharing Duration</p>
                <div className="grid grid-cols-3 gap-2">
                  {DURATIONS.map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setDuration(mins)}
                      className={`py-2.5 rounded-xl text-xs font-bold border transition-colors ${
                        duration === mins
                          ? 'bg-[#101010] text-[#B6FF00] border-[#101010]'
                          : 'bg-[#F5F5F5] text-[#333333] border-[#E5E5E5]'
                      }`}
                    >
                      {mins === 60 ? '1 hour' : `${mins} mins`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Recipient Selection */}
              <div>
                <p className="text-xs font-extrabold text-[#101010] mb-2 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  <span>Select Recipients (Sample Contacts)</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {SAMPLE_CONTACTS.map((name) => {
                    const active = selectedRecipients.includes(name);
                    return (
                      <button
                        key={name}
                        type="button"
                        onClick={() => toggleRecipient(name)}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                          active
                            ? 'bg-[#B6FF00] text-[#101010] border-[#101010]'
                            : 'bg-[#F5F5F5] text-[#333333] border-[#E5E5E5]'
                        }`}
                      >
                        {name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <Button
                type="button"
                size="lg"
                onClick={() => onStartShare(duration, selectedRecipients)}
                className="w-full font-extrabold"
              >
                <Share2 className="w-4 h-4" />
                <span>Start Sharing Location</span>
              </Button>
            </>
          ) : (
            <>
              <div className="rounded-2xl bg-[#F5F5F5] p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#101010]">Shareable Link</span>
                  <span className="text-[11px] font-semibold text-[#858585]">
                    ID: {session.shareId}
                  </span>
                </div>
                <p className="text-xs font-mono bg-white border border-[#E5E5E5] rounded-xl px-3 py-2 text-[#333333] truncate">
                  {session.shareUrl}
                </p>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-white border border-[#E5E5E5] py-2.5 text-xs font-bold text-[#101010] active:scale-95"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied!' : 'Copy Link'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleNativeShare}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-[#101010] py-2.5 text-xs font-bold text-[#B6FF00] active:scale-95"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Send Link</span>
                  </button>
                </div>
              </div>

              <Button
                type="button"
                variant="secondary"
                size="lg"
                onClick={onStopShare}
                className="w-full text-white font-extrabold"
              >
                <StopCircle className="w-4 h-4 text-[#B6FF00]" />
                <span>Stop Sharing Location</span>
              </Button>
            </>
          )}

          {/* Privacy & Prototype Notice */}
          <div className="rounded-2xl bg-[#F5F5F5] border border-[#EAEAEA] p-3 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-[#101010] shrink-0 mt-0.5" />
            <p className="text-[11px] text-[#555555] leading-relaxed">
              <strong>Privacy & Prototype Note:</strong> Link generation and Web Share work
              natively. Multi-device real-time broadcast requires a backend sync service (e.g.
              WebSockets/Firebase) in production.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
