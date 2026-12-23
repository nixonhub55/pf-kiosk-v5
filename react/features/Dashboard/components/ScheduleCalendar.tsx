import { useMemo, useState } from 'react';

import FullCalendar, { type EventClickInfo } from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/react/daygrid';
import listPlugin from '@fullcalendar/react/list';
import classicThemePlugin from '@fullcalendar/react/themes/classic';
import { Box, Group, Skeleton, Stack, Text, ThemeIcon } from '@mantine/core';
import { IconCalendar } from '@tabler/icons-react';

import ScheduleEventDetailsModal from '@features/Dashboard/components/ScheduleEventDetailsModal';
import ScheduleChangeRequestModal from '@features/Dashboard/components/ScheduleChangeRequestModal';
import { useDashboardSchedule } from '@features/Dashboard/hooks/useDashboardSchedule';
import type { DashboardScheduleEvent } from '@features/Dashboard/types';

import SectionTitle from '@shared/components/common/SectionTitle';
import TableRefreshControl from '@shared/components/common/TableRefreshControl';

import '@fullcalendar/react/skeleton.css';
import '@fullcalendar/react/themes/classic/theme.css';
import '@fullcalendar/react/themes/classic/palette.css';

/**
 * Schedule calendar from the Blade dashboard (GenerateCalendarCard): a
 * month/list calendar coloured per application, loaded from
 * sp_load_calendar_sched_advanced. Clicking an application event opens its
 * details modal; a Schedule event opens the request form for that day.
 * Holidays are display-only.
 */
const ScheduleCalendar = () => {
    const { visible, events, fetching, lastUpdated, refresh } = useDashboardSchedule();
    const [selected, setSelected] = useState<DashboardScheduleEvent | null>(null);

    const calendarEvents = useMemo(
        () =>
            events.map((event, index) => ({
                // Not just encId: holidays all share appNo '0' (and multi-day
                // applications share one appNo across dates), so ids must be
                // unique per row or FullCalendar collapses them when the
                // events array is replaced on refetch.
                id: `${event.switch}:${event.encId}:${event.date}:${index}`,
                title: event.title,
                start: event.date,
                end: event.date,
                backgroundColor: event.color,
                borderColor: event.color,
                textColor: '#fff',
                extendedProps: { event },
            })),
        [events]
    );

    const handleEventClick = (info: EventClickInfo) => {
        const event = info.event.extendedProps.event as DashboardScheduleEvent;

        if (event.switch === 101) return;

        setSelected(event);
    };

    return (
        <>
            <Stack gap="md">
                <Group justify="space-between" gap="sm" wrap="nowrap">
                    <Group gap="sm" wrap="nowrap">
                        <ThemeIcon size={36} radius="md" variant="light">
                            <IconCalendar size={20} />
                        </ThemeIcon>

                        <SectionTitle
                            title=" Schedule"
                            subtitle="Your applications and schedule assignments"
                            mb="0"
                            xs
                        />
                    </Group>

                    <TableRefreshControl lastUpdated={lastUpdated} loading={fetching} onRefresh={refresh} />
                </Group>

                {fetching && !visible ? (
                    <Stack gap="sm" aria-label="Loading schedule">
                        <Group justify="space-between">
                            <Skeleton height={32} width={150} />
                            <Skeleton height={32} width={210} />
                        </Group>
                        <Skeleton height={42} />
                        <Skeleton height={430} radius="md" />
                    </Stack>
                ) : !visible ? (
                    <Text size="sm" c="dimmed">
                        The Schedule widget is hidden in your dashboard customization.
                    </Text>
                ) : (
                    <Box className="pf-schedule-calendar">
                        <FullCalendar
                            plugins={[classicThemePlugin, dayGridPlugin, listPlugin]}
                            initialView="dayGridMonth"
                            headerToolbar={{
                                left: 'prev,next today',
                                center: 'title',
                                right: 'dayGridMonth,listMonth',
                            }}
                            events={calendarEvents}
                            /**
                             * Holidays (101) are display-only; clickable
                             * events get the pointer cursor. Both drop the
                             * theme's default event border/background so the
                             * chip's SP colour shows cleanly.
                             */
                            eventClass={(arg) => {
                                const event = arg.event.extendedProps.event as DashboardScheduleEvent;

                                return event.switch === 101
                                    ? 'pf-schedule-event-static'
                                    : 'pf-schedule-event-clickable';
                            }}
                            /**
                             * The classic theme paints every event with its
                             * palette colour, ignoring the per-event colour
                             * from the SP, so render the chip ourselves.
                             */
                            eventContent={(arg) => {
                                const event = arg.event.extendedProps.event as DashboardScheduleEvent;

                                return (
                                    <div
                                        className="w-full truncate rounded px-1.5 py-0.5 text-[11px] leading-tight font-medium text-white"
                                        style={{ backgroundColor: event.color }}
                                    >
                                        {arg.event.title}
                                    </div>
                                );
                            }}
                            eventClick={handleEventClick}
                            height="auto"
                            dayMaxEvents={3}
                        />
                    </Box>
                )}
            </Stack>

            {selected?.switch === 6 ? (
                <ScheduleChangeRequestModal
                    key={selected.date}
                    event={selected}
                    onClose={() => setSelected(null)}
                    onSaved={refresh}
                />
            ) : (
                <ScheduleEventDetailsModal opened={selected !== null} event={selected} onClose={() => setSelected(null)} />
            )}
        </>
    );
};

export default ScheduleCalendar;
