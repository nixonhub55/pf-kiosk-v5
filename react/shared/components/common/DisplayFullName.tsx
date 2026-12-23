const DisplayFullName = ({ person }: any) => {
    if (!person) return null;

    const { firstName, middleName, lastName } = person;

    const fullName = [firstName, middleName, lastName].filter(Boolean).join(' ');

    return <span>{fullName}</span>;
};

export default DisplayFullName;
