# Android reminders — setup pending

The Settings screen contains opt-in and opt-out controls. No notifications or daily schedule are active until the external service is configured.

1. Host the Vite build (`npm run build`, output `dist`) on a stable HTTPS origin accessible to the student.
2. Create a OneSignal app and configure Web / Custom Code for that exact origin. Disable automatic prompts; the Settings button requests permission.
3. Set the public `VITE_ONESIGNAL_APP_ID` in the hosting build environment and rebuild. Never put a OneSignal API key in browser code or any `VITE_` variable.
4. Confirm `/OneSignalSDKWorker.js` returns JavaScript from the deployed site.
5. On his Android phone, open the site in Chrome, complete setup, and enable notifications from Settings. Verify the subscription in OneSignal and send a test to that device.
6. Activate a server-side daily scheduler for 16:00 UTC (21:30 Asia/Kolkata). Select the intended device or a dedicated opted-in reminder segment. Message: “Time to mark today’s attendance.” Configure a short expiry to avoid stale reminders, and use the deployed site as the launch URL. Scheduler provisioning remains outstanding; do not claim the nightly reminder works until a scheduled test is received.

Daily reminders are unconditional, including Sundays and days already marked. Phone notification settings and network connectivity can delay or suppress delivery. Attendance records are not uploaded; OneSignal receives subscription/device information when notifications are enabled. Changing the site's origin requires subscribing again. Export existing local attendance before moving to the hosted origin, then import it there.

Reference: https://documentation.onesignal.com/docs/en/react-js-setup
