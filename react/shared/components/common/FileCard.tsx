import { ActionIcon, Card, Group, Text, Title } from '@mantine/core';
import { IconFile, IconX } from '@tabler/icons-react';

type FileCardProps = {
    file: File;
    icon?: React.ReactNode;
    onRemove: () => void;
    maxWidth?: number | string;
};

const FileCard = ({ file, icon = <IconFile className="opacity-50" />, onRemove, maxWidth = '' }: FileCardProps) => {
    return (
        <Card withBorder mt="lg">
            <Group justify="space-between">
                <Group>
                    {icon}

                    <div style={{ maxWidth }}>
                        <Title
                            order={6}
                            fw={500}
                            size="xs"
                            style={{
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                            }}
                        >
                            {file.name}
                        </Title>

                        <Text size="xs" c="dimmed">
                            {(file.size / 1024).toFixed(1)} KB
                        </Text>
                    </div>
                </Group>

                <ActionIcon variant="light" onClick={onRemove}>
                    <IconX size={18} />
                </ActionIcon>
            </Group>
        </Card>
    );
};

export default FileCard;
