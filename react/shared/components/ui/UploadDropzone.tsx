import { Group, Text, Title } from '@mantine/core';
import { Dropzone, type DropzoneProps, MIME_TYPES } from '@mantine/dropzone';
import { IconFileUpload, IconUpload, IconX } from '@tabler/icons-react';
import toast from 'react-hot-toast';

type UploadDropzoneProps = Partial<DropzoneProps> & {
    title: string;
    subLabel?: string;
    isMultiple?: boolean;
    maxFilesCount?: number;
    accept?: string[];
    onFileSelect?: (file: File) => void;
};

export const UploadDropzone = ({
    onFileSelect,
    title,
    subLabel = 'CSV, XLSX or XLS up to 5MB',
    accept = [MIME_TYPES.csv, MIME_TYPES.xlsx, MIME_TYPES.xls],
    isMultiple,
    maxFilesCount = 1,
    ...props
}: UploadDropzoneProps) => {
    return (
        <Dropzone
            multiple={isMultiple}
            maxFiles={maxFilesCount}
            maxSize={5 * 1024 ** 2}
            accept={accept}
            onDrop={(files) => {
                const file = files[0];

                if (!file) return;

                console.log('selected file', file);

                onFileSelect?.(file);
            }}
            onReject={(files) => {
                console.log('rejected files', files);
                toast.error('File type not supported');
            }}
            {...props}
        >
            <Group justify="center" gap="sm" mih={150}>
                <Dropzone.Accept>
                    <IconUpload size={45} color="var(--mantine-color-blue)" />
                </Dropzone.Accept>

                <Dropzone.Reject>
                    <IconX size={45} color="var(--mantine-color-red)" />
                </Dropzone.Reject>

                <Dropzone.Idle>
                    <IconFileUpload size={45} color="var(--mantine-color-dimmed)" />
                </Dropzone.Idle>

                <div>
                    <Title order={5}>{title}</Title>

                    <Text size="xs" c="dimmed" inline mt={7}>
                        {subLabel}
                    </Text>
                </div>
            </Group>
        </Dropzone>
    );
};

export default UploadDropzone;
