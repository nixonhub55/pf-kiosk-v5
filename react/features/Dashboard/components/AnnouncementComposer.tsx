import { type PointerEvent as ReactPointerEvent,useEffect, useRef, useState } from 'react';

import { Alert, Button, Divider, Group, Menu, Modal, MultiSelect, Paper, Select, Slider, Stack, Tabs, Text, TextInput, Title, Tooltip } from '@mantine/core';
import {
    IconAlignCenter, IconAlignLeft, IconAlignRight, IconArrowLeft, IconBold, IconCircleCheck, IconEraser,
    IconItalic, IconLink, IconList, IconListNumbers, IconPhoto, IconStrikethrough, IconSubscript, IconSuperscript,
    IconTable, IconUnderline,
} from '@tabler/icons-react';
import DOMPurify from 'dompurify';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

import api from '@app/apiClient';

import { useDashboardCards } from '@features/Dashboard/hooks/useDashboardCards';
import { useDashboardAnnouncementsStore } from '@features/Dashboard/store/announcements.store';

type Option = { value: string; label: string };
type LayoutName = 'blank' | 'memo' | 'notice' | 'bulletin';
type PageSize = 'a4' | 'letter';
type Orientation = 'portrait' | 'landscape';
type ImageSelectionRect = { left: number; top: number; width: number; height: number };
type ResizeHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

const layouts: { value: LayoutName; label: string; description: string; html: string }[] = [
    { value: 'blank', label: 'Blank page', description: 'Start with a clean page.', html: '' },
    { value: 'memo', label: 'Memo', description: 'A simple internal memo with To, From, Date, and Subject fields.',
        html: '<h1 style="text-align:center">MEMORANDUM</h1><p><strong>TO:</strong> Recipient or team</p><p><strong>FROM:</strong> Your department</p><p><strong>DATE:</strong> Date</p><p><strong>SUBJECT:</strong> Memo subject</p><hr><p>Write the memo details here.</p>' },
    { value: 'notice', label: 'Notice', description: 'A clear, centered notice for employees.',
        html: '<h1 style="text-align:center">NOTICE</h1><p style="text-align:center"><strong>Important information for employees</strong></p><hr><p>Write the notice here.</p><p><strong>Effective date:</strong> Add date</p>' },
    { value: 'bulletin', label: 'Announcement bulletin', description: 'A heading and structured sections for an update.',
        html: '<h1 style="text-align:center">ANNOUNCEMENT</h1><p style="text-align:center">Add a short introduction for this update.</p><hr><h2>Details</h2><ul><li>Add the first important detail.</li><li>Add another detail.</li></ul><p>Thank you.</p>' },
];

const sanitizeAnnouncementHtml = (html: string): string => DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ['a', 'b', 'blockquote', 'br', 'div', 'em', 'h1', 'h2', 'h3', 'hr', 'i', 'img', 'li', 'ol', 'p',
        's', 'span', 'strike', 'strong', 'table', 'tbody', 'td', 'th', 'thead', 'tr', 'u'],
    ALLOWED_ATTR: ['alt', 'height', 'href', 'src', 'style', 'width'],
});

