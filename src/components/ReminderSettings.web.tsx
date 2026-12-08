import { useState } from 'react';
import { useRouter } from 'expo-router';
import { useSettingsStore } from '../store/useSettingsStore';
import { usePushStore } from '../store/usePushStore';
import { useTheme } from '../store/useThemeStore';
import { enablePush, disablePush, syncPush, testPush } from '../services/pushClient.web';
import AppIcon from './AppIcon';

export default function ReminderSettings() {
    const theme = useTheme();
    const router = useRouter();
    const { remindersEnabled, remindHour, remindMinute, setRemindTime, easyRead } = useSettingsStore();
    const { status, message, nextAt, ready } = usePushStore();
    const [testMessage, setTestMessage] = useState('');
    const [testing, setTesting] = useState(false);
    const busy = status === 'saving' || status === 'preparing';
    const time = `${String(remindHour).padStart(2, '0')}:${String(remindMinute).padStart(2, '0')}`;
    const descriptions = { preparing: '正在準備提醒服務…', off: '尚未開啟每日提醒', saving: '正在儲存提醒設定…', on: '每日提醒已啟用', pending: '設定等待連線確認', blocked: '需要允許手機通知', unsupported: '此瀏覽器尚不支援背景通知', install: 'iPhone 請先加到主畫面', error: '提醒需要重新設定' };
    const buttonStyle = { minHeight: 56, padding: '12px 16px', borderRadius: 12, border: `1px solid ${theme.BORDER}`, color: theme.TEXT, background: 'transparent', font: 'inherit', cursor: 'pointer' };
    return <section aria-labelledby="daily-reminder-heading" style={{ paddingTop: 24, paddingBottom: 24, borderTop: `1px solid ${theme.BORDER}`, color: theme.TEXT, fontSize: easyRead ? 18 : 15, lineHeight: 1.6 }}>
        <h2 id="daily-reminder-heading" style={{ fontSize: easyRead ? 21 : 17, fontWeight: 600, margin: '0 0 14px' }}>每日提醒</h2>
        <p role="status" style={{ margin: '0 0 12px', color: theme.SUB }}>{message || descriptions[status]}</p>
        {status === 'install' ? <><p>請先加到主畫面，再從圖示打開設定提醒。iPhone／iPad 需要 iOS 16.4 以上。</p><button style={buttonStyle} onClick={() => router.push('/install')}>查看 iPhone 安裝教學</button></> : status === 'unsupported' ? <p>Android 請使用新版 Chrome；iPhone 請使用 iOS 16.4 以上，並從主畫面打開每日讀經。</p> : <>
            <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
                提醒時間
                <input aria-label="每日提醒時間" type="time" value={time} onChange={event => { const [h, m] = event.target.value.split(':').map(Number); setRemindTime(h, m); }} style={{ ...buttonStyle, fontSize: easyRead ? 20 : 18, colorScheme: theme.SCHEME, minWidth: 140, maxWidth: '100%' }} />
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <button type="button" disabled={busy} onClick={() => remindersEnabled && status !== 'error' && status !== 'blocked' ? void disablePush() : void enablePush()} style={{ ...buttonStyle, flex: '1 1 170px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, background: theme.ACC, color: theme.ON_ACC, opacity: busy ? .5 : 1 }}><AppIcon name="bell" size={20} color={theme.ON_ACC} />{busy ? '處理中…' : remindersEnabled && status !== 'error' && status !== 'blocked' ? '關閉每日提醒' : '開啟每日提醒'}</button>
                {remindersEnabled && (status === 'error' || status === 'blocked') && <button type="button" style={buttonStyle} onClick={() => void disablePush()}>關閉每日提醒</button>}
                {status === 'on' && <button type="button" style={buttonStyle} disabled={testing} onClick={async () => { setTesting(true); setTestMessage(await testPush()); setTesting(false); }}>{testing ? '傳送中…' : '傳送測試提醒'}</button>}
                {(status === 'pending' || status === 'error') && <button type="button" style={buttonStyle} onClick={() => void syncPush()}>重新連線</button>}
            </div>
            {status === 'on' && nextAt && <p style={{ color: theme.SUB }}>下次提醒：{new Date(nextAt).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>}
            <p style={{ marginBottom: 0, color: theme.SUB }}>每天最多提醒一次，完成今日讀經後就不再提醒。關閉 App 仍可接收；送達時間會受手機的網路與專注模式影響。</p>
            {testMessage && <p role="status">{testMessage}</p>}
        </>}
    </section>;
}
