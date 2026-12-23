import FullNavbar from '@shared/components/common/Navbar/FullNavbar';
import MiniNavbar from '@shared/components/common/Navbar/MiniNavbar';
import { useLayoutBreakpoint } from '@shared/hooks/useLayoutBreakpoint';

type NavbarProps = {
    mini: boolean;
    starred: string[];
};

const Navbar = ({ mini, starred }: NavbarProps) => {
    const { mobile } = useLayoutBreakpoint();

    if (mobile) return <FullNavbar starred={starred} />;

    // Desktop
    return mini ? <MiniNavbar /> : <FullNavbar starred={starred} />;
};

export default Navbar;
