import { useCallback, useEffect, useRef, useState } from "react";

import {
  Alert,
  Button,
  Group,
  Modal,
  PasswordInput,
  Stack,
  Text,
} from "@mantine/core";
import {
  IconCamera,
  IconCircleCheck,
  IconInfoCircle,
} from "@tabler/icons-react";
import toast from "react-hot-toast";

import { useAuthStore } from "@features/Auth/store";
import {
  getFaceTemplatesService,
  saveFaceService,
} from "@features/Profile/PersonalInformation/services";

import {
  advanceFaceLiveness,
  createFaceLivenessSession,
  describeFaceLivenessChallenge,
  type FaceLivenessChallenge,
  type FaceLivenessSession,
  type FaceLandmarkPoint,
} from "@features/Auth/utils/faceLiveness";

import ModalTitle from "@shared/components/common/ModalTitle";

type FaceRecognitionModalProps = {
  opened: boolean;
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
      reject(new Error("Failed to load face recognition library."));
    document.head.appendChild(script);
  });

const parseSavedFaces = (rows: any[] | undefined) => {
  const labeled: { label: string; descriptors: number[][] }[] = [];

  (rows ?? []).forEach((item) => {
    let parsed: any = item?.faceDetails;

    if (typeof parsed === "string") {
      try {
        parsed = JSON.parse(parsed);
      } catch {
        return;
      }
    }

    const entries = Array.isArray(parsed) ? parsed : [parsed];

    entries.forEach((entry: any) => {
      if (entry?.label && Array.isArray(entry.descriptors)) {
        labeled.push({
          label: String(entry.label),
          descriptors: entry.descriptors,
        });
      } else if (
        Array.isArray(entry) &&
        entry.length > 0 &&
        typeof entry[0] === "number"
      ) {
        // Bare descriptor array stored without a label wrapper.
        labeled.push({ label: "", descriptors: [entry] });
      }
    });
  });

  return labeled;
};

const countForUser = (
  labeled: { label: string; descriptors: number[][] }[],
  username?: string | null,
) => {
  if (!username)
    return labeled.reduce((sum, item) => sum + item.descriptors.length, 0);

  const matched = labeled.filter(
    (item) => item.label.toLowerCase() === username.toLowerCase(),
  );

  return matched.reduce((sum, item) => sum + item.descriptors.length, 0);
};

/**
 * Face enrollment/update for the signed-in user (mirrors Blade's
 * mode-0 registration in the faceRecognize view): load models +
 * camera, capture a descriptor on demand, and save it together with
 * any previously saved templates via sp_faceDetails mode 0.
 * Login uses the same enrolled descriptors through the native auth endpoint.
 */
