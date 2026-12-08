export const INSTALL_SITE_URL = 'https://bibledaily.pages.dev/';
export const APPLE_INSTALL_HELP = 'https://support.apple.com/zh-tw/guide/iphone/iphea86e5236/ios';

export function isIosDevice(device: { userAgent: string; platform?: string; maxTouchPoints?: number }): boolean {
    return /iphone|ipad|ipod/i.test(device.userAgent) || (device.platform === 'MacIntel' && (device.maxTouchPoints ?? 0) > 1);
}
export function isEmbeddedBrowser(userAgent: string): boolean {
    return /Line\/|FBAN|FBAV|Instagram|Twitter/i.test(userAgent);
}
export function showInstallBanner(pathname: string): boolean { return pathname === '/' || pathname === '/profile'; }
