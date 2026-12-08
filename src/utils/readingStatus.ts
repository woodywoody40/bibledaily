export function readingStatusText(s: {
    online: boolean; ready: boolean; checking: boolean; storageError: boolean;
    signedIn: boolean; pending: boolean; syncing: boolean; syncError: boolean; synced: boolean;
}) {
    const offline = s.ready ? (s.online ? '本日經文已可離線閱讀' : '離線中 · 本日經文可閱讀')
        : s.online ? (s.checking ? '正在準備離線經文…' : '本日經文尚未下載，閱讀時需要連線') : '離線中 · 本日經文尚未下載';
    const progress = s.storageError ? '此裝置暫時無法保存，請勿關閉頁面'
        : !s.signedIn ? '閱讀位置與完成紀錄保存在此裝置'
        : !s.online ? '進度保存在此裝置，連線後再同步'
        : s.syncing ? '位置保存在此裝置 · 完成紀錄同步中…'
        : s.syncError ? '同步未完成，進度保留在此裝置'
        : s.pending ? '進度保存在此裝置，等待同步'
        : s.synced ? '位置保存在此裝置 · 完成紀錄已同步'
        : '進度保存在此裝置，尚未確認雲端紀錄';
    return { offline, progress, retry: s.signedIn && s.online && !s.syncing && (s.syncError || s.pending || !s.synced) };
}
