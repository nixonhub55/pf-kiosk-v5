import { useEffect, useRef, useState } from "react";

import { Alert, Group, Modal, Stack, Text } from "@mantine/core";

import {
  advanceFaceLiveness,
  createFaceLivenessSession,
  describeFaceLivenessChallenge,
  type FaceLivenessChallenge,
  type FaceLivenessSession,
  type FaceLandmarkPoint,
} from "@features/Auth/utils/faceLiveness";

type LoginFaceModalProps = {
  opened: boolean;
  loading: boolean;
  onAuthenticate: (descriptor: number[]) => Promise<void>;
  onClose: () => void;
};

const FACE_API_SCRIPT = `${import.meta.env.BASE_URL}admin/js/face-api.min.js`;
const MODELS_PATH = `${import.meta.env.BASE_URL}models`;
const loadFaceApi = (): Promise<any> =>
  new Promise((resolve, reject) => {
    const win = window as any;
    if (win.faceapi?.nets) {
      resolve(win.faceapi);
      return;
    }
    const script = document.createElement("script");
    script.src = FACE_API_SCRIPT;
    script.onload = () => {
      if (!win.faceapi?.nets) {
        reject(
          new Error(
            "The face recognition library loaded without its faceapi runtime.",
          ),
        );
        return;
      }
      resolve(win.faceapi);
    };
    script.onerror = () =>
      reject(new Error("Could not load the face recognition library."));
    document.head.appendChild(script);
  });

