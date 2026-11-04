import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Camera, 
  X, 
  RefreshCw, 
  Check, 
  RotateCcw, 
  AlertTriangle, 
  Sparkles,
  Smartphone
} from 'lucide-react';
import { soundEffects } from '../utils/audio';

interface CameraCaptureModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (file: File, previewUrl: string) => void;
  onFallbackToNative: () => void;
}

export const CameraCaptureModal: React.FC<CameraCaptureModalProps> = ({
  isOpen,
  onClose,
  onCapture,
  onFallbackToNative
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [isStarting, setIsStarting] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);
  const [capturedPreview, setCapturedPreview] = useState<string | null>(null);
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);

  // Stop current active media stream tracks
  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        track.stop();
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  // Start camera stream
  const startCamera = useCallback(async (mode: 'environment' | 'user') => {
    setIsStarting(true);
    setErrorMessage(null);
    stopStream();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setErrorMessage(
        'Peramban Anda belum mendukung akses kamera langsung (getUserMedia). Silakan gunakan pemilih berkas kamera bawaan ponsel.'
      );
      setIsStarting(false);
      return;
    }

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1920 },
            height: { ideal: 1080 }
          },
          audio: false
        });
      } catch {
        // Fallback: If ideal facingMode constraint fails (e.g. laptop webcam with only single user camera), request generic video
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false
        });
      }

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      // Check if multiple camera devices exist
      if (navigator.mediaDevices.enumerateDevices) {
        try {
          const devices = await navigator.mediaDevices.enumerateDevices();
          const videoDevices = devices.filter((d) => d.kind === 'videoinput');
          setHasMultipleCameras(videoDevices.length > 1);
        } catch {
          setHasMultipleCameras(false);
        }
      }
    } catch (err: unknown) {
      console.error('Error activating camera:', err);
      const errorObj = err as { name?: string; message?: string };
      if (errorObj?.name === 'NotAllowedError' || errorObj?.name === 'PermissionDeniedError') {
        setErrorMessage(
          'Izin akses kamera belum diberikan. Mohon izinkan izin kamera di pengaturan browser Anda (klik ikon gembok di sebelah URL bar).'
        );
      } else if (errorObj?.name === 'NotFoundError' || errorObj?.name === 'DevicesNotFoundError') {
        setErrorMessage('Tidak ditemukan perangkat kamera fisik yang aktif pada perangkat Anda.');
      } else if (errorObj?.name === 'NotReadableError' || errorObj?.name === 'TrackStartError') {
        setErrorMessage('Kamera sedang digunakan oleh aplikasi lain. Tutup aplikasi tersebut dan coba lagi.');
      } else {
        setErrorMessage(errorObj?.message || 'Gagal menyalakan kamera. Silakan gunakan pemilih kamera bawaan.');
      }
    } finally {
      setIsStarting(false);
    }
  }, [stopStream]);

  // Lifecycle when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setCapturedPreview(null);
      setCapturedBlob(null);
      startCamera(facingMode);
    } else {
      stopStream();
    }

    return () => {
      stopStream();
    };
  }, [isOpen, facingMode, startCamera, stopStream]);

  // Handle Switch Camera (Front <-> Rear)
  const handleToggleFacingMode = () => {
    const nextMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextMode);
  };

  // Handle Capture Action
  const handleTakeSnapshot = () => {
    if (!videoRef.current || isCapturing) return;

    setIsCapturing(true);
    soundEffects.playCameraShutter();

    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      setIsCapturing(false);
      return;
    }

    // Mirror horizontal if using front/user facing mode
    if (facingMode === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        setIsCapturing(false);
        if (!blob) return;
        const previewUrl = URL.createObjectURL(blob);
        setCapturedBlob(blob);
        setCapturedPreview(previewUrl);
        stopStream();
      },
      'image/jpeg',
      0.9
    );
  };

  // Handle Retake
  const handleRetake = () => {
    if (capturedPreview) {
      URL.revokeObjectURL(capturedPreview);
    }
    setCapturedPreview(null);
    setCapturedBlob(null);
    startCamera(facingMode);
  };

  // Handle Accept / Confirm
  const handleConfirmPhoto = () => {
    if (!capturedBlob || !capturedPreview) return;
    const filename = `foto-bukti-${Date.now()}.jpg`;
    const file = new File([capturedBlob], filename, {
      type: 'image/jpeg',
      lastModified: Date.now()
    });
    onCapture(file, capturedPreview);
    onClose();
  };

  // Close and cleanup
  const handleCloseModal = () => {
    if (capturedPreview) {
      URL.revokeObjectURL(capturedPreview);
    }
    stopStream();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-4 animate-fade-in">
      <div className="relative w-full max-w-lg bg-slate-900 rounded-3xl overflow-hidden border border-slate-700/80 shadow-2xl flex flex-col max-h-[90vh]">
        
        {/* Header Bar */}
        <div className="flex items-center justify-between px-5 py-4 bg-slate-950/80 border-b border-slate-800 text-white z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-600/30 text-blue-400 flex items-center justify-center border border-blue-500/30">
              <Camera className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white leading-tight">
                {capturedPreview ? 'Tinjau Foto Bukti' : 'Kamera Bukti Kejadian'}
              </h3>
              <p className="text-[11px] text-slate-400">
                {capturedPreview ? 'Pastikan foto terlihat jelas dan tajam' : 'Arahkan lensa ke objek atau lokasi kejadian'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCloseModal}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition"
            aria-label="Tutup Kamera"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Viewfinder / Video Canvas Area */}
        <div className="relative flex-1 bg-black flex items-center justify-center min-h-[320px] sm:min-h-[380px] overflow-hidden">
          
          {/* Flash Effect on Capture */}
          {isCapturing && (
            <div className="absolute inset-0 bg-white z-30 animate-ping opacity-75 pointer-events-none" />
          )}

          {/* 1. Live Stream View */}
          {!capturedPreview && (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover transition-opacity duration-300 ${
                  facingMode === 'user' ? 'scale-x-[-1]' : ''
                } ${isStarting || errorMessage ? 'opacity-0' : 'opacity-100'}`}
              />

              {/* Viewfinder Grid Overlay */}
              {!isStarting && !errorMessage && (
                <div className="absolute inset-6 pointer-events-none border border-white/20 rounded-2xl flex flex-col justify-between p-4">
                  <div className="flex justify-between items-start">
                    <div className="w-6 h-6 border-t-2 border-l-2 border-amber-400 rounded-tl-lg" />
                    <div className="w-6 h-6 border-t-2 border-r-2 border-amber-400 rounded-tr-lg" />
                  </div>
                  <div className="text-center">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-black/60 backdrop-blur-md rounded-full text-[11px] text-slate-200 border border-white/20 font-medium">
                      <Sparkles className="w-3 h-3 text-amber-400" />
                      Posisikan bukti di dalam bingkai
                    </span>
                  </div>
                  <div className="flex justify-between items-end">
                    <div className="w-6 h-6 border-b-2 border-l-2 border-amber-400 rounded-bl-lg" />
                    <div className="w-6 h-6 border-b-2 border-r-2 border-amber-400 rounded-br-lg" />
                  </div>
                </div>
              )}
            </>
          )}

          {/* 2. Captured Photo Preview View */}
          {capturedPreview && (
            <div className="relative w-full h-full flex items-center justify-center">
              <img
                src={capturedPreview}
                alt="Pratinjau Hasil Jepretan"
                className="w-full h-full object-contain max-h-[55vh]"
              />
            </div>
          )}

          {/* Loading Indicator */}
          {isStarting && !errorMessage && !capturedPreview && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950 text-white z-20">
              <div className="w-10 h-10 border-3 border-blue-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs font-semibold text-slate-300">Menghubungkan ke sensor kamera...</p>
              <p className="text-[10px] text-slate-500">Mohon berikan izin kamera pada browser Anda jika diminta.</p>
            </div>
          )}

          {/* Error Message & Native Fallback Box */}
          {errorMessage && !capturedPreview && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-slate-950 text-white z-20">
              <div className="w-14 h-14 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center mb-3 border border-amber-500/30">
                <AlertTriangle className="w-7 h-7" />
              </div>
              <h4 className="text-sm font-bold text-slate-200 mb-1">Kamera Belum Dapat Diakses</h4>
              <p className="text-xs text-slate-400 max-w-sm mb-5 leading-relaxed">
                {errorMessage}
              </p>
              <div className="flex flex-col sm:flex-row gap-2.5 w-full max-w-xs">
                <button
                  type="button"
                  onClick={() => startCamera(facingMode)}
                  className="flex-1 py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold transition flex items-center justify-center gap-2 border border-slate-700"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Coba Lagi</span>
                </button>
                <button
                  type="button"
                  onClick={onFallbackToNative}
                  className="flex-1 py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-md shadow-blue-600/30"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Kamera Bawaan</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Control Bar */}
        <div className="p-4 sm:p-5 bg-slate-950 border-t border-slate-800 flex items-center justify-between gap-3 z-10">
          {!capturedPreview ? (
            /* Live Shooting Controls */
            <div className="w-full flex items-center justify-between">
              {/* Left: Switch Camera (if multiple available) */}
              <div className="w-16">
                {hasMultipleCameras && (
                  <button
                    type="button"
                    onClick={handleToggleFacingMode}
                    className="p-3 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-2xl transition border border-slate-700 flex items-center justify-center"
                    title={facingMode === 'environment' ? 'Ganti ke Kamera Depan' : 'Ganti ke Kamera Belakang'}
                  >
                    <RefreshCw className="w-5 h-5" />
                  </button>
                )}
              </div>

              {/* Center: Big Shutter Button */}
              <div className="flex justify-center flex-1">
                <button
                  type="button"
                  disabled={isStarting || !!errorMessage}
                  onClick={handleTakeSnapshot}
                  className="w-16 h-16 sm:w-18 sm:h-18 rounded-full border-4 border-white/80 p-1 flex items-center justify-center transition-all hover:scale-105 active:scale-95 disabled:opacity-40 disabled:hover:scale-100 shadow-lg shadow-white/10 group cursor-pointer"
                  title="Jepret Foto"
                  aria-label="Jepret Foto"
                >
                  <div className="w-full h-full rounded-full bg-white group-hover:bg-blue-100 transition-colors shadow-inner" />
                </button>
              </div>

              {/* Right: Fallback to Native Picker */}
              <div className="w-16 flex justify-end">
                <button
                  type="button"
                  onClick={onFallbackToNative}
                  className="p-3 text-slate-400 hover:text-white hover:bg-slate-800 rounded-2xl transition"
                  title="Buka pemilih berkas / kamera native sistem"
                >
                  <Smartphone className="w-5 h-5" />
                </button>
              </div>
            </div>
          ) : (
            /* Review Photo Controls */
            <div className="w-full flex items-center gap-3">
              <button
                type="button"
                onClick={handleRetake}
                className="flex-1 py-3 px-4 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-2xl text-xs sm:text-sm font-semibold transition flex items-center justify-center gap-2 border border-slate-700"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Foto Ulang</span>
              </button>
              <button
                type="button"
                onClick={handleConfirmPhoto}
                className="flex-1 py-3 px-4 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-2xl text-xs sm:text-sm font-bold shadow-lg shadow-emerald-900/30 transition flex items-center justify-center gap-2 border border-emerald-400/30"
              >
                <Check className="w-4 h-4" />
                <span>Gunakan Foto Ini</span>
              </button>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
