import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(relativeTime);

const TimeAgo = ({ dateUpdated }: { dateUpdated: string }) => {
    return <>{dayjs(dateUpdated).fromNow()}</>;
};

export default TimeAgo;