const LoginFaceModal = ({
  opened,
  loading,
  onAuthenticate,
  onClose,
}: LoginFaceModalProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const onAuthenticateRef = useRef(onAuthenticate);
  const streamRef = useRef<MediaStream | null>(null);
  const detectorRef = useRef<any>(null);
  const liveDescriptorRef = useRef<Float32Array | null>(null);
  const livenessRef = useRef<FaceLivenessSession | null>(null);
  const processingRef = useRef(false);
  const authStartedRef = useRef(false);
  const [status, setStatus] = useState("Preparing camera…");
  const [error, setError] = useState("");
  const [aligned, setAligned] = useState(false);
  const [step, setStep] = useState(0);
  const [challenges, setChallenges] = useState<FaceLivenessChallenge[]>([]);
  onAuthenticateRef.current = onAuthenticate;

  useEffect(() => {
    if (!opened) return undefined;
    let cancelled = false;
    let timer: ReturnType<typeof setInterval> | undefined;

    const stopCamera = () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      detectorRef.current = null;
      liveDescriptorRef.current = null;
    };

    const restartLiveness = () => {
      const next = createFaceLivenessSession();
      livenessRef.current = next;
      liveDescriptorRef.current = null;
      setChallenges(next.challenges);
      setStep(0);
    };

    const liveness = createFaceLivenessSession();
    livenessRef.current = liveness;
    setChallenges(liveness.challenges);
    setStep(0);
    processingRef.current = false;
    authStartedRef.current = false;

    void (async () => {
      try {
        setError("");
        setAligned(false);
        setStep(0);
        setStatus("Loading face recognition models…");
        const faceapi = await loadFaceApi();
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(MODELS_PATH),
          faceapi.nets.faceLandmark68Net.loadFromUri(MODELS_PATH),
          faceapi.nets.faceRecognitionNet.loadFromUri(MODELS_PATH),
        ]);
        if (cancelled) return;

        setStatus("Starting camera…");
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 640, height: 480 },
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        detectorRef.current = faceapi;
        setStatus("Center your face inside the guide.");

        timer = setInterval(async () => {
          const video = videoRef.current;
          if (
            !video ||
            !detectorRef.current ||
            cancelled ||
            processingRef.current ||
            authStartedRef.current
          )
            return;
          processingRef.current = true;
          try {
            const detection = await detectorRef.current
              .detectSingleFace(
                video,
                new detectorRef.current.TinyFaceDetectorOptions({
                  inputSize: 224,
                  scoreThreshold: 0.55,
                }),
              )
              .withFaceLandmarks()
              .withFaceDescriptor();
            if (!detection) {
              setAligned(false);
              setStatus("Center one face inside the guide.");
              if (
                livenessRef.current &&
                (livenessRef.current.challengeIndex > 0 ||
                  livenessRef.current.openEyeBaseline > 0)
              ) {
                restartLiveness();
              }
              return;
            }

            const points = detection.landmarks.positions as FaceLandmarkPoint[];
            const box = detection.detection.box;
            const width = video.videoWidth || 640;
            const height = video.videoHeight || 480;
            const centerX = (box.x + box.width / 2) / width;
            const centerY = (box.y + box.height / 2) / height;
            const widthRatio = box.width / width;
            const isAligned =
              centerX >= 0.32 &&
              centerX <= 0.68 &&
              centerY >= 0.28 &&
              centerY <= 0.74 &&
              widthRatio >= 0.28 &&
              widthRatio <= 0.78;
            setAligned(isAligned);
            if (!isAligned) {
              setStatus("Move closer and center your face inside the guide.");
              if (
                livenessRef.current &&
                (livenessRef.current.challengeIndex > 0 ||
                  livenessRef.current.openEyeBaseline > 0)
              ) {
                restartLiveness();
              }
              return;
            }

            const eyeSpan = Math.abs(points[45].x - points[36].x) || 1;
            const nosePosition =
              (points[30].x - Math.min(points[36].x, points[45].x)) / eyeSpan;
            if (nosePosition > 0.43 && nosePosition < 0.57)
              liveDescriptorRef.current = detection.descriptor;
            const session = livenessRef.current;
            if (session && session.challengeIndex < session.challenges.length) {
              const challenge = session.challenges[session.challengeIndex];
              setStatus(
                `Liveness ${session.challengeIndex + 1} of ${session.challenges.length}: ${describeFaceLivenessChallenge(challenge)}.`,
              );
              if (advanceFaceLiveness(session, points)) {
                setStep(session.challengeIndex);
                if (session.challengeIndex === session.challenges.length) {
                  authStartedRef.current = true;
                  const descriptor =
                    liveDescriptorRef.current ?? detection.descriptor;
                  setStatus("Liveness verified. Signing you in…");
                  void onAuthenticateRef
                    .current(Array.from(descriptor))
                    .catch((authError: any) => {
                      authStartedRef.current = false;
                      livenessRef.current = createFaceLivenessSession();
                      setChallenges(livenessRef.current.challenges);
                      if (!cancelled) {
                        setStep(0);
                        setStatus(
                          authError?.message ??
                            "Face sign-in failed. Complete the new liveness steps to retry.",
                        );
                      }
                    });
                } else {
                  const next = session.challenges[session.challengeIndex];
                  setStatus(
                    `Liveness ${session.challengeIndex + 1} of ${session.challenges.length}: ${describeFaceLivenessChallenge(next)}.`,
                  );
                }
              }
            } else {
              setStep(session?.challengeIndex ?? 0);
              setStatus("Liveness verified. Signing you in…");
            }
          } catch {
            setAligned(false);
            setStatus(
              "Could not read the face geometry. Adjust the lighting and try again.",
            );
          } finally {
            processingRef.current = false;
          }
        }, 140);
      } catch (cameraError: any) {
        if (!cancelled) {
          setError(
            cameraError?.message ??
              "Camera access is unavailable. Allow camera access and try again.",
          );
          setStatus("");
        }
      }
    })();

    return () => {
      cancelled = true;
      if (timer) clearInterval(timer);
      stopCamera();
    };
  }, [opened]);

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title="Scan Face"
      centered
      size="sm"
    >
      <Stack gap="lg" align="center">
        {error && <Alert color="red">{error}</Alert>}
        <Text size="lg" fw={700} c="blue" ta="center">
          {aligned
            ? challenges[step]
              ? describeFaceLivenessChallenge(challenges[step])
              : "Face verified. Signing you in…"
            : status}
        </Text>
        <div className="relative h-64 w-64 max-w-full sm:h-72 sm:w-72">
          <video
            ref={videoRef}
            muted
            playsInline
            className="absolute inset-[7%] h-[86%] w-[86%] rounded-full bg-black object-cover"
          />
          <svg
            className="absolute inset-0 h-full w-full"
            viewBox="0 0 100 100"
            aria-hidden="true"
          >
            <circle
              cx="50"
              cy="50"
              r="46"
              fill="none"
              stroke="rgba(80,175,235,.28)"
              strokeWidth="3"
            />
            <circle
              cx="50"
              cy="50"
              r="46"
              fill="none"
              stroke={step === challenges.length ? "#35bf85" : "#38a8f5"}
              strokeWidth="3.5"
              strokeLinecap="round"
              pathLength={100}
              strokeDasharray={`${(step / Math.max(challenges.length, 1)) * 100} 100`}
              transform="rotate(-90 50 50)"
              style={{
                filter: "drop-shadow(0 0 5px rgba(56,168,245,.55))",
                transition: "stroke-dasharray .35s ease",
              }}
            />
          </svg>
        </div>
        <Group gap="xs" justify="center">
          {challenges.map((challenge, index) => {
            const label = describeFaceLivenessChallenge(challenge);
            return (
              <Text
                key={label}
                size="xs"
                fw={step > index ? 700 : 500}
                c={step > index ? "green" : step === index ? "blue" : "dimmed"}
              >
                {step > index ? "✓ " : `${index + 1}. `}
                {label}
              </Text>
            );
          })}
        </Group>
        {!aligned && (
          <Text size="sm" ta="center" c="dimmed">
            Move into the circle and face the camera.
          </Text>
        )}
        {loading && (
          <Text size="sm" ta="center" c="blue">
            Completing secure sign-in…
          </Text>
        )}
      </Stack>
    </Modal>
  );
};

export default LoginFaceModal;
