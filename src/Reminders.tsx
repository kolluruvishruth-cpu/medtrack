import {useState} from 'react';
import OneSignal from 'react-onesignal';

const appId = (import.meta as ImportMeta & {env: Record<string,string|undefined>}).env.VITE_ONESIGNAL_APP_ID;
let ready: Promise<void> | undefined;
function initialize() {
  if (!appId) throw new Error('Notifications need to be connected by the site owner first.');
  if (!window.isSecureContext) throw new Error('Open the hosted HTTPS website to enable notifications.');
  if (!ready) ready = OneSignal.init({appId, serviceWorkerPath:'OneSignalSDKWorker.js'}).catch(error => {ready=undefined; throw error;});
  return ready;
}

export function Reminders() {
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  async function change(enable:boolean) {
    setBusy(true); setMessage('');
    try {
      await initialize();
      if (!OneSignal.Notifications.isPushSupported()) throw new Error('Use Chrome on your Android phone to enable notifications.');
      if (enable) {
        if (Notification.permission==='denied') throw new Error('Notifications are blocked. Open Chrome site settings, allow notifications, then try again.');
        await OneSignal.Notifications.requestPermission();
        if (Notification.permission!=='granted') throw new Error('Choose Allow in the notification prompt to continue.');
        await OneSignal.User.PushSubscription.optIn();
        OneSignal.User.addTag('medtrack_reminder','enabled');
      } else {await OneSignal.User.PushSubscription.optOut(); OneSignal.User.removeTag('medtrack_reminder');}
      setMessage(OneSignal.User.PushSubscription.optedIn ? 'This phone is subscribed for nightly reminders at 9:30 PM India time, starting with the next morning’s scheduled setup.' : 'Notifications are off on this phone.');
    } catch(error) {setMessage(error instanceof Error ? error.message : 'Could not connect. Please try again.');}
    finally {setBusy(false);}
  }
  return <section className="panel pad"><h2>Attendance reminders</h2><p>Every night at 9:30 PM India time. A small reminder to mark today’s attendance.</p><p className="muted">Enable on his Android phone using Chrome. Notifications use OneSignal; attendance records stay in this browser. Delivery can be delayed when the phone is offline.</p>{!appId && <p>Setup pending: the website and notification service need to be connected first.</p>}<div className="button-group"><button className="primary" disabled={busy||!appId} onClick={()=>void change(true)}>{busy?'Connecting…':'Enable on this phone'}</button><button className="secondary" disabled={busy||!appId} onClick={()=>void change(false)}>Turn off on this phone</button></div>{message&&<p role="status">{message}</p>}</section>;
}
