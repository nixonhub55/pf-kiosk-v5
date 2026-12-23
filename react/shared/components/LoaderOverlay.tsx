import { Loader } from '@mantine/core';

const LoaderOverlay = () => {
    return (
        <div className="fixed inset-0 flex items-center justify-center bg-white z-50">
            <Loader size={30} />
        </div>
    );
};

export default LoaderOverlay;
