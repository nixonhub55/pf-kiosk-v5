import { useEffect, useRef, useState } from 'react';

import { Alert, Button, Group, Modal, Stack, Switch, Text } from '@mantine/core';
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';

type Point = { x: number; y: number; z: number };
type Connection = { start: number; end: number };

const drawGeometry = (canvas: HTMLCanvasElement, points: Point[], time: number, mesh: boolean) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { width, height } = canvas;
    ctx.clearRect(0, 0, width, height);
    const line = (connections: Connection[], color: string, thickness: number) => {
        ctx.beginPath();
        for (const { start, end } of connections) {
            const a = points[start];
            const b = points[end];
            if (!a || !b) continue;
            ctx.moveTo(a.x * width, a.y * height);
            ctx.lineTo(b.x * width, b.y * height);
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = thickness;
        ctx.stroke();
    };
    const scale = width / 640;
    if (mesh) line(FaceLandmarker.FACE_LANDMARKS_TESSELATION, 'rgba(34,211,238,0.48)', scale * 0.8);
    line([
        ...FaceLandmarker.FACE_LANDMARKS_FACE_OVAL,
        ...FaceLandmarker.FACE_LANDMARKS_LEFT_EYE,
        ...FaceLandmarker.FACE_LANDMARKS_RIGHT_EYE,
        ...FaceLandmarker.FACE_LANDMARKS_LIPS,
        ...FaceLandmarker.FACE_LANDMARKS_LEFT_EYEBROW,
        ...FaceLandmarker.FACE_LANDMARKS_RIGHT_EYEBROW,
        ...[[168, 6], [6, 197], [197, 195], [195, 5], [5, 4], [4, 1],
            [1, 19], [19, 94], [94, 2], [2, 97], [97, 98], [98, 129],
            [2, 326], [326, 327], [327, 358]].map(([start, end]) => ({ start, end })),
    ], '#67e8f9', scale * 1.8);
    ctx.fillStyle = '#e0faff';
    for (const index of [1, 10, 33, 61, 152, 199, 263, 291, 468, 473]) {
        const point = points[index];
        if (!point) continue;
        ctx.beginPath();
        ctx.arc(point.x * width, point.y * height, 2.4 * scale, 0, Math.PI * 2);
        ctx.fill();
    }
    const xs = points.map((point) => point.x * width);
    const ys = points.map((point) => point.y * height);
    const left = Math.min(...xs);
    const right = Math.max(...xs);
    const top = Math.min(...ys);
    const bottom = Math.max(...ys);
    const corner = 14 * scale;
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2 * scale;
    ctx.beginPath();
    for (const [x, y, dx, dy] of [
        [left, top, 1, 1], [right, top, -1, 1],
        [left, bottom, 1, -1], [right, bottom, -1, -1],
    ]) {
        ctx.moveTo(x + dx * corner, y);
        ctx.lineTo(x, y);
        ctx.lineTo(x, y + dy * corner);
    }
    ctx.stroke();
    const scan = top + ((time / 1800) % 1) * (bottom - top);
    ctx.beginPath();
    ctx.moveTo(left, scan);
    ctx.lineTo(right, scan);
    ctx.strokeStyle = 'rgba(103,232,249,0.65)';
    ctx.stroke();
};