const AnnouncementComposer = () => {
    const navigate = useNavigate();
    const { approver } = useDashboardCards();
    const [department, setDepartment] = useState('');
    const [departments, setDepartments] = useState<Option[]>([]);
    const [recipients, setRecipients] = useState<Option[]>([]);
    const [selected, setSelected] = useState<string[]>([]);
    const [subject, setSubject] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [busy, setBusy] = useState(false);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [layout, setLayout] = useState<LayoutName>('blank');
    const [pageSize, setPageSize] = useState<PageSize>('a4');
    const [orientation, setOrientation] = useState<Orientation>('portrait');
    const [tableBorder, setTableBorder] = useState('grid');
    const [imageLayout, setImageLayout] = useState('inline');
    const [imageWidth, setImageWidth] = useState(320);
    const [imageSelected, setImageSelected] = useState(false);
    const [imageRect, setImageRect] = useState<ImageSelectionRect | null>(null);
    const editorRef = useRef<HTMLDivElement>(null);
    const selectionLayerRef = useRef<HTMLDivElement>(null);
    const selectedImageRef = useRef<HTMLImageElement | null>(null);
    const fileRef = useRef<HTMLInputElement>(null);
    const imageRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const abort = new AbortController();
        setLoading(true);
        setError('');
        api.get<{ departments: Option[]; recipients: Option[] }>('/api/dashboard/announcements/recipients', {
            params: { department }, signal: abort.signal,
        }).then(({ data }) => {
            setDepartments(data.departments);
            setRecipients([...new Map(data.recipients.map((recipient) => [recipient.value, recipient])).values()]);
        }).catch(() => {
            if (!abort.signal.aborted) setError('Could not load announcement recipients.');
        }).finally(() => {
            if (!abort.signal.aborted) setLoading(false);
        });
        return () => abort.abort();
    }, [department]);

    useEffect(() => {
        if (editorRef.current && editorRef.current.innerHTML !== message) editorRef.current.innerHTML = message;
    }, [message]);

    const applyCommand = (command: string, value?: string) => {
        editorRef.current?.focus();
        if (['fontName', 'fontSize', 'foreColor', 'hiliteColor'].includes(command)) {
            document.execCommand('styleWithCSS', false, 'true');
        }
        document.execCommand(command, false, value);
        if (editorRef.current) setMessage(editorRef.current.innerHTML);
    };

    const updateImageSelectionRect = () => {
        const image = selectedImageRef.current;
        const layer = selectionLayerRef.current;
        if (!image || !layer) {
            setImageRect(null);
            return;
        }
        const imageBounds = image.getBoundingClientRect();
        const layerBounds = layer.getBoundingClientRect();
        setImageRect({
            left: imageBounds.left - layerBounds.left,
            top: imageBounds.top - layerBounds.top,
            width: imageBounds.width,
            height: imageBounds.height,
        });
    };

    const beginImageResize = (event: ReactPointerEvent<HTMLSpanElement>, handle: ResizeHandle) => {
        event.preventDefault();
        event.stopPropagation();
        const image = selectedImageRef.current;
        if (!image) return;

        const startX = event.clientX;
        const startY = event.clientY;
        const startBounds = image.getBoundingClientRect();
        const startWidth = startBounds.width;
        const startHeight = startBounds.height;
        const startLeft = Number.parseFloat(image.style.left) || 0;
        const startTop = Number.parseFloat(image.style.top) || 0;
        const isAbsolute = image.style.position === 'absolute';
        const isCorner = handle.length === 2;

        const onPointerMove = (moveEvent: PointerEvent) => {
            const deltaX = moveEvent.clientX - startX;
            const deltaY = moveEvent.clientY - startY;
            let width = startWidth;
            let height = startHeight;

            if (isCorner) {
                const horizontalScale = (startWidth + (handle.includes('e') ? deltaX : -deltaX)) / startWidth;
                const verticalScale = (startHeight + (handle.includes('s') ? deltaY : -deltaY)) / startHeight;
                const scale = Math.max(0.15, Math.abs(horizontalScale - 1) > Math.abs(verticalScale - 1)
                    ? horizontalScale : verticalScale);
                width = startWidth * scale;
                height = startHeight * scale;
            } else if (handle === 'e' || handle === 'w') {
                width = startWidth + (handle === 'e' ? deltaX : -deltaX);
            } else {
                height = startHeight + (handle === 's' ? deltaY : -deltaY);
            }

            width = Math.max(40, Math.min(1200, Math.round(width)));
            height = Math.max(40, Math.min(1200, Math.round(height)));
            image.style.width = `${width}px`;
            image.style.height = `${height}px`;
            if (handle === 'e' || handle === 'w') image.style.height = 'auto';
            image.style.position = isAbsolute ? 'absolute' : 'relative';
            image.style.left = `${Math.round(startLeft + (handle.includes('w') ? deltaX : 0))}px`;
            image.style.top = `${Math.round(startTop + (handle.includes('n') ? deltaY : 0))}px`;
            setImageWidth(width);
            updateImageSelectionRect();
        };

        const onPointerUp = () => {
            window.removeEventListener('pointermove', onPointerMove);
            window.removeEventListener('pointerup', onPointerUp);
            if (editorRef.current) setMessage(editorRef.current.innerHTML);
        };

        window.addEventListener('pointermove', onPointerMove);
        window.addEventListener('pointerup', onPointerUp, { once: true });
    };

    const beginImageMove = (event: ReactPointerEvent<HTMLDivElement>) => {
        const image = event.target;
        if (!(image instanceof HTMLImageElement) || image.style.position !== 'absolute') return;

        event.preventDefault();
        selectedImageRef.current = image;
        setImageSelected(true);
        const startX = event.clientX;
        const startY = event.clientY;
        const startLeft = Number.parseFloat(image.style.left) || 0;
        const startTop = Number.parseFloat(image.style.top) || 0;
        image.style.cursor = 'grabbing';
        updateImageSelectionRect();

        const onPointerMove = (moveEvent: PointerEvent) => {
            const maxLeft = Math.max(0, (editorRef.current?.clientWidth ?? Infinity) - image.offsetWidth);
            image.style.left = `${Math.round(Math.max(0, Math.min(maxLeft, startLeft + moveEvent.clientX - startX)))}px`;
            image.style.top = `${Math.round(Math.max(0, startTop + moveEvent.clientY - startY))}px`;
            updateImageSelectionRect();
        };

        const onPointerUp = () => {
            window.removeEventListener('pointermove', onPointerMove);
            window.removeEventListener('pointerup', onPointerUp);
            image.style.cursor = 'move';
            if (editorRef.current) setMessage(editorRef.current.innerHTML);
        };

        window.addEventListener('pointermove', onPointerMove);
        window.addEventListener('pointerup', onPointerUp, { once: true });
    };

    const applyImageLayout = (value: string | null) => {
        if (!value || !selectedImageRef.current) return;
        const image = selectedImageRef.current;
        image.style.float = '';
        image.style.display = '';
        image.style.margin = '';
        image.style.position = '';
        image.style.top = '';
        image.style.left = '';
        image.style.zIndex = '';
        if (value === 'left') {
            image.style.float = 'left';
            image.style.margin = '0 16px 12px 0';
        } else if (value === 'right') {
            image.style.float = 'right';
            image.style.margin = '0 0 12px 16px';
        } else if (value === 'center') {
            image.style.display = 'block';
            image.style.margin = '12px auto';
        } else if (value === 'behind' || value === 'front') {
            const imageRect = image.getBoundingClientRect();
            const editorRect = editorRef.current?.getBoundingClientRect();
            image.style.position = 'absolute';
            image.style.top = `${Math.round(Math.max(0, imageRect.top - (editorRect?.top ?? imageRect.top)))}px`;
            image.style.left = `${Math.round(Math.max(0, imageRect.left - (editorRect?.left ?? imageRect.left)))}px`;
            image.style.zIndex = value === 'behind' ? '-1' : '2';
            image.style.cursor = 'move';
        }
        setImageLayout(value);
        if (editorRef.current) setMessage(editorRef.current.innerHTML);
        updateImageSelectionRect();
    };

    const chooseLayout = (value: string | null) => {
        if (!value) return;
        const nextLayout = layouts.find((item) => item.value === value);
        if (!nextLayout) return;
        if (message.trim() && !window.confirm('Replace the current content with this layout?')) return;
        setLayout(nextLayout.value);
        setMessage(nextLayout.html);
    };

    const insertLink = () => {
        const url = window.prompt('Enter the link URL:');
        if (url?.trim()) applyCommand('createLink', url.trim());
    };

    const insertTable = () => {
        const rows = Number(window.prompt('Enter number of rows (1 to 20):'));
        const columns = Number(window.prompt('Enter number of columns (1 to 10):'));
        if (!Number.isInteger(rows) || !Number.isInteger(columns) || rows < 1 || rows > 20 || columns < 1 || columns > 10) return;
        const border = tableBorder === 'none' ? '0' : tableBorder === 'minimal' ? '1px solid #d1d5db' : '1px solid #667085';
        const cellStyle = `border:${border};padding:8px;vertical-align:top;`;
        const header = `<thead><tr>${Array.from({ length: columns }, (_, index) => `<th style="${cellStyle}background-color:#eef2f7;text-align:left">Header ${index + 1}</th>`).join('')}</tr></thead>`;
        const body = `<tbody>${Array.from({ length: rows }, () => `<tr>${Array.from({ length: columns }, () => `<td style="${cellStyle}">&nbsp;</td>`).join('')}</tr>`).join('')}</tbody>`;
        applyCommand('insertHTML', `<table style="border-collapse:collapse;width:100%;margin:12px 0">${header}${body}</table><p></p>`);
    };

    const insertImage = async (file: File | null) => {
        if (!file) return;
        if (!['image/png', 'image/jpeg', 'image/gif', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) {
            toast.error('Choose a PNG, JPG, GIF or WebP image up to 2 MB.');
            return;
        }
        const source = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result ?? ''));
            reader.onerror = () => reject(new Error('Could not read image.'));
            reader.readAsDataURL(file);
        }).catch(() => '');
        if (source) {
            applyCommand('insertHTML', `<img src="${source}" alt="Announcement image" style="width:320px;max-width:100%;height:auto;float:none">`);
            const images = editorRef.current?.querySelectorAll('img');
            selectedImageRef.current = images?.item(images.length - 1) ?? null;
            setImageLayout('inline');
            setImageWidth(320);
            setImageSelected(Boolean(selectedImageRef.current));
        }
    };

    const resizeSelectedImage = (value: number) => {
        if (!selectedImageRef.current) return;
        const width = Math.round(value);
        selectedImageRef.current.width = width;
        selectedImageRef.current.style.width = `${width}px`;
        selectedImageRef.current.style.maxWidth = '100%';
        selectedImageRef.current.style.height = 'auto';
        setImageWidth(width);
        if (editorRef.current) setMessage(editorRef.current.innerHTML);
        updateImageSelectionRect();
    };

    const saveDraft = () => {
        if (!subject.trim()) {
            toast.error('Enter an announcement subject before saving the draft.');
            return;
        }
        const filename = subject.trim().replace(/[<>:"/\\|?*]+/g, '_').replace(/\s+/g, '_');
        const url = URL.createObjectURL(new Blob([message], { type: 'text/html;charset=utf-8' }));
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = `${filename}.pf`;
        anchor.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    const openDraft = async (file: File | null) => {
        if (!file) return;
        if (!file.name.toLowerCase().endsWith('.pf') && file.type !== 'text/html') {
            toast.error('Choose a saved .pf announcement draft.');
            return;
        }
        setMessage(sanitizeAnnouncementHtml(await file.text()));
        setLayout('blank');
    };

    const startPublish = () => {
        setError('');
        if (!selected.length) return setError('Select at least one recipient.');
        if (!subject.trim()) return setError('Enter an announcement subject.');
        if (!message.replace(/<[^>]*>/g, '').trim() && !/<img\b/i.test(message)) {
            return setError('Write announcement content before publishing.');
        }
        setConfirmOpen(true);
    };

    const publish = async () => {
        setBusy(true);
        setError('');
        try {
            await api.post('/api/dashboard/announcements', {
                subject: subject.trim(), message: sanitizeAnnouncementHtml(message), recipients: selected,
            });
            await useDashboardAnnouncementsStore.getState().fetchAnnouncements(true).catch(() => undefined);
            toast.success('Announcement published.');
            setConfirmOpen(false);
            navigate('/user/dashboard');
        } catch (requestError: any) {
            setConfirmOpen(false);
            setError(requestError?.response?.data?.message ?? 'Could not publish the announcement.');
        } finally {
            setBusy(false);
        }
    };

    const wordCount = message.replace(/<[^>]*>/g, ' ').trim().split(/\s+/).filter(Boolean).length;
    const paperWidth = pageSize === 'a4' ? 794 : 816;
    const paperHeight = pageSize === 'a4' ? 1123 : 1056;
    const pageStyle = orientation === 'portrait'
        ? { width: paperWidth, minHeight: paperHeight }
        : { width: paperHeight, minHeight: paperWidth };

    if (!approver) {
        return <Alert color="red" title="Access restricted">Only authorized approvers can create announcements.</Alert>;
    }

    return (
        <Stack gap="md" className="mx-auto w-full max-w-[1440px]">
            <Stack gap={2}>
                <Title order={2}>Announcement Editor</Title>
                <Text size="sm" c="dimmed">Create and publish a formatted announcement to selected employees.</Text>
            </Stack>
            {error && <Alert color="red" onClose={() => setError('')} withCloseButton>{error}</Alert>}

            <Paper withBorder radius="md" p="md">
                <Group justify="space-between" align="center" mb="md">
                    <Group>
                        <Button variant="subtle" leftSection={<IconArrowLeft size={16} />} onClick={() => navigate('/user/dashboard')}>
                            Dashboard
                        </Button>
                        <Divider orientation="vertical" />
                        <Text fw={600}>New announcement</Text>
                    </Group>
                    <Menu shadow="md" width={200}>
                        <Menu.Target><Button variant="light">File</Button></Menu.Target>
                        <Menu.Dropdown>
                            <Menu.Item onClick={() => fileRef.current?.click()}>Open draft (.pf)</Menu.Item>
                            <Menu.Item onClick={saveDraft}>Save draft (.pf)</Menu.Item>
                            <Menu.Item onClick={() => {
                                if (!message || window.confirm('Clear the current document content?')) {
                                    setMessage('');
                                    setLayout('blank');
                                }
                            }}>Discard content</Menu.Item>
                            <Menu.Divider />
                            <Menu.Item leftSection={<IconCircleCheck size={15} />} onClick={startPublish}>Post now</Menu.Item>
                        </Menu.Dropdown>
                    </Menu>
                </Group>

                <Stack gap="sm">
                    <TextInput label="Announcement Subject" required maxLength={100} value={subject} disabled={busy}
                        onChange={(event) => setSubject(event.currentTarget.value)} />
                    <Group align="end" wrap="wrap">
                        <Select className="min-w-52 flex-1" label="Department"
                            data={[{ value: '', label: 'All departments' }, ...departments.filter((item) => item.value !== '')]}
                            value={department} disabled={busy || loading} onChange={(value) => setDepartment(value ?? '')} />
                        <MultiSelect className="min-w-72 flex-[2]" label="Send To" data={recipients} searchable required
                            value={selected} disabled={busy || loading} maxValues={500} onChange={setSelected} />
                    </Group>
                </Stack>
            </Paper>

            <Paper withBorder radius="md" p={0} className="overflow-hidden">
                <Tabs defaultValue="home">
                    <Tabs.List px="md" pt="xs">
                        <Tabs.Tab value="home">Home</Tabs.Tab>
                        <Tabs.Tab value="insert">Insert</Tabs.Tab>
                        <Tabs.Tab value="layout">Layout</Tabs.Tab>
                    </Tabs.List>
                    <Tabs.Panel value="home" p="sm">
                        <Group gap="xs" wrap="wrap">
                            <Select aria-label="Text style" w={145} data={[
                                { value: 'p', label: 'Normal text' }, { value: 'h1', label: 'Title' },
                                { value: 'h2', label: 'Heading 1' }, { value: 'h3', label: 'Heading 2' },
                                { value: 'blockquote', label: 'Quote' },
                            ]} defaultValue="p" onChange={(value) => value && applyCommand('formatBlock', value)} />
                            <Select aria-label="Font family" w={150} data={['Arial', 'Calibri', 'Georgia', 'Tahoma', 'Times New Roman', 'Verdana']}
                                defaultValue="Arial" onChange={(value) => value && applyCommand('fontName', value)} />
                            <Select aria-label="Font size" w={110} data={[
                                { value: '1', label: '8 pt' }, { value: '2', label: '10 pt' }, { value: '3', label: '12 pt' },
                                { value: '4', label: '14 pt' }, { value: '5', label: '18 pt' }, { value: '6', label: '24 pt' },
                                { value: '7', label: '36 pt' },
                            ]} defaultValue="3" onChange={(value) => value && applyCommand('fontSize', value)} />
                            <Tooltip label="Text color"><input aria-label="Text color" type="color" defaultValue="#202124"
                                className="h-8 w-9 cursor-pointer rounded border border-gray-300 bg-white p-1"
                                onMouseDown={(event) => event.preventDefault()} onChange={(event) => applyCommand('foreColor', event.currentTarget.value)} /></Tooltip>
                            <Tooltip label="Highlight color"><input aria-label="Highlight color" type="color" defaultValue="#fff2a8"
                                className="h-8 w-9 cursor-pointer rounded border border-gray-300 bg-white p-1"
                                onMouseDown={(event) => event.preventDefault()} onChange={(event) => applyCommand('hiliteColor', event.currentTarget.value)} /></Tooltip>
                            <Divider orientation="vertical" />
                            {[
                                ['Bold', 'bold', IconBold], ['Italic', 'italic', IconItalic], ['Underline', 'underline', IconUnderline],
                                ['Strike through', 'strikeThrough', IconStrikethrough], ['Align left', 'justifyLeft', IconAlignLeft],
                                ['Align center', 'justifyCenter', IconAlignCenter], ['Align right', 'justifyRight', IconAlignRight],
                                ['Bullets', 'insertUnorderedList', IconList], ['Numbered list', 'insertOrderedList', IconListNumbers],
                                ['Superscript', 'superscript', IconSuperscript], ['Subscript', 'subscript', IconSubscript],
                                ['Clear formatting', 'removeFormat', IconEraser],
                            ].map(([label, command, Icon]) => {
                                const ActionIcon = Icon as typeof IconBold;
                                return <Tooltip key={String(command)} label={String(label)}>
                                    <Button variant="subtle" size="compact-sm" aria-label={String(label)} disabled={busy}
                                        onMouseDown={(event) => event.preventDefault()} onClick={() => applyCommand(String(command))}>
                                        <ActionIcon size={16} />
                                    </Button>
                                </Tooltip>;
                            })}
                        </Group>
                    </Tabs.Panel>
                    <Tabs.Panel value="insert" p="sm">
                        <Group gap="xs">
                            <Button variant="light" leftSection={<IconLink size={16} />} onMouseDown={(event) => event.preventDefault()} onClick={insertLink}>Link</Button>
                            <Button variant="light" leftSection={<IconTable size={16} />} onMouseDown={(event) => event.preventDefault()} onClick={insertTable}>Table</Button>
                            <Select aria-label="Table borders" w={175} value={tableBorder} data={[
                                { value: 'grid', label: 'Full grid borders' }, { value: 'minimal', label: 'Light borders' },
                                { value: 'none', label: 'No borders' },
                            ]} onChange={(value) => value && setTableBorder(value)} />
                            <Button variant="light" leftSection={<IconPhoto size={16} />} onMouseDown={(event) => event.preventDefault()} onClick={() => imageRef.current?.click()}>Picture</Button>
                            <Text size="xs" c="dimmed">Image width: {imageWidth}px</Text>
                            <Slider aria-label="Image width" w={150} min={80} max={680} step={10} value={imageWidth}
                                disabled={!imageSelected} onChange={resizeSelectedImage} />
                            <Select aria-label="Image placement" w={175} value={imageLayout} data={[
                                { value: 'inline', label: 'In line' }, { value: 'left', label: 'Wrap left' },
                                { value: 'right', label: 'Wrap right' }, { value: 'center', label: 'Centered' },
                                { value: 'behind', label: 'Behind text' }, { value: 'front', label: 'In front of text' },
                            ]} onMouseDown={(event) => event.preventDefault()} onChange={applyImageLayout} />
                            <input ref={imageRef} hidden type="file" accept="image/png,image/jpeg,image/gif,image/webp" onChange={(event) => {
                                void insertImage(event.currentTarget.files?.[0] ?? null);
                                event.currentTarget.value = '';
                            }} />
                        </Group>
                    </Tabs.Panel>
                    <Tabs.Panel value="layout" p="sm">
                        <Group align="end" gap="md" wrap="wrap">
                            <Select label="Page layout" w={250} data={layouts.map(({ value, label }) => ({ value, label }))}
                                value={layout} onChange={chooseLayout} />
                            <Select label="Paper size" w={140} data={[{ value: 'a4', label: 'A4' }, { value: 'letter', label: 'Letter' }]}
                                value={pageSize} onChange={(value) => value && setPageSize(value as PageSize)} />
                            <Select label="Orientation" w={160} data={[{ value: 'portrait', label: 'Portrait' }, { value: 'landscape', label: 'Landscape' }]}
                                value={orientation} onChange={(value) => value && setOrientation(value as Orientation)} />
                            <Text size="xs" c="dimmed" maw={300}>{layouts.find((item) => item.value === layout)?.description}</Text>
                        </Group>
                    </Tabs.Panel>
                </Tabs>
                <Divider />
                <div className="max-h-[70vh] overflow-auto bg-gray-100 p-5 dark:bg-dark-7">
                    <div className="mx-auto bg-white text-black shadow-lg ring-1 ring-black/10"
                        style={{ ...pageStyle, boxSizing: 'border-box', maxWidth: '100%', padding: '64px 72px' }}>
                        <div ref={selectionLayerRef} className="relative">
                            <div ref={editorRef} role="textbox" aria-label="Announcement content" aria-multiline="true"
                                contentEditable={!busy} suppressContentEditableWarning onInput={(event) => setMessage(event.currentTarget.innerHTML)}
                                onPointerDown={beginImageMove}
                                onClick={(event) => {
                                    const target = event.target;
                                    selectedImageRef.current = target instanceof HTMLImageElement ? target : null;
                                    setImageSelected(Boolean(selectedImageRef.current));
                                    if (selectedImageRef.current) {
                                        const image = selectedImageRef.current;
                                        setImageWidth(Math.max(80, Math.min(680, Math.round(image.getBoundingClientRect().width))));
                                        setImageLayout(image.style.position === 'absolute'
                                            ? image.style.zIndex === '-1' ? 'behind' : 'front'
                                            : image.style.float || (image.style.display === 'block' ? 'center' : 'inline'));
                                        updateImageSelectionRect();
                                    } else {
                                        setImageRect(null);
                                    }
                                }}
                                className="relative isolate min-h-[420px] w-full break-words outline-none focus:outline-none"
                                data-placeholder="Start writing or choose a page layout..." />
                            {imageSelected && imageRect && (
                                <div aria-hidden="true" className="pointer-events-none absolute z-20 border border-blue-600"
                                    style={{ left: imageRect.left, top: imageRect.top, width: imageRect.width, height: imageRect.height }}>
                                    {([
                                        { handle: 'nw', left: '0%', top: '0%', cursor: 'nwse-resize' },
                                        { handle: 'n', left: '50%', top: '0%', cursor: 'ns-resize' },
                                        { handle: 'ne', left: '100%', top: '0%', cursor: 'nesw-resize' },
                                        { handle: 'e', left: '100%', top: '50%', cursor: 'ew-resize' },
                                        { handle: 'se', left: '100%', top: '100%', cursor: 'nwse-resize' },
                                        { handle: 's', left: '50%', top: '100%', cursor: 'ns-resize' },
                                        { handle: 'sw', left: '0%', top: '100%', cursor: 'nesw-resize' },
                                        { handle: 'w', left: '0%', top: '50%', cursor: 'ew-resize' },
                                    ] as const).map(({ handle, left, top, cursor }) => (
                                        <button key={handle} type="button" aria-label={`Resize image ${handle}`}
                                            onPointerDown={(event) => beginImageResize(event, handle)}
                                            className="pointer-events-auto absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-sm border-2 border-blue-600 bg-white p-0"
                                            style={{ left, top, cursor }} />
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
                <Group justify="space-between" px="md" py="xs" className="border-t border-gray-200 dark:border-dark-4">
                    <Text size="xs" c="dimmed">Page 1 of 1 · {wordCount} words · {orientation} · {pageSize.toUpperCase()}</Text>
                    <Group gap="xs">
                        <input ref={fileRef} hidden type="file" accept=".pf,text/html" onChange={(event) => {
                            const file = event.currentTarget.files?.[0] ?? null;
                            if (file) void file.text().then((text) => setMessage(sanitizeAnnouncementHtml(text)));
                            event.currentTarget.value = '';
                        }} />
                        <Button variant="default" onClick={() => navigate('/user/dashboard')}>Cancel</Button>
                        <Button loading={busy} disabled={loading || selected.length === 0 || !subject.trim() || !message.trim()}
                            onClick={startPublish}>Post now</Button>
                    </Group>
                </Group>
            </Paper>

            <Modal opened={confirmOpen} onClose={() => !busy && setConfirmOpen(false)} title="Confirm announcement" centered>
                <Stack>
                    <Text>Publish “{subject.trim()}” to {selected.length} selected employees?</Text>
                    <Group justify="flex-end">
                        <Button variant="default" disabled={busy} onClick={() => setConfirmOpen(false)}>Cancel</Button>
                        <Button loading={busy} onClick={publish}>Publish announcement</Button>
                    </Group>
                </Stack>
            </Modal>
        </Stack>
    );
};

export default AnnouncementComposer;
