import { Title, type TitleOrder } from '@mantine/core';

import { useThemeStore } from '@shared/store/theme.store';
import type { ModalMode } from '@shared/types';

type ModalTitleProps = {
    title: string;
    mode?: ModalMode;
    order?: TitleOrder;
};

const ModalTitle = ({ title, mode, order = 4 }: ModalTitleProps) => {
    const primaryColor = useThemeStore((s) => s.primaryColor);

    const prefix = mode === 'add' ? 'Add' : mode === 'edit' ? 'Update' : '';

    return (
        <Title c={primaryColor} order={order}>
            {prefix ? `${prefix} ${title}` : title}
        </Title>
    );
};

export default ModalTitle;