const FaceRecognitionModal = ({
  opened,
  onClose,
}: FaceRecognitionModalProps) => {
  const user = useAuthStore((s) => s.user);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const detectorRef = useRef<any>(null);
  const latestDescriptorRef = useRef<any>(null);
  const frontalDescriptorRef = useRef<any>(null);
  const labeledRef = useRef<{ label: string; descriptors: number[][] }[]>([]);
  const livenessRef = useRef<FaceLivenessSession | null>(null);
  const livenessCompleteRef = useRef(false);
  const processingRef = useRef(false);

  const [status, setStatus] = useState("Loading camera…");
  const [error, setError] = useState<string | null>(null);
  const [faceState, setFaceState] = useState<"none" | "detected" | "aligned">(
    "none",
  );
  const [registeredCount, setRegisteredCount] = useState<number | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [ready, setReady] = useState(false);
  const [livenessStep, setLivenessStep] = useState(0);
  const [livenessChallenges, setLivenessChallenges] = useState<
    FaceLivenessChallenge[]
  >([]);
  const [livenessComplete, setLivenessComplete] = useState(false);

  const faceDetected = faceState !== "none";
  const faceAligned = faceState === "aligned";

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    detectorRef.current = null;
    latestDescriptorRef.current = null;
    frontalDescriptorRef.current = null;
    livenessRef.current = null;
    livenessCompleteRef.current = false;
    processingRef.current = false;
  }, []);

  useEffect(() => {
    if (!opened) return;

    let cancelled = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    const liveness = createFaceLivenessSession();
    livenessRef.current = liveness;
    livenessCompleteRef.current = false;

    (async () => {
      try {
        setError(null);
        setWarning(null);
        setPassword("");
        setFaceState("none");
        setRegisteredCount(null);
        setReady(false);
        setLivenessStep(0);
        setLivenessChallenges(liveness.challenges);
        setLivenessComplete(false);
        setStatus("Loading face recognition models…");

        const faceapi = await loadFaceApi();

        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(MODELS_PATH),
          faceapi.nets.faceLandmark68Net.loadFromUri(MODELS_PATH),
          faceapi.nets.faceRecognitionNet.loadFromUri(MODELS_PATH),
        ]);

        if (cancelled) return;

        setStatus("Loading saved face templates…");
        const templates = await getFaceTemplatesService();
        labeledRef.current = parseSavedFaces(templates.rows);
        setRegisteredCount(countForUser(labeledRef.current, user?.username));

        if (cancelled) return;

        setStatus("Starting camera…");
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 640, height: 480 },
        });
        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        detectorRef.current = faceapi;
        setStatus(
          `Liveness 1 of ${liveness.challenges.length}: ${describeFaceLivenessChallenge(liveness.challenges[0])}.`,
        );
        setReady(true);

        timer = setInterval(async () => {
          const video = videoRef.current;
          const api = detectorRef.current;

          if (!video || !api || cancelled || processingRef.current) return;
          processingRef.current = true;

          try {
            const detection = await api
              .detectSingleFace(
                video,
                new api.TinyFaceDetectorOptions({
                  inputSize: 224,
                  scoreThreshold: 0.55,
                }),
              )
              .withFaceLandmarks()
              .withFaceDescriptor();

            if (!detection) {
              latestDescriptorRef.current = null;
              frontalDescriptorRef.current = null;
              setFaceState("none");
              setStatus("Move your face into the circle.");
              const shouldRestart =
                livenessCompleteRef.current ||
                (livenessRef.current?.challengeIndex ?? 0) > 0 ||
                (livenessRef.current?.openEyeBaseline ?? 0) > 0;
              livenessCompleteRef.current = false;
              setLivenessComplete(false);
              if (shouldRestart) {
                setLivenessStep(0);
                livenessRef.current = createFaceLivenessSession();
                setLivenessChallenges(livenessRef.current.challenges);
              }
            } else {
              const points = detection.landmarks
                .positions as FaceLandmarkPoint[];
              const box = detection.detection.box;
              const centerX = (box.x + box.width / 2) / (video.videoWidth || 1);
              const centerY =
                (box.y + box.height / 2) / (video.videoHeight || 1);
              const widthRatio = box.width / (video.videoWidth || 1);
              const aligned =
                centerX >= 0.35 &&
                centerX <= 0.65 &&
                centerY >= 0.3 &&
                centerY <= 0.75 &&
                widthRatio >= 0.3 &&
                widthRatio <= 0.8;

              setFaceState(aligned ? "aligned" : "detected");
              if (!aligned) {
                setStatus("Center your face inside the circle.");
                latestDescriptorRef.current = null;
                frontalDescriptorRef.current = null;
                if (livenessCompleteRef.current) setLivenessComplete(false);
                livenessCompleteRef.current = false;
                if (
                  livenessRef.current &&
                  (livenessRef.current.challengeIndex > 0 ||
                    livenessRef.current.openEyeBaseline > 0)
                ) {
                  const restart = createFaceLivenessSession();
                  livenessRef.current = restart;
                  setLivenessChallenges(restart.challenges);
                  setLivenessStep(0);
                }
                return;
              }

              const span = Math.abs(points[45].x - points[36].x) || 1;
              const nosePosition =
                (points[30].x - Math.min(points[36].x, points[45].x)) / span;
              latestDescriptorRef.current = detection.descriptor;
              if (nosePosition > 0.43 && nosePosition < 0.57) {
                frontalDescriptorRef.current = detection.descriptor;
              }

              const session = livenessRef.current;
              if (
                session &&
                session.challengeIndex < session.challenges.length
              ) {
                const challenge = session.challenges[session.challengeIndex];
                setStatus(
                  `Liveness ${session.challengeIndex + 1} of ${session.challenges.length}: ${describeFaceLivenessChallenge(challenge)}.`,
                );
                if (advanceFaceLiveness(session, points, true)) {
                  setLivenessStep(session.challengeIndex);
                  if (session.challengeIndex === session.challenges.length) {
                    livenessCompleteRef.current = true;
                    setLivenessComplete(true);
                    setStatus(
                      "Liveness verified — you can capture your face now.",
                    );
                  } else {
                    const next = session.challenges[session.challengeIndex];
                    setStatus(
                      `Liveness ${session.challengeIndex + 1} of ${session.challenges.length}: ${describeFaceLivenessChallenge(next)}.`,
                    );
                  }
                }
              } else {
                livenessCompleteRef.current = true;
                setLivenessComplete(true);
                setStatus("Liveness verified — you can capture your face now.");
              }
            }
          } catch {
            latestDescriptorRef.current = null;
            setFaceState("none");
          } finally {
            processingRef.current = false;
          }
        }, 140);
      } catch (err: any) {
        if (!cancelled) {
          setError(
            err?.message ??
              "Camera access was denied or unavailable. Please allow camera permission and try again.",
          );
          setStatus("");
        }
      }
    })();

    return () => {
      cancelled = true;
      if (timer) clearInterval(timer);
      stopStream();
    };
  }, [opened, stopStream, user?.username]);

  const handleCapture = async () => {
    const faceapi = detectorRef.current;
    const descriptor =
      frontalDescriptorRef.current ?? latestDescriptorRef.current;
    const username = user?.username;

    if (
      !faceapi ||
      !descriptor ||
      !username ||
      saving ||
      !password ||
      !livenessComplete
    )
      return;

    setWarning(null);

    // If templates already exist, the captured face must match one
    // of them before another template is appended; a different
    // person in front of the camera must not enroll as the user.
    // First-time registration (no templates) is allowed for the
    // session holder, mirroring Blade enrollment.
    const ownTemplates = labeledRef.current.filter(
      (item) => item.label.toLowerCase() === username.toLowerCase(),
    );
    const ownDescriptorCount = ownTemplates.reduce(
      (sum, item) => sum + item.descriptors.length,
      0,
    );

    if (ownDescriptorCount > 0) {
      const matcher = new faceapi.FaceMatcher(
        ownTemplates.map(
          (item) =>
            new faceapi.LabeledFaceDescriptors(
              item.label,
              item.descriptors.map((d: number[]) => new Float32Array(d)),
            ),
        ),
        0.6,
      );
      const best = matcher.findBestMatch(descriptor);

      if (best.label === "unknown") {
        const message =
          "This face doesn't match your registered face. Please use the registered user's face to update.";
        setWarning(message);
        toast.error(message);
        return;
      }
    }

    setSaving(true);

    try {
      const existing = labeledRef.current.find(
        (item) => item.label.toLowerCase() === username.toLowerCase(),
      ) ?? {
        label: username,
        descriptors: [] as number[][],
      };

      const merged = [
        ...labeledRef.current.filter(
          (item) => item.label.toLowerCase() !== username.toLowerCase(),
        ),
        {
          label: username,
          descriptors: [
            ...existing.descriptors,
            Array.from(descriptor) as number[],
          ],
        },
      ];

      const result = await saveFaceService(JSON.stringify(merged), password);

      if (Number(result.num) === 0) {
        labeledRef.current = merged;
        setRegisteredCount(countForUser(merged, username));
        toast.success("Face registered successfully.");

        // Verify persistence server-side, then close shortly
        // after so the spinner/success state is visible first.
        try {
          const templates = await getFaceTemplatesService();
          labeledRef.current = parseSavedFaces(templates.rows);
          setRegisteredCount(countForUser(labeledRef.current, username));
        } catch {
          // Keep the optimistic count from the successful save.
        }

        setTimeout(() => onClose(), 900);
      } else {
        toast.error(result.msg || "Failed to save face. Please try again.");
      }
    } catch (error: any) {
      const message =
        error?.response?.data?.errors?.password?.[0] ??
        error?.response?.data?.message ??
        "Failed to save face. Please try again.";

      if (error?.response?.data?.errors?.password) {
        setWarning(message);
      }

      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const handleClose = () => {
    stopStream();
    onClose();
  };

  return (
    <Modal
      title={<ModalTitle title="Scan Face" />}
      opened={opened}
      onClose={handleClose}
      centered
      size="sm"
    >
      <Stack gap="md">
        {registeredCount !== null &&
          (registeredCount > 0 ? (
            <Alert
              color="green"
              variant="light"
              icon={<IconCircleCheck size={16} />}
            >
              Face registered — {registeredCount} capture
              {registeredCount === 1 ? "" : "s"} saved. Capturing again adds
              another template.
            </Alert>
          ) : (
            <Alert
              color="yellow"
              variant="light"
              icon={<IconInfoCircle size={16} />}
            >
              No face registered yet. Align your face in the frame and capture
              to register.
            </Alert>
          ))}

        {warning && (
          <Alert
            color="yellow"
            variant="light"
            icon={<IconInfoCircle size={16} />}
          >
            {warning}
          </Alert>
        )}

        <Text size="lg" fw={700} c="blue" ta="center">
          {faceAligned
            ? livenessComplete
              ? "Liveness verified — you can capture your face now."
              : livenessChallenges[livenessStep]
                ? describeFaceLivenessChallenge(
                    livenessChallenges[livenessStep],
                  )
                : "Preparing liveness check…"
            : status}
        </Text>

        {error ? (
          <Alert color="red" variant="light">
            {error}
          </Alert>
        ) : (
          <>
            <div className="relative mx-auto aspect-square w-full max-w-[320px] overflow-hidden rounded-full bg-black">
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                className="absolute inset-[7%] h-[86%] w-[86%] -scale-x-100 rounded-full object-cover"
              />

              {/* Oval face guide; outside dimmed, turns green when aligned */}
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <svg
                  className="h-[96%] w-[96%] overflow-visible drop-shadow-[0_0_8px_rgba(50,210,255,.8)]"
                  viewBox="0 0 100 100"
                  aria-hidden="true"
                >
                  <ellipse
                    cx="50"
                    cy="50"
                    rx="43"
                    ry="47"
                    fill="none"
                    stroke="rgba(235,245,255,.55)"
                    strokeWidth="2.5"
                  />
                  <ellipse
                    cx="50"
                    cy="50"
                    rx="43"
                    ry="47"
                    fill="none"
                    stroke={
                      livenessComplete
                        ? "#48efa9"
                        : faceAligned
                          ? "#45d8ff"
                          : faceDetected
                            ? "#ffc857"
                            : "#d9e8ff"
                    }
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    pathLength="100"
                    strokeDasharray={`${(livenessStep / Math.max(livenessChallenges.length, 1)) * 100} 100`}
                    transform="rotate(-90 50 50)"
                    style={{ transition: "stroke-dasharray .35s ease" }}
                  />
                </svg>
              </div>
            </div>
            <Group gap="xs" justify="center">
              {livenessChallenges.map((challenge, index) => (
                <Text
                  key={`${challenge}-${index}`}
                  size="xs"
                  fw={livenessStep > index ? 700 : 500}
                  c={
                    livenessStep > index
                      ? "green"
                      : livenessStep === index
                        ? "blue"
                        : "dimmed"
                  }
                >
                  {livenessStep > index ? "✓ " : `${index + 1}. `}
                  {describeFaceLivenessChallenge(challenge)}
                </Text>
              ))}
            </Group>
          </>
        )}

        <PasswordInput
          label="Confirm your password"
          placeholder="Enter your password to save"
          value={password}
          onChange={(e) => setPassword(e.currentTarget.value)}
          disabled={saving}
        />

        <Group justify="center">
          <Button
            variant="filled"
            color="green"
            radius="xl"
            h={64}
            w={64}
            p={0}
            loading={saving}
            disabled={
              !ready || !faceAligned || !livenessComplete || saving || !password
            }
            onClick={handleCapture}
            aria-label="Capture and save face"
          >
            <IconCamera size={28} />
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
};

export default FaceRecognitionModal;
