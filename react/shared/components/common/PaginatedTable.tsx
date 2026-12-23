import { useEffect } from 'react';

import {
    Badge,
    Card,
    Checkbox,
    Divider,
    Group,
    Loader,
    Pagination,
    Select,
    Stack,
    Table,
    Text,
    useMantineTheme,
} from '@mantine/core';

import { PAGE_SIZES } from '@common/constants';

import { useLayoutBreakpoint } from '@shared/hooks/useLayoutBreakpoint';
import { usePagination } from '@shared/hooks/usePagination';
import { useHighlightResourceStore } from '@shared/store/highlight.store';
import { useThemeStore } from '@shared/store/theme.store';

interface Column<T> {
    key: string;
    label: string;
    render?: (row: T, index: number) => React.ReactNode;
}

interface PaginatedTableProps<T> {
    data: T[];
    columns: Column<T>[];
    loading?: boolean;
    rowKey?: (row: T) => string;
    hideCount?: boolean;
    hidePagination?: boolean;
    currentPage?: number;
    onPaginationChange?: (page: number, rowsPerPage: number) => void;
    // selection
    selectable?: boolean;
    selectedRows?: string[];
    onSelectedRowsChange?: (keys: string[]) => void;
}

export const PaginatedTable = <T extends Record<string, any>>({
    data,
    columns,
    loading,
    currentPage,
    onPaginationChange,
    hidePagination,
    rowKey,
    selectable = false,
    selectedRows = [],
    onSelectedRowsChange,
}: PaginatedTableProps<T>) => {
    const colorScheme = useThemeStore((s) => s.colorScheme);
    const primaryColor = useThemeStore((s) => s.primaryColor);
    const theme = useMantineTheme();
    const { mobile } = useLayoutBreakpoint();

    const { highlightResourceId } = useHighlightResourceStore();

    const themeColor = theme.colors[primaryColor];

    const colorLevel = colorScheme === 'dark' ? 9 : 1;
    const lighterPrimaryColor = themeColor[colorLevel];

    const { activePage, setActivePage, rowsPerPage, setRowsPerPage, totalPages, totalRows, currentRows, start, end } =
        usePagination({ data });

    useEffect(() => {
        if (currentPage && currentPage !== activePage) {
            setActivePage(currentPage);
        }
    }, [currentPage]);

    useEffect(() => {
        onPaginationChange?.(activePage, rowsPerPage);
    }, [activePage, rowsPerPage, onPaginationChange]);

    const getRowKey = (row: T, index: number) => {
        return rowKey ? rowKey(row) : index.toString();
    };

    const allKeys = data.map((row, index) => getRowKey(row, index));
    // const currentPageKeys = currentRows.map((row, index) => getRowKey(row, index));

    const allCurrentPageSelected = allKeys.length > 0 && allKeys.every((key) => selectedRows.includes(key));

    const someCurrentPageSelected = allKeys.some((key) => selectedRows.includes(key));

    const toggleRow = (key: string) => {
        if (!onSelectedRowsChange) return;

        if (selectedRows.includes(key)) {
            onSelectedRowsChange(selectedRows.filter((k) => k !== key));
        } else {
            onSelectedRowsChange([...selectedRows, key]);
        }
    };

    const toggleSelectAll = () => {
        if (!onSelectedRowsChange) return;

        if (allCurrentPageSelected) {
            onSelectedRowsChange(selectedRows.filter((key) => !allKeys.includes(key)));
        } else {
            onSelectedRowsChange([...new Set([...selectedRows, ...allKeys])]);
        }
    };

    const renderList = () => {
        return (
            <>
                {currentRows?.length > 0 ? (
                    currentRows.map((row, i) => {
                        const resourceIndex = start + i - 1;

                        const key = getRowKey(row, i);
                        const isSelected = selectedRows.includes(key);
                        const isHighlighted =
                            highlightResourceId === row.resourceId || highlightResourceId === resourceIndex;

                        const rowBg = isSelected
                            ? colorScheme === 'dark'
                                ? `${primaryColor}.9`
                                : `${primaryColor}.0`
                            : isHighlighted
                              ? lighterPrimaryColor
                              : undefined;

                        return (
                            <Table.Tr
                                key={rowKey ? rowKey(row) : i}
                                // bg={isHighlighted ? lighterPrimaryColor : ''}
                                bg={rowBg}
                                className={isHighlighted ? 'animate-pulse' : ''}
                            >
                                {selectable && (
                                    <Table.Td>
                                        <Checkbox
                                            checked={selectedRows.includes(key)}
                                            onChange={() => toggleRow(key)}
                                        />
                                    </Table.Td>
                                )}

                                {/* {!hideCount && ( */}
                                <Table.Td bg={colorScheme === 'dark' ? 'dark' : 'gray.0.5'}>{start + i}</Table.Td>
                                {/* )} */}

                                {columns.map((col) => {
                                    const value = row[col.key];
                                    return (
                                        <Table.Td key={col.key}>
                                            {col.render ? (
                                                col.render(row, resourceIndex) || (
                                                    <Badge color="gray" variant="light" fullWidth>
                                                        No Value
                                                    </Badge>
                                                )
                                            ) : value !== null && value !== undefined && value !== '' ? (
                                                <Text
                                                    c={colorScheme === 'light' ? 'dark' : ''}
                                                    fw={400}
                                                    size="sm"
                                                    maw={200}
                                                    truncate
                                                    title={typeof value === 'string' ? value : undefined}
                                                >
                                                    {value}
                                                </Text>
                                            ) : (
                                                <Badge color="gray" variant="light" fullWidth>
                                                    No Value
                                                </Badge>
                                            )}
                                        </Table.Td>
                                    );
                                })}
                            </Table.Tr>
                        );
                    })
                ) : (
                    <Table.Tr>
                        <Table.Td colSpan={columns?.length + 2}>
                            <Text c="dimmed" fw={500} ta="center" size="sm" py={30}>
                                No records found
                            </Text>
                        </Table.Td>
                    </Table.Tr>
                )}
            </>
        );
    };

    const renderCards = () => {
        if (loading) return renderLoading();

        if (!currentRows?.length) {
            return (
                <Card padding="lg" radius={20} withBorder>
                    <Text c="dimmed" fw={500} ta="center" size="sm" py={30}>
                        No records found
                    </Text>
                </Card>
            );
        }

        return (
            <Stack gap="sm">
                {currentRows.map((row, i) => {
                    const resourceIndex = start + i - 1;

                    const key = getRowKey(row, i);
                    const isSelected = selectedRows.includes(key);

                    const isHighlighted =
                        highlightResourceId === row.resourceId || highlightResourceId === resourceIndex;

                    const rowBg = isSelected
                        ? colorScheme === 'dark'
                            ? `${primaryColor}.9`
                            : `${primaryColor}.0`
                        : isHighlighted
                          ? lighterPrimaryColor
                          : undefined;

                    return (
                        <div key={key} className={isHighlighted ? 'animate-pulse' : ''}>
                            <div
                                className="rounded-lg border border-gray-200 p-4"
                                style={{
                                    background: rowBg,
                                }}
                            >
                                <Group justify="space-between" mb="md">
                                    <Group gap="sm">
                                        {selectable && (
                                            <Checkbox checked={isSelected} onChange={() => toggleRow(key)} />
                                        )}

                                        <Badge variant="light">
                                            <Text fw={600} size="sm">
                                                #{start + i}
                                            </Text>
                                        </Badge>
                                    </Group>

                                    <Text fw={600} size="sm">
                                        {columns[0]?.render
                                            ? columns[0].render(row, resourceIndex)
                                            : row[columns[0]?.key]}
                                    </Text>
                                </Group>

                                <Stack gap="xs">
                                    {columns.slice(1).map((col) => {
                                        const value = row[col.key];

                                        return (
                                            <Group
                                                key={col.key}
                                                justify="space-between"
                                                align="flex-start"
                                                wrap="nowrap"
                                            >
                                                <Text size="xs" c="dimmed" fw={500} miw={90}>
                                                    {col.label}
                                                </Text>

                                                <div className="text-right">
                                                    {col.render ? (
                                                        col.render(row, resourceIndex) || (
                                                            <Badge color="gray" variant="light">
                                                                No Value
                                                            </Badge>
                                                        )
                                                    ) : value !== null && value !== undefined && value !== '' ? (
                                                        <Text size="sm">{value}</Text>
                                                    ) : (
                                                        <Badge color="gray" variant="light">
                                                            No Value
                                                        </Badge>
                                                    )}
                                                </div>
                                            </Group>
                                        );
                                    })}
                                </Stack>
                            </div>
                        </div>
                    );
                })}
            </Stack>
        );
    };

    const renderLoading = () => (
        <Stack h={200} w="100%" justify="center" align="center">
            <Loader size="sm" />
            <Text c="dimmed" size="xs">
                Loading...
            </Text>
        </Stack>
    );

    return (
        <>
            {mobile ? (
                renderCards()
            ) : (
                <div className="border rounded-lg border-gray-200 relative">
                    <Table.ScrollContainer minWidth={800}>
                        <Table highlightOnHover withColumnBorders withRowBorders verticalSpacing="sm">
                            <Table.Thead>
                                <Table.Tr>
                                    {selectable && (
                                        <Table.Th w={40}>
                                            <Checkbox
                                                checked={allCurrentPageSelected}
                                                indeterminate={someCurrentPageSelected && !allCurrentPageSelected}
                                                onChange={toggleSelectAll}
                                            />
                                        </Table.Th>
                                    )}

                                    {/* {!hideCount && ( */}
                                    <Table.Th
                                        w={0}
                                        c={colorScheme === 'dark' ? '' : primaryColor}
                                        bg={lighterPrimaryColor}
                                    >
                                        #
                                    </Table.Th>
                                    {/* )} */}

                                    {columns.map((col) => (
                                        <Table.Th
                                            key={col.key}
                                            c={colorScheme === 'dark' ? '' : primaryColor}
                                            bg={lighterPrimaryColor}
                                            style={{ whiteSpace: 'nowrap' }}
                                        >
                                            {col.label}
                                        </Table.Th>
                                    ))}
                                </Table.Tr>
                            </Table.Thead>

                            <Table.Tbody>
                                {loading ? (
                                    <Table.Tr>
                                        <Table.Td colSpan={columns.length * 2}>{renderLoading()}</Table.Td>
                                    </Table.Tr>
                                ) : (
                                    renderList()
                                )}
                            </Table.Tbody>
                        </Table>
                    </Table.ScrollContainer>
                </div>
            )}

            {!hidePagination && (
                <Group justify="space-between" mt="md">
                    <Pagination total={totalPages || 1} value={activePage} onChange={setActivePage} />

                    <Group>
                        <Text visibleFrom="md" size="xs" c="dimmed" fw={500}>
                            {currentRows?.length > 0 ? `Showing ${start}-${end} of ${totalRows}` : 'Showing 0 of 0'}
                        </Text>

                        <Divider visibleFrom="md" orientation="vertical" />

                        <Text visibleFrom="md" size="xs" fw={700}>
                            Listing per Page
                        </Text>

                        <Select
                            value={rowsPerPage.toString()}
                            onChange={(value) => {
                                setRowsPerPage(Number(value));
                                setActivePage(1);
                            }}
                            data={PAGE_SIZES.map((size) => ({
                                value: size.toString(),
                                label: size.toString(),
                            }))}
                            className="w-18"
                        />
                    </Group>
                </Group>
            )}
        </>
    );
};
