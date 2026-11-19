import { useEffect, useRef, useState } from 'react';
import { dashboard } from '@/routes';

type QrDetector = {
    detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]>;
};

type QrDetectorConstructor = {
    new (options: { formats: ['qr_code'] }): QrDetector;
    getSupportedFormats(): Promise<string[]>;
};

const cameraFallback =
    'Use your phone’s Camera app to scan the QR code, or enter the invite code above.';

function readInviteCode(value: string): string | null {
    if (!URL.canParse(value)) {
        return null;
    }

    const url = new URL(value);
    const code = url.searchParams.get('invite_code');

    return url.origin === window.location.origin &&
        url.pathname === dashboard.url() &&
        code !== null &&
        /^[a-z0-9]{16}$/i.test(code)
        ? code.toUpperCase()
        : null;
}

export function InviteScanner({ onScan }: { onScan: (code: string) => void }) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const scanHandler = useRef(onScan);
    const [ready, setReady] = useState(false);
    const [message, setMessage] = useState('Waiting for camera access…');

    useEffect(() => {
        scanHandler.current = onScan;
    }, [onScan]);

    useEffect(() => {
        const video = videoRef.current;
        if (!video) {
            return;
        }

        let stopped = false;
        let stream: MediaStream | undefined;
        let timer: number | undefined;

        function stopCamera() {
            window.clearTimeout(timer);
            stream?.getTracks().forEach((track) => track.stop());
        }

        async function startCamera(preview: HTMLVideoElement) {
            const Detector = (
                window as Window & { BarcodeDetector?: QrDetectorConstructor }
            ).BarcodeDetector;

            if (!Detector || !navigator.mediaDevices?.getUserMedia) {
                setMessage(cameraFallback);
                return;
            }

            try {
                const formats = await Detector.getSupportedFormats();
                if (stopped) {
                    return;
                }
                if (!formats.includes('qr_code')) {
                    setMessage(cameraFallback);
                    return;
                }

                const detector = new Detector({ formats: ['qr_code'] });
                stream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: { ideal: 'environment' } },
                    audio: false,
                });
                if (stopped) {
                    stopCamera();
                    return;
                }

                preview.srcObject = stream;
                await preview.play();
                if (stopped) {
                    return;
                }

                setReady(true);
                setMessage('Hold the Barkada QR code in front of the camera.');

                async function scan() {
                    try {
                        const results = await detector.detect(preview);
                        if (stopped) {
                            return;
                        }

                        for (const result of results) {
                            const code = readInviteCode(result.rawValue);
                            if (code) {
                                stopCamera();
                                scanHandler.current(code);
                                return;
                            }
                        }

                        if (results.length > 0) {
                            setMessage(
                                'That QR code isn’t an invite for this app.',
                            );
                        }
                        timer = window.setTimeout(scan, 250);
                    } catch {
                        stopCamera();
                        if (!stopped) {
                            setReady(false);
                            setMessage(cameraFallback);
                        }
                    }
                }

                void scan();
            } catch {
                stopCamera();
                if (!stopped) {
                    setMessage(`The camera couldn’t start. ${cameraFallback}`);
                }
            }
        }

        void startCamera(video);

        return () => {
            stopped = true;
            stopCamera();
            video.srcObject = null;
        };
    }, []);

    return (
        <div className="grid gap-2 rounded-lg border bg-muted/40 p-3">
            <video
                ref={videoRef}
                muted
                playsInline
                aria-hidden="true"
                className={
                    ready
                        ? 'aspect-video w-full rounded-md bg-black object-contain'
                        : 'sr-only'
                }
            />
            <p role="status" className="text-sm text-muted-foreground">
                {message}
            </p>
        </div>
    );
}
