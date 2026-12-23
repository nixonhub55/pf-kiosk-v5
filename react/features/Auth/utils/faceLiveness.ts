export type FaceLivenessChallenge = "blink" | "turn-left" | "turn-right";
export type FaceLandmarkPoint = { x: number; y: number };

export type FaceLivenessSession = {
  challenges: FaceLivenessChallenge[];
  challengeIndex: number;
  openEyeBaseline: number;
  sawEyesOpen: boolean;
};

const distance = (a: FaceLandmarkPoint, b: FaceLandmarkPoint) =>
  Math.hypot(a.x - b.x, a.y - b.y);

const eyeAspectRatio = (points: FaceLandmarkPoint[], offset: number) => {
  const eye = points.slice(offset, offset + 6);
  if (eye.length !== 6) return 0;
  const width = distance(eye[0], eye[3]);
  if (width <= 0) return 0;
  return (distance(eye[1], eye[5]) + distance(eye[2], eye[4])) / (2 * width);
};

export const createFaceLivenessSession = (): FaceLivenessSession => {
  const challenges: FaceLivenessChallenge[] = [
    "blink",
    "turn-left",
    "turn-right",
  ];
  for (let index = challenges.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [challenges[index], challenges[other]] = [
      challenges[other],
      challenges[index],
    ];
  }
  return {
    challenges,
    challengeIndex: 0,
    openEyeBaseline: 0,
    sawEyesOpen: false,
  };
};

export const describeFaceLivenessChallenge = (
  challenge: FaceLivenessChallenge,
) => {
  if (challenge === "blink") return "Please blink your eyes";
  return `Please turn your face ${challenge === "turn-left" ? "left" : "right"}`;
};

export const advanceFaceLiveness = (
  session: FaceLivenessSession,
  points: FaceLandmarkPoint[],
  mirror = false,
): boolean => {
  const challenge = session.challenges[session.challengeIndex];
  if (!challenge || points.length < 48) return false;

  let passed = false;
  if (challenge === "blink") {
    const eyeRatio =
      (eyeAspectRatio(points, 36) + eyeAspectRatio(points, 42)) / 2;
    if (eyeRatio > session.openEyeBaseline) {
      session.openEyeBaseline = Math.max(session.openEyeBaseline, eyeRatio);
    }
    if (
      session.openEyeBaseline >= 0.14 &&
      eyeRatio >= session.openEyeBaseline * 0.9
    ) {
      session.sawEyesOpen = true;
    } else if (
      session.sawEyesOpen &&
      session.openEyeBaseline >= 0.14 &&
      eyeRatio < session.openEyeBaseline * 0.8
    ) {
      passed = true;
      session.sawEyesOpen = false;
      session.openEyeBaseline = 0;
    }
  } else {
    const eyeA = points[36].x;
    const eyeB = points[45].x;
    const span = Math.abs(eyeB - eyeA);
    if (span > 0) {
      let nosePosition = (points[30].x - Math.min(eyeA, eyeB)) / span;
      if (mirror) nosePosition = 1 - nosePosition;
      passed =
        challenge === "turn-left" ? nosePosition < 0.42 : nosePosition > 0.58;
    }
  }

  if (passed) session.challengeIndex += 1;
  return passed;
};
