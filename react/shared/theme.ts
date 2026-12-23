import { createTheme, type MantineTheme } from '@mantine/core';

export const appTheme = createTheme({
    colors: {
        payfactor: [
            '#E8F4FC',
            '#D1E8F9',
            '#A3D1F3',
            '#75BAED',
            '#47A3E7',
            '#0E72B7',
            '#0B629D',
            '#095383',
            '#064369',
            '#043450',
        ],
        fasttrack: [
            '#EEF5FB',
            '#DCEAF7',
            '#B9D5EF',
            '#96C0E7',
            '#78A6D1',
            '#6599CB',
            '#5587B7',
            '#4575A3',
            '#35638F',
            '#25517B',
        ],
        ogis: [
            '#E6F1FB',
            '#CCE3F7',
            '#99C7EF',
            '#66ABE7',
            '#338FDF',
            '#0A6AB2',
            '#095C9B',
            '#084E84',
            '#07406D',
            '#063256',
        ],
        ogisRed: [
            '#FFF0F0',
            '#FFE1E1',
            '#FFC2C2',
            '#FFA3A3',
            '#FF8484',
            '#FF1E24',
            '#E61A20',
            '#CC161C',
            '#B31218',
            '#990E14',
        ],
        navyCorporate: [
            '#E1E8EE',
            '#C3D0DA',
            '#A5B8C7',
            '#87A0B4',
            '#6988A1',
            '#4B708E',
            '#3D5C76',
            '#2F485D',
            '#1D466D',
            '#122B42',
        ],
        blueCorporate: [
            '#E3EBF3',
            '#C7D7E5',
            '#ABC3D7',
            '#8FAFC9',
            '#739BBB',
            '#2D6AA0',
            '#265987',
            '#1F486D',
            '#183754',
            '#11263A',
        ],
        tintCorporate: [
            '#F8FAFC',
            '#F0F4F8',
            '#E8F0F5',
            '#D3E1EE',
            '#C0D2E3',
            '#ADC3D8',
            '#9AB4CD',
            '#87A5C2',
            '#7496B7',
            '#6187AC',
        ],
        slateCorporate: [
            '#F5F5F5',
            '#E0E0E0',
            '#BDBDBD',
            '#9E9E9E',
            '#757575',
            '#616161',
            '#525252',
            '#444444',
            '#333333',
            '#1A1A1A',
        ],
        blueSwatch: [
            '#E6ECFF',
            '#CCD9FF',
            '#99B3FF',
            '#668CFF',
            '#3366FF',
            '#1A4DFF',
            '#0000FF',
            '#0026CC',
            '#001A99',
            '#0000FF',
        ],
    },

    fontFamily: 'Lexend, sans-serif',
    headings: {
        fontFamily: 'Lexend, sans-serif',
    },
});

const rootScheme = (theme: any, params: any) => {
    return {
        ...(params.variant === 'white' && {
            backgroundColor: theme.colorScheme === 'dark' ? theme.white : 'transparent',
        }),
    };
};

const inputScheme = (theme: MantineTheme) => {
    const colorScheme = localStorage.getItem('scheme') || 'light';

    // const themeColor = localStorage.getItem('themeColor') || 'gray';
    // const colorPalette = theme.colors[themeColor] || theme.colors.gray;

    return {
        input: {
            color: colorScheme === 'light' ? theme.colors.gray[8] : '',
            fontWeight: 350,
            background: colorScheme === 'dark' ? theme.colors.dark[8] : '',
        },

        //* if want to set input label color same as themecolor
        // label: {
        //     color: colorPalette[7],
        // },
    };
};

export const customMantineComponent = {
    Button: {
        styles: (theme: any, params: any) => ({
            root: rootScheme(theme, params),
        }),
    },
    ActionIcon: {
        styles: (theme: any, params: any) => ({
            root: rootScheme(theme, params),
        }),
    },
    Text: {
        defaultProps: {
            fw: 320,
        },
    },

    TextInput: {
        styles: inputScheme,
    },
    NumberInput: { styles: inputScheme },
    Select: { styles: inputScheme },
    DatePickerInput: { styles: inputScheme },
};
