import type { ThemeType } from './themes';
export const EDITORIAL = {
    morning: require('../../assets/editorial/quiet-morning.jpg'),
    water: require('../../assets/editorial/still-water.jpg'),
    olive: require('../../assets/editorial/olive-study.jpg'),
    night: require('../../assets/editorial/quiet-night.jpg'),
    shared: require('../../assets/editorial/quiet-shared.jpg'),
};
export const homeEditorial = (theme: ThemeType) => theme === 'dark' ? EDITORIAL.night : theme === 'mono' ? EDITORIAL.water : EDITORIAL.morning;