const FaceGeometryModal = ({ opened, onClose }: { opened: boolean; onClose: () => void }) => {
    const video = useRef<HTMLVideoElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    const [running, setRunning] = useState(false);
    const [mesh, setMesh] = useState(true);
    const meshRef = useRef(mesh);
    const [status, setStatus] = useState('Camera is off');
    const [error, setError] = useState('');

    useEffect(() => { meshRef.current = mesh; }, [mesh]);
    useEffect(() => {
        if (!opened) setRunning(false);
    }, [opened]);

    useEffect(() => {
        if (!opened || !running) return;
        let cancelled = false;
        let frame = 0;
        let stream: MediaStream | undefined;
        let detector: FaceLandmarker | undefined;
        let previousTime = -1;
        let faceVisible = false;
        const start = async () => {
            try {
                setError('');
                setStatus('Loading camera and landmarks…');
                if (!navigator.mediaDevices?.getUserMedia) {
                    throw new Error('Camera access requires HTTPS or localhost.');
                }
                stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
                if (cancelled) { stream.getTracks().forEach((track) => track.stop()); return; }
                const element = video.current;
                if (!element) return;
                element.srcObject = stream;
                await element.play();
                const base = import.meta.env.BASE_URL + 'face-geometry/';
                const files = await FilesetResolver.forVisionTasks(base + 'wasm');
                detector = await FaceLandmarker.createFromOptions(files, {
                    baseOptions: { modelAssetPath: base + 'face_landmarker.task' },
                    runningMode: 'VIDEO',
                    numFaces: 1,
                });
                if (cancelled) { detector.close(); detector = undefined; return; }
                const tick = (time: number) => {
                    if (cancelled || !detector || !canvas.current) return;
                    const surface = canvas.current;
                    if (element.readyState >= 2 && element.currentTime !== previousTime) {
                        previousTime = element.currentTime;
                        if (surface.width !== element.videoWidth || surface.height !== element.videoHeight) {
                            surface.width = element.videoWidth;
                            surface.height = element.videoHeight;
                        }
                        const result = detector.detectForVideo(element, time);
                        const points = result.faceLandmarks[0];
                        if (points?.length) drawGeometry(surface, points, time, meshRef.current);
                        else surface.getContext('2d')?.clearRect(0, 0, surface.width, surface.height);
                        if (Boolean(points?.length) !== faceVisible) {
                            faceVisible = Boolean(points?.length);
                            setStatus(faceVisible ? 'Face landmarks detected' : 'Looking for a face');
                        }
                    }
                    frame = requestAnimationFrame(tick);
                };
                setStatus('Looking for a face');
                frame = requestAnimationFrame(tick);
            } catch (cause) {
                if (cancelled) return;
                stream?.getTracks().forEach((track) => track.stop());
                detector?.close();
                detector = undefined;
                setError(cause instanceof Error ? cause.message : 'Could not start the camera.');
                setStatus('Camera is off');
                setRunning(false);
            }
        };
        void start();
        return () => {
            cancelled = true;
            cancelAnimationFrame(frame);
            stream?.getTracks().forEach((track) => track.stop());
            detector?.close();
            if (video.current) video.current.srcObject = null;
            canvas.current?.getContext('2d')?.clearRect(0, 0, canvas.current.width, canvas.current.height);
        };
    }, [opened, running]);

    const close = () => { setRunning(false); setError(''); setStatus('Camera is off'); onClose(); };
    return (
        <Modal opened={opened} onClose={close} title="Face geometry preview" size="lg">
            <Stack>
                <Text size="sm" c="dimmed">Live facial contours and mesh are processed in your browser. No identity matching or recording is performed.</Text>
                {error && <Alert color="red">{error}</Alert>}
                <div style={{ position: 'relative', background: '#08131e', borderRadius: 12, overflow: 'hidden', minHeight: 180 }}>
                    <video ref={video} muted playsInline style={{ display: running ? 'block' : 'none', width: '100%', transform: 'scaleX(-1)' }} />
                    <canvas ref={canvas} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', transform: 'scaleX(-1)', pointerEvents: 'none' }} />
                </div>
                <Text size="sm" role="status">{running ? status : 'Camera is off'}</Text>
                <Switch label="Show detailed mesh" checked={mesh} onChange={(event) => setMesh(event.currentTarget.checked)} />
                <Group>
                    <Button color={running ? 'red' : 'blue'} onClick={() => {
                        setError('');
                        setStatus('Camera is off');
                        setRunning(!running);
                    }}>{running ? 'Stop camera' : 'Start camera'}</Button>
                </Group>
            </Stack>
        </Modal>
    );
};

export default FaceGeometryModal;
